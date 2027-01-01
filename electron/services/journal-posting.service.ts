import {
    getDb
} from "../db/database";


/* SPECTRA_IMMUTABLE_JOURNAL_KERNEL_V6C4A
 *
 * Low-level journal posting kernel.
 *
 * IMPORTANT:
 * - This service does not import AccountingCore or Purchase services.
 * - Existing application writers are NOT cut over in V6C.4A.
 * - Migration runs only when ensureSchema() is explicitly called.
 * - Posted accounting lines are never rewritten by this service.
 */


export type JournalPostingLine = {
    system_key:
        string;

    debit?:
        number;

    credit?:
        number;

    description?:
        string |
        null;

    party_type?:
        string |
        null;

    party_id?:
        number |
        null;

    reference?:
        string |
        null;
};


export type JournalPostingInput = {
    source_type:
        string;

    source_id:
        number;

    entry_date:
        unknown;

    memo:
        string;

    reference?:
        string |
        null;

    created_by?:
        number |
        null;

    lines:
        JournalPostingLine[];
};


export type JournalPostingResult = {
    action:
        "created" |
        "unchanged" |
        "replaced" |
        "restored";

    journal_id:
        number;

    reversal_journal_id?:
        number |
        null;

    superseded_journal_id?:
        number |
        null;
};


export type JournalVoidResult = {
    voided:
        boolean;

    journal_id?:
        number |
        null;

    reversal_journal_id?:
        number |
        null;
};


type ResolvedLine = {
    account_id:
        number;

    debit:
        number;

    credit:
        number;

    description:
        string |
        null;

    party_type:
        string |
        null;

    party_id:
        number |
        null;

    reference:
        string |
        null;
};


export class JournalPostingService {

    private static q(
        value:
            string
    ) {

        return (
            '"'
            +
            String(
                value
            ).replace(
                /"/g,
                '""'
            )
            +
            '"'
        );
    }


    private static money(
        value:
            unknown
    ) {

        const number =
            Number(
                value
                ??
                0
            );

        if (
            !Number.isFinite(
                number
            )
        ) {
            return 0;
        }

        return (
            Math.round(
                (
                    number
                    +
                    Number.EPSILON
                )
                *
                100
            )
            /
            100
        );
    }


    private static text(
        value:
            unknown
    ):
        string |
        null {

        if (
            value ===
                null
            ||
            value ===
                undefined
        ) {
            return null;
        }

        const result =
            String(
                value
            ).trim();

        return (
            result
            ||
            null
        );
    }


    private static date(
        value:
            unknown
    ) {

        const text =
            String(
                value
                ??
                ""
            ).trim();

        const match =
            text.match(
                /^(\d{4}-\d{2}-\d{2})/
            );

        if (
            match?.[1]
        ) {
            return match[1];
        }

        return (
            new Date()
                .toISOString()
                .slice(
                    0,
                    10
                )
        );
    }


    private static integer(
        value:
            unknown
    ) {

        const number =
            Number(
                value
            );

        return (
            Number.isInteger(
                number
            )
            &&
            number > 0
                ? number
                : 0
        );
    }


    private static tableExists(
        db:
            any,
        table:
            string
    ) {

        const row =
            db.prepare(`
                SELECT 1 AS found
                FROM sqlite_master
                WHERE type = 'table'
                  AND name = ?
                LIMIT 1
            `).get(
                table
            ) as any;

        return Boolean(
            row?.found
        );
    }


    private static columnNames(
        db:
            any,
        table:
            string
    ) {

        const rows =
            db.pragma(
                `table_info('${table.replace(/'/g, "''")}')`
            ) as any[];

        return new Set(
            rows.map(
                row =>
                    String(
                        row.name
                    )
            )
        );
    }


    private static isTargetSchema(
        db:
            any
    ) {

        if (
            !this.tableExists(
                db,
                "journal_entries"
            )
        ) {
            return false;
        }

        const columns =
            this.columnNames(
                db,
                "journal_entries"
            );

        return [
            "revision_no",
            "is_current",
            "reversal_of_journal_id",
            "supersedes_journal_id",
        ].every(
            column =>
                columns.has(
                    column
                )
        );
    }


