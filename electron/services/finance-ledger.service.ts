import {
    getDb,
} from "../db/database";

/* ============================================================
   SPECTRA FINANCE LEDGER DATABASE V1
============================================================ */

type TableColumn = {
    name: string;
};


export type FinanceLedgerAccount = {

    id: number;

    source_type:
        "bank"
        | "mobile";

    source_id: number;

    account_name: string;

    account_number:
        string | null;

    provider_name:
        string | null;

    opening_balance:
        number;

    current_balance:
        number;

    is_active:
        number;

    created_at:
        string;

    updated_at:
        string;
};


function identifier(
    value: string
): string {

    if (
        !/^[A-Za-z_][A-Za-z0-9_]*$/.test(
            value
        )
    ) {

        throw new Error(
            `Unsafe SQLite identifier: ${value}`
        );
    }

    return `"${value}"`;
}


function tableExists(
    tableName: string
): boolean {

    const row =
        getDb()
        .prepare(`
            SELECT name
            FROM sqlite_master
            WHERE type = 'table'
              AND name = ?
            LIMIT 1
        `)
        .get(
            tableName
        ) as
            {
                name?: string;
            }
            | undefined;

    return Boolean(
        row?.name
    );
}


function columns(
    tableName: string
): Set<string> {

    if (
        !tableExists(
            tableName
        )
    ) {

        return new Set();
    }

    const rows =
        getDb()
        .prepare(
            `PRAGMA table_info(${identifier(tableName)})`
        )
        .all() as TableColumn[];

    return new Set(
        rows.map(
            (
                row
            ) =>
                String(
                    row.name
                )
        )
    );
}


function firstColumn(
    available:
        Set<string>,

    candidates:
        string[]
):
    string | null {

    for (
        const candidate
        of candidates
    ) {

        if (
            available.has(
                candidate
            )
        ) {

            return candidate;
        }
    }

    return null;
}


function newText(
    column:
        string | null,

    fallback:
        string = ""
): string {

    if (!column) {

        return `'${fallback.replace(
            /'/g,
            "''"
        )}'`;
    }

    return `COALESCE(CAST(NEW.${identifier(column)} AS TEXT), '')`;
}


function newNumber(
    column:
        string | null
): string {

    if (!column) {
        return "0";
    }

    return `COALESCE(CAST(NEW.${identifier(column)} AS REAL), 0)`;
}


function selectText(
    column:
        string | null,

    fallback:
        string = ""
): string {

    if (!column) {

        return `'${fallback.replace(
            /'/g,
            "''"
        )}'`;
    }

    return `COALESCE(CAST(${identifier(column)} AS TEXT), '')`;
}


function selectNumber(
    column:
        string | null
): string {

    if (!column) {
        return "0";
    }

    return `COALESCE(CAST(${identifier(column)} AS REAL), 0)`;
}


function activeExpression(
    column:
        string | null,

    prefix:
        "NEW"
        | null
): string {

    if (!column) {
        return "1";
    }

    const expression =
        prefix
            ? `${prefix}.${identifier(column)}`
            : identifier(column);

    return `
        CASE
            WHEN lower(
                CAST(
                    COALESCE(
                        ${expression},
                        1
                    )
                    AS TEXT
                )
            ) IN (
                '0',
                'false',
                'inactive',
                'deactivated',
                'closed'
            )
            THEN 0
            ELSE 1
        END
    `;
}


function ensureLedgerTables():
    void {

    const db =
        getDb();

    db.exec(`
        CREATE TABLE IF NOT EXISTS
            finance_ledger_accounts
        (
            id INTEGER PRIMARY KEY AUTOINCREMENT,

            source_type TEXT NOT NULL
                CHECK (
                    source_type IN (
                        'bank',
                        'mobile'
                    )
                ),

            source_id INTEGER NOT NULL,

            account_name TEXT NOT NULL,

            account_number TEXT,

            provider_name TEXT,

            opening_balance REAL NOT NULL
                DEFAULT 0,

            current_balance REAL NOT NULL
                DEFAULT 0,

            is_active INTEGER NOT NULL
                DEFAULT 1
                CHECK (
                    is_active IN (0,1)
                ),

            created_at TEXT NOT NULL
                DEFAULT (datetime('now')),

            updated_at TEXT NOT NULL
                DEFAULT (datetime('now')),

            UNIQUE (
                source_type,
                source_id
            )
        );


        CREATE TABLE IF NOT EXISTS
            finance_ledger_entries
        (
            id INTEGER PRIMARY KEY AUTOINCREMENT,

            ledger_account_id INTEGER NOT NULL,

            finance_transaction_id INTEGER,

            entry_date TEXT NOT NULL
                DEFAULT (datetime('now')),

            entry_type TEXT NOT NULL,

            debit REAL NOT NULL
                DEFAULT 0,

            credit REAL NOT NULL
                DEFAULT 0,

            balance_after REAL NOT NULL
                DEFAULT 0,

            description TEXT,

            reference TEXT,

            created_at TEXT NOT NULL
                DEFAULT (datetime('now')),

            FOREIGN KEY (
                ledger_account_id
            )
            REFERENCES finance_ledger_accounts(id)
            ON DELETE RESTRICT
        );


        CREATE INDEX IF NOT EXISTS
            idx_finance_ledger_source
        ON finance_ledger_accounts(
            source_type,
            source_id
        );


        CREATE INDEX IF NOT EXISTS
            idx_finance_ledger_active
        ON finance_ledger_accounts(
            is_active,
            source_type
        );


        CREATE INDEX IF NOT EXISTS
            idx_finance_ledger_entries_account
        ON finance_ledger_entries(
            ledger_account_id,
            id
        );


        CREATE INDEX IF NOT EXISTS
            idx_finance_ledger_entries_date
        ON finance_ledger_entries(
            entry_date,
            id
        );
    `);
}


