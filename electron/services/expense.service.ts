import { ReportStorageService } from "./report-storage.service";
import { AccountingCoreService } from "./accounting-core.service";
import {
    app,
} from "electron";

import * as fs from "fs";
import * as path from "path";

import {
    getDb,
} from "../db/database";


export interface ExpenseInput {

    expense_category_id:
        number;

    expense_date:
        string;

    amount:
        number;

    payee_name?:
        string | null;

    payee_company_name?:
        string | null;

    payee_mobile?:
        string | null;

    payee_address?:
        string | null;

    payment_method:
        string;

    bank_account_id?:
        number | null;

    mobile_banking_account_id?:
        number | null;

    reference?:
        string | null;

    cheque_bank_name?:
        string | null;

    cheque_number?:
        string | null;

    cheque_date?:
        string | null;

    notes?:
        string | null;

    is_recurring?:
        boolean | number;

    created_by?:
        number | null;

    updated_by?:
        number | null;
}


export class ExpenseService {

    private static readonly legacyCategories =
        new Set([
            "Electricity",
            "Machine Maintenance",
            "Rent",
            "Transport",
            "Office Expense",
            "Other",
        ]);


    private static clean(
        value:
            unknown
    ):
        string {

        return String(
            value ??
            ""
        ).trim();
    }


    private static nullable(
        value:
            unknown
    ):
        string | null {

        const text =
            this.clean(
                value
            );

        return (
            text ||
            null
        );
    }


    private static money(
        value:
            unknown
    ):
        number {

        const amount =
            Number(
                value
            );

        if (
            !Number.isFinite(
                amount
            )
            ||
            amount <= 0
        ) {

            throw new Error(
                "Expense amount must be greater than zero."
            );
        }

        return Number(
            amount.toFixed(
                2
            )
        );
    }


    private static formatNumber(
        id:
            number
    ):
        string {

        return (
            "EXP-"
            +
            String(
                id
            ).padStart(
                5,
                "0"
            )
        );
    }