    private static createTargetTables(
        db:
            any
    ) {

        db.exec(`
            CREATE TABLE IF NOT EXISTS journal_entries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,

                entry_number TEXT NOT NULL UNIQUE,

                entry_date TEXT NOT NULL,

                memo TEXT,

                reference TEXT,

                source_type TEXT,

                source_id INTEGER,

                status TEXT NOT NULL DEFAULT 'Posted'
                    CHECK(
                        status IN (
                            'Draft',
                            'Posted',
                            'Voided'
                        )
                    ),

                revision_no INTEGER NOT NULL DEFAULT 1
                    CHECK(
                        revision_no >= 1
                    ),

                is_current INTEGER NOT NULL DEFAULT 1
                    CHECK(
                        is_current IN (
                            0,
                            1
                        )
                    ),

                reversal_of_journal_id INTEGER,

                supersedes_journal_id INTEGER,

                created_by INTEGER,

                created_at TEXT NOT NULL
                    DEFAULT CURRENT_TIMESTAMP,

                updated_at TEXT NOT NULL
                    DEFAULT CURRENT_TIMESTAMP,

                FOREIGN KEY(
                    reversal_of_journal_id
                )
                    REFERENCES journal_entries(id),

                FOREIGN KEY(
                    supersedes_journal_id
                )
                    REFERENCES journal_entries(id)
            );


            CREATE TABLE IF NOT EXISTS journal_entry_lines (
                id INTEGER PRIMARY KEY AUTOINCREMENT,

                journal_entry_id INTEGER NOT NULL,

                line_order INTEGER NOT NULL DEFAULT 1,

                account_id INTEGER NOT NULL,

                description TEXT,

                debit REAL NOT NULL DEFAULT 0,

                credit REAL NOT NULL DEFAULT 0,

                party_type TEXT,

                party_id INTEGER,

                reference TEXT,

                created_at TEXT NOT NULL
                    DEFAULT CURRENT_TIMESTAMP,

                CHECK(
                    debit >= 0
                ),

                CHECK(
                    credit >= 0
                ),

                CHECK(
                    (
                        debit > 0
                        AND
                        credit = 0
                    )
                    OR
                    (
                        credit > 0
                        AND
                        debit = 0
                    )
                ),

                FOREIGN KEY(
                    journal_entry_id
                )
                    REFERENCES journal_entries(id)
                    ON DELETE CASCADE,

                FOREIGN KEY(
                    account_id
                )
                    REFERENCES chart_of_accounts(id)
            );
        `);
    }


    private static ensureIndexes(
        db:
            any
    ) {

        db.exec(`
            CREATE INDEX IF NOT EXISTS
                idx_journal_entries_date
            ON journal_entries(
                entry_date,
                status
            );


            CREATE INDEX IF NOT EXISTS
                idx_journal_entries_source
            ON journal_entries(
                source_type,
                source_id,
                status
            );


            CREATE INDEX IF NOT EXISTS
                idx_journal_lines_entry
            ON journal_entry_lines(
                journal_entry_id,
                line_order
            );


            CREATE INDEX IF NOT EXISTS
                idx_journal_lines_account
            ON journal_entry_lines(
                account_id,
                journal_entry_id
            );


            CREATE UNIQUE INDEX IF NOT EXISTS
                ux_journal_entries_current_source_v6c
            ON journal_entries(
                source_type,
                source_id
            )
            WHERE
                source_type IS NOT NULL
                AND
                source_id IS NOT NULL
                AND
                is_current = 1;


            CREATE UNIQUE INDEX IF NOT EXISTS
                ux_journal_entries_source_revision_v6c
            ON journal_entries(
                source_type,
                source_id,
                revision_no
            )
            WHERE
                source_type IS NOT NULL
                AND
                source_id IS NOT NULL;
        `);
    }

