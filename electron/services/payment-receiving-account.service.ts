import { getDb } from "../db/database";


export interface ReceivingAccountSelection {

    bank_account_id:
        number | null;

    mobile_banking_account_id:
        number | null;

    receiving_account_label:
        string | null;


    cheque_bank_name:
        string | null;

    cheque_branch_name:
        string | null;

    cheque_account_name:
        string | null;

    cheque_account_number:
        string | null;

    cheque_number:
        string | null;

    cheque_date:
        string | null;
}


export class PaymentReceivingAccountService {

    static ensureSchema():
        void {

        const db =
            getDb();


        /* =====================================================
           BANK ACCOUNT MASTER
        ===================================================== */

        db.exec(`
            CREATE TABLE IF NOT EXISTS bank_accounts
            (
                id INTEGER PRIMARY KEY AUTOINCREMENT,

                bank_name TEXT NOT NULL,

                account_name TEXT,

                account_number TEXT UNIQUE,

                opening_balance REAL DEFAULT 0
                    CHECK(opening_balance >= 0),

                branch TEXT,

                is_active INTEGER NOT NULL
                    DEFAULT 1
            )
        `);


        const bankColumns =
            new Set(
                (
                    db.prepare(
                        "PRAGMA table_info(bank_accounts)"
                    ).all() as Array<{
                        name:
                            string;
                    }>
                ).map(
                    (
                        row
                    ) =>
                        row.name
                )
            );


        if (
            !bankColumns.has(
                "branch"
            )
        ) {

            db.exec(`
                ALTER TABLE bank_accounts
                ADD COLUMN branch TEXT
            `);
        }


        if (
            !bankColumns.has(
                "is_active"
            )
        ) {

            db.exec(`
                ALTER TABLE bank_accounts
                ADD COLUMN is_active INTEGER
                    NOT NULL DEFAULT 1
            `);
        }


        /* =====================================================
           MOBILE BANKING ACCOUNT MASTER
        ===================================================== */

        db.exec(`
            CREATE TABLE IF NOT EXISTS
                mobile_banking_accounts
            (
                id INTEGER PRIMARY KEY AUTOINCREMENT,

                provider TEXT NOT NULL,

                account_name TEXT,

                account_number TEXT NOT NULL
                    UNIQUE,

                is_active INTEGER NOT NULL
                    DEFAULT 1,

                created_at TEXT NOT NULL
                    DEFAULT CURRENT_TIMESTAMP,

                updated_at TEXT NOT NULL
                    DEFAULT CURRENT_TIMESTAMP
            )
        `);


        /* =====================================================
           CANONICAL INVOICE PAYMENT EXTENSIONS
        ===================================================== */

        const paymentColumns =
            new Set(
                (
                    db.prepare(
                        "PRAGMA table_info(invoice_payments)"
                    ).all() as Array<{
                        name:
                            string;
                    }>
                ).map(
                    (
                        row
                    ) =>
                        row.name
                )
            );


        const addColumn =
            (
                name:
                    string,

                sql:
                    string
            ) => {

                if (
                    !paymentColumns.has(
                        name
                    )
                ) {

                    db.exec(
                        sql
                    );

                    paymentColumns.add(
                        name
                    );
                }
            };


        addColumn(
            "bank_account_id",
            `
                ALTER TABLE invoice_payments
                ADD COLUMN bank_account_id INTEGER
            `
        );


        addColumn(
            "mobile_banking_account_id",
            `
                ALTER TABLE invoice_payments
                ADD COLUMN mobile_banking_account_id INTEGER
            `
        );


        addColumn(
            "receiving_account_label",
            `
                ALTER TABLE invoice_payments
                ADD COLUMN receiving_account_label TEXT
            `
        );


        /*
         * SPECTRA_PAYMENTS_FIFO_GROUPED_DELETE_V1
         *
         * One customer receipt may be allocated to several
         * outstanding invoices. All rows created from that
         * receipt share one payment_group_id.
         */
        addColumn(
            "payment_group_id",
            `
                ALTER TABLE invoice_payments
                ADD COLUMN payment_group_id TEXT
            `
        );


        db.exec(`
            CREATE INDEX IF NOT EXISTS
                idx_invoice_payments_payment_group_id

            ON invoice_payments(
                payment_group_id
            )
        `);


        /*
         * SPECTRA CHEQUE PAYMENT DETAILS V1
         *
         * Store a snapshot of the cheque information.
         * Do not link these fields to our own bank master,
         * because the cheque may belong to any bank/account.
         */
        addColumn(
            "cheque_bank_name",
            `
                ALTER TABLE invoice_payments
                ADD COLUMN cheque_bank_name TEXT
            `
        );


        addColumn(
            "cheque_branch_name",
            `
                ALTER TABLE invoice_payments
                ADD COLUMN cheque_branch_name TEXT
            `
        );


        addColumn(
            "cheque_account_name",
            `
                ALTER TABLE invoice_payments
                ADD COLUMN cheque_account_name TEXT
            `
        );


        addColumn(
            "cheque_account_number",
            `
                ALTER TABLE invoice_payments
                ADD COLUMN cheque_account_number TEXT
            `
        );


        addColumn(
            "cheque_number",
            `
                ALTER TABLE invoice_payments
                ADD COLUMN cheque_number TEXT
            `
        );


        addColumn(
            "cheque_date",
            `
                ALTER TABLE invoice_payments
                ADD COLUMN cheque_date TEXT
            `
        );


        db.exec(`
            CREATE INDEX IF NOT EXISTS
                idx_invoice_payments_bank_account

            ON invoice_payments(
                bank_account_id
            )
        `);


        db.exec(`
            CREATE INDEX IF NOT EXISTS
                idx_invoice_payments_mobile_account

            ON invoice_payments(
                mobile_banking_account_id
            )
        `);


        db.exec(`
            CREATE INDEX IF NOT EXISTS
                idx_invoice_payments_cheque_number

            ON invoice_payments(
                cheque_number
            )
        `);
    }