    static ensureSchema():
        void {

        const db =
            getDb();


        db.exec(`
            CREATE TABLE IF NOT EXISTS expense_categories (
                id INTEGER PRIMARY KEY,
                name TEXT NOT NULL UNIQUE
            )
        `);


        db.exec(`
            CREATE TABLE IF NOT EXISTS expenses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                category TEXT NOT NULL,
                expense_category_id INTEGER,
                amount REAL NOT NULL CHECK(amount > 0),
                expense_date TEXT DEFAULT CURRENT_TIMESTAMP,
                notes TEXT,
                receipt_path TEXT,
                is_recurring INTEGER DEFAULT 0
            )
        `);


        const columns =
            db.prepare(
                "PRAGMA table_info(expenses)"
            ).all() as
                Array<{
                    name:
                        string;
                }>;


        const names =
            new Set(
                columns.map(
                    (
                        column
                    ) =>
                        column.name
                )
            );


        const addColumn =
            (
                name:
                    string,

                definition:
                    string
            ) => {

                if (
                    names.has(
                        name
                    )
                ) {

                    return;
                }

                db.exec(
                    `ALTER TABLE expenses ADD COLUMN ${definition}`
                );

                names.add(
                    name
                );
            };


        addColumn(
            "expense_number",
            "expense_number TEXT"
        );

        addColumn(
            "payee_name",
            "payee_name TEXT"
        );

        addColumn(
            "payee_company_name",
            "payee_company_name TEXT"
        );

        addColumn(
            "payee_mobile",
            "payee_mobile TEXT"
        );

        addColumn(
            "payee_address",
            "payee_address TEXT"
        );

        addColumn(
            "payment_method",
            "payment_method TEXT"
        );

        addColumn(
            "bank_account_id",
            "bank_account_id INTEGER"
        );

        addColumn(
            "mobile_banking_account_id",
            "mobile_banking_account_id INTEGER"
        );

        addColumn(
            "reference",
            "reference TEXT"
        );

        addColumn(
            "cheque_bank_name",
            "cheque_bank_name TEXT"
        );

        addColumn(
            "cheque_number",
            "cheque_number TEXT"
        );

        addColumn(
            "cheque_date",
            "cheque_date TEXT"
        );

        addColumn(
            "receipt_archive_path",
            "receipt_archive_path TEXT"
        );

        addColumn(
            "created_by",
            "created_by INTEGER"
        );

        addColumn(
            "updated_by",
            "updated_by INTEGER"
        );

        addColumn(
            "created_at",
            "created_at TEXT"
        );

        addColumn(
            "updated_at",
            "updated_at TEXT"
        );

        addColumn(
            "is_active",
            "is_active INTEGER NOT NULL DEFAULT 1"
        );

        addColumn(
            "deleted_by",
            "deleted_by INTEGER"
        );

        addColumn(
            "deleted_at",
            "deleted_at TEXT"
        );


        const defaultCategories = [
            "Electricity",
            "Machine Maintenance",
            "Rent",
            "Transport",
            "Office Expense",
            "Other",
        ];


        const insertCategory =
            db.prepare(`
                INSERT OR IGNORE INTO
                    expense_categories
                (
                    name
                )
                VALUES
                (
                    ?
                )
            `);


        for (
            const category
            of
            defaultCategories
        ) {

            insertCategory.run(
                category
            );
        }


        db.exec(`
            UPDATE expenses

            SET payment_method =
                COALESCE(
                    NULLIF(
                        TRIM(
                            payment_method
                        ),
                        ''
                    ),
                    'Cash'
                )
        `);


        db.exec(`
            UPDATE expenses

            SET created_at =
                COALESCE(
                    created_at,
                    expense_date,
                    CURRENT_TIMESTAMP
                )
        `);


        db.exec(`
            UPDATE expenses

            SET updated_at =
                COALESCE(
                    updated_at,
                    created_at,
                    expense_date,
                    CURRENT_TIMESTAMP
                )
        `);


        const missingNumbers =
            db.prepare(`
                SELECT
                    id

                FROM expenses

                WHERE expense_number IS NULL
                   OR TRIM(expense_number) = ''

                ORDER BY id
            `).all() as
                Array<{
                    id:
                        number;
                }>;


        const updateNumber =
            db.prepare(`
                UPDATE expenses

                SET expense_number = ?

                WHERE id = ?
            `);


        for (
            const row
            of
            missingNumbers
        ) {

            updateNumber.run(
                this.formatNumber(
                    Number(
                        row.id
                    )
                ),
                row.id
            );
        }


        db.exec(`
            CREATE UNIQUE INDEX IF NOT EXISTS
                idx_expenses_expense_number

            ON expenses(
                expense_number
            )

            WHERE expense_number IS NOT NULL
        `);


        db.exec(`
            CREATE INDEX IF NOT EXISTS
                idx_expenses_active_date

            ON expenses(
                is_active,
                expense_date
            )
        `);


        db.exec(`
            CREATE INDEX IF NOT EXISTS
                idx_expenses_payment_method

            ON expenses(
                payment_method
            )
        `);
    }


    static nextNumber():
        string {

        this.ensureSchema();

        const row =
            getDb()
                .prepare(`
                    SELECT
                        COALESCE(
                            MAX(id),
                            0
                        ) + 1 AS next_id

                    FROM expenses
                `)
                .get() as
                {
                    next_id:
                        number;
                };


        return this.formatNumber(
            Number(
                row.next_id
            )
        );
    }


    static categories() {

        this.ensureSchema();

        return getDb()
            .prepare(`
                SELECT
                    id,
                    name

                FROM expense_categories

                WHERE name <> 'Salary'

                ORDER BY
                    name COLLATE NOCASE
            `)
            .all();
    }