    /* SPECTRA_POSTED_JOURNAL_IMMUTABILITY_TRIGGERS_V6C4C1 */
    private static ensureImmutabilityTriggers(
        db:
            any
    ) {

        db.exec(`
            CREATE TRIGGER IF NOT EXISTS
                trg_journal_entries_protect_posted_v6c

            BEFORE UPDATE ON journal_entries

            WHEN
                OLD.status = 'Posted'
                AND
                (
                    NEW.entry_number
                        IS NOT OLD.entry_number

                    OR NEW.entry_date
                        IS NOT OLD.entry_date

                    OR NEW.memo
                        IS NOT OLD.memo

                    OR NEW.reference
                        IS NOT OLD.reference

                    OR NEW.source_type
                        IS NOT OLD.source_type

                    OR NEW.source_id
                        IS NOT OLD.source_id

                    OR NEW.status
                        IS NOT OLD.status

                    OR NEW.revision_no
                        IS NOT OLD.revision_no

                    OR NEW.reversal_of_journal_id
                        IS NOT OLD.reversal_of_journal_id

                    OR NEW.supersedes_journal_id
                        IS NOT OLD.supersedes_journal_id

                    OR NEW.created_by
                        IS NOT OLD.created_by

                    OR NEW.created_at
                        IS NOT OLD.created_at
                )

            BEGIN
                SELECT RAISE(
                    ABORT,
                    'Posted journal header is immutable'
                );
            END;


            CREATE TRIGGER IF NOT EXISTS
                trg_journal_entries_no_reactivate_v6c

            BEFORE UPDATE OF is_current
            ON journal_entries

            WHEN
                OLD.status = 'Posted'
                AND
                OLD.is_current = 0
                AND
                NEW.is_current = 1

            BEGIN
                SELECT RAISE(
                    ABORT,
                    'Historical Posted journal cannot be reactivated'
                );
            END;


            CREATE TRIGGER IF NOT EXISTS
                trg_journal_entries_no_delete_posted_v6c

            BEFORE DELETE ON journal_entries

            WHEN
                OLD.status = 'Posted'

            BEGIN
                SELECT RAISE(
                    ABORT,
                    'Posted journal cannot be deleted'
                );
            END;


            CREATE TRIGGER IF NOT EXISTS
                trg_journal_lines_no_insert_posted_v6c

            BEFORE INSERT ON journal_entry_lines

            WHEN EXISTS (
                SELECT 1
                FROM journal_entries
                WHERE id = NEW.journal_entry_id
                  AND status = 'Posted'
            )

            BEGIN
                SELECT RAISE(
                    ABORT,
                    'Posted journal lines are immutable'
                );
            END;


            CREATE TRIGGER IF NOT EXISTS
                trg_journal_lines_no_update_posted_v6c

            BEFORE UPDATE ON journal_entry_lines

            WHEN
                EXISTS (
                    SELECT 1
                    FROM journal_entries
                    WHERE id = OLD.journal_entry_id
                      AND status = 'Posted'
                )
                OR
                EXISTS (
                    SELECT 1
                    FROM journal_entries
                    WHERE id = NEW.journal_entry_id
                      AND status = 'Posted'
                )

            BEGIN
                SELECT RAISE(
                    ABORT,
                    'Posted journal lines are immutable'
                );
            END;


            CREATE TRIGGER IF NOT EXISTS
                trg_journal_lines_no_delete_posted_v6c

            BEFORE DELETE ON journal_entry_lines

            WHEN EXISTS (
                SELECT 1
                FROM journal_entries
                WHERE id = OLD.journal_entry_id
                  AND status = 'Posted'
            )

            BEGIN
                SELECT RAISE(
                    ABORT,
                    'Posted journal lines are immutable'
                );
            END;
        `);
    }



