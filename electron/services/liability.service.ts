import { AccountingCoreService } from "./accounting-core.service";
import {
    getDb,
} from "../db/database";

import FinanceService
    from "./finance.service";

import ExpenseService
    from "./expense.service";


export class LiabilityService {


    static ensureSchema() {

        const db =
            getDb();


        db.exec(`
            CREATE TABLE IF NOT EXISTS liabilities
            (
                id INTEGER PRIMARY KEY AUTOINCREMENT,

                liability_number TEXT UNIQUE,

                title TEXT NOT NULL,

                liability_type TEXT NOT NULL,

                creditor_name TEXT,
                creditor_company TEXT,
                creditor_mobile TEXT,
                creditor_address TEXT,

                reference_number TEXT,

                start_date TEXT NOT NULL,

                due_date TEXT,

                interest_rate REAL NOT NULL DEFAULT 0,

                opening_amount REAL NOT NULL DEFAULT 0,

                status TEXT NOT NULL DEFAULT 'Active',

                is_active INTEGER NOT NULL DEFAULT 1,

                notes TEXT,

                created_by INTEGER,
                updated_by INTEGER,

                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );


            CREATE TABLE IF NOT EXISTS liability_transactions
            (
                id INTEGER PRIMARY KEY AUTOINCREMENT,

                transaction_number TEXT UNIQUE,

                liability_id INTEGER NOT NULL,

                transaction_date TEXT NOT NULL,

                transaction_type TEXT NOT NULL,

                amount REAL NOT NULL,

                principal_amount REAL NOT NULL DEFAULT 0,

                interest_amount REAL NOT NULL DEFAULT 0,

                finance_account_type TEXT,

                finance_account_id INTEGER,

                reference TEXT,

                notes TEXT,

                finance_transaction_id INTEGER,

                expense_id INTEGER,

                created_by INTEGER,

                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

                FOREIGN KEY(
                    liability_id
                )
                REFERENCES liabilities(
                    id
                )
            );


            CREATE UNIQUE INDEX IF NOT EXISTS
                idx_liabilities_number
            ON liabilities(
                liability_number
            );


            CREATE INDEX IF NOT EXISTS
                idx_liabilities_status
            ON liabilities(
                status
            );


            CREATE INDEX IF NOT EXISTS
                idx_liabilities_creditor
            ON liabilities(
                creditor_name
            );


            CREATE INDEX IF NOT EXISTS
                idx_liability_transactions_liability
            ON liability_transactions(
                liability_id,
                transaction_date,
                id
            );


            CREATE UNIQUE INDEX IF NOT EXISTS
                idx_liability_transactions_number
            ON liability_transactions(
                transaction_number
            );
        `);


        const interestCategory =
            db.prepare(`
                SELECT
                    id

                FROM expense_categories

                WHERE LOWER(
                    TRIM(name)
                ) = 'interest expense'

                LIMIT 1
            `).get() as any;


        if (
            !interestCategory
        ) {

            db.prepare(`
                INSERT INTO expense_categories
                (
                    name
                )
                VALUES
                (
                    ?
                )
            `).run(
                "Interest Expense"
            );
        }
    }


    private static clean(
        value:
            any
    ):
        string {

        return String(
            value
            ??
            ""
        ).trim();
    }


    private static money(
        value:
            any
    ):
        number {

        const amount =
            Number(
                value
                ??
                0
            );


        if (
            !Number.isFinite(
                amount
            )
        ) {

            return 0;
        }


        return Number(
            amount.toFixed(
                2
            )
        );
    }


    private static validDate(
        value:
            any,
        fieldName:
            string
    ):
        string {

        const date =
            this.clean(
                value
            );


        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(
                date
            )
        ) {

            throw new Error(
                `${fieldName} must be YYYY-MM-DD.`
            );
        }


        return date;
    }


    private static financeType(
        value:
            any,
        required:
            boolean = false
    ):
        "Cash" |
        "Bank" |
        "Mobile Banking" |
        null {

        const valueText =
            this.clean(
                value
            );


        if (
            !valueText
        ) {

            if (
                required
            ) {

                throw new Error(
                    "A Finance Account is required."
                );
            }


            return null;
        }


        if (
            valueText ===
            "Cash"
            ||
            valueText ===
            "Bank"
            ||
            valueText ===
            "Mobile Banking"
        ) {

            return valueText;
        }


        throw new Error(
            "Finance Account Type must be Cash, Bank or Mobile Banking."
        );
    }


    private static financeAccountId(
        type:
            "Cash" |
            "Bank" |
            "Mobile Banking" |
            null,
        value:
            any
    ):
        number |
        null {

        if (
            !type
            ||
            type ===
            "Cash"
        ) {

            return null;
        }


        const id =
            Number(
                value
            );


        if (
            !Number.isInteger(
                id
            )
            ||
            id <= 0
        ) {

            throw new Error(
                "A valid Bank or Mobile Banking Account is required."
            );
        }


        return id;
    }


    private static liabilityRow(
        id:
            number
    ) {

        return getDb()
            .prepare(`
                SELECT *

                FROM liabilities

                WHERE id = ?

                LIMIT 1
            `)
            .get(
                id
            ) as any;
    }


    private static outstandingValue(
        liabilityId:
            number
    ):
        number {

        const row =
            getDb()
                .prepare(`
                    SELECT
                        COALESCE(
                            SUM(
                                CASE

                                    WHEN transaction_type IN
                                    (
                                        'Opening',
                                        'New Liability',
                                        'Additional Liability'
                                    )
                                    THEN principal_amount

                                    WHEN transaction_type = 'Repayment'
                                    THEN -principal_amount

                                    ELSE 0

                                END
                            ),
                            0
                        ) AS outstanding

                    FROM liability_transactions

                    WHERE liability_id = ?
                `)
                .get(
                    liabilityId
                ) as any;


        return this.money(
            row?.outstanding
            ??
            0
        );
    }


    private static insertTransaction(
        input:
            any
    ) {

        const db =
            getDb();


        const result =
            db.prepare(`
                INSERT INTO liability_transactions
                (
                    transaction_number,

                    liability_id,

                    transaction_date,

                    transaction_type,

                    amount,

                    principal_amount,

                    interest_amount,

                    finance_account_type,
                    finance_account_id,

                    reference,

                    notes,

                    finance_transaction_id,

                    expense_id,

                    created_by
                )
                VALUES
                (
                    NULL,
                    ?,
                    ?,
                    ?,
                    ?,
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
            `).run(

                input.liability_id,

                input.transaction_date,

                input.transaction_type,

                input.amount,

                input.principal_amount
                ??
                0,

                input.interest_amount
                ??
                0,

                input.finance_account_type
                ??
                null,

                input.finance_account_id
                ??
                null,

                input.reference
                ??
                null,

                input.notes
                ??
                null,

                input.finance_transaction_id
                ??
                null,

                input.expense_id
                ??
                null,

                input.created_by
                ??
                null
            );


        const id =
            Number(
                result.lastInsertRowid
            );


        const number =
            `LT-${String(
                id
            ).padStart(
                6,
                "0"
            )}`;


        db.prepare(`
            UPDATE liability_transactions

            SET transaction_number = ?

            WHERE id = ?
        `).run(
            number,
            id
        );


        return db.prepare(`
            SELECT *

            FROM liability_transactions

            WHERE id = ?
        `).get(
            id
        );
    }


    /* ============================================================
       SPECTRA LIABILITY LEDGER REPORT V1

       READ ONLY
       - No master mutation
       - No finance movement
       - No transaction mutation
    ============================================================ */

    static ledger(
        input:
            any = {}
    ) {

        const db =
            getDb();


        const liabilityId =
            Number(
                input?.liability_id
                ??
                input?.id
                ??
                0
            );


        if (
            !Number.isInteger(
                liabilityId
            )
            ||
            liabilityId <=
            0
        ) {

            throw new Error(
                "A valid Liability is required."
            );
        }


        const liability =
            db.prepare(`
                SELECT
                    *

                FROM liabilities

                WHERE id = ?
            `)
            .get(
                liabilityId
            ) as any;


        if (
            !liability
        ) {

            throw new Error(
                "Liability not found."
            );
        }


        const rawFrom =
            this.clean(
                input?.from_date
            );


        const rawTo =
            this.clean(
                input?.to_date
            );


        const fromDate =
            rawFrom
                ? this.validDate(
                    rawFrom,
                    "From Date"
                )
                : null;


        const toDate =
            rawTo
                ? this.validDate(
                    rawTo,
                    "To Date"
                )
                : null;


        if (
            fromDate
            &&
            toDate
            &&
            fromDate >
            toDate
        ) {

            throw new Error(
                "From Date cannot be after To Date."
            );
        }


        let openingOutstanding =
            0;


        if (
            fromDate
        ) {

            const openingRow =
                db.prepare(`
                    SELECT

                        COALESCE(
                            SUM(
                                CASE

                                    WHEN LOWER(
                                        COALESCE(
                                            transaction_type,
                                            ''
                                        )
                                    ) = 'repayment'

                                    THEN
                                        -COALESCE(
                                            principal_amount,
                                            0
                                        )

                                    ELSE
                                        COALESCE(
                                            principal_amount,
                                            0
                                        )

                                END
                            ),
                            0
                        ) AS value

                    FROM liability_transactions

                    WHERE liability_id = ?

                    AND transaction_date < ?
                `)
                .get(
                    liabilityId,
                    fromDate
                ) as any;


            openingOutstanding =
                this.money(
                    openingRow?.value
                    ??
                    0
                );
        }


        const where:
            string[] =
            [
                "liability_id = ?",
            ];


        const params:
            any[] =
            [
                liabilityId,
            ];


        if (
            fromDate
        ) {

            where.push(
                "transaction_date >= ?"
            );

            params.push(
                fromDate
            );
        }


        if (
            toDate
        ) {

            where.push(
                "transaction_date <= ?"
            );

            params.push(
                toDate
            );
        }


        const sourceRows =
            db.prepare(`
                SELECT
                    id,
                    transaction_number,
                    liability_id,
                    transaction_date,
                    transaction_type,
                    amount,
                    principal_amount,
                    interest_amount,
                    finance_account_type,
                    finance_account_id,
                    reference,
                    notes,
                    finance_transaction_id,
                    expense_id,
                    created_by,
                    created_at

                FROM liability_transactions

                WHERE ${where.join(
                    " AND "
                )}

                ORDER BY
                    transaction_date ASC,
                    id ASC
            `)
            .all(
                ...params
            ) as any[];


        let runningOutstanding =
            openingOutstanding;


        let totalAdded =
            0;


        let principalPaid =
            0;


        let interestPaid =
            0;


        let periodAmount =
            0;


        const rows =
            sourceRows.map(
                row => {

                    const principal =
                        this.money(
                            row?.principal_amount
                            ??
                            0
                        );


                    const interest =
                        this.money(
                            row?.interest_amount
                            ??
                            0
                        );


                    const amount =
                        this.money(
                            row?.amount
                            ??
                            0
                        );


                    const isRepayment =
                        String(
                            row?.transaction_type
                            ??
                            ""
                        )
                        .trim()
                        .toLowerCase()
                        ===
                        "repayment";


                    const outstandingChange =
                        isRepayment
                            ? this.money(
                                -principal
                            )
                            : principal;


                    runningOutstanding =
                        this.money(
                            runningOutstanding
                            +
                            outstandingChange
                        );


                    if (
                        isRepayment
                    ) {

                        principalPaid =
                            this.money(
                                principalPaid
                                +
                                principal
                            );
                    }
                    else {

                        totalAdded =
                            this.money(
                                totalAdded
                                +
                                principal
                            );
                    }


                    interestPaid =
                        this.money(
                            interestPaid
                            +
                            interest
                        );


                    periodAmount =
                        this.money(
                            periodAmount
                            +
                            amount
                        );


                    return {

                        ...row,

                        principal_amount:
                            principal,

                        interest_amount:
                            interest,

                        amount,

                        outstanding_change:
                            outstandingChange,

                        running_outstanding:
                            runningOutstanding,
                    };
                }
            );


        const transactionTypes =
            Array.from(
                new Set(
                    rows
                        .map(
                            row =>
                                String(
                                    row.transaction_type
                                    ??
                                    ""
                                )
                                .trim()
                        )
                        .filter(
                            Boolean
                        )
                )
            );


        return {

            liability,

            period: {

                from_date:
                    fromDate,

                to_date:
                    toDate,
            },

            summary: {

                opening_outstanding:
                    this.money(
                        openingOutstanding
                    ),

                total_added:
                    this.money(
                        totalAdded
                    ),

                principal_paid:
                    this.money(
                        principalPaid
                    ),

                interest_paid:
                    this.money(
                        interestPaid
                    ),

                period_amount:
                    this.money(
                        periodAmount
                    ),

                closing_outstanding:
                    this.money(
                        runningOutstanding
                    ),

                transaction_count:
                    rows.length,
            },

            transaction_types:
                transactionTypes,

            rows,

            generated_at:
                new Date()
                    .toISOString(),
        };
    }

    static financeAccounts() {

        this.ensureSchema();

        return FinanceService
            .accounts();
    }


    static list(
        filters:
            any = {}
    ) {

        this.ensureSchema();


        const rows =
            getDb()
                .prepare(`
                    SELECT

                        l.*,

                        COALESCE(
                            SUM(
                                CASE

                                    WHEN lt.transaction_type IN
                                    (
                                        'Opening',
                                        'New Liability',
                                        'Additional Liability'
                                    )
                                    THEN lt.principal_amount

                                    ELSE 0

                                END
                            ),
                            0
                        ) AS total_added,

                        COALESCE(
                            SUM(
                                CASE

                                    WHEN lt.transaction_type = 'Repayment'
                                    THEN lt.principal_amount

                                    ELSE 0

                                END
                            ),
                            0
                        ) AS principal_paid,

                        COALESCE(
                            SUM(
                                CASE

                                    WHEN lt.transaction_type = 'Repayment'
                                    THEN lt.interest_amount

                                    ELSE 0

                                END
                            ),
                            0
                        ) AS interest_paid,

                        COALESCE(
                            SUM(
                                CASE

                                    WHEN lt.transaction_type IN
                                    (
                                        'Opening',
                                        'New Liability',
                                        'Additional Liability'
                                    )
                                    THEN lt.principal_amount

                                    WHEN lt.transaction_type = 'Repayment'
                                    THEN -lt.principal_amount

                                    ELSE 0

                                END
                            ),
                            0
                        ) AS outstanding,

                        COUNT(
                            lt.id
                        ) AS transaction_count

                    FROM liabilities l

                    LEFT JOIN liability_transactions lt
                        ON lt.liability_id = l.id

                    GROUP BY
                        l.id

                    ORDER BY
                        CASE
                            WHEN l.status = 'Active'
                            THEN 0
                            ELSE 1
                        END,

                        l.start_date DESC,
                        l.id DESC
                `)
                .all() as any[];


        const search =
            this.clean(
                filters?.search
            ).toLowerCase();


        const status =
            this.clean(
                filters?.status
            );


        const type =
            this.clean(
                filters?.liability_type
            );


        return rows.filter(
            (
                row
            ) => {

                if (
                    status
                    &&
                    status !==
                    "All"
                    &&
                    row.status !==
                    status
                ) {

                    return false;
                }


                if (
                    type
                    &&
                    type !==
                    "All"
                    &&
                    row.liability_type !==
                    type
                ) {

                    return false;
                }


                if (
                    search
                ) {

                    const text =
                        [
                            row.liability_number,
                            row.title,
                            row.liability_type,
                            row.creditor_name,
                            row.creditor_company,
                            row.creditor_mobile,
                            row.creditor_address,
                            row.reference_number,
                            row.notes,
                        ]
                            .map(
                                (
                                    value
                                ) =>
                                    this.clean(
                                        value
                                    )
                            )
                            .join(
                                " "
                            )
                            .toLowerCase();


                    if (
                        !text.includes(
                            search
                        )
                    ) {

                        return false;
                    }
                }


                return true;
            }
        )
            .map(
                (
                    row
                ) => ({

                    ...row,

                    opening_amount:
                        this.money(
                            row.opening_amount
                        ),

                    interest_rate:
                        this.money(
                            row.interest_rate
                        ),

                    total_added:
                        this.money(
                            row.total_added
                        ),

                    principal_paid:
                        this.money(
                            row.principal_paid
                        ),

                    interest_paid:
                        this.money(
                            row.interest_paid
                        ),

                    outstanding:
                        this.money(
                            row.outstanding
                        ),

                    transaction_count:
                        Number(
                            row.transaction_count
                            ??
                            0
                        ),
                })
            );
    }


    static summary() {

        const rows =
            this.list();


        return {

            total_liabilities:
                rows.length,

            active_liabilities:
                rows.filter(
                    (
                        row
                    ) =>
                        row.status ===
                        "Active"
                ).length,

            paid_liabilities:
                rows.filter(
                    (
                        row
                    ) =>
                        row.status ===
                        "Paid"
                ).length,

            total_added:
                this.money(
                    rows.reduce(
                        (
                            total,
                            row
                        ) =>
                            total
                            +
                            Number(
                                row.total_added
                                ??
                                0
                            ),
                        0
                    )
                ),

            principal_paid:
                this.money(
                    rows.reduce(
                        (
                            total,
                            row
                        ) =>
                            total
                            +
                            Number(
                                row.principal_paid
                                ??
                                0
                            ),
                        0
                    )
                ),

            interest_paid:
                this.money(
                    rows.reduce(
                        (
                            total,
                            row
                        ) =>
                            total
                            +
                            Number(
                                row.interest_paid
                                ??
                                0
                            ),
                        0
                    )
                ),

            outstanding:
                this.money(
                    rows.reduce(
                        (
                            total,
                            row
                        ) =>
                            total
                            +
                            Number(
                                row.outstanding
                                ??
                                0
                            ),
                        0
                    )
                ),
        };
    }


    static detail(
        id:
            number
    ) {

        this.ensureSchema();


        const liability =
            this.liabilityRow(
                id
            );


        if (
            !liability
        ) {

            throw new Error(
                "Liability was not found."
            );
        }


        const transactions =
            getDb()
                .prepare(`
                    SELECT *

                    FROM liability_transactions

                    WHERE liability_id = ?

                    ORDER BY
                        transaction_date,
                        created_at,
                        id
                `)
                .all(
                    id
                ) as any[];


        return {

            ...liability,

            opening_amount:
                this.money(
                    liability.opening_amount
                ),

            interest_rate:
                this.money(
                    liability.interest_rate
                ),

            outstanding:
                this.outstandingValue(
                    id
                ),

            transactions:
                transactions.map(
                    (
                        row
                    ) => ({

                        ...row,

                        amount:
                            this.money(
                                row.amount
                            ),

                        principal_amount:
                            this.money(
                                row.principal_amount
                            ),

                        interest_amount:
                            this.money(
                                row.interest_amount
                            ),
                    })
                ),
        };
    }


    static create(
        input:
            any,
        userId:
            number |
            null
    ) {

        this.ensureSchema();


        const title =
            this.clean(
                input?.title
            );


        if (
            !title
        ) {

            throw new Error(
                "Liability Title is required."
            );
        }


        const liabilityType =
            this.clean(
                input?.liability_type
            );


        if (
            !liabilityType
        ) {

            throw new Error(
                "Liability Type is required."
            );
        }


        const startDate =
            this.validDate(
                input?.start_date,
                "Start Date"
            );


        const dueDate =
            this.clean(
                input?.due_date
            );


        if (
            dueDate
        ) {

            this.validDate(
                dueDate,
                "Due Date"
            );
        }


        const amount =
            this.money(
                input?.amount
            );


        if (
            amount <=
            0
        ) {

            throw new Error(
                "Liability Amount must be greater than zero."
            );
        }


        const entryType =
            this.clean(
                input?.entry_type
            )
            ||
            "Opening";


        if (
            entryType !==
            "Opening"
            &&
            entryType !==
            "New Liability"
        ) {

            throw new Error(
                "Entry Type must be Opening or New Liability."
            );
        }


        /* SPECTRA_LIABILITY_FINANCE_REQUIRED_V6B3D2
         *
         * Opening Liability has no finance receipt.
         * New Liability must receive funds into a finance account.
         */

        let financeAccountType:
            "Cash" |
            "Bank" |
            "Mobile Banking" |
            null;


        if (
            entryType ===
            "Opening"
        ) {

            financeAccountType =
                null;
        }
        else {

            financeAccountType =
                this.financeType(
                    input?.finance_account_type,
                    true
                );
        }


        const financeAccountId =
            this.financeAccountId(
                financeAccountType,
                input?.finance_account_id
            );


        const db =
            getDb();


        const createTransaction =
            db.transaction(
                () => {

                    const result =
                        db.prepare(`
                            INSERT INTO liabilities
                            (
                                liability_number,

                                title,

                                liability_type,

                                creditor_name,

                                creditor_company,

                                reference_number,

                                start_date,

                                due_date,

                                interest_rate,

                                opening_amount,

                                status,

                                is_active,

                                notes,

                                created_by,

                                updated_by
                            )
                            VALUES
                            (
                                NULL,
                                ?,
                                ?,
                                ?,
                                ?,
                                ?,
                                ?,
                                ?,
                                ?,
                                ?,
                                'Active',
                                1,
                                ?,
                                ?,
                                ?
                            )
                        `).run(

                            title,

                            liabilityType,

                            this.clean(
                                input?.creditor_name
                            )
                            ||
                            null,

                            this.clean(
                                input?.creditor_company
                            )
                            ||
                            null,

                            this.clean(
                                input?.reference_number
                            )
                            ||
                            null,

                            startDate,

                            dueDate
                            ||
                            null,

                            this.money(
                                input?.interest_rate
                            ),

                            entryType ===
                            "Opening"
                                ? amount
                                : 0,

                            this.clean(
                                input?.notes
                            )
                            ||
                            null,

                            userId,

                            userId
                        );


                    const id =
                        Number(
                            result.lastInsertRowid
                        );


                    const liabilityNumber =
                        `LIA-${String(
                            id
                        ).padStart(
                            6,
                            "0"
                        )}`;


                    db.prepare(`
                        UPDATE liabilities

                        SET liability_number = ?

                        WHERE id = ?
                    `).run(
                        liabilityNumber,
                        id
                    );


                    let financeMovement:
                        any =
                        null;


                    if (
                        entryType ===
                        "New Liability"
                        &&
                        financeAccountType
                    ) {

                        financeMovement =
                            FinanceService
                                .recordLiabilityMovement({

                                    direction:
                                        "In",

                                    transaction_date:
                                        startDate,

                                    account_type:
                                        financeAccountType,

                                    account_id:
                                        financeAccountId,

                                    amount,

                                    liability_id:
                                        id,

                                    reference_number:
                                        liabilityNumber,

                                    transaction_type:
                                        "Liability Borrowing",

                                    note:
                                        `Liability received - ${title}`,

                                    created_by:
                                        userId,
                                });
                    }


                    this.insertTransaction({

                        liability_id:
                            id,

                        transaction_date:
                            startDate,

                        transaction_type:
                            entryType,

                        amount,

                        principal_amount:
                            amount,

                        interest_amount:
                            0,

                        finance_account_type:
                            financeAccountType,

                        finance_account_id:
                            financeAccountId,

                        reference:
                            this.clean(
                                input?.reference_number
                            )
                            ||
                            liabilityNumber,

                        notes:
                            this.clean(
                                input?.notes
                            )
                            ||
                            null,

                        finance_transaction_id:
                            financeMovement?.id
                            ??
                            null,

                        expense_id:
                            null,

                        created_by:
                            userId,
                    });


                    /* SPECTRA_OPENING_LIABILITY_WRITER_V6B3C */
                    if (
                        entryType ===
                        "Opening"
                    ) {

                        AccountingCoreService
                            .syncOpeningLiabilitySource(
                                id
                            );
                    }

                    return id;
                }
            );


        const id =
            createTransaction();


        /* SPECTRA LIABILITY CREDITOR CONTACT CREATE */

        getDb()
            .prepare(`
                UPDATE liabilities

                SET
                    creditor_mobile = ?,
                    creditor_address = ?

                WHERE id = ?
            `)
            .run(

                this.clean(
                    input?.creditor_mobile
                )
                ||
                null,

                this.clean(
                    input?.creditor_address
                )
                ||
                null,

                Number(
                    id
                )
            );


        return this.detail(
            Number(
                id
            )
        );
    }


    static addLiability(
        input:
            any,
        userId:
            number |
            null
    ) {

        this.ensureSchema();


        const liabilityId =
            Number(
                input?.liability_id
            );


        const liability =
            this.liabilityRow(
                liabilityId
            );


        if (
            !liability
        ) {

            throw new Error(
                "Liability was not found."
            );
        }


        if (
            liability.status ===
            "Closed"
        ) {

            throw new Error(
                "Closed Liability cannot receive new entries."
            );
        }


        const date =
            this.validDate(
                input?.transaction_date,
                "Transaction Date"
            );


        const amount =
            this.money(
                input?.amount
            );


        if (
            amount <=
            0
        ) {

            throw new Error(
                "Additional Liability Amount must be greater than zero."
            );
        }


        const financeAccountType =
            this.financeType(
                input?.finance_account_type,
                true
            );


        const financeAccountId =
            this.financeAccountId(
                financeAccountType,
                input?.finance_account_id
            );


        const db =
            getDb();


        const run =
            db.transaction(
                () => {

                    let movement:
                        any =
                        null;


                    if (
                        financeAccountType
                    ) {

                        movement =
                            FinanceService
                                .recordLiabilityMovement({

                                    direction:
                                        "In",

                                    transaction_date:
                                        date,

                                    account_type:
                                        financeAccountType,

                                    account_id:
                                        financeAccountId,

                                    amount,

                                    liability_id:
                                        liabilityId,

                                    reference_number:
                                        liability.liability_number,

                                    transaction_type:
                                        "Liability Borrowing",

                                    note:
                                        `Additional liability - ${liability.title}`,

                                    created_by:
                                        userId,
                                });
                    }


                    this.insertTransaction({

                        liability_id:
                            liabilityId,

                        transaction_date:
                            date,

                        transaction_type:
                            "Additional Liability",

                        amount,

                        principal_amount:
                            amount,

                        interest_amount:
                            0,

                        finance_account_type:
                            financeAccountType,

                        finance_account_id:
                            financeAccountId,

                        reference:
                            this.clean(
                                input?.reference
                            )
                            ||
                            liability.liability_number,

                        notes:
                            this.clean(
                                input?.notes
                            )
                            ||
                            null,

                        finance_transaction_id:
                            movement?.id
                            ??
                            null,

                        expense_id:
                            null,

                        created_by:
                            userId,
                    });


                    db.prepare(`
                        UPDATE liabilities

                        SET
                            status = 'Active',

                            updated_by = ?,

                            updated_at = CURRENT_TIMESTAMP

                        WHERE id = ?
                    `).run(
                        userId,
                        liabilityId
                    );
                }
            );


        run();


        return this.detail(
            liabilityId
        );
    }


    static repay(
        input:
            any,
        userId:
            number |
            null
    ) {

        this.ensureSchema();


        const liabilityId =
            Number(
                input?.liability_id
            );


        const liability =
            this.liabilityRow(
                liabilityId
            );


        if (
            !liability
        ) {

            throw new Error(
                "Liability was not found."
            );
        }


        if (
            liability.status ===
            "Closed"
        ) {

            throw new Error(
                "Closed Liability cannot be repaid."
            );
        }


        const date =
            this.validDate(
                input?.transaction_date,
                "Repayment Date"
            );


        const principal =
            this.money(
                input?.principal_amount
            );


        const interest =
            this.money(
                input?.interest_amount
            );


        if (
            principal <
            0
            ||
            interest <
            0
            ||
            (
                principal <=
                0
                &&
                interest <=
                0
            )
        ) {

            throw new Error(
                "Principal or Interest Amount must be greater than zero."
            );
        }


        const outstanding =
            this.outstandingValue(
                liabilityId
            );


        if (
            principal
            >
            outstanding
            +
            0.0001
        ) {

            throw new Error(
                "Principal Repayment cannot exceed Outstanding Liability."
            );
        }


        const accountType =
            this.financeType(
                input?.finance_account_type,
                true
            )!;


        const accountId =
            this.financeAccountId(
                accountType,
                input?.finance_account_id
            );


        const totalPayment =
            this.money(
                principal
                +
                interest
            );


        const available =
            FinanceService
                .balance(
                    accountType,
                    accountId
                );


        if (
            available
            +
            0.0001
            <
            totalPayment
        ) {

            throw new Error(
                "Insufficient Finance Account Balance for Liability Repayment."
            );
        }


        const db =
            getDb();


        const run =
            db.transaction(
                () => {

                    let principalMovement:
                        any =
                        null;


                    if (
                        principal >
                        0
                    ) {

                        principalMovement =
                            FinanceService
                                .recordLiabilityMovement({

                                    direction:
                                        "Out",

                                    transaction_date:
                                        date,

                                    account_type:
                                        accountType,

                                    account_id:
                                        accountId,

                                    amount:
                                        principal,

                                    liability_id:
                                        liabilityId,

                                    reference_number:
                                        liability.liability_number,

                                    transaction_type:
                                        "Liability Repayment",

                                    note:
                                        `Principal repayment - ${liability.title}`,

                                    created_by:
                                        userId,
                                });
                    }


                    let expenseId:
                        number |
                        null =
                        null;


                    if (
                        interest >
                        0
                    ) {

                        const category =
                            db.prepare(`
                                SELECT
                                    id

                                FROM expense_categories

                                WHERE LOWER(
                                    TRIM(name)
                                ) = 'interest expense'

                                LIMIT 1
                            `).get() as any;


                        if (
                            !category
                        ) {

                            throw new Error(
                                "Interest Expense category is unavailable."
                            );
                        }


                        const expenseResult:
                            any =
                            ExpenseService
                                .create({

                                    expense_category_id:
                                        Number(
                                            category.id
                                        ),

                                    expense_date:
                                        date,

                                    amount:
                                        interest,

                                    payee_name:
                                        this.clean(
                                            liability.creditor_name
                                        )
                                        ||
                                        this.clean(
                                            liability.creditor_company
                                        )
                                        ||
                                        this.clean(
                                            liability.title
                                        ),

                                    payment_method:
                                        accountType,

                                    bank_account_id:
                                        accountType ===
                                        "Bank"
                                            ? accountId
                                            : null,

                                    mobile_banking_account_id:
                                        accountType ===
                                        "Mobile Banking"
                                            ? accountId
                                            : null,

                                    reference:
                                        liability.liability_number,

                                    notes:
                                        `Interest payment - ${liability.title}`,

                                    is_recurring:
                                        0,

                                    created_by:
                                        userId,

                                    updated_by:
                                        userId,
                                });


                        expenseId =
                            Number(
                                expenseResult?.id
                                ??
                                expenseResult?.expense_id
                                ??
                                0
                            )
                            ||
                            null;
                    }


                    this.insertTransaction({

                        liability_id:
                            liabilityId,

                        transaction_date:
                            date,

                        transaction_type:
                            "Repayment",

                        amount:
                            totalPayment,

                        principal_amount:
                            principal,

                        interest_amount:
                            interest,

                        finance_account_type:
                            accountType,

                        finance_account_id:
                            accountId,

                        reference:
                            this.clean(
                                input?.reference
                            )
                            ||
                            liability.liability_number,

                        notes:
                            this.clean(
                                input?.notes
                            )
                            ||
                            null,

                        finance_transaction_id:
                            principalMovement?.id
                            ??
                            null,

                        expense_id:
                            expenseId,

                        created_by:
                            userId,
                    });


                    const remaining =
                        this.outstandingValue(
                            liabilityId
                        );


                    db.prepare(`
                        UPDATE liabilities

                        SET
                            status = ?,

                            updated_by = ?,

                            updated_at = CURRENT_TIMESTAMP

                        WHERE id = ?
                    `).run(

                        remaining <=
                        0.0001
                            ? "Paid"
                            : "Active",

                        userId,

                        liabilityId
                    );
                }
            );


        run();


        return this.detail(
            liabilityId
        );
    }


    static update(
        id:
            number,
        input:
            any,
        userId:
            number |
            null
    ) {

        this.ensureSchema();


        const liability =
            this.liabilityRow(
                id
            );


        if (
            !liability
        ) {

            throw new Error(
                "Liability was not found."
            );
        }


        const title =
            this.clean(
                input?.title
                ??
                liability.title
            );


        if (
            !title
        ) {

            throw new Error(
                "Liability Title is required."
            );
        }


        const dueDate =
            this.clean(
                input?.due_date
            );


        if (
            dueDate
        ) {

            this.validDate(
                dueDate,
                "Due Date"
            );
        }


        getDb()
            .prepare(`
                UPDATE liabilities

                SET
                    title = ?,

                    liability_type = ?,

                    creditor_name = ?,

                    creditor_company = ?,

                    reference_number = ?,

                    due_date = ?,

                    interest_rate = ?,

                    notes = ?,

                    updated_by = ?,

                    updated_at = CURRENT_TIMESTAMP

                WHERE id = ?
            `)
            .run(

                title,

                this.clean(
                    input?.liability_type
                    ??
                    liability.liability_type
                ),

                this.clean(
                    input?.creditor_name
                )
                ||
                null,

                this.clean(
                    input?.creditor_company
                )
                ||
                null,

                this.clean(
                    input?.reference_number
                )
                ||
                null,

                dueDate
                ||
                null,

                this.money(
                    input?.interest_rate
                ),

                this.clean(
                    input?.notes
                )
                ||
                null,

                userId,

                id
            );


        /* SPECTRA LIABILITY CREDITOR CONTACT UPDATE */

        getDb()
            .prepare(`
                UPDATE liabilities

                SET
                    creditor_mobile = ?,
                    creditor_address = ?,
                    updated_by = ?,
                    updated_at = CURRENT_TIMESTAMP

                WHERE id = ?
            `)
            .run(

                this.clean(
                    input?.creditor_mobile
                )
                ||
                null,

                this.clean(
                    input?.creditor_address
                )
                ||
                null,

                userId,

                id
            );


        return this.detail(
            id
        );
    }


    static close(
        id:
            number,
        userId:
            number |
            null
    ) {

        this.ensureSchema();


        const liability =
            this.liabilityRow(
                id
            );


        if (
            !liability
        ) {

            throw new Error(
                "Liability was not found."
            );
        }


        const outstanding =
            this.outstandingValue(
                id
            );


        if (
            Math.abs(
                outstanding
            )
            >
            0.0001
        ) {

            throw new Error(
                "Outstanding Liability must be zero before Closing."
            );
        }


        getDb()
            .prepare(`
                UPDATE liabilities

                SET
                    status = 'Closed',

                    is_active = 0,

                    updated_by = ?,

                    updated_at = CURRENT_TIMESTAMP

                WHERE id = ?
            `)
            .run(
                userId,
                id
            );


        return this.detail(
            id
        );
    }
}


export default LiabilityService;