    static bankAccounts() {

        this.ensureSchema();

        return getDb()
            .prepare(`
                SELECT
                    id,
                    bank_name,
                    account_name,
                    account_number,
                    branch

                FROM bank_accounts

                WHERE COALESCE(
                    is_active,
                    1
                ) = 1

                ORDER BY
                    bank_name,
                    account_name
            `)
            .all();
    }


    static mobileAccounts() {

        this.ensureSchema();

        return getDb()
            .prepare(`
                SELECT
                    id,
                    provider,
                    account_name,
                    account_number

                FROM mobile_banking_accounts

                WHERE COALESCE(
                    is_active,
                    1
                ) = 1

                ORDER BY
                    provider,
                    account_name
            `)
            .all();
    }


    private static category(
        id:
            number
    ) {

        const row =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        name

                    FROM expense_categories

                    WHERE id = ?

                    LIMIT 1
                `)
                .get(
                    id
                ) as
                {
                    id:
                        number;

                    name:
                        string;
                }
                |
                undefined;


        if (!row) {

            throw new Error(
                "Expense category was not found."
            );
        }


        return row;
    }


    private static validatePayment(
        data:
            ExpenseInput
    ):
        void {

        const method =
            this.clean(
                data.payment_method
            );


        const allowed =
            new Set([
                "Cash",
                "Bank",
                "Mobile Banking",
                "Cheque",
            ]);


        if (
            !allowed.has(
                method
            )
        ) {

            throw new Error(
                "Invalid payment method."
            );
        }


        if (
            method ===
            "Bank"
        ) {

            const id =
                Number(
                    data.bank_account_id
                );

            if (
                !Number.isInteger(
                    id
                )
                ||
                id <= 0
            ) {

                throw new Error(
                    "Bank Account is required."
                );
            }


            const exists =
                getDb()
                    .prepare(`
                        SELECT id

                        FROM bank_accounts

                        WHERE id = ?
                          AND COALESCE(
                                is_active,
                                1
                              ) = 1

                        LIMIT 1
                    `)
                    .get(
                        id
                    );


            if (!exists) {

                throw new Error(
                    "Selected Bank Account is unavailable."
                );
            }
        }


        if (
            method ===
            "Mobile Banking"
        ) {

            const id =
                Number(
                    data.mobile_banking_account_id
                );

            if (
                !Number.isInteger(
                    id
                )
                ||
                id <= 0
            ) {

                throw new Error(
                    "Mobile Banking Account is required."
                );
            }


            const exists =
                getDb()
                    .prepare(`
                        SELECT id

                        FROM mobile_banking_accounts

                        WHERE id = ?
                          AND COALESCE(
                                is_active,
                                1
                              ) = 1

                        LIMIT 1
                    `)
                    .get(
                        id
                    );


            if (!exists) {

                throw new Error(
                    "Selected Mobile Banking Account is unavailable."
                );
            }
        }


        if (
            method ===
            "Cheque"
        ) {

            if (
                !this.clean(
                    data.cheque_bank_name
                )
            ) {

                throw new Error(
                    "Cheque Bank Name is required."
                );
            }


            if (
                !this.clean(
                    data.cheque_number
                )
            ) {

                throw new Error(
                    "Cheque Number is required."
                );
            }


            if (
                !this.clean(
                    data.cheque_date
                )
            ) {

                throw new Error(
                    "Cheque Date is required."
                );
            }
        }
    }


    private static legacyCategory(
        categoryName:
            string
    ):
        string {

        return this
            .legacyCategories
            .has(
                categoryName
            )
                ? categoryName
                : "Other";
    }


    static create(
        data:
            ExpenseInput
    ) {

        this.ensureSchema();

        const categoryId =
            Number(
                data.expense_category_id
            );


        if (
            !Number.isInteger(
                categoryId
            )
            ||
            categoryId <= 0
        ) {

            throw new Error(
                "Expense Category is required."
            );
        }


        const category =
            this.category(
                categoryId
            );


        const expenseDate =
            this.clean(
                data.expense_date
            );


        if (
            !/^\d{4}-\d{2}-\d{2}$/
                .test(
                    expenseDate
                )
        ) {

            throw new Error(
                "A valid Expense Date is required."
            );
        }


        const amount =
            this.money(
                data.amount
            );


        this.validatePayment(
            data
        );


        const method =
            this.clean(
                data.payment_method
            );


        const db =
            getDb();


        const run =
            db.transaction(
                () => {

        const insert =
            db.prepare(`
                INSERT INTO expenses
                (
                    category,
                    expense_category_id,
                    amount,
                    expense_date,
                    notes,
                    receipt_path,
                    is_recurring,
                    payee_name,
                    payment_method,
                    bank_account_id,
                    mobile_banking_account_id,
                    reference,
                    cheque_bank_name,
                    cheque_number,
                    cheque_date,
                    receipt_archive_path,
                    created_by,
                    updated_by,
                    created_at,
                    updated_at,
                    is_active
                )

                VALUES
                (
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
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
                    NULL,
                    ?,
                    ?,
                    CURRENT_TIMESTAMP,
                    CURRENT_TIMESTAMP,
                    1
                )
            `);


        const result =
            insert.run(
                this.legacyCategory(
                    category.name
                ),
                category.id,
                amount,
                expenseDate,
                this.nullable(
                    data.notes
                ),
                data.is_recurring
                    ? 1
                    : 0,
                this.nullable(
                    data.payee_name
                ),
                method,
                method ===
                    "Bank"
                    ? Number(
                        data.bank_account_id
                    )
                    : null,
                method ===
                    "Mobile Banking"
                    ? Number(
                        data.mobile_banking_account_id
                    )
                    : null,
                this.nullable(
                    data.reference
                ),
                method ===
                    "Cheque"
                    ? this.nullable(
                        data.cheque_bank_name
                    )
                    : null,
                method ===
                    "Cheque"
                    ? this.nullable(
                        data.cheque_number
                    )
                    : null,
                method ===
                    "Cheque"
                    ? this.nullable(
                        data.cheque_date
                    )
                    : null,
                data.created_by
                    ? Number(
                        data.created_by
                    )
                    : null,
                data.created_by
                    ? Number(
                        data.created_by
                    )
                    : null
            );


        const id =
            Number(
                result.lastInsertRowid
            );


        db.prepare(`
            UPDATE expenses

            SET
                payee_company_name = ?,
                payee_mobile = ?,
                payee_address = ?

            WHERE id = ?
        `).run(
            this.nullable(
                data.payee_company_name
            ),
            this.nullable(
                data.payee_mobile
            ),
            this.nullable(
                data.payee_address
            ),
            id
        );


        db.prepare(`
            UPDATE expenses

            SET expense_number = ?

            WHERE id = ?
        `).run(
            this.formatNumber(
                id
            ),
            id
        );


        /* SPECTRA_EXPENSE_WRITERS_ATOMIC_V6B2B */

        AccountingCoreService
            .syncExpenseSource(
                id
            );


        return this.getById(
            id
        );
                }
            );


        return run();
    }


    static update(
        id:
            number,

        data:
            ExpenseInput
    ) {

        this.ensureSchema();


        const existing =
            this.getById(
                id
            );


        if (!existing) {

            throw new Error(
                "Expense was not found."
            );
        }


        const categoryId =
            Number(
                data.expense_category_id
            );


        const category =
            this.category(
                categoryId
            );


        const amount =
            this.money(
                data.amount
            );


        this.validatePayment(
            data
        );


        const method =
            this.clean(
                data.payment_method
            );


        const expenseDate =
            this.clean(
                data.expense_date
            );


        if (
            !/^\d{4}-\d{2}-\d{2}$/
                .test(
                    expenseDate
                )
        ) {

            throw new Error(
                "A valid Expense Date is required."
            );
        }


        const db =
            getDb();


        const run =
            db.transaction(
                () => {

        db
            .prepare(`
                UPDATE expenses

                SET
                    category = ?,
                    expense_category_id = ?,
                    amount = ?,
                    expense_date = ?,
                    notes = ?,
                    is_recurring = ?,
                    payee_name = ?,
                    payment_method = ?,
                    bank_account_id = ?,
                    mobile_banking_account_id = ?,
                    reference = ?,
                    cheque_bank_name = ?,
                    cheque_number = ?,
                    cheque_date = ?,
                    updated_by = ?,
                    updated_at = CURRENT_TIMESTAMP

                WHERE id = ?
                  AND COALESCE(
                        is_active,
                        1
                      ) = 1
            `)
            .run(
                this.legacyCategory(
                    category.name
                ),
                category.id,
                amount,
                expenseDate,
                this.nullable(
                    data.notes
                ),
                data.is_recurring
                    ? 1
                    : 0,
                this.nullable(
                    data.payee_name
                ),
                method,
                method ===
                    "Bank"
                    ? Number(
                        data.bank_account_id
                    )
                    : null,
                method ===
                    "Mobile Banking"
                    ? Number(
                        data.mobile_banking_account_id
                    )
                    : null,
                this.nullable(
                    data.reference
                ),
                method ===
                    "Cheque"
                    ? this.nullable(
                        data.cheque_bank_name
                    )
                    : null,
                method ===
                    "Cheque"
                    ? this.nullable(
                        data.cheque_number
                    )
                    : null,
                method ===
                    "Cheque"
                    ? this.nullable(
                        data.cheque_date
                    )
                    : null,
                data.updated_by
                    ? Number(
                        data.updated_by
                    )
                    : null,
                id
            );


        db
            .prepare(`
                UPDATE expenses

                SET
                    payee_company_name = ?,
                    payee_mobile = ?,
                    payee_address = ?,
                    updated_at = CURRENT_TIMESTAMP

                WHERE id = ?
                  AND COALESCE(
                        is_active,
                        1
                      ) = 1
            `)
            .run(
                this.nullable(
                    data.payee_company_name
                ),
                this.nullable(
                    data.payee_mobile
                ),
                this.nullable(
                    data.payee_address
                ),
                id
            );


        AccountingCoreService
            .syncExpenseSource(
                id
            );


        return this.getById(
            id
        );
                }
            );


        return run();
    }


    static remove(
        id:
            number,

        userId?:
            number | null
    ):
        boolean {

        this.ensureSchema();


        const db =
            getDb();


        const run =
            db.transaction(
                () => {

        const result =
            db
                .prepare(`
                    UPDATE expenses

                    SET
                        is_active = 0,
                        deleted_by = ?,
                        deleted_at = CURRENT_TIMESTAMP,
                        updated_by = ?,
                        updated_at = CURRENT_TIMESTAMP

                    WHERE id = ?
                      AND COALESCE(
                            is_active,
                            1
                          ) = 1
                `)
                .run(
                    userId
                        ? Number(
                            userId
                        )
                        : null,
                    userId
                        ? Number(
                            userId
                        )
                        : null,
                    id
                );


        if (
            result.changes >
            0
        ) {

            AccountingCoreService
                .syncExpenseSource(
                    id
                );
        }


        return (
            result.changes >
            0
        );
                }
            );


        return run();
    }


    static getById(
        id:
            number
    ) {

        this.ensureSchema();


        return getDb()
            .prepare(`
                SELECT
                    e.id,
                    e.expense_number,
                    e.category,
                    e.expense_category_id,
                    c.name AS category_name,
                    e.amount,
                    e.expense_date,
                    e.payee_name,
                    e.payee_company_name,
                    e.payee_mobile,
                    e.payee_address,
                    e.payment_method,
                    e.bank_account_id,
                    e.mobile_banking_account_id,
                    e.reference,
                    e.cheque_bank_name,
                    e.cheque_number,
                    e.cheque_date,
                    e.notes,
                    e.receipt_path,
                    e.receipt_archive_path,
                    e.is_recurring,
                    e.created_by,
                    e.updated_by,
                    e.created_at,
                    e.updated_at,

                    CASE
                        WHEN e.payment_method = 'Bank'
                        THEN
                            TRIM(
                                COALESCE(
                                    ba.bank_name,
                                    ''
                                )
                                ||
                                CASE
                                    WHEN ba.account_number IS NOT NULL
                                    THEN ' - ' || ba.account_number
                                    ELSE ''
                                END
                            )

                        WHEN e.payment_method = 'Mobile Banking'
                        THEN
                            TRIM(
                                COALESCE(
                                    mba.provider,
                                    ''
                                )
                                ||
                                CASE
                                    WHEN mba.account_number IS NOT NULL
                                    THEN ' - ' || mba.account_number
                                    ELSE ''
                                END
                            )

                        WHEN e.payment_method = 'Cheque'
                        THEN
                            COALESCE(
                                e.cheque_bank_name,
                                'Cheque'
                            )

                        ELSE
                            'Cash'
                    END AS payment_source_label

                FROM expenses e

                LEFT JOIN expense_categories c
                    ON c.id =
                        e.expense_category_id

                LEFT JOIN bank_accounts ba
                    ON ba.id =
                        e.bank_account_id

                LEFT JOIN mobile_banking_accounts mba
                    ON mba.id =
                        e.mobile_banking_account_id

                WHERE e.id = ?
                  AND COALESCE(
                        e.is_active,
                        1
                      ) = 1

                LIMIT 1
            `)
            .get(
                id
            );
    }


    static list(
        filters:
            any = {}
    ) {

        this.ensureSchema();


        let sql = `
            SELECT
                e.id,
                e.expense_number,
                e.category,
                e.expense_category_id,
                c.name AS category_name,
                e.amount,
                e.expense_date,
                e.payee_name,
                e.payee_company_name,
                e.payee_mobile,
                e.payee_address,
                e.payment_method,
                e.bank_account_id,
                e.mobile_banking_account_id,
                e.reference,
                e.cheque_bank_name,
                e.cheque_number,
                e.cheque_date,
                e.notes,
                e.receipt_path,
                e.receipt_archive_path,
                e.is_recurring,
                e.created_by,
                e.created_at,

                CASE
                    WHEN e.payment_method = 'Bank'
                    THEN
                        COALESCE(
                            ba.bank_name,
                            'Bank'
                        )

                    WHEN e.payment_method = 'Mobile Banking'
                    THEN
                        COALESCE(
                            mba.provider,
                            'Mobile Banking'
                        )

                    WHEN e.payment_method = 'Cheque'
                    THEN
                        COALESCE(
                            e.cheque_bank_name,
                            'Cheque'
                        )

                    ELSE
                        'Cash'
                END AS payment_source_label

            FROM expenses e

            LEFT JOIN expense_categories c
                ON c.id =
                    e.expense_category_id

            LEFT JOIN bank_accounts ba
                ON ba.id =
                    e.bank_account_id

            LEFT JOIN mobile_banking_accounts mba
                ON mba.id =
                    e.mobile_banking_account_id

            WHERE COALESCE(
                e.is_active,
                1
            ) = 1
        `;


        const params:
            any[] = [];


        const search =
            this.clean(
                filters.search
            );


        if (search) {

            sql += `
                AND (
                    COALESCE(
                        e.expense_number,
                        ''
                    ) LIKE ?

                    OR

                    COALESCE(
                        e.payee_name,
                        ''
                    ) LIKE ?

                    OR

                    COALESCE(
                        c.name,
                        e.category,
                        ''
                    ) LIKE ?

                    OR

                    COALESCE(
                        e.reference,
                        ''
                    ) LIKE ?

                    OR

                    COALESCE(
                        e.notes,
                        ''
                    ) LIKE ?
                )
            `;


            const like =
                `%${search}%`;


            params.push(
                like,
                like,
                like,
                like,
                like
            );
        }


        if (
            filters.expense_category_id
        ) {

            sql += `
                AND e.expense_category_id = ?
            `;

            params.push(
                Number(
                    filters.expense_category_id
                )
            );
        }


        if (
            this.clean(
                filters.payment_method
            )
        ) {

            sql += `
                AND e.payment_method = ?
            `;

            params.push(
                this.clean(
                    filters.payment_method
                )
            );
        }


        if (
            this.clean(
                filters.from_date
            )
        ) {

            sql += `
                AND date(
                    e.expense_date
                ) >= date(?)
            `;

            params.push(
                this.clean(
                    filters.from_date
                )
            );
        }


        if (
            this.clean(
                filters.to_date
            )
        ) {

            sql += `
                AND date(
                    e.expense_date
                ) <= date(?)
            `;

            params.push(
                this.clean(
                    filters.to_date
                )
            );
        }


        sql += `
            ORDER BY
                date(
                    e.expense_date
                ) DESC,
                e.id DESC

            LIMIT 500
        `;


        return getDb()
            .prepare(
                sql
            )
            .all(
                ...params
            );
    }

    static summary() {

        this.ensureSchema();


        return getDb()
            .prepare(`
                SELECT

                    COUNT(*)
                        AS total_count,


                    COALESCE(
                        SUM(
                            amount
                        ),
                        0
                    )
                        AS total_expenses,


                    /* =========================================
                       TODAY
                    ========================================= */
                    COALESCE(
                        SUM(
                            CASE

                                WHEN
                                    date(
                                        expense_date
                                    )
                                    =
                                    date(
                                        'now',
                                        'localtime'
                                    )

                                THEN
                                    amount

                                ELSE
                                    0

                            END
                        ),
                        0
                    )
                        AS today_expenses,


                    /* =========================================
                       THIS WEEK

                       Spectra business week:
                       Saturday -> Friday
                    ========================================= */
                    COALESCE(
                        SUM(
                            CASE

                                WHEN
                                    date(
                                        expense_date
                                    )
                                    >=
                                    date(
                                        'now',
                                        'localtime',
                                        '-'
                                        ||
                                        (
                                            (
                                                CAST(
                                                    strftime(
                                                        '%w',
                                                        'now',
                                                        'localtime'
                                                    )
                                                    AS INTEGER
                                                )
                                                +
                                                1
                                            )
                                            %
                                            7
                                        )
                                        ||
                                        ' days'
                                    )

                                    AND

                                    date(
                                        expense_date
                                    )
                                    <=
                                    date(
                                        'now',
                                        'localtime'
                                    )

                                THEN
                                    amount

                                ELSE
                                    0

                            END
                        ),
                        0
                    )
                        AS week_expenses,


                    /* =========================================
                       THIS MONTH
                    ========================================= */
                    COALESCE(
                        SUM(
                            CASE

                                WHEN
                                    strftime(
                                        '%Y-%m',
                                        expense_date
                                    )
                                    =
                                    strftime(
                                        '%Y-%m',
                                        'now',
                                        'localtime'
                                    )

                                THEN
                                    amount

                                ELSE
                                    0

                            END
                        ),
                        0
                    )
                        AS month_expenses,


                    /* =========================================
                       THIS YEAR
                    ========================================= */
                    COALESCE(
                        SUM(
                            CASE

                                WHEN
                                    strftime(
                                        '%Y',
                                        expense_date
                                    )
                                    =
                                    strftime(
                                        '%Y',
                                        'now',
                                        'localtime'
                                    )

                                THEN
                                    amount

                                ELSE
                                    0

                            END
                        ),
                        0
                    )
                        AS year_expenses,


                    /* Existing recurring metric preserved
                       for future reporting use. */
                    COALESCE(
                        SUM(
                            CASE

                                WHEN
                                    COALESCE(
                                        is_recurring,
                                        0
                                    )
                                    =
                                    1

                                THEN
                                    amount

                                ELSE
                                    0

                            END
                        ),
                        0
                    )
                        AS recurring_expenses


                FROM
                    expenses


                WHERE
                    COALESCE(
                        is_active,
                        1
                    )
                    =
                    1
            `)
            .get();
    }


    static saveReceipt(

        input:
            {
                expense_id:
                    number;

                data_url:
                    string;
            }
    ) {

        this.ensureSchema();


        const expenseId =
            Number(
                input.expense_id
            );


        if (
            !Number.isInteger(
                expenseId
            )
            ||
            expenseId <= 0
        ) {

            throw new Error(
                "Invalid Expense ID."
            );
        }


        const match =
            String(
                input.data_url ??
                ""
            ).match(
                /^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/s
            );


        if (!match) {

            throw new Error(
                "Receipt must be a PNG, JPG, JPEG or WEBP image."
            );
        }


        const extension =
            match[1] ===
                "jpeg"
                ? "jpg"
                : match[1];


        const buffer =
            Buffer.from(
                match[2],
                "base64"
            );


        if (
            buffer.length >
            10 * 1024 * 1024
        ) {

            throw new Error(
                "Receipt image must be 10 MB or smaller."
            );
        }


        const expense =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        expense_number,
                        expense_date

                    FROM expenses

                    WHERE id = ?
                      AND COALESCE(
                            is_active,
                            1
                          ) = 1

                    LIMIT 1
                `)
                .get(
                    expenseId
                ) as
                {
                    id:
                        number;

                    expense_number:
                        string;

                    expense_date:
                        string;
                }
                |
                undefined;