    private static migrateLegacySchema(
        db:
            any
    ) {

        if (
            db.inTransaction
        ) {
            throw new Error(
                "Journal schema migration must run before the business transaction starts."
            );
        }


        if (
            !this.tableExists(
                db,
                "journal_entries"
            )
        ) {
            this.createTargetTables(
                db
            );

            this.ensureIndexes(
                db
            );

            return;
        }


        if (
            !this.tableExists(
                db,
                "journal_entry_lines"
            )
        ) {
            throw new Error(
                "journal_entries exists but journal_entry_lines is missing."
            );
        }


        const dependencies =
            db.prepare(`
                SELECT
                    type,
                    name,
                    sql
                FROM sqlite_master
                WHERE
                    sql IS NOT NULL
                    AND
                    type IN (
                        'view',
                        'trigger'
                    )
                    AND
                    (
                        LOWER(sql)
                            LIKE '%journal_entries%'
                        OR
                        LOWER(sql)
                            LIKE '%journal_entry_lines%'
                    )
                ORDER BY
                    CASE
                        WHEN type = 'view'
                            THEN 1
                        ELSE 2
                    END,
                    name
            `).all() as any[];


        const indexes =
            db.prepare(`
                SELECT
                    name,
                    sql
                FROM sqlite_master
                WHERE
                    type = 'index'
                    AND
                    tbl_name IN (
                        'journal_entries',
                        'journal_entry_lines'
                    )
                    AND
                    sql IS NOT NULL
                ORDER BY name
            `).all() as any[];


        const previousForeignKeys =
            Number(
                db.pragma(
                    "foreign_keys",
                    {
                        simple:
                            true
                    }
                )
                ??
                0
            );


        db.pragma(
            "foreign_keys = OFF"
        );


        try {

            const migrate =
                db.transaction(
                    () => {

                        for (
                            const object
                            of dependencies
                        ) {

                            const type =
                                String(
                                    object.type
                                ).toUpperCase();

                            if (
                                type !== "VIEW"
                                &&
                                type !== "TRIGGER"
                            ) {
                                continue;
                            }

                            db.exec(
                                `DROP ${type} IF EXISTS ${this.q(String(object.name))}`
                            );
                        }


                        db.exec(`
                            ALTER TABLE
                                journal_entry_lines
                            RENAME TO
                                journal_entry_lines_v6c_legacy;


                            ALTER TABLE
                                journal_entries
                            RENAME TO
                                journal_entries_v6c_legacy;
                        `);


                        this.createTargetTables(
                            db
                        );


                        db.exec(`
                            INSERT INTO journal_entries (
                                id,
                                entry_number,
                                entry_date,
                                memo,
                                reference,
                                source_type,
                                source_id,
                                status,
                                revision_no,
                                is_current,
                                reversal_of_journal_id,
                                supersedes_journal_id,
                                created_by,
                                created_at,
                                updated_at
                            )
                            SELECT
                                id,
                                entry_number,
                                entry_date,
                                memo,
                                reference,
                                source_type,
                                source_id,
                                status,

                                1 AS revision_no,

                                CASE
                                    WHEN status = 'Posted'
                                        THEN 1
                                    ELSE 0
                                END AS is_current,

                                NULL AS reversal_of_journal_id,

                                NULL AS supersedes_journal_id,

                                created_by,
                                created_at,
                                updated_at

                            FROM
                                journal_entries_v6c_legacy

                            ORDER BY id;
                        `);


                        db.exec(`
                            INSERT INTO journal_entry_lines (
                                id,
                                journal_entry_id,
                                line_order,
                                account_id,
                                description,
                                debit,
                                credit,
                                party_type,
                                party_id,
                                reference,
                                created_at
                            )
                            SELECT
                                id,
                                journal_entry_id,
                                line_order,
                                account_id,
                                description,
                                debit,
                                credit,
                                party_type,
                                party_id,
                                reference,
                                created_at

                            FROM
                                journal_entry_lines_v6c_legacy

                            ORDER BY id;
                        `);


                        db.exec(`
                            DROP TABLE
                                journal_entry_lines_v6c_legacy;

                            DROP TABLE
                                journal_entries_v6c_legacy;
                        `);


                        for (
                            const index
                            of indexes
                        ) {

                            if (
                                index?.sql
                            ) {
                                db.exec(
                                    String(
                                        index.sql
                                    )
                                );
                            }
                        }


                        this.ensureIndexes(
                            db
                        );


                        for (
                            const object
                            of dependencies
                        ) {

                            if (
                                object?.sql
                            ) {
                                db.exec(
                                    String(
                                        object.sql
                                    )
                                );
                            }
                        }
                    }
                );


            migrate();
        }
        finally {

            db.pragma(
                previousForeignKeys
                    ? "foreign_keys = ON"
                    : "foreign_keys = OFF"
            );
        }


        const fkErrors =
            db.pragma(
                "foreign_key_check"
            ) as any[];


        if (
            fkErrors.length
        ) {
            throw new Error(
                "Journal migration foreign-key check failed: "
                +
                JSON.stringify(
                    fkErrors
                )
            );
        }
    }


    static ensureSchema(
        db:
            any =
                getDb()
    ) {

        if (
            !this.tableExists(
                db,
                "journal_entries"
            )
        ) {

            this.createTargetTables(
                db
            );

            this.ensureIndexes(
                db
            );

        this.ensureImmutabilityTriggers(
            db
        );

            return;
        }


        if (
            !this.isTargetSchema(
                db
            )
        ) {

            this.migrateLegacySchema(
                db
            );
        }


        this.ensureIndexes(
            db
        );

        this.ensureImmutabilityTriggers(
            db
        );
    }


    private static assertReady(
        db:
            any
    ) {

        if (
            !this.isTargetSchema(
                db
            )
        ) {
            throw new Error(
                "Immutable journal schema is not initialized. Call JournalPostingService.ensureSchema() before starting the business transaction."
            );
        }
    }


    private static accountId(
        db:
            any,
        systemKey:
            string
    ) {

        const row =
            db.prepare(`
                SELECT
                    id,
                    is_postable
                FROM chart_of_accounts
                WHERE system_key = ?
                LIMIT 1
            `).get(
                systemKey
            ) as any;


        if (
            !row?.id
            ||
            Number(
                row.is_postable
            ) !== 1
        ) {
            throw new Error(
                `Accounting account unavailable: ${systemKey}`
            );
        }


        return Number(
            row.id
        );
    }


    private static resolveLines(
        db:
            any,
        input:
            JournalPostingInput
    ) {

        const defaultReference =
            this.text(
                input.reference
            );


        const lines:
            ResolvedLine[] =
            input.lines
                .map(
                    line => ({
                        account_id:
                            this.accountId(
                                db,
                                String(
                                    line.system_key
                                )
                            ),

                        debit:
                            this.money(
                                line.debit
                            ),

                        credit:
                            this.money(
                                line.credit
                            ),

                        description:
                            this.text(
                                line.description
                            ),

                        party_type:
                            this.text(
                                line.party_type
                            ),

                        party_id:
                            this.integer(
                                line.party_id
                            )
                            ||
                            null,

                        reference:
                            this.text(
                                line.reference
                            )
                            ??
                            defaultReference,
                    })
                )
                .filter(
                    line =>
                        line.debit > 0
                        ||
                        line.credit > 0
                );


        const totalDebit =
            this.money(
                lines.reduce(
                    (
                        sum,
                        line
                    ) =>
                        sum
                        +
                        line.debit,
                    0
                )
            );


        const totalCredit =
            this.money(
                lines.reduce(
                    (
                        sum,
                        line
                    ) =>
                        sum
                        +
                        line.credit,
                    0
                )
            );


        if (
            lines.length < 2
            ||
            totalDebit <= 0
            ||
            Math.abs(
                totalDebit
                -
                totalCredit
            ) > 0.005
        ) {
            throw new Error(
                `Unbalanced accounting source ${input.source_type} #${input.source_id}: Debit ${totalDebit}, Credit ${totalCredit}`
            );
        }


        return lines;
    }


    private static currentJournal(
        db:
            any,
        sourceType:
            string,
        sourceId:
            number
    ) {

        return db.prepare(`
            SELECT *
            FROM journal_entries
            WHERE source_type = ?
              AND source_id = ?
              AND status = 'Posted'
              AND is_current = 1
            ORDER BY
                revision_no DESC,
                id DESC
            LIMIT 1
        `).get(
            sourceType,
            sourceId
        ) as any;
    }


    static findCurrentJournal(
        db:
            any,
        sourceType:
            string,
        sourceId:
            number
    ) {

        this.assertReady(
            db
        );

        return (
            this.currentJournal(
                db,
                sourceType,
                sourceId
            )
            ??
            null
        );
    }


    private static latestSubstantiveJournal(
        db:
            any,
        sourceType:
            string,
        sourceId:
            number
    ) {

        return db.prepare(`
            SELECT *
            FROM journal_entries
            WHERE source_type = ?
              AND source_id = ?
              AND reversal_of_journal_id IS NULL
            ORDER BY
                revision_no DESC,
                id DESC
            LIMIT 1
        `).get(
            sourceType,
            sourceId
        ) as any;
    }


    private static readLines(
        db:
            any,
        journalId:
            number
    ) {

        return (
            db.prepare(`
                SELECT
                    account_id,
                    debit,
                    credit,
                    description,
                    party_type,
                    party_id,
                    reference
                FROM journal_entry_lines
                WHERE journal_entry_id = ?
                ORDER BY
                    line_order,
                    id
            `).all(
                journalId
            ) as any[]
        )
        .map(
            row => ({
                account_id:
                    Number(
                        row.account_id
                    ),

                debit:
                    this.money(
                        row.debit
                    ),

                credit:
                    this.money(
                        row.credit
                    ),

                description:
                    this.text(
                        row.description
                    ),

                party_type:
                    this.text(
                        row.party_type
                    ),

                party_id:
                    this.integer(
                        row.party_id
                    )
                    ||
                    null,

                reference:
                    this.text(
                        row.reference
                    ),
            })
        );
    }


    private static lineSignature(
        lines:
            ResolvedLine[]
    ) {

        return lines
            .map(
                line =>
                    JSON.stringify({
                        account_id:
                            line.account_id,

                        debit:
                            this.money(
                                line.debit
                            ),

                        credit:
                            this.money(
                                line.credit
                            ),

                        description:
                            line.description
                            ??
                            null,

                        party_type:
                            line.party_type
                            ??
                            null,

                        party_id:
                            line.party_id
                            ??
                            null,

                        reference:
                            line.reference
                            ??
                            null,
                    })
            )
            .sort()
            .join(
                "\n"
            );
    }


    private static samePosting(
        db:
            any,
        current:
            any,
        input:
            {
                entry_date:
                    string;

                memo:
                    string |
                    null;

                reference:
                    string |
                    null;

                lines:
                    ResolvedLine[];
            }
    ) {

        if (
            String(
                current.entry_date
            ) !==
                input.entry_date
            ||
            this.text(
                current.memo
            ) !==
                input.memo
            ||
            this.text(
                current.reference
            ) !==
                input.reference
        ) {
            return false;
        }


        const currentLines =
            this.readLines(
                db,
                Number(
                    current.id
                )
            );


        return (
            this.lineSignature(
                currentLines
            )
            ===
            this.lineSignature(
                input.lines
            )
        );
    }


    private static nextRevision(
        db:
            any,
        sourceType:
            string,
        sourceId:
            number
    ) {

        const row =
            db.prepare(`
                SELECT
                    COALESCE(
                        MAX(revision_no),
                        0
                    ) + 1 AS next_revision
                FROM journal_entries
                WHERE source_type = ?
                  AND source_id = ?
            `).get(
                sourceType,
                sourceId
            ) as any;


        return Number(
            row?.next_revision
            ??
            1
        );
    }


    private static nextEntryNumber(
        db:
            any,
        entryDate:
            string
    ) {

        const row =
            db.prepare(`
                SELECT
                    COALESCE(
                        MAX(id),
                        0
                    ) + 1 AS next_id
                FROM journal_entries
            `).get() as any;


        return (
            `JV-${entryDate.replace(/-/g, "")}-${String(
                Number(
                    row?.next_id
                    ??
                    1
                )
            ).padStart(
                6,
                "0"
            )}`
        );
    }


    private static insertResolved(
        db:
            any,
        input:
            {
                source_type:
                    string;

                source_id:
                    number;

                entry_date:
                    string;

                memo:
                    string |
                    null;

                reference:
                    string |
                    null;

                created_by:
                    number |
                    null;

                revision_no:
                    number;

                is_current:
                    0 |
                    1;

                reversal_of_journal_id:
                    number |
                    null;

                supersedes_journal_id:
                    number |
                    null;

                lines:
                    ResolvedLine[];
            }
    ) {

        const entryNumber =
            this.nextEntryNumber(
                db,
                input.entry_date
            );


        const result =
            db.prepare(`
                INSERT INTO journal_entries (
                    entry_number,
                    entry_date,
                    memo,
                    reference,
                    source_type,
                    source_id,
                    status,
                    revision_no,
                    is_current,
                    reversal_of_journal_id,
                    supersedes_journal_id,
                    created_by
                )
                VALUES (
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    'Draft',
                    ?,
                    ?,
                    ?,
                    ?,
                    ?
                )
            `).run(
                entryNumber,
                input.entry_date,
                input.memo,
                input.reference,
                input.source_type,
                input.source_id,
                input.revision_no,
                input.is_current,
                input.reversal_of_journal_id,
                input.supersedes_journal_id,
                input.created_by
            );


        const journalId =
            Number(
                result.lastInsertRowid
            );


        const insertLine =
            db.prepare(`
                INSERT INTO journal_entry_lines (
                    journal_entry_id,
                    line_order,
                    account_id,
                    description,
                    debit,
                    credit,
                    party_type,
                    party_id,
                    reference
                )
                VALUES (
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    ?
                )
            `);


        input.lines.forEach(
            (
                line,
                index
            ) => {

                insertLine.run(
                    journalId,
                    index + 1,
                    line.account_id,
                    line.description,
                    line.debit,
                    line.credit,
                    line.party_type,
                    line.party_id,
                    line.reference
                );
            }
        );


        /* SPECTRA_JOURNAL_DRAFT_FINALIZE_V6C4C1
         *
         * Lines are inserted while the journal is Draft.
         * Once complete and balanced, the immutable journal is
         * finalized to Posted. Posted-line INSERT triggers can
         * therefore reject all later line additions.
         */
        const finalized =
            db.prepare(`
                UPDATE journal_entries
                SET
                    status = 'Posted',
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                  AND status = 'Draft'
            `).run(
                journalId
            );


        if (
            Number(
                finalized.changes
            ) !== 1
        ) {

            throw new Error(
                `Unable to finalize journal #${journalId} as Posted.`
            );
        }


        return journalId;
    }


    private static reversalLines(
        db:
            any,
        journalId:
            number
    ) {

        return this.readLines(
            db,
            journalId
        )
        .map(
            line => ({
                ...line,

                debit:
                    this.money(
                        line.credit
                    ),

                credit:
                    this.money(
                        line.debit
                    ),
            })
        );
    }


    static postSource(
        db:
            any,
        input:
            JournalPostingInput
    ):
        JournalPostingResult {

        this.assertReady(
            db
        );


        const sourceType =
            String(
                input.source_type
                ??
                ""
            ).trim();


        const sourceId =
            this.integer(
                input.source_id
            );


        if (
            !sourceType
            ||
            sourceId <= 0
        ) {
            throw new Error(
                "Journal source_type and positive source_id are required."
            );
        }


        const normalized = {
            entry_date:
                this.date(
                    input.entry_date
                ),

            memo:
                this.text(
                    input.memo
                ),

            reference:
                this.text(
                    input.reference
                ),

            created_by:
                this.integer(
                    input.created_by
                )
                ||
                null,

            lines:
                this.resolveLines(
                    db,
                    input
                ),
        };


        const run =
            db.transaction(
                () => {

                    const current =
                        this.currentJournal(
                            db,
                            sourceType,
                            sourceId
                        );


                    if (
                        current
                        &&
                        this.samePosting(
                            db,
                            current,
                            normalized
                        )
                    ) {

                        return {
                            action:
                                "unchanged",

                            journal_id:
                                Number(
                                    current.id
                                ),
                        } as JournalPostingResult;
                    }


                    const prior =
                        current
                        ??
                        this.latestSubstantiveJournal(
                            db,
                            sourceType,
                            sourceId
                        );


                    let reversalJournalId:
                        number |
                        null =
                            null;


                    if (
                        current
                    ) {

                        /*
                         * Lifecycle metadata may change.
                         * Accounting header/lines remain untouched.
                         */
                        db.prepare(`
                            UPDATE journal_entries
                            SET
                                is_current = 0,
                                updated_at = CURRENT_TIMESTAMP
                            WHERE id = ?
                              AND is_current = 1
                        `).run(
                            Number(
                                current.id
                            )
                        );


                        reversalJournalId =
                            this.insertResolved(
                                db,
                                {
                                    source_type:
                                        sourceType,

                                    source_id:
                                        sourceId,

                                    entry_date:
                                        String(
                                            current.entry_date
                                        ),

                                    memo:
                                        `Reversal of ${current.entry_number}${current.memo ? ` - ${current.memo}` : ""}`,

                                    reference:
                                        this.text(
                                            current.reference
                                        ),

                                    created_by:
                                        normalized.created_by
                                        ??
                                        (
                                            this.integer(
                                                current.created_by
                                            )
                                            ||
                                            null
                                        ),

                                    revision_no:
                                        this.nextRevision(
                                            db,
                                            sourceType,
                                            sourceId
                                        ),

                                    is_current:
                                        0,

                                    reversal_of_journal_id:
                                        Number(
                                            current.id
                                        ),

                                    supersedes_journal_id:
                                        null,

                                    lines:
                                        this.reversalLines(
                                            db,
                                            Number(
                                                current.id
                                            )
                                        ),
                                }
                            );
                    }


                    const journalId =
                        this.insertResolved(
                            db,
                            {
                                source_type:
                                    sourceType,

                                source_id:
                                    sourceId,

                                entry_date:
                                    normalized.entry_date,

                                memo:
                                    normalized.memo,

                                reference:
                                    normalized.reference,

                                created_by:
                                    normalized.created_by,

                                revision_no:
                                    this.nextRevision(
                                        db,
                                        sourceType,
                                        sourceId
                                    ),

                                is_current:
                                    1,

                                reversal_of_journal_id:
                                    null,

                                supersedes_journal_id:
                                    prior?.id
                                        ? Number(
                                            prior.id
                                        )
                                        : null,

                                lines:
                                    normalized.lines,
                            }
                        );


                    return {
                        action:
                            current
                                ? "replaced"
                                : prior
                                    ? "restored"
                                    : "created",

                        journal_id:
                            journalId,

                        reversal_journal_id:
                            reversalJournalId,

                        superseded_journal_id:
                            prior?.id
                                ? Number(
                                    prior.id
                                )
                                : null,
                    } as JournalPostingResult;
                }
            );


        return run();
    }