function configureSource(
    tableName:
        "bank_accounts"
        | "mobile_banking_accounts",

    sourceType:
        "bank"
        | "mobile"
): void {

    if (
        !tableExists(
            tableName
        )
    ) {

        console.warn(
            `FINANCE LEDGER: ${tableName} not found.`
        );

        return;
    }

    const available =
        columns(
            tableName
        );

    const idColumn =
        firstColumn(
            available,
            [
                "id",
                "account_id",
                "bank_account_id",
                "mobile_account_id",
            ]
        );

    if (!idColumn) {

        throw new Error(
            `Finance ledger cannot detect ID column for ${tableName}.`
        );
    }


    const nameColumn =
        firstColumn(
            available,
            sourceType === "bank"
                ? [
                    "account_name",
                    "name",
                    "title",
                    "bank_name",
                ]
                : [
                    "account_name",
                    "owner_name",
                    "name",
                    "title",
                    "provider",
                ]
        );


    const numberColumn =
        firstColumn(
            available,
            sourceType === "bank"
                ? [
                    "account_number",
                    "bank_account_number",
                    "number",
                ]
                : [
                    "account_number",
                    "mobile_number",
                    "wallet_number",
                    "number",
                ]
        );


    const providerColumn =
        firstColumn(
            available,
            sourceType === "bank"
                ? [
                    "bank_name",
                    "bank",
                ]
                : [
                    "provider",
                    "provider_name",
                    "service_name",
                    "mobile_banking_name",
                ]
        );


    const openingColumn =
        firstColumn(
            available,
            [
                "opening_balance",
                "initial_balance",
                "balance",
                "current_balance",
            ]
        );


    const currentBalanceColumn =
        firstColumn(
            available,
            [
                "balance",
                "current_balance",
                "opening_balance",
                "initial_balance",
            ]
        );


    const activeColumn =
        firstColumn(
            available,
            [
                "is_active",
                "active",
                "status",
            ]
        );


    const table =
        identifier(
            tableName
        );


    const id =
        `CAST(NEW.${identifier(idColumn)} AS INTEGER)`;


    const accountName =
        nameColumn
            ? newText(
                nameColumn
            )
            : providerColumn
                ? newText(
                    providerColumn
                )
                : `'${sourceType === "bank" ? "Bank Account" : "Mobile Banking"}'`;


    const provider =
        newText(
            providerColumn
        );


    const accountNumber =
        newText(
            numberColumn
        );


    const openingBalance =
        newNumber(
            openingColumn
        );


    const currentBalance =
        newNumber(
            currentBalanceColumn
        );


    const active =
        activeExpression(
            activeColumn,
            "NEW"
        );


    const insertTrigger =
        `trg_finance_ledger_${sourceType}_insert`;


    const updateTrigger =
        `trg_finance_ledger_${sourceType}_update`;


    const deleteTrigger =
        `trg_finance_ledger_${sourceType}_delete`;


    const db =
        getDb();


    db.exec(`
        DROP TRIGGER IF EXISTS
            ${identifier(insertTrigger)};

        DROP TRIGGER IF EXISTS
            ${identifier(updateTrigger)};

        DROP TRIGGER IF EXISTS
            ${identifier(deleteTrigger)};


        CREATE TRIGGER
            ${identifier(insertTrigger)}
        AFTER INSERT ON ${table}

        BEGIN

            INSERT INTO finance_ledger_accounts
            (
                source_type,
                source_id,
                account_name,
                account_number,
                provider_name,
                opening_balance,
                current_balance,
                is_active
            )
            VALUES
            (
                '${sourceType}',
                ${id},
                ${accountName},
                NULLIF(${accountNumber}, ''),
                NULLIF(${provider}, ''),
                ${openingBalance},
                ${currentBalance},
                ${active}
            )

            ON CONFLICT(
                source_type,
                source_id
            )

            DO UPDATE SET

                account_name =
                    excluded.account_name,

                account_number =
                    excluded.account_number,

                provider_name =
                    excluded.provider_name,

                current_balance =
                    excluded.current_balance,

                is_active =
                    excluded.is_active,

                updated_at =
                    datetime('now');


            INSERT INTO finance_ledger_entries
            (
                ledger_account_id,
                entry_type,
                debit,
                credit,
                balance_after,
                description
            )

            SELECT
                ledger.id,

                'opening_balance',

                CASE
                    WHEN ${openingBalance} >= 0
                    THEN ABS(${openingBalance})
                    ELSE 0
                END,

                CASE
                    WHEN ${openingBalance} < 0
                    THEN ABS(${openingBalance})
                    ELSE 0
                END,

                ${openingBalance},

                'Opening Balance'

            FROM finance_ledger_accounts ledger

            WHERE ledger.source_type =
                    '${sourceType}'

              AND ledger.source_id =
                    ${id}

              AND ABS(
                    ${openingBalance}
                  ) > 0.0000001

              AND NOT EXISTS
              (
                  SELECT 1

                  FROM finance_ledger_entries entry

                  WHERE entry.ledger_account_id =
                            ledger.id

                    AND entry.entry_type =
                            'opening_balance'
              );

        END;


        CREATE TRIGGER
            ${identifier(updateTrigger)}
        AFTER UPDATE ON ${table}

        BEGIN

            UPDATE finance_ledger_accounts

            SET
                account_name =
                    ${accountName},

                account_number =
                    NULLIF(
                        ${accountNumber},
                        ''
                    ),

                provider_name =
                    NULLIF(
                        ${provider},
                        ''
                    ),

                current_balance =
                    ${currentBalance},

                is_active =
                    ${active},

                updated_at =
                    datetime('now')

            WHERE source_type =
                    '${sourceType}'

              AND source_id =
                    ${id};

        END;


        CREATE TRIGGER
            ${identifier(deleteTrigger)}
        AFTER DELETE ON ${table}

        BEGIN

            UPDATE finance_ledger_accounts

            SET
                is_active = 0,

                updated_at =
                    datetime('now')

            WHERE source_type =
                    '${sourceType}'

              AND source_id =
                    CAST(
                        OLD.${identifier(idColumn)}
                        AS INTEGER
                    );

        END;
    `);


    /* ========================================================
       BACKFILL EXISTING ACCOUNTS
    ======================================================== */

    const sourceId =
        `CAST(${identifier(idColumn)} AS INTEGER)`;


    const sourceAccountName =
        nameColumn
            ? selectText(
                nameColumn
            )
            : providerColumn
                ? selectText(
                    providerColumn
                )
                : `'${sourceType === "bank" ? "Bank Account" : "Mobile Banking"}'`;


    const sourceNumber =
        selectText(
            numberColumn
        );


    const sourceProvider =
        selectText(
            providerColumn
        );


    const sourceOpening =
        selectNumber(
            openingColumn
        );


    const sourceBalance =
        selectNumber(
            currentBalanceColumn
        );


    const sourceActive =
        activeExpression(
            activeColumn,
            null
        );


    db.exec(`
        INSERT INTO finance_ledger_accounts
        (
            source_type,
            source_id,
            account_name,
            account_number,
            provider_name,
            opening_balance,
            current_balance,
            is_active
        )

        SELECT
            '${sourceType}',

            ${sourceId},

            ${sourceAccountName},

            NULLIF(
                ${sourceNumber},
                ''
            ),

            NULLIF(
                ${sourceProvider},
                ''
            ),

            ${sourceOpening},

            ${sourceBalance},

            ${sourceActive}

        FROM ${table}

        WHERE 1 = 1

        ON CONFLICT(
            source_type,
            source_id
        )

        DO UPDATE SET

            account_name =
                excluded.account_name,

            account_number =
                excluded.account_number,

            provider_name =
                excluded.provider_name,

            current_balance =
                excluded.current_balance,

            is_active =
                excluded.is_active,

            updated_at =
                datetime('now');
    `);


    db.exec(`
        INSERT INTO finance_ledger_entries
        (
            ledger_account_id,
            entry_type,
            debit,
            credit,
            balance_after,
            description
        )

        SELECT
            ledger.id,

            'opening_balance',

            CASE
                WHEN ledger.opening_balance >= 0
                THEN ABS(
                    ledger.opening_balance
                )
                ELSE 0
            END,

            CASE
                WHEN ledger.opening_balance < 0
                THEN ABS(
                    ledger.opening_balance
                )
                ELSE 0
            END,

            ledger.opening_balance,

            'Opening / Migration Balance'

        FROM finance_ledger_accounts ledger

        WHERE ledger.source_type =
                '${sourceType}'

          AND ABS(
                ledger.opening_balance
              ) > 0.0000001

          AND NOT EXISTS
          (
              SELECT 1

              FROM finance_ledger_entries entry

              WHERE entry.ledger_account_id =
                        ledger.id

                AND entry.entry_type =
                        'opening_balance'
          );
    `);


    console.log(
        `FINANCE LEDGER: ${tableName} integrated.`
    );
}


