import { AccountingCoreService } from "./accounting-core.service";
import { getDb } from "../db/database";
import PaymentReceivingAccountService
    from "./payment-receiving-account.service";


export type FinanceAccountType =
    | "Cash"
    | "Bank"
    | "Mobile Banking"
    | "Cheque"
    | "External";


export class FinanceService {

    static ensureSchema():
        void {

        PaymentReceivingAccountService
            .ensureSchema();

        const db =
            getDb();


        const addColumn =
            (
                table:
                    string,

                column:
                    string,

                definition:
                    string
            ) => {

                const columns =
                    new Set(
                        (
                            db.prepare(
                                `PRAGMA table_info("${table}")`
                            ).all() as
                                Array<{
                                    name:
                                        string;
                                }>
                        ).map(
                            row =>
                                row.name
                        )
                    );


                if (
                    !columns.has(
                        column
                    )
                ) {

                    db.exec(
                        `ALTER TABLE "${table}" ADD COLUMN ${definition}`
                    );
                }
            };


        /* =====================================================
           MOBILE BANKING OPENING BALANCE
        ===================================================== */

        addColumn(
            "mobile_banking_accounts",
            "opening_balance",
            "opening_balance REAL NOT NULL DEFAULT 0"
        );


        /* =====================================================
           CHEQUE CLEARING STATE
        ===================================================== */

        addColumn(
            "invoice_payments",
            "cheque_status",
            "cheque_status TEXT"
        );

        addColumn(
            "invoice_payments",
            "cheque_deposit_bank_account_id",
            "cheque_deposit_bank_account_id INTEGER"
        );

        addColumn(
            "invoice_payments",
            "cheque_deposited_at",
            "cheque_deposited_at TEXT"
        );

        addColumn(
            "invoice_payments",
            "cheque_cleared_to",
            "cheque_cleared_to TEXT"
        );

        addColumn(
            "invoice_payments",
            "cheque_cleared_bank_account_id",
            "cheque_cleared_bank_account_id INTEGER"
        );

        addColumn(
            "invoice_payments",
            "cheque_cleared_at",
            "cheque_cleared_at TEXT"
        );

        addColumn(
            "invoice_payments",
            "cheque_bounced_at",
            "cheque_bounced_at TEXT"
        );

        addColumn(
            "invoice_payments",
            "cheque_settlement_note",
            "cheque_settlement_note TEXT"
        );


        db.prepare(`
            UPDATE invoice_payments

            SET cheque_status = 'Received'

            WHERE payment_method = 'Cheque'

              AND (
                    cheque_status IS NULL
                    OR
                    TRIM(cheque_status) = ''
                  )
        `).run();


        /* =====================================================
           CANONICAL FINANCE MOVEMENT TABLE

           IMPORTANT:
           Customer receipts stay in invoice_payments.
           Expenses stay in expenses.

           This table stores only movements which do not
           belong in those business tables:
           - Withdraw
           - Transfer
           - Cheque Clear
           - Cheque Bounce
           - Adjustment
        ===================================================== */

        db.exec(`
            CREATE TABLE IF NOT EXISTS finance_transactions
            (
                id INTEGER PRIMARY KEY AUTOINCREMENT,

                transaction_number TEXT UNIQUE,

                transaction_date TEXT NOT NULL,

                transaction_type TEXT NOT NULL,

                from_account_type TEXT NOT NULL,

                from_account_id INTEGER,

                to_account_type TEXT NOT NULL,

                to_account_id INTEGER,

                amount REAL NOT NULL
                    CHECK(amount > 0),

                reference_type TEXT,

                reference_id INTEGER,

                reference_number TEXT,

                note TEXT,

                created_by INTEGER,

                created_at TEXT NOT NULL
                    DEFAULT CURRENT_TIMESTAMP
            )
        `);


        db.exec(`
            CREATE INDEX IF NOT EXISTS
                idx_finance_transactions_date

            ON finance_transactions(
                transaction_date,
                id
            )
        `);


        db.exec(`
            CREATE INDEX IF NOT EXISTS
                idx_finance_transactions_from

            ON finance_transactions(
                from_account_type,
                from_account_id
            )
        `);


        db.exec(`
            CREATE INDEX IF NOT EXISTS
                idx_finance_transactions_to

            ON finance_transactions(
                to_account_type,
                to_account_id
            )
        `);


        db.exec(`
            CREATE INDEX IF NOT EXISTS
                idx_finance_transactions_reference

            ON finance_transactions(
                reference_type,
                reference_id
            )
        `);


        /* =====================================================
           REMOVE OLD UNUSED BANK-ONLY TRANSACTION TABLE

           Drop only when it is empty.
        ===================================================== */

        const legacy =
            db.prepare(`
                SELECT name

                FROM sqlite_master

                WHERE type = 'table'
                  AND name = 'bank_transactions'

                LIMIT 1
            `).get();


        if (legacy) {

            const count =
                Number(
                    (
                        db.prepare(`
                            SELECT COUNT(*) AS count
                            FROM bank_transactions
                        `).get() as any
                    )?.count
                    ||
                    0
                );


            if (
                count ===
                0
            ) {

                db.exec(`
                    DROP TABLE bank_transactions
                `);
            }
        }
    }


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
                "Amount must be greater than zero."
            );
        }


        return Number(
            amount.toFixed(
                2
            )
        );
    }


    private static accountId(
        type:
            FinanceAccountType,

        value:
            unknown
    ):
        number | null {

        if (
            type === "Cash"
            ||
            type === "Cheque"
            ||
            type === "External"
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
                `${type} Account is required.`
            );
        }


        return id;
    }


    private static validateAccount(
        type:
            FinanceAccountType,

        accountId:
            number | null
    ):
        void {

        if (
            type === "Cash"
            ||
            type === "Cheque"
            ||
            type === "External"
        ) {

            return;
        }


        const db =
            getDb();


        if (
            type === "Bank"
        ) {

            const row =
                db.prepare(`
                    SELECT id

                    FROM bank_accounts

                    WHERE id = ?
                      AND COALESCE(
                            is_active,
                            1
                          ) = 1

                    LIMIT 1
                `).get(
                    accountId
                );


            if (!row) {

                throw new Error(
                    "Selected Bank Account is unavailable."
                );
            }


            return;
        }


        const row =
            db.prepare(`
                SELECT id

                FROM mobile_banking_accounts

                WHERE id = ?
                  AND COALESCE(
                        is_active,
                        1
                      ) = 1

                LIMIT 1
            `).get(
                accountId
            );


        if (!row) {

            throw new Error(
                "Selected Mobile Banking Account is unavailable."
            );
        }
    }


    static balance(
        type:
            "Cash" |
            "Bank" |
            "Mobile Banking",

        accountId?:
            number | null
    ):
        number {

        this.ensureSchema();

        const db =
            getDb();


        let opening =
            0;

        let receipts =
            0;

        let expenses =
            0;


        if (
            type ===
            "Cash"
        ) {

            receipts =
                Number(
                    (
                        db.prepare(`
                            SELECT
                                COALESCE(
                                    SUM(amount),
                                    0
                                ) AS total

                            FROM invoice_payments

                            WHERE payment_method = 'Cash'
                        `).get() as any
                    )?.total
                    ||
                    0
                );


            expenses =
                Number(
                    (
                        db.prepare(`
                            SELECT
                                COALESCE(
                                    SUM(amount),
                                    0
                                ) AS total

                            FROM expenses

                            WHERE COALESCE(
                                    is_active,
                                    1
                                  ) = 1

                              AND payment_method = 'Cash'
                        `).get() as any
                    )?.total
                    ||
                    0
                );
        }


        if (
            type ===
            "Bank"
        ) {

            const id =
                this.accountId(
                    type,
                    accountId
                );


            const account =
                db.prepare(`
                    SELECT
                        opening_balance

                    FROM bank_accounts

                    WHERE id = ?

                    LIMIT 1
                `).get(
                    id
                ) as any;


            if (!account) {

                throw new Error(
                    "Bank Account was not found."
                );
            }


            opening =
                Number(
                    account.opening_balance
                    ||
                    0
                );


            receipts =
                Number(
                    (
                        db.prepare(`
                            SELECT
                                COALESCE(
                                    SUM(amount),
                                    0
                                ) AS total

                            FROM invoice_payments

                            WHERE payment_method = 'Bank'
                              AND bank_account_id = ?
                        `).get(
                            id
                        ) as any
                    )?.total
                    ||
                    0
                );


            expenses =
                Number(
                    (
                        db.prepare(`
                            SELECT
                                COALESCE(
                                    SUM(amount),
                                    0
                                ) AS total

                            FROM expenses

                            WHERE COALESCE(
                                    is_active,
                                    1
                                  ) = 1

                              AND payment_method = 'Bank'

                              AND bank_account_id = ?
                        `).get(
                            id
                        ) as any
                    )?.total
                    ||
                    0
                );
        }


        if (
            type ===
            "Mobile Banking"
        ) {

            const id =
                this.accountId(
                    type,
                    accountId
                );


            const account =
                db.prepare(`
                    SELECT
                        opening_balance

                    FROM mobile_banking_accounts

                    WHERE id = ?

                    LIMIT 1
                `).get(
                    id
                ) as any;


            if (!account) {

                throw new Error(
                    "Mobile Banking Account was not found."
                );
            }


            opening =
                Number(
                    account.opening_balance
                    ||
                    0
                );


            receipts =
                Number(
                    (
                        db.prepare(`
                            SELECT
                                COALESCE(
                                    SUM(amount),
                                    0
                                ) AS total

                            FROM invoice_payments

                            WHERE payment_method = 'Mobile Banking'
                              AND mobile_banking_account_id = ?
                        `).get(
                            id
                        ) as any
                    )?.total
                    ||
                    0
                );


            expenses =
                Number(
                    (
                        db.prepare(`
                            SELECT
                                COALESCE(
                                    SUM(amount),
                                    0
                                ) AS total

                            FROM expenses

                            WHERE COALESCE(
                                    is_active,
                                    1
                                  ) = 1

                              AND payment_method = 'Mobile Banking'

                              AND mobile_banking_account_id = ?
                        `).get(
                            id
                        ) as any
                    )?.total
                    ||
                    0
                );
        }


        const movement =
            Number(
                (
                    db.prepare(`
                        SELECT
                            COALESCE(
                                SUM(
                                    CASE

                                        WHEN
                                            to_account_type = @type

                                            AND
                                            (
                                                (
                                                    @id IS NULL
                                                    AND
                                                    to_account_id IS NULL
                                                )

                                                OR

                                                to_account_id = @id
                                            )

                                        THEN amount


                                        WHEN
                                            from_account_type = @type

                                            AND
                                            (
                                                (
                                                    @id IS NULL
                                                    AND
                                                    from_account_id IS NULL
                                                )

                                                OR

                                                from_account_id = @id
                                            )

                                        THEN -amount


                                        ELSE 0

                                    END
                                ),
                                0
                            ) AS total

                        FROM finance_transactions
                    `).get({
                        type,
                        id:
                            accountId
                            ??
                            null,
                    }) as any
                )?.total
                ||
                0
            );


        return Number(
            (
                opening
                +
                receipts
                -
                expenses
                +
                movement
            ).toFixed(
                2
            )
        );
    }



    /* =====================================================
       FINANCE ACCOUNT MANAGEMENT
    ===================================================== */

    static createBankAccount(
        input:
            any
    ) {

        this.ensureSchema();

        const db =
            getDb();


        const bankName =
            this.clean(
                input.bank_name
            );

        const accountName =
            this.clean(
                input.account_name
            );

        const accountNumber =
            this.clean(
                input.account_number
            );

        const branch =
            this.clean(
                input.branch
            );


        const openingBalance =
            Number(
                input.opening_balance
                ??
                0
            );


        if (!bankName) {

            throw new Error(
                "Bank Name is required."
            );
        }


        if (!accountName) {

            throw new Error(
                "Account Name is required."
            );
        }


        if (!accountNumber) {

            throw new Error(
                "Account Number is required."
            );
        }


        if (
            !Number.isFinite(
                openingBalance
            )
            ||
            openingBalance < 0
        ) {

            throw new Error(
                "Opening Balance cannot be negative."
            );
        }


        const duplicate =
            db.prepare(`
                SELECT id

                FROM bank_accounts

                WHERE LOWER(
                    TRIM(
                        account_number
                    )
                ) =
                LOWER(
                    TRIM(
                        ?
                    )
                )

                LIMIT 1
            `).get(
                accountNumber
            );


        if (duplicate) {

            throw new Error(
                "This Bank Account Number already exists."
            );
        }


        /* SPECTRA_OPENING_BANK_MOBILE_WRITERS_V6B3B */

const __v6b3bRun =
    db.transaction(
        () => {
            const result =
                        db.prepare(`
                            INSERT INTO bank_accounts
                            (
                                bank_name,
                                account_name,
                                account_number,
                                opening_balance,
                                branch,
                                is_active
                            )

                            VALUES
                            (
                                ?,
                                ?,
                                ?,
                                ?,
                                ?,
                                1
                            )
                        `).run(
                            bankName,
                            accountName,
                            accountNumber,

                            Number(
                                openingBalance.toFixed(
                                    2
                                )
                            ),

                            branch
                            ||
                            null
                        );


                    const id =
                        Number(
                            result.lastInsertRowid
                        );


                    AccountingCoreService
                    .syncOpeningBankSource(
                        Number(
                            result.lastInsertRowid
                        )
                    );


                return db.prepare(`
                        SELECT
                            id,
                            bank_name,
                            account_name,
                            account_number,
                            opening_balance,
                            branch,
                            is_active

                        FROM bank_accounts

                        WHERE id = ?

                        LIMIT 1
                    `).get(
                        id
                    );
        }
    );


return __v6b3bRun();
    }


    static createMobileBankingAccount(
        input:
            any
    ) {

        this.ensureSchema();

        const db =
            getDb();


        const provider =
            this.clean(
                input.provider
            );

        const accountName =
            this.clean(
                input.account_name
            );

        const accountNumber =
            this.clean(
                input.account_number
            );


        const openingBalance =
            Number(
                input.opening_balance
                ??
                0
            );


        if (!provider) {

            throw new Error(
                "Provider is required."
            );
        }


        if (!accountName) {

            throw new Error(
                "Account Name is required."
            );
        }


        if (!accountNumber) {

            throw new Error(
                "Account Number is required."
            );
        }


        if (
            !Number.isFinite(
                openingBalance
            )
            ||
            openingBalance < 0
        ) {

            throw new Error(
                "Opening Balance cannot be negative."
            );
        }


        const duplicate =
            db.prepare(`
                SELECT id

                FROM mobile_banking_accounts

                WHERE LOWER(
                    TRIM(
                        account_number
                    )
                ) =
                LOWER(
                    TRIM(
                        ?
                    )
                )

                LIMIT 1
            `).get(
                accountNumber
            );


        if (duplicate) {

            throw new Error(
                "This Mobile Banking Account already exists."
            );
        }


        /* SPECTRA_OPENING_BANK_MOBILE_WRITERS_V6B3B */

const __v6b3bRun =
    db.transaction(
        () => {
            const result =
                        db.prepare(`
                            INSERT INTO mobile_banking_accounts
                            (
                                provider,
                                account_name,
                                account_number,
                                is_active,
                                opening_balance
                            )

                            VALUES
                            (
                                ?,
                                ?,
                                ?,
                                1,
                                ?
                            )
                        `).run(
                            provider,
                            accountName,
                            accountNumber,

                            Number(
                                openingBalance.toFixed(
                                    2
                                )
                            )
                        );


                    const id =
                        Number(
                            result.lastInsertRowid
                        );


                    AccountingCoreService
                    .syncOpeningMobileSource(
                        Number(
                            result.lastInsertRowid
                        )
                    );


                return db.prepare(`
                        SELECT
                            id,
                            provider,
                            account_name,
                            account_number,
                            opening_balance,
                            is_active

                        FROM mobile_banking_accounts

                        WHERE id = ?

                        LIMIT 1
                    `).get(
                        id
                    );
        }
    );


return __v6b3bRun();
    }


    static updateBankAccount(
        input:
            any
    ) {

        this.ensureSchema();

        const db =
            getDb();

        const id =
            Number(
                input.id
            );


        if (
            !Number.isInteger(
                id
            )
            ||
            id <= 0
        ) {

            throw new Error(
                "Invalid Bank Account."
            );
        }


        const current =
            db.prepare(`
                SELECT *

                FROM bank_accounts

                WHERE id = ?

                LIMIT 1
            `).get(
                id
            ) as any;


        if (!current) {

            throw new Error(
                "Bank Account was not found."
            );
        }


        if (
            Number(
                current.is_active
                ??
                1
            ) !==
            1
        ) {

            throw new Error(
                "Inactive Bank Account cannot be edited."
            );
        }


        const bankName =
            this.clean(
                input.bank_name
            );

        const accountName =
            this.clean(
                input.account_name
            );

        const accountNumber =
            this.clean(
                input.account_number
            );

        const branch =
            this.clean(
                input.branch
            );


        if (!bankName) {
            throw new Error(
                "Bank Name is required."
            );
        }


        if (!accountName) {
            throw new Error(
                "Account Name is required."
            );
        }


        if (!accountNumber) {
            throw new Error(
                "Account Number is required."
            );
        }


        const duplicate =
            db.prepare(`
                SELECT id

                FROM bank_accounts

                WHERE id <> ?

                  AND LOWER(
                        TRIM(
                            account_number
                        )
                      ) =
                      LOWER(
                        TRIM(
                            ?
                        )
                      )

                LIMIT 1
            `).get(
                id,
                accountNumber
            );


        if (duplicate) {

            throw new Error(
                "This Bank Account Number already exists."
            );
        }


        db.prepare(`
            UPDATE bank_accounts

            SET
                bank_name = ?,
                account_name = ?,
                account_number = ?,
                branch = ?

            WHERE id = ?
              AND COALESCE(
                    is_active,
                    1
                  ) = 1
        `).run(
            bankName,
            accountName,
            accountNumber,
            branch,
            id
        );


        return db.prepare(`
            SELECT
                id,
                bank_name,
                account_name,
                account_number,
                opening_balance,
                branch,
                is_active

            FROM bank_accounts

            WHERE id = ?

            LIMIT 1
        `).get(
            id
        );
    }


    static updateMobileBankingAccount(
        input:
            any
    ) {

        this.ensureSchema();

        const db =
            getDb();

        const id =
            Number(
                input.id
            );


        if (
            !Number.isInteger(
                id
            )
            ||
            id <= 0
        ) {

            throw new Error(
                "Invalid Mobile Banking Account."
            );
        }


        const current =
            db.prepare(`
                SELECT *

                FROM mobile_banking_accounts

                WHERE id = ?

                LIMIT 1
            `).get(
                id
            ) as any;


        if (!current) {

            throw new Error(
                "Mobile Banking Account was not found."
            );
        }


        if (
            Number(
                current.is_active
                ??
                1
            ) !==
            1
        ) {

            throw new Error(
                "Inactive Mobile Banking Account cannot be edited."
            );
        }


        const provider =
            this.clean(
                input.provider
            );

        const accountName =
            this.clean(
                input.account_name
            );

        const accountNumber =
            this.clean(
                input.account_number
            );


        if (!provider) {
            throw new Error(
                "Provider is required."
            );
        }


        if (!accountName) {
            throw new Error(
                "Account Name is required."
            );
        }


        if (!accountNumber) {
            throw new Error(
                "Account Number is required."
            );
        }


        const duplicate =
            db.prepare(`
                SELECT id

                FROM mobile_banking_accounts

                WHERE id <> ?

                  AND LOWER(
                        TRIM(
                            account_number
                        )
                      ) =
                      LOWER(
                        TRIM(
                            ?
                        )
                      )

                LIMIT 1
            `).get(
                id,
                accountNumber
            );


        if (duplicate) {

            throw new Error(
                "This Mobile Banking Account Number already exists."
            );
        }


        db.prepare(`
            UPDATE mobile_banking_accounts

            SET
                provider = ?,
                account_name = ?,
                account_number = ?

            WHERE id = ?
              AND COALESCE(
                    is_active,
                    1
                  ) = 1
        `).run(
            provider,
            accountName,
            accountNumber,
            id
        );


        return db.prepare(`
            SELECT
                id,
                provider,
                account_name,
                account_number,
                opening_balance,
                is_active

            FROM mobile_banking_accounts

            WHERE id = ?

            LIMIT 1
        `).get(
            id
        );
    }


    static deactivateBankAccount(
        input:
            any
    ) {

        this.ensureSchema();

        const db =
            getDb();

        const id =
            Number(
                input.id
            );


        if (
            !Number.isInteger(
                id
            )
            ||
            id <= 0
        ) {

            throw new Error(
                "Invalid Bank Account."
            );
        }


        const account =
            db.prepare(`
                SELECT
                    id,
                    bank_name,
                    account_name,
                    account_number,
                    is_active

                FROM bank_accounts

                WHERE id = ?

                LIMIT 1
            `).get(
                id
            ) as any;


        if (!account) {

            throw new Error(
                "Bank Account was not found."
            );
        }


        if (
            Number(
                account.is_active
                ??
                1
            ) !==
            1
        ) {

            throw new Error(
                "Bank Account is already inactive."
            );
        }


        const balance =
            this.balance(
                "Bank",
                id
            );


        if (
            Math.abs(
                balance
            ) >
            0.0001
        ) {

            throw new Error(
                `Bank Account balance must be zero before deactivation. Current balance: ${balance.toFixed(2)}`
            );
        }


        /*
         * Do not deactivate a bank that still holds
         * a deposited but uncleared cheque.
         */
        const pendingCheque =
            db.prepare(`
                SELECT id

                FROM invoice_payments

                WHERE
                    payment_method = 'Cheque'

                    AND cheque_status = 'Deposited'

                    AND cheque_deposit_bank_account_id = ?

                LIMIT 1
            `).get(
                id
            );


        if (pendingCheque) {

            throw new Error(
                "This Bank Account has a deposited cheque waiting to be cleared."
            );
        }


        const result =
            db.prepare(`
                UPDATE bank_accounts

                SET is_active = 0

                WHERE id = ?
                  AND COALESCE(
                        is_active,
                        1
                      ) = 1
            `).run(
                id
            );


        if (
            result.changes !==
            1
        ) {

            throw new Error(
                "Bank Account could not be deactivated."
            );
        }


        return {
            success:
                true,

            id,

            status:
                "Inactive",
        };
    }


    static deactivateMobileBankingAccount(
        input:
            any
    ) {

        this.ensureSchema();

        const db =
            getDb();

        const id =
            Number(
                input.id
            );


        if (
            !Number.isInteger(
                id
            )
            ||
            id <= 0
        ) {

            throw new Error(
                "Invalid Mobile Banking Account."
            );
        }


        const account =
            db.prepare(`
                SELECT
                    id,
                    provider,
                    account_name,
                    account_number,
                    is_active

                FROM mobile_banking_accounts

                WHERE id = ?

                LIMIT 1
            `).get(
                id
            ) as any;


        if (!account) {

            throw new Error(
                "Mobile Banking Account was not found."
            );
        }


        if (
            Number(
                account.is_active
                ??
                1
            ) !==
            1
        ) {

            throw new Error(
                "Mobile Banking Account is already inactive."
            );
        }


        const balance =
            this.balance(
                "Mobile Banking",
                id
            );


        if (
            Math.abs(
                balance
            ) >
            0.0001
        ) {

            throw new Error(
                `Mobile Banking Account balance must be zero before deactivation. Current balance: ${balance.toFixed(2)}`
            );
        }


        const result =
            db.prepare(`
                UPDATE mobile_banking_accounts

                SET is_active = 0

                WHERE id = ?
                  AND COALESCE(
                        is_active,
                        1
                      ) = 1
            `).run(
                id
            );


        if (
            result.changes !==
            1
        ) {

            throw new Error(
                "Mobile Banking Account could not be deactivated."
            );
        }


        return {
            success:
                true,

            id,

            status:
                "Inactive",
        };
    }


    static accounts() {

        this.ensureSchema();

        const db =
            getDb();


        const banks =
            db.prepare(`
                SELECT
                    id,
                    bank_name,
                    account_name,
                    account_number,
                    branch,
                    opening_balance

                FROM bank_accounts

                WHERE COALESCE(
                        is_active,
                        1
                      ) = 1

                ORDER BY
                    bank_name,
                    account_name
            `).all() as any[];


        const mobile =
            db.prepare(`
                SELECT
                    id,
                    provider,
                    account_name,
                    account_number,
                    opening_balance

                FROM mobile_banking_accounts

                WHERE COALESCE(
                        is_active,
                        1
                      ) = 1

                ORDER BY
                    provider,
                    account_name
            `).all() as any[];


        return {

            cash: {
                type:
                    "Cash",

                balance:
                    this.balance(
                        "Cash"
                    ),
            },

            banks:
                banks.map(
                    row => ({
                        ...row,

                        balance:
                            this.balance(
                                "Bank",
                                Number(
                                    row.id
                                )
                            ),
                    })
                ),

            mobile_banking:
                mobile.map(
                    row => ({
                        ...row,

                        balance:
                            this.balance(
                                "Mobile Banking",
                                Number(
                                    row.id
                                )
                            ),
                    })
                ),
        };
    }


    static summary() {

        this.ensureSchema();

        const accounts =
            this.accounts();

        const db =
            getDb();


        const cheque =
            db.prepare(`
                SELECT

                    COALESCE(
                        SUM(
                            CASE
                                WHEN cheque_status = 'Received'
                                THEN amount
                                ELSE 0
                            END
                        ),
                        0
                    ) AS in_hand,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN cheque_status = 'Deposited'
                                THEN amount
                                ELSE 0
                            END
                        ),
                        0
                    ) AS deposited_pending

                FROM invoice_payments

                WHERE payment_method = 'Cheque'
            `).get() as any;


        const bankTotal =
            accounts.banks.reduce(
                (
                    total:
                        number,

                    row:
                        any
                ) =>
                    total
                    +
                    Number(
                        row.balance
                        ||
                        0
                    ),
                0
            );


        const mobileTotal =
            accounts.mobile_banking.reduce(
                (
                    total:
                        number,

                    row:
                        any
                ) =>
                    total
                    +
                    Number(
                        row.balance
                        ||
                        0
                    ),
                0
            );


        const cash =
            Number(
                accounts.cash.balance
                ||
                0
            );


        return {

            cash_balance:
                cash,

            bank_balance:
                Number(
                    bankTotal.toFixed(
                        2
                    )
                ),

            mobile_banking_balance:
                Number(
                    mobileTotal.toFixed(
                        2
                    )
                ),

            cheque_in_hand:
                Number(
                    cheque?.in_hand
                    ||
                    0
                ),

            cheque_deposited_pending:
                Number(
                    cheque?.deposited_pending
                    ||
                    0
                ),

            total_available:
                Number(
                    (
                        cash
                        +
                        bankTotal
                        +
                        mobileTotal
                    ).toFixed(
                        2
                    )
                ),
        };
    }


    private static insertMovement(
        input:
            any
    ) {

        const db =
            getDb();

        const result =
            db.prepare(`
                INSERT INTO finance_transactions
                (
                    transaction_number,
                    transaction_date,
                    transaction_type,

                    from_account_type,
                    from_account_id,

                    to_account_type,
                    to_account_id,

                    amount,

                    reference_type,
                    reference_id,
                    reference_number,

                    note,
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
                    ?
                )
            `).run(
                input.transaction_date,
                input.transaction_type,

                input.from_account_type,
                input.from_account_id,

                input.to_account_type,
                input.to_account_id,

                input.amount,

                input.reference_type
                ??
                null,

                input.reference_id
                ??
                null,

                input.reference_number
                ??
                null,

                input.note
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
            `FT-${String(
                id
            ).padStart(
                6,
                "0"
            )}`;


        db.prepare(`
            UPDATE finance_transactions

            SET transaction_number = ?

            WHERE id = ?
        `).run(
            number,
            id
        );


        return db.prepare(`
            SELECT *

            FROM finance_transactions

            WHERE id = ?
        `).get(
            id
        );
    }


    /* =====================================================
       LIABILITY FINANCE MOVEMENT

       Public controlled wrapper around canonical
       finance_transactions movement writer.

       In:
         External -> Cash / Bank / Mobile Banking

       Out:
         Cash / Bank / Mobile Banking -> External
    ===================================================== */

    static recordLiabilityMovement(
        input:
            any
    ) {

        this.ensureSchema();


        const direction =
            this.clean(
                input.direction
            );


        if (
            direction !==
            "In"
            &&
            direction !==
            "Out"
        ) {

            throw new Error(
                "Liability Finance Direction must be In or Out."
            );
        }


        const accountType =
            this.clean(
                input.account_type
            ) as
                FinanceAccountType;


        const allowed =
            new Set([
                "Cash",
                "Bank",
                "Mobile Banking",
            ]);


        if (
            !allowed.has(
                accountType
            )
        ) {

            throw new Error(
                "Liability Finance Account must be Cash, Bank or Mobile Banking."
            );
        }


        const accountId =
            this.accountId(
                accountType,
                input.account_id
            );


        this.validateAccount(
            accountType,
            accountId
        );


        const amount =
            this.money(
                input.amount
            );


        if (
            amount <=
            0
        ) {

            throw new Error(
                "Liability Finance Amount must be greater than zero."
            );
        }


        const transactionDate =
            this.clean(
                input.transaction_date
            );


        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(
                transactionDate
            )
        ) {

            throw new Error(
                "A valid Liability Finance Date is required."
            );
        }


        if (
            direction ===
            "Out"
        ) {

            const available =
                this.balance(
                    accountType as
                        "Cash" |
                        "Bank" |
                        "Mobile Banking",
                    accountId
                );


            if (
                available
                +
                0.0001
                <
                amount
            ) {

                throw new Error(
                    "Insufficient balance for Liability Repayment."
                );
            }
        }


        /* SPECTRA_LIABILITY_FINANCE_WRITER_V6B3D */

        const db =
            getDb();


        const run =
            db.transaction(
                () => {

                    const movement:
                        any =
                        this.insertMovement({

            transaction_date:
                transactionDate,

            transaction_type:
                this.clean(
                    input.transaction_type
                )
                ||
                (
                    direction ===
                    "In"
                        ? "Liability Borrowing"
                        : "Liability Repayment"
                ),

            from_account_type:
                direction ===
                "In"
                    ? "External"
                    : accountType,

            from_account_id:
                direction ===
                "In"
                    ? null
                    : accountId,

            to_account_type:
                direction ===
                "In"
                    ? accountType
                    : "External",

            to_account_id:
                direction ===
                "In"
                    ? accountId
                    : null,

            amount,

            reference_type:
                "Liability",

            reference_id:
                Number(
                    input.liability_id
                    ??
                    0
                )
                ||
                null,

            reference_number:
                this.clean(
                    input.reference_number
                )
                ||
                null,

            note:
                this.clean(
                    input.note
                )
                ||
                null,

            created_by:
                input.created_by
                ??
                null,
        });


                    AccountingCoreService
                        .syncFinanceMovementSource(
                            Number(
                                movement?.id
                            )
                        );


                    return movement;
                }
            );


        return run();
    }


    static transfer(
        input:
            any
    ) {

        this.ensureSchema();


        const fromType =
            this.clean(
                input.from_account_type
            ) as
                FinanceAccountType;

        const toType =
            this.clean(
                input.to_account_type
            ) as
                FinanceAccountType;


        const allowed =
            new Set([
                "Cash",
                "Bank",
                "Mobile Banking",
            ]);


        if (
            !allowed.has(
                fromType
            )
            ||
            !allowed.has(
                toType
            )
        ) {

            throw new Error(
                "Transfer supports Cash, Bank and Mobile Banking accounts only."
            );
        }


        const fromId =
            this.accountId(
                fromType,
                input.from_account_id
            );

        const toId =
            this.accountId(
                toType,
                input.to_account_id
            );


        this.validateAccount(
            fromType,
            fromId
        );

        this.validateAccount(
            toType,
            toId
        );


        if (
            fromType === toType
            &&
            fromId === toId
        ) {

            throw new Error(
                "Source and Destination Account cannot be the same."
            );
        }


        const amount =
            this.money(
                input.amount
            );


        const available =
            this.balance(
                fromType as
                    "Cash" |
                    "Bank" |
                    "Mobile Banking",
                fromId
            );


        if (
            available
            +
            0.0001
            <
            amount
        ) {

            throw new Error(
                "Insufficient balance in the Source Account."
            );
        }


        const db =
            getDb();


        const run =
            db.transaction(
                () => {

                    /* SPECTRA_FINANCE_TRANSFER_WITHDRAW_ATOMIC_V6B2B */

                    const movement: any =
                        this.insertMovement({

            transaction_date:
                this.clean(
                    input.transaction_date
                ),

            transaction_type:
                "Transfer",

            from_account_type:
                fromType,

            from_account_id:
                fromId,

            to_account_type:
                toType,

            to_account_id:
                toId,

            amount,

            note:
                this.clean(
                    input.note
                )
                ||
                null,

            created_by:
                input.created_by
                ??
                null,
        });


                    AccountingCoreService
                        .syncFinanceMovementSource(
                            Number(
                                movement?.id
                            )
                        );


                    return movement;
                }
            );


        return run();
    }


    static withdraw(
        input:
            any
    ) {

        this.ensureSchema();


        const fromType =
            this.clean(
                input.from_account_type
            ) as
                FinanceAccountType;


        if (
            fromType !==
                "Bank"
            &&
            fromType !==
                "Mobile Banking"
        ) {

            throw new Error(
                "Withdraw source must be Bank or Mobile Banking."
            );
        }


        const fromId =
            this.accountId(
                fromType,
                input.from_account_id
            );


        this.validateAccount(
            fromType,
            fromId
        );


        const amount =
            this.money(
                input.amount
            );


        const available =
            this.balance(
                fromType,
                fromId
            );


        if (
            available
            +
            0.0001
            <
            amount
        ) {

            throw new Error(
                "Insufficient balance for Withdrawal."
            );
        }


        const db =
            getDb();


        const run =
            db.transaction(
                () => {

                    const movement: any =
                        this.insertMovement({

            transaction_date:
                this.clean(
                    input.transaction_date
                ),

            transaction_type:
                "Withdraw",

            from_account_type:
                fromType,

            from_account_id:
                fromId,

            to_account_type:
                "Cash",

            to_account_id:
                null,

            amount,

            note:
                this.clean(
                    input.note
                )
                ||
                null,

            created_by:
                input.created_by
                ??
                null,
        });


                    AccountingCoreService
                        .syncFinanceMovementSource(
                            Number(
                                movement?.id
                            )
                        );


                    return movement;
                }
            );


        return run();
    }


    static cheques() {

        this.ensureSchema();

        return getDb()
            .prepare(`
                SELECT
                    id,
                    invoice_id,
                    payment_date,
                    amount,

                    cheque_bank_name,
                    cheque_branch_name,
                    cheque_account_name,
                    cheque_account_number,
                    cheque_number,
                    cheque_date,

                    cheque_status,
                    cheque_deposit_bank_account_id,
                    cheque_deposited_at,

                    cheque_cleared_to,
                    cheque_cleared_bank_account_id,
                    cheque_cleared_at,

                    cheque_bounced_at,
                    cheque_settlement_note

                FROM invoice_payments

                WHERE payment_method = 'Cheque'

                ORDER BY
                    payment_date DESC,
                    id DESC
            `)
            .all();
    }


    static depositCheque(
        input:
            any
    ) {

        this.ensureSchema();

        const db =
            getDb();

        const paymentId =
            Number(
                input.payment_id
            );

        const bankId =
            this.accountId(
                "Bank",
                input.bank_account_id
            );


        this.validateAccount(
            "Bank",
            bankId
        );


        const row =
            db.prepare(`
                SELECT
                    id,
                    cheque_status

                FROM invoice_payments

                WHERE id = ?
                  AND payment_method = 'Cheque'

                LIMIT 1
            `).get(
                paymentId
            ) as any;


        if (!row) {

            throw new Error(
                "Cheque Payment was not found."
            );
        }


        if (
            row.cheque_status !==
            "Received"
        ) {

            throw new Error(
                "Only a Received cheque can be deposited."
            );
        }


        db.prepare(`
            UPDATE invoice_payments

            SET
                cheque_status = 'Deposited',

                cheque_deposit_bank_account_id = ?,

                cheque_deposited_at =
                    CURRENT_TIMESTAMP,

                cheque_settlement_note = ?

            WHERE id = ?
        `).run(
            bankId,

            this.clean(
                input.note
            )
            ||
            null,

            paymentId
        );


        return {
            success:
                true,

            payment_id:
                paymentId,

            status:
                "Deposited",
        };
    }


    static clearCheque(
        input:
            any
    ) {

        this.ensureSchema();

        const db =
            getDb();

        const paymentId =
            Number(
                input.payment_id
            );


        const destination =
            this.clean(
                input.destination
            );


        if (
            destination !==
                "Cash"
            &&
            destination !==
                "Bank"
        ) {

            throw new Error(
                "Cheque can be cleared to Cash or Bank."
            );
        }


        const payment =
            db.prepare(`
                SELECT
                    id,
                    amount,
                    cheque_number,
                    cheque_status,
                    cheque_deposit_bank_account_id

                FROM invoice_payments

                WHERE id = ?
                  AND payment_method = 'Cheque'

                LIMIT 1
            `).get(
                paymentId
            ) as any;


        if (!payment) {

            throw new Error(
                "Cheque Payment was not found."
            );
        }


        if (
            payment.cheque_status !==
                "Received"
            &&
            payment.cheque_status !==
                "Deposited"
        ) {

            throw new Error(
                "This cheque has already been settled."
            );
        }


        let bankId:
            number | null =
                null;


        if (
            destination ===
            "Bank"
        ) {

            bankId =
                this.accountId(
                    "Bank",

                    input.bank_account_id
                    ??
                    payment.cheque_deposit_bank_account_id
                );


            this.validateAccount(
                "Bank",
                bankId
            );


            if (
                payment.cheque_status ===
                    "Deposited"
                &&
                payment.cheque_deposit_bank_account_id
                &&
                Number(
                    payment.cheque_deposit_bank_account_id
                ) !==
                    bankId
            ) {

                throw new Error(
                    "Cheque must clear into the Bank Account where it was deposited."
                );
            }
        }


        /* SPECTRA_DEPOSITED_CHEQUE_CLEAR_GUARD_V6B2A */
        if (
            payment.cheque_status ===
                "Deposited"
            &&
            destination !==
                "Bank"
        ) {

            throw new Error(
                "A deposited cheque can only be cleared to the Bank Account where it was deposited."
            );
        }


        const run =
            db.transaction(
                () => {

                    const movement =
                        this.insertMovement({

                            transaction_date:
                                this.clean(
                                    input.transaction_date
                                ),

                            transaction_type:
                                "Cheque Clear",

                            from_account_type:
                                "Cheque",

                            from_account_id:
                                null,

                            to_account_type:
                                destination,

                            to_account_id:
                                bankId,

                            amount:
                                this.money(
                                    payment.amount
                                ),

                            reference_type:
                                "Invoice Payment",

                            reference_id:
                                paymentId,

                            reference_number:
                                payment.cheque_number
                                ??
                                null,

                            note:
                                this.clean(
                                    input.note
                                )
                                ||
                                null,

                            created_by:
                                input.created_by
                                ??
                                null,
                        });


                    db.prepare(`
                        UPDATE invoice_payments

                        SET
                            cheque_status = 'Cleared',

                            cheque_cleared_to = ?,

                            cheque_cleared_bank_account_id = ?,

                            cheque_cleared_at =
                                CURRENT_TIMESTAMP,

                            cheque_settlement_note = ?

                        WHERE id = ?
                    `).run(
                        destination,
                        bankId,

                        this.clean(
                            input.note
                        )
                        ||
                        null,

                        paymentId
                    );


                    /* SPECTRA_CUSTOMER_CHEQUE_CLEAR_ACCOUNTING_V6B2A */

                    /*
                     * Keep original customer receipt in:
                     *   Dr Cheques Receivable
                     *   Cr Accounts Receivable
                     */
                    AccountingCoreService
                        .syncInvoicePaymentSource(
                            paymentId
                        );


                    /*
                     * Clear cheque:
                     *   Dr Bank / Cash
                     *   Cr Cheques Receivable
                     */
                    AccountingCoreService
                        .syncFinanceMovementSource(
                            Number(
                                (movement as any).id
                            )
                        );


                    return movement;
                }
            );


        return run();
    }


    static bounceCheque(
        input:
            any
    ) {

        this.ensureSchema();

        const db =
            getDb();

        const paymentId =
            Number(
                input.payment_id
            );


        if (
            !Number.isInteger(
                paymentId
            )
            ||
            paymentId <= 0
        ) {

            throw new Error(
                "Invalid Cheque Payment."
            );
        }


        const run =
            db.transaction(
                () => {

                    const payment =
                        db.prepare(`
                            SELECT
                                id,
                                invoice_id,
                                amount,
                                cheque_number,
                                cheque_status

                            FROM invoice_payments

                            WHERE id = ?
                              AND payment_method = 'Cheque'

                            LIMIT 1
                        `).get(
                            paymentId
                        ) as any;


                    if (!payment) {

                        throw new Error(
                            "Cheque Payment was not found."
                        );
                    }


                    /*
                     * SPECTRA ACCOUNTING RULE
                     *
                     * Received  -> Bounce allowed
                     * Deposited -> Bounce allowed
                     * Cleared   -> Bounce blocked
                     * Bounced   -> Bounce blocked
                     */
                    if (
                        payment.cheque_status !==
                            "Received"
                        &&
                        payment.cheque_status !==
                            "Deposited"
                    ) {

                        if (
                            payment.cheque_status ===
                                "Cleared"
                        ) {

                            throw new Error(
                                "A cleared cheque cannot be bounced."
                            );
                        }


                        if (
                            payment.cheque_status ===
                                "Bounced"
                        ) {

                            throw new Error(
                                "This cheque is already bounced."
                            );
                        }


                        throw new Error(
                            "This cheque has already been settled."
                        );
                    }


                    const settlementNote =
                        this.clean(
                            input.note
                        )
                        ||
                        "Cheque bounced";


                    /*
                     * Invalidate cheque payment first.
                     */
                    const updateResult =
                        db.prepare(`
                            UPDATE invoice_payments

                            SET
                                cheque_status = 'Bounced',

                                cheque_bounced_at =
                                    CURRENT_TIMESTAMP,

                                cheque_settlement_note = ?

                            WHERE id = ?

                              AND cheque_status IN (
                                  'Received',
                                  'Deposited'
                              )
                        `).run(
                            settlementNote,
                            paymentId
                        );


                    if (
                        updateResult.changes !==
                        1
                    ) {

                        throw new Error(
                            "Cheque settlement state changed. Refresh and try again."
                        );
                    }


                    /*
                     * Recalculate invoice from canonical
                     * invoice_payments.
                     *
                     * Bounced cheque contributes ZERO.
                     */
                    const invoice =
                        db.prepare(`
                            SELECT *

                            FROM invoices

                            WHERE id = ?

                            LIMIT 1
                        `).get(
                            payment.invoice_id
                        ) as any;


                    if (!invoice) {

                        throw new Error(
                            "Invoice was not found."
                        );
                    }


                    const invoiceTotal =
                        Math.max(
                            0,
                            Number(
                                invoice.total_amount
                                ??
                                invoice.total
                                ??
                                0
                            )
                        );


                    if (
                        !Number.isFinite(
                            invoiceTotal
                        )
                    ) {

                        throw new Error(
                            "Invoice Total is invalid."
                        );
                    }


                    const totals =
                        db.prepare(`
                            SELECT
                                COALESCE(
                                    SUM(
                                        CASE

                                            WHEN
                                                payment_method = 'Cheque'
                                                AND
                                                COALESCE(
                                                    cheque_status,
                                                    'Received'
                                                ) = 'Bounced'

                                            THEN 0

                                            ELSE amount

                                        END
                                    ),
                                    0
                                ) AS paid

                            FROM invoice_payments

                            WHERE invoice_id = ?
                        `).get(
                            payment.invoice_id
                        ) as any;


                    const calculatedPaid =
                        Number(
                            totals?.paid
                            ??
                            0
                        );


                    const paid =
                        Math.min(
                            invoiceTotal,
                            Math.max(
                                0,
                                Number.isFinite(
                                    calculatedPaid
                                )
                                    ? calculatedPaid
                                    : 0
                            )
                        );


                    const due =
                        Math.max(
                            0,
                            invoiceTotal
                            -
                            paid
                        );


                    const status =
                        invoice.status ===
                            "Cancelled"

                            ? "Cancelled"

                            : paid <= 0.0001

                                ? "Unpaid"

                                : due <= 0.0001

                                    ? "Paid"

                                    : "Partial";


                    db.prepare(`
                        UPDATE invoices

                        SET
                            paid_amount = ?,

                            due_amount = ?,

                            paid = ?,

                            status = ?,

                            updated_at =
                                datetime('now')

                        WHERE id = ?
                    `).run(
                        paid,
                        due,
                        paid,
                        status,
                        payment.invoice_id
                    );


                    /*
                     * Audit movement only.
                     *
                     * No Cash/Bank adjustment because
                     * Received/Deposited cheque has not
                     * yet been cleared.
                     */
                    const movement =
                        this.insertMovement({

                            transaction_date:
                                this.clean(
                                    input.transaction_date
                                ),

                            transaction_type:
                                "Cheque Bounce",

                            from_account_type:
                                "Cheque",

                            from_account_id:
                                null,

                            to_account_type:
                                "External",

                            to_account_id:
                                null,

                            amount:
                                this.money(
                                    payment.amount
                                ),

                            reference_type:
                                "Invoice Payment",

                            reference_id:
                                paymentId,

                            reference_number:
                                payment.cheque_number
                                ??
                                null,

                            note:
                                settlementNote,

                            created_by:
                                input.created_by
                                ??
                                null,
                        }) as Record<string, any>;


                    /*
                     * Preserve normal Finance Movement return
                     * shape while adding invoice refresh data.
                     */
                    /* SPECTRA_CUSTOMER_CHEQUE_BOUNCE_ACCOUNTING_V6B2A */

                    /*
                     * Bounced customer cheque:
                     *
                     * Original receipt becomes ineffective.
                     * Because the cheque was never cleared, there is
                     * no Bank/Cash accounting movement.
                     */
                    AccountingCoreService
                        .syncInvoicePaymentSource(
                            paymentId
                        );


                    /*
                     * "Cheque Bounce" finance row is audit-only.
                     * This explicitly keeps/marks its GL source as void.
                     */
                    AccountingCoreService
                        .syncFinanceMovementSource(
                            Number(
                                movement.id
                            )
                        );


                    return {
                        ...movement,

                        invoice_id:
                            payment.invoice_id,

                        invoice_paid:
                            paid,

                        invoice_due:
                            due,

                        invoice_status:
                            status,
                    };
                }
            );


        return run();
    }


    static transactions(
        limit:
            number = 500
    ) {

        this.ensureSchema();

        return getDb()
            .prepare(`
                SELECT
                    ft.*,


                    /* =========================================
                       DESCRIPTIVE FROM ACCOUNT
                    ========================================= */

                    CASE

                        WHEN
                            ft.from_account_type =
                                'Cash'

                        THEN
                            'Cash - Main Cash'


                        WHEN
                            ft.from_account_type =
                                'Bank'

                        THEN
                            TRIM(
                                CASE

                                    WHEN
                                        TRIM(
                                            COALESCE(
                                                from_bank.bank_name,
                                                ''
                                            )
                                        ) <> ''

                                    THEN
                                        TRIM(
                                            from_bank.bank_name
                                        )

                                    ELSE
                                        'Bank'

                                END

                                ||

                                CASE

                                    WHEN
                                        TRIM(
                                            COALESCE(
                                                from_bank.account_name,
                                                ''
                                            )
                                        ) <> ''

                                    THEN
                                        ' - '
                                        ||
                                        TRIM(
                                            from_bank.account_name
                                        )

                                    ELSE
                                        ''

                                END
                            )


                        WHEN
                            ft.from_account_type =
                                'Mobile Banking'

                        THEN
                            TRIM(
                                CASE

                                    WHEN
                                        TRIM(
                                            COALESCE(
                                                from_mobile.provider,
                                                ''
                                            )
                                        ) <> ''

                                    THEN
                                        TRIM(
                                            from_mobile.provider
                                        )

                                    ELSE
                                        'Mobile Banking'

                                END

                                ||

                                CASE

                                    WHEN
                                        TRIM(
                                            COALESCE(
                                                from_mobile.account_name,
                                                ''
                                            )
                                        ) <> ''

                                    THEN
                                        ' - '
                                        ||
                                        TRIM(
                                            from_mobile.account_name
                                        )

                                    ELSE
                                        ''

                                END
                            )


                        WHEN
                            ft.from_account_type =
                                'Cheque'

                        THEN
                            CASE

                                WHEN
                                    TRIM(
                                        COALESCE(
                                            ft.reference_number,
                                            ''
                                        )
                                    ) <> ''

                                THEN
                                    'Cheque - '
                                    ||
                                    TRIM(
                                        ft.reference_number
                                    )

                                ELSE
                                    'Cheque'

                            END


                        WHEN
                            ft.from_account_type =
                                'External'

                        THEN
                            'External'


                        ELSE
                            COALESCE(
                                NULLIF(
                                    TRIM(
                                        ft.from_account_type
                                    ),
                                    ''
                                ),
                                '-'
                            )

                    END AS from_account_label,


                    /* =========================================
                       DESCRIPTIVE TO ACCOUNT
                    ========================================= */

                    CASE

                        WHEN
                            ft.to_account_type =
                                'Cash'

                        THEN
                            'Cash - Main Cash'


                        WHEN
                            ft.to_account_type =
                                'Bank'

                        THEN
                            TRIM(
                                CASE

                                    WHEN
                                        TRIM(
                                            COALESCE(
                                                to_bank.bank_name,
                                                ''
                                            )
                                        ) <> ''

                                    THEN
                                        TRIM(
                                            to_bank.bank_name
                                        )

                                    ELSE
                                        'Bank'

                                END

                                ||

                                CASE

                                    WHEN
                                        TRIM(
                                            COALESCE(
                                                to_bank.account_name,
                                                ''
                                            )
                                        ) <> ''

                                    THEN
                                        ' - '
                                        ||
                                        TRIM(
                                            to_bank.account_name
                                        )

                                    ELSE
                                        ''

                                END
                            )


                        WHEN
                            ft.to_account_type =
                                'Mobile Banking'

                        THEN
                            TRIM(
                                CASE

                                    WHEN
                                        TRIM(
                                            COALESCE(
                                                to_mobile.provider,
                                                ''
                                            )
                                        ) <> ''

                                    THEN
                                        TRIM(
                                            to_mobile.provider
                                        )

                                    ELSE
                                        'Mobile Banking'

                                END

                                ||

                                CASE

                                    WHEN
                                        TRIM(
                                            COALESCE(
                                                to_mobile.account_name,
                                                ''
                                            )
                                        ) <> ''

                                    THEN
                                        ' - '
                                        ||
                                        TRIM(
                                            to_mobile.account_name
                                        )

                                    ELSE
                                        ''

                                END
                            )


                        WHEN
                            ft.to_account_type =
                                'Cheque'

                        THEN
                            CASE

                                WHEN
                                    TRIM(
                                        COALESCE(
                                            ft.reference_number,
                                            ''
                                        )
                                    ) <> ''

                                THEN
                                    'Cheque - '
                                    ||
                                    TRIM(
                                        ft.reference_number
                                    )

                                ELSE
                                    'Cheque'

                            END


                        WHEN
                            ft.to_account_type =
                                'External'

                        THEN
                            'External'


                        ELSE
                            COALESCE(
                                NULLIF(
                                    TRIM(
                                        ft.to_account_type
                                    ),
                                    ''
                                ),
                                '-'
                            )

                    END AS to_account_label


                FROM finance_transactions ft


                LEFT JOIN bank_accounts from_bank

                    ON
                        ft.from_account_type =
                            'Bank'

                        AND

                        from_bank.id =
                            ft.from_account_id


                LEFT JOIN bank_accounts to_bank

                    ON
                        ft.to_account_type =
                            'Bank'

                        AND

                        to_bank.id =
                            ft.to_account_id


                LEFT JOIN mobile_banking_accounts from_mobile

                    ON
                        ft.from_account_type =
                            'Mobile Banking'

                        AND

                        from_mobile.id =
                            ft.from_account_id


                LEFT JOIN mobile_banking_accounts to_mobile

                    ON
                        ft.to_account_type =
                            'Mobile Banking'

                        AND

                        to_mobile.id =
                            ft.to_account_id


                ORDER BY
                    ft.transaction_date DESC,
                    ft.id DESC

                LIMIT ?
            `)
            .all(
                Math.max(
                    1,
                    Math.min(
                        Number(limit) || 500,
                        1000
                    )
                )
            );
    }

}


export default FinanceService;