    static voidSource(
        db:
            any,
        sourceTypeValue:
            string,
        sourceIdValue:
            number,
        createdByValue:
            number |
            null =
                null
    ):
        JournalVoidResult {

        this.assertReady(
            db
        );


        const sourceType =
            String(
                sourceTypeValue
                ??
                ""
            ).trim();


        const sourceId =
            this.integer(
                sourceIdValue
            );


        if (
            !sourceType
            ||
            sourceId <= 0
        ) {
            throw new Error(
                "Journal source_type and positive source_id are required."
            );
        }


        const run =
            db.transaction(
                () => {

                    const current =
                        this.currentJournal(
                            db,
                            sourceType,
                            sourceId
                        );


                    if (
                        !current
                    ) {

                        return {
                            voided:
                                false,
                        } as JournalVoidResult;
                    }


                    db.prepare(`
                        UPDATE journal_entries
                        SET
                            is_current = 0,
                            updated_at = CURRENT_TIMESTAMP
                        WHERE id = ?
                          AND is_current = 1
                    `).run(
                        Number(
                            current.id
                        )
                    );


                    const reversalJournalId =
                        this.insertResolved(
                            db,
                            {
                                source_type:
                                    sourceType,

                                source_id:
                                    sourceId,

                                /*
                                 * Correction/cancellation reversal is
                                 * deliberately dated on the original
                                 * accounting date. This preserves the
                                 * old system's period effect while
                                 * retaining immutable history.
                                 */
                                entry_date:
                                    String(
                                        current.entry_date
                                    ),

                                memo:
                                    `Reversal of ${current.entry_number}${current.memo ? ` - ${current.memo}` : ""}`,

                                reference:
                                    this.text(
                                        current.reference
                                    ),

                                created_by:
                                    this.integer(
                                        createdByValue
                                    )
                                    ||
                                    this.integer(
                                        current.created_by
                                    )
                                    ||
                                    null,

                                revision_no:
                                    this.nextRevision(
                                        db,
                                        sourceType,
                                        sourceId
                                    ),

                                is_current:
                                    0,

                                reversal_of_journal_id:
                                    Number(
                                        current.id
                                    ),

                                supersedes_journal_id:
                                    null,

                                lines:
                                    this.reversalLines(
                                        db,
                                        Number(
                                            current.id
                                        )
                                    ),
                            }
                        );


                    return {
                        voided:
                            true,

                        journal_id:
                            Number(
                                current.id
                            ),

                        reversal_journal_id:
                            reversalJournalId,
                    } as JournalVoidResult;
                }
            );


        return run();
    }
}


export default JournalPostingService;