export function ensureFinanceLedgerSchema():
    void {

    ensureLedgerTables();

    configureSource(
        "bank_accounts",
        "bank"
    );

    configureSource(
        "mobile_banking_accounts",
        "mobile"
    );
}


export function listFinanceLedgerAccounts():
    FinanceLedgerAccount[] {

    ensureFinanceLedgerSchema();

    return getDb()
        .prepare(`
            SELECT
                ledger.*,

                (
                    SELECT COUNT(*)

                    FROM finance_ledger_entries entry

                    WHERE entry.ledger_account_id =
                            ledger.id
                )
                AS entry_count

            FROM finance_ledger_accounts ledger

            ORDER BY
                ledger.is_active DESC,
                ledger.source_type,
                ledger.account_name COLLATE NOCASE,
                ledger.id
        `)
        .all() as
            FinanceLedgerAccount[];
}


export function listFinanceLedgerEntries(
    ledgerAccountId:
        number,

    limit:
        number = 250
) {

    ensureFinanceLedgerSchema();

    const safeId =
        Math.floor(
            Number(
                ledgerAccountId
            )
        );

    if (
        !Number.isFinite(
            safeId
        )
        ||
        safeId <= 0
    ) {

        throw new Error(
            "A valid ledger account ID is required."
        );
    }


    const safeLimit =
        Math.max(
            1,
            Math.min(
                1000,
                Math.floor(
                    Number(
                        limit
                    )
                    ||
                    250
                )
            )
        );


    return getDb()
        .prepare(`
            SELECT
                entry.*,

                ledger.source_type,

                ledger.source_id,

                ledger.account_name,

                ledger.account_number,

                ledger.provider_name

            FROM finance_ledger_entries entry

            INNER JOIN finance_ledger_accounts ledger
                ON ledger.id =
                    entry.ledger_account_id

            WHERE entry.ledger_account_id = ?

            ORDER BY
                entry.entry_date DESC,
                entry.id DESC

            LIMIT ?
        `)
        .all(
            safeId,
            safeLimit
        );
}