        if (!expense) {

            throw new Error(
                "Expense was not found."
            );
        }


        const dateFolder =
            String(
                expense.expense_date
            ).slice(
                0,
                10
            );


        

        /* EXPENSE_PAYMENT_RECEIPT_FILE_V5 */

        if (
            String(
                (input as any)?.mode
                ??
                ""
            ) ===
            "payment_receipt"
        ) {

            const paymentReceiptDir =
                path.join(
                    ReportStorageService.root(),
                    "Expense",
                    dateFolder,
                    "Payment Receipt"
                );


            fs.mkdirSync(
                paymentReceiptDir,
                {
                    recursive:
                        true,
                }
            );


            const safeExpenseNumber =
                String(
                    expense.expense_number
                ).replace(
                    /[^A-Za-z0-9._-]/g,
                    "_"
                );


            const paymentReceiptPath =
                path.join(
                    paymentReceiptDir,
                    `${safeExpenseNumber}-PAYMENT-RECEIPT.jpg`
                );


            fs.writeFileSync(
                paymentReceiptPath,
                buffer
            );


            return {
                expense_id:
                    expenseId,

                expense_number:
                    expense.expense_number,

                payment_receipt_path:
                    paymentReceiptPath,
            };
        }


const fileName =
            `${expense.expense_number}.${extension}`;


        const managedDir =
            path.join(
                ReportStorageService.root(),
                "Expense",
                dateFolder,
                "Source"
            );


        const archiveDir =
            path.join(
                ReportStorageService.root(),
                "Expense",
                dateFolder,
                "Source"
            );


        fs.mkdirSync(
            managedDir,
            {
                recursive:
                    true,
            }
        );


        fs.mkdirSync(
            archiveDir,
            {
                recursive:
                    true,
            }
        );


        const managedPath =
            path.join(
                managedDir,
                fileName
            );


        const archivePath =
            path.join(
                archiveDir,
                fileName
            );


        fs.writeFileSync(
            managedPath,
            buffer
        );


        fs.writeFileSync(
            archivePath,
            buffer
        );


        getDb()
            .prepare(`
                UPDATE expenses

                SET
                    receipt_path = ?,
                    receipt_archive_path = ?,
                    updated_at = CURRENT_TIMESTAMP

                WHERE id = ?
            `)
            .run(
                managedPath,
                archivePath,
                expenseId
            );


        return {
            expense_id:
                expenseId,

            expense_number:
                expense.expense_number,

            receipt_path:
                managedPath,

            receipt_archive_path:
                archivePath,
        };
    }
}


export default ExpenseService;