    static emptySelection():
        ReceivingAccountSelection {

        return {

            bank_account_id:
                null,

            mobile_banking_account_id:
                null,

            receiving_account_label:
                null,

            cheque_bank_name:
                null,

            cheque_branch_name:
                null,

            cheque_account_name:
                null,

            cheque_account_number:
                null,

            cheque_number:
                null,

            cheque_date:
                null,
        };
    }


    static listBankAccounts() {

        this.ensureSchema();


        return getDb()
            .prepare(`
                SELECT
                    id,
                    bank_name,
                    account_name,
                    account_number,
                    branch,
                    is_active

                FROM bank_accounts

                WHERE
                    COALESCE(
                        is_active,
                        1
                    ) = 1

                ORDER BY
                    bank_name,
                    account_name,
                    account_number
            `)
            .all();
    }


    static listMobileBankingAccounts() {

        this.ensureSchema();


        return getDb()
            .prepare(`
                SELECT
                    id,
                    provider,
                    account_name,
                    account_number,
                    is_active

                FROM mobile_banking_accounts

                WHERE is_active = 1

                ORDER BY
                    provider,
                    account_name,
                    account_number
            `)
            .all();
    }


    static validatePaymentSelection(
        payment:
            any
    ): ReceivingAccountSelection {

        this.ensureSchema();

        const db =
            getDb();


        const method =
            String(
                payment?.payment_method
                ||
                ""
            ).trim();


        /* =====================================================
           BANK
        ===================================================== */

        if (
            method ===
            "Bank"
        ) {

            const id =
                Number(
                    payment
                        ?.bank_account_id
                );


            if (
                !Number.isInteger(
                    id
                )
                ||
                id <= 0
            ) {

                throw new Error(
                    "Select the Bank Account where this payment was received."
                );
            }


            const account =
                db.prepare(`
                    SELECT
                        id,
                        bank_name,
                        account_name,
                        account_number,
                        branch

                    FROM bank_accounts

                    WHERE
                        id = ?

                        AND
                        COALESCE(
                            is_active,
                            1
                        ) = 1

                    LIMIT 1
                `)
                .get(
                    id
                ) as any;


            if (!account) {

                throw new Error(
                    "Selected Bank Account is unavailable or inactive."
                );
            }


            const accountNumber =
                String(
                    account.account_number
                    ||
                    ""
                ).trim();


            if (!accountNumber) {

                throw new Error(
                    "Selected Bank Account has no Account Number configured."
                );
            }


            const result =
                this.emptySelection();


            result.bank_account_id =
                Number(
                    account.id
                );


            result.receiving_account_label =
                [
                    account.bank_name,
                    account.account_name,
                    account.branch,
                    `A/C ${accountNumber}`,
                ]
                    .filter(
                        Boolean
                    )
                    .join(
                        " | "
                    );


            return result;
        }


        /* =====================================================
           MOBILE BANKING
        ===================================================== */

        if (
            method ===
            "Mobile Banking"
        ) {

            const id =
                Number(
                    payment
                        ?.mobile_banking_account_id
                );


            if (
                !Number.isInteger(
                    id
                )
                ||
                id <= 0
            ) {

                throw new Error(
                    "Select the Mobile Banking Account where this payment was received."
                );
            }


            const account =
                db.prepare(`
                    SELECT
                        id,
                        provider,
                        account_name,
                        account_number

                    FROM mobile_banking_accounts

                    WHERE
                        id = ?

                        AND
                        is_active = 1

                    LIMIT 1
                `)
                .get(
                    id
                ) as any;


            if (!account) {

                throw new Error(
                    "Selected Mobile Banking Account is unavailable or inactive."
                );
            }


            const result =
                this.emptySelection();


            result.mobile_banking_account_id =
                Number(
                    account.id
                );


            result.receiving_account_label =
                [
                    account.provider,
                    account.account_name,
                    account.account_number,
                ]
                    .filter(
                        Boolean
                    )
                    .join(
                        " | "
                    );


            return result;
        }


        /* =====================================================
           CHEQUE
        ===================================================== */

        if (
            method ===
            "Cheque"
        ) {

            const bankName =
                String(
                    payment?.cheque_bank_name
                    ||
                    ""
                ).trim();


            const branchName =
                String(
                    payment?.cheque_branch_name
                    ||
                    ""
                ).trim();


            const accountName =
                String(
                    payment?.cheque_account_name
                    ||
                    ""
                ).trim();


            const accountNumber =
                String(
                    payment?.cheque_account_number
                    ||
                    ""
                ).trim();


            const chequeNumber =
                String(
                    payment?.cheque_number
                    ||
                    ""
                ).trim();


            const chequeDate =
                String(
                    payment?.cheque_date
                    ||
                    ""
                ).trim();


            if (!bankName) {

                throw new Error(
                    "Cheque Bank Name is required."
                );
            }


            if (!branchName) {

                throw new Error(
                    "Cheque Branch Name is required."
                );
            }


            if (!accountName) {

                throw new Error(
                    "Cheque Account Name is required."
                );
            }


            if (!accountNumber) {

                throw new Error(
                    "Cheque Account Number is required."
                );
            }


            if (!chequeNumber) {

                throw new Error(
                    "Cheque Number is required."
                );
            }


            if (!chequeDate) {

                throw new Error(
                    "Cheque Date is required."
                );
            }


            const result =
                this.emptySelection();


            result.cheque_bank_name =
                bankName;

            result.cheque_branch_name =
                branchName;

            result.cheque_account_name =
                accountName;

            result.cheque_account_number =
                accountNumber;

            result.cheque_number =
                chequeNumber;

            result.cheque_date =
                chequeDate;


            result.receiving_account_label =
                [
                    bankName,
                    branchName,
                    accountName,
                    `A/C ${accountNumber}`,
                    `Cheque ${chequeNumber}`,
                ]
                    .filter(
                        Boolean
                    )
                    .join(
                        " | "
                    );


            return result;
        }


        /* =====================================================
           CASH
        ===================================================== */

        return this.emptySelection();
    }


    static attachToInvoicePayment(
        paymentId:
            number,

        selection:
            ReceivingAccountSelection
    ):
        void {

        this.ensureSchema();


        const id =
            Number(
                paymentId
            );


        if (
            !Number.isInteger(
                id
            )
            ||
            id <= 0
        ) {

            throw new Error(
                "Valid Payment ID is required for receiving account linkage."
            );
        }


        getDb()
            .prepare(`
                UPDATE invoice_payments

                SET
                    bank_account_id = ?,

                    mobile_banking_account_id = ?,

                    receiving_account_label = ?,

                    cheque_bank_name = ?,

                    cheque_branch_name = ?,

                    cheque_account_name = ?,

                    cheque_account_number = ?,

                    cheque_number = ?,

                    cheque_date = ?

                WHERE id = ?
            `)
            .run(
                selection
                    .bank_account_id,

                selection
                    .mobile_banking_account_id,

                selection
                    .receiving_account_label,

                selection
                    .cheque_bank_name,

                selection
                    .cheque_branch_name,

                selection
                    .cheque_account_name,

                selection
                    .cheque_account_number,

                selection
                    .cheque_number,

                selection
                    .cheque_date,

                id
            );
    }
}


export default PaymentReceivingAccountService;