export function getFinanceLedgerSummary() {

    ensureFinanceLedgerSchema();

    const db =
        getDb();


    const accounts =
        db.prepare(`
            SELECT
                COUNT(*) AS total_accounts,

                SUM(
                    CASE
                        WHEN is_active = 1
                        THEN 1
                        ELSE 0
                    END
                )
                AS active_accounts,

                SUM(
                    CASE
                        WHEN source_type = 'bank'
                         AND is_active = 1
                        THEN 1
                        ELSE 0
                    END
                )
                AS bank_accounts,

                SUM(
                    CASE
                        WHEN source_type = 'mobile'
                         AND is_active = 1
                        THEN 1
                        ELSE 0
                    END
                )
                AS mobile_accounts,

                SUM(
                    CASE
                        WHEN is_active = 1
                        THEN current_balance
                        ELSE 0
                    END
                )
                AS total_balance

            FROM finance_ledger_accounts
        `)
        .get() as any;


    const entries =
        db.prepare(`
            SELECT
                COUNT(*) AS total_entries

            FROM finance_ledger_entries
        `)
        .get() as any;


    return {

        totalAccounts:
            Number(
                accounts?.total_accounts
                ||
                0
            ),

        activeAccounts:
            Number(
                accounts?.active_accounts
                ||
                0
            ),

        bankAccounts:
            Number(
                accounts?.bank_accounts
                ||
                0
            ),

        mobileAccounts:
            Number(
                accounts?.mobile_accounts
                ||
                0
            ),

        totalBalance:
            Number(
                accounts?.total_balance
                ||
                0
            ),

        totalEntries:
            Number(
                entries?.total_entries
                ||
                0
            ),
    };
}