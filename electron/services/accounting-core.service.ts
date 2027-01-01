import {
    getDb,
} from "../db/database";

import PurchaseCogsService from "./purchase-cogs.service";

import JournalPostingService from "./journal-posting.service";


type AccountingReportInput = {
    from_date?:
        string |
        null;

    to_date?:
        string |
        null;
};


type SourceLine = {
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
};


type SystemAccount = {
    code:
        string;

    name:
        string;

    type:
        "Asset" |
        "Liability" |
        "Equity" |
        "Revenue" |
        "Expense" |
        "COGS";

    subtype:
        string;

    normal:
        "Debit" |
        "Credit";

    key:
        string;

    parent_key?:
        string |
        null;

    postable:
        number;
};


const SYSTEM_ACCOUNTS:
    SystemAccount[] = [
        {
            code: "1000",
            name: "Assets",
            type: "Asset",
            subtype: "Root",
            normal: "Debit",
            key: "ASSET_ROOT",
            postable: 0,
        },
        {
            code: "1100",
            name: "Cash and Cash Equivalents",
            type: "Asset",
            subtype: "Current Asset",
            normal: "Debit",
            key: "CASH_EQ",
            parent_key: "ASSET_ROOT",
            postable: 0,
        },
        {
            code: "1110",
            name: "Cash",
            type: "Asset",
            subtype: "Cash",
            normal: "Debit",
            key: "CASH",
            parent_key: "CASH_EQ",
            postable: 1,
        },
        {
            code: "1120",
            name: "Bank",
            type: "Asset",
            subtype: "Bank",
            normal: "Debit",
            key: "BANK",
            parent_key: "CASH_EQ",
            postable: 1,
        },
        {
            code: "1130",
            name: "Mobile Banking",
            type: "Asset",
            subtype: "Mobile Banking",
            normal: "Debit",
            key: "MOBILE",
            parent_key: "CASH_EQ",
            postable: 1,
        },
        {
            code: "1140",
            name: "Cheques Receivable",
            type: "Asset",
            subtype: "Current Asset",
            normal: "Debit",
            key: "CHEQUES_RECEIVABLE",
            parent_key: "ASSET_ROOT",
            postable: 1,
        },
        {
            code: "1200",
            name: "Accounts Receivable",
            type: "Asset",
            subtype: "Receivable",
            normal: "Debit",
            key: "AR",
            parent_key: "ASSET_ROOT",
            postable: 1,
        },
        {
            code: "1250",
            name: "Supplier Advances",
            type: "Asset",
            subtype: "Advance",
            normal: "Debit",
            key: "SUPPLIER_ADVANCES",
            parent_key: "ASSET_ROOT",
            postable: 1,
        },
        {
            code: "1500",
            name: "Property, Plant and Equipment",
            type: "Asset",
            subtype: "Fixed Asset",
            normal: "Debit",
            key: "FIXED_ASSETS",
            parent_key: "ASSET_ROOT",
            postable: 1,
        },
        {
            code: "1590",
            name: "Accumulated Depreciation",
            type: "Asset",
            subtype: "Contra Asset",
            normal: "Credit",
            key: "ACCUM_DEPR",
            parent_key: "ASSET_ROOT",
            postable: 1,
        },
        {
            code: "2000",
            name: "Liabilities",
            type: "Liability",
            subtype: "Root",
            normal: "Credit",
            key: "LIABILITY_ROOT",
            postable: 0,
        },
        {
            code: "2100",
            name: "Accounts Payable",
            type: "Liability",
            subtype: "Payable",
            normal: "Credit",
            key: "AP",
            parent_key: "LIABILITY_ROOT",
            postable: 1,
        },
        {
            code: "2120",
            name: "Accrued Expenses and Other Payables",
            type: "Liability",
            subtype: "Current Liability",
            normal: "Credit",
            key: "ACCRUED_EXPENSES",
            parent_key: "LIABILITY_ROOT",
            postable: 1,
        },
        {
            code: "2150",
            name: "Customer Advances",
            type: "Liability",
            subtype: "Current Liability",
            normal: "Credit",
            key: "CUSTOMER_ADVANCES",
            parent_key: "LIABILITY_ROOT",
            postable: 1,
        },
        {
            code: "2200",
            name: "Loans and Other Liabilities",
            type: "Liability",
            subtype: "Loan",
            normal: "Credit",
            key: "LOANS",
            parent_key: "LIABILITY_ROOT",
            postable: 1,
        },
        {
            code: "2300",
            name: "VAT and Tax Payable",
            type: "Liability",
            subtype: "Tax Payable",
            normal: "Credit",
            key: "TAX_PAYABLE",
            parent_key: "LIABILITY_ROOT",
            postable: 1,
        },
        {
            code: "3000",
            name: "Equity",
            type: "Equity",
            subtype: "Root",
            normal: "Credit",
            key: "EQUITY_ROOT",
            postable: 0,
        },
        {
            code: "3100",
            name: "Owner Capital",
            type: "Equity",
            subtype: "Capital",
            normal: "Credit",
            key: "OWNER_CAPITAL",
            parent_key: "EQUITY_ROOT",
            postable: 1,
        },
        {
            code: "3150",
            name: "Opening Balance Equity",
            type: "Equity",
            subtype: "Opening Balance",
            normal: "Credit",
            key: "OPENING_EQUITY",
            parent_key: "EQUITY_ROOT",
            postable: 1,
        },
        {
            code: "3200",
            name: "Retained Earnings",
            type: "Equity",
            subtype: "Retained Earnings",
            normal: "Credit",
            key: "RETAINED_EARNINGS",
            parent_key: "EQUITY_ROOT",
            postable: 1,
        },
        {
            code: "4000",
            name: "Revenue",
            type: "Revenue",
            subtype: "Root",
            normal: "Credit",
            key: "REVENUE_ROOT",
            postable: 0,
        },
        {
            code: "4100",
            name: "Sales and Service Revenue",
            type: "Revenue",
            subtype: "Operating Revenue",
            normal: "Credit",
            key: "SALES_REVENUE",
            parent_key: "REVENUE_ROOT",
            postable: 1,
        },
        {
            code: "4900",
            name: "Other Income",
            type: "Revenue",
            subtype: "Other Income",
            normal: "Credit",
            key: "OTHER_INCOME",
            parent_key: "REVENUE_ROOT",
            postable: 1,
        },
        {
            code: "5000",
            name: "Cost of Goods Sold",
            type: "COGS",
            subtype: "Root",
            normal: "Debit",
            key: "COGS_ROOT",
            postable: 0,
        },
        {
            code: "5100",
            name: "Purchases and Cost of Sales",
            type: "COGS",
            subtype: "Cost of Sales",
            normal: "Debit",
            key: "PURCHASES_COGS",
            parent_key: "COGS_ROOT",
            postable: 1,
        },
        {
            code: "6000",
            name: "Expenses",
            type: "Expense",
            subtype: "Root",
            normal: "Debit",
            key: "EXPENSE_ROOT",
            postable: 0,
        },
        {
            code: "6100",
            name: "Operating Expenses",
            type: "Expense",
            subtype: "Operating Expense",
            normal: "Debit",
            key: "OPERATING_EXPENSES",
            parent_key: "EXPENSE_ROOT",
            postable: 1,
        },
        {
            code: "6200",
            name: "Interest Expense",
            type: "Expense",
            subtype: "Finance Cost",
            normal: "Debit",
            key: "INTEREST_EXPENSE",
            parent_key: "EXPENSE_ROOT",
            postable: 1,
        },
        {
            code: "6300",
            name: "Payroll Expense",
            type: "Expense",
            subtype: "Payroll",
            normal: "Debit",
            key: "PAYROLL_EXPENSE",
            parent_key: "EXPENSE_ROOT",
            postable: 1,
        },
    ];


export class AccountingCoreService {

    private static money(
        value:
            unknown
    ):
        number {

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

        return Number(
            number.toFixed(
                2
            )
        );
    }


    private static today() {

        return new Date()
            .toISOString()
            .slice(
                0,
                10
            );
    }


    private static cleanDate(
        value:
            unknown
    ):
        string |
        null {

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

        return match
            ? match[1]
            : null;
    }


    private static tableExists(
        db:
            any,
        tableName:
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
                tableName
            );

        return Boolean(
            row?.found
        );
    }


    private static countRows(
        db:
            any,
        tableName:
            string
    ) {

        if (
            !this.tableExists(
                db,
                tableName
            )
        ) {
            return 0;
        }

        const allowed =
            new Set([
                "assets",
                "employee_payments",
                "partner_transactions",
                "supplier_ledger_entries",
                "liability_transactions",
            ]);

        if (
            !allowed.has(
                tableName
            )
        ) {
            return 0;
        }

        const row =
            db.prepare(
                `SELECT COUNT(*) AS total FROM ${tableName}`
            ).get();

        return Number(
            row?.total
            ??
            0
        );
    }


    static ensureSchema() {

        const db =
            getDb();

        db.exec(`
            CREATE TABLE IF NOT EXISTS chart_of_accounts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                account_code TEXT NOT NULL UNIQUE,
                account_name TEXT NOT NULL,
                account_type TEXT NOT NULL
                    CHECK(account_type IN (
                        'Asset',
                        'Liability',
                        'Equity',
                        'Revenue',
                        'Expense',
                        'COGS'
                    )),
                account_subtype TEXT,
                normal_balance TEXT NOT NULL
                    CHECK(normal_balance IN ('Debit', 'Credit')),
                parent_id INTEGER,
                system_key TEXT UNIQUE,
                is_system INTEGER NOT NULL DEFAULT 0,
                is_postable INTEGER NOT NULL DEFAULT 1,
                is_active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(parent_id)
                    REFERENCES chart_of_accounts(id)
            );

            CREATE INDEX IF NOT EXISTS idx_chart_accounts_type
            ON chart_of_accounts(account_type, is_active);

            CREATE INDEX IF NOT EXISTS idx_chart_accounts_parent
            ON chart_of_accounts(parent_id, account_code);

            CREATE TABLE IF NOT EXISTS journal_entries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                entry_number TEXT NOT NULL UNIQUE,
                entry_date TEXT NOT NULL,
                memo TEXT,
                reference TEXT,
                source_type TEXT,
                source_id INTEGER,
                status TEXT NOT NULL DEFAULT 'Posted'
                    CHECK(status IN ('Draft', 'Posted', 'Voided')),
                created_by INTEGER,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(source_type, source_id)
            );

            CREATE INDEX IF NOT EXISTS idx_journal_entries_date
            ON journal_entries(entry_date, status);

            CREATE INDEX IF NOT EXISTS idx_journal_entries_source
            ON journal_entries(source_type, source_id, status);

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
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CHECK(debit >= 0),
                CHECK(credit >= 0),
                CHECK(
                    (debit > 0 AND credit = 0)
                    OR
                    (credit > 0 AND debit = 0)
                ),
                FOREIGN KEY(journal_entry_id)
                    REFERENCES journal_entries(id)
                    ON DELETE CASCADE,
                FOREIGN KEY(account_id)
                    REFERENCES chart_of_accounts(id)
            );

            CREATE INDEX IF NOT EXISTS idx_journal_lines_entry
            ON journal_entry_lines(journal_entry_id, line_order);

            CREATE INDEX IF NOT EXISTS idx_journal_lines_account
            ON journal_entry_lines(account_id, journal_entry_id);

            CREATE VIEW IF NOT EXISTS general_ledger AS
            SELECT
                jel.id AS line_id,
                je.id AS journal_entry_id,
                je.entry_number,
                je.entry_date,
                je.memo,
                je.reference AS journal_reference,
                je.source_type,
                je.source_id,
                je.status,
                jel.line_order,
                coa.id AS account_id,
                coa.account_code,
                coa.account_name,
                coa.account_type,
                coa.account_subtype,
                coa.normal_balance,
                jel.description,
                jel.debit,
                jel.credit,
                jel.party_type,
                jel.party_id,
                jel.reference AS line_reference
            FROM journal_entry_lines jel
            INNER JOIN journal_entries je
                ON je.id = jel.journal_entry_id
            INNER JOIN chart_of_accounts coa
                ON coa.id = jel.account_id;
        `);

        const findAccount =
            db.prepare(`
                SELECT id
                FROM chart_of_accounts
                WHERE system_key = ?
                LIMIT 1
            `);

        const upsert =
            db.prepare(`
                INSERT INTO chart_of_accounts (
                    account_code,
                    account_name,
                    account_type,
                    account_subtype,
                    normal_balance,
                    parent_id,
                    system_key,
                    is_system,
                    is_postable,
                    is_active
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, 1)
                ON CONFLICT(account_code)
                DO UPDATE SET
                    account_name = excluded.account_name,
                    account_type = excluded.account_type,
                    account_subtype = excluded.account_subtype,
                    normal_balance = excluded.normal_balance,
                    parent_id = excluded.parent_id,
                    system_key = excluded.system_key,
                    is_system = 1,
                    is_postable = excluded.is_postable,
                    is_active = 1,
                    updated_at = CURRENT_TIMESTAMP
            `);

        const seed =
            db.transaction(
                () => {

                    for (
                        const account
                        of SYSTEM_ACCOUNTS
                    ) {

                        let parentId:
                            number |
                            null =
                                null;

                        if (
                            account.parent_key
                        ) {

                            const parent =
                                findAccount.get(
                                    account.parent_key
                                ) as any;

                            if (
                                !parent?.id
                            ) {
                                throw new Error(
                                    `Accounting parent account is missing: ${account.parent_key}`
                                );
                            }

                            parentId =
                                Number(
                                    parent.id
                                );
                        }

                        upsert.run(
                            account.code,
                            account.name,
                            account.type,
                            account.subtype,
                            account.normal,
                            parentId,
                            account.key,
                            account.postable
                        );
                    }
                }
            );

        seed();
    
        /* SPECTRA_JOURNAL_KERNEL_READY_V6C4B1 */
        JournalPostingService.ensureSchema(
            db
        );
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
                `Accounting system account is unavailable: ${systemKey}`
            );
        }

        return Number(
            row.id
        );
    }


    private static voidSource(
        db:
            any,
        sourceType:
            string,
        sourceId:
            number
    ) {
        return JournalPostingService
            .voidSource(
                db,
                sourceType,
                sourceId
            )
            .voided;
    }


    private static postSource(
        db:
            any,
        input:
            {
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
                    SourceLine[];
            }
    ) {
        return JournalPostingService
            .postSource(
                db,
                input
            )
            .journal_id;
    }


    private static financeKey(
        value:
            unknown
    ):
        string |
        null {

        const text =
            String(
                value
                ??
                ""
            ).toLowerCase();

        if (
            text.includes(
                "mobile"
            )
            ||
            text.includes(
                "bkash"
            )
            ||
            text.includes(
                "nagad"
            )
            ||
            text.includes(
                "rocket"
            )
            ||
            text.includes(
                "upay"
            )
        ) {
            return "MOBILE";
        }

        if (
            text.includes(
                "bank"
            )
        ) {
            return "BANK";
        }

        if (
            text.includes(
                "cash"
            )
        ) {
            return "CASH";
        }

        return null;
    }


    /* SPECTRA_CUSTOMER_CHEQUE_RECEIPT_ACCOUNT_V6B2A */
    private static receiptAccountKey(
        row:
            any
    ) {

        const method =
            String(
                row?.payment_method
                ??
                row?.method
                ??
                ""
            ).toLowerCase();


        /*
         * Customer cheque lifecycle:
         *
         * Receipt:
         *   Dr Cheques Receivable
         *   Cr Accounts Receivable
         *
         * A later Cheque Clear movement transfers:
         *   Dr Bank/Cash
         *   Cr Cheques Receivable
         *
         * Therefore the original receipt journal must NEVER
         * be rewritten from Cheques Receivable to Bank merely
         * because the cheque later becomes Cleared.
         */
        if (
            method.includes(
                "cheque"
            )
            ||
            method.includes(
                "check"
            )
        ) {

            return "CHEQUES_RECEIVABLE";
        }


        if (
            row?.mobile_banking_account_id
            ||
            method.includes(
                "mobile"
            )
            ||
            method.includes(
                "bkash"
            )
            ||
            method.includes(
                "nagad"
            )
            ||
            method.includes(
                "rocket"
            )
            ||
            String(
                row?.provider
                ??
                ""
            ).trim()
        ) {

            return "MOBILE";
        }


        if (
            row?.bank_account_id
            ||
            method.includes(
                "bank"
            )
        ) {

            return "BANK";
        }


        return "CASH";
    }


    /* SPECTRA_WRITE_TIME_INVOICE_ACCOUNTING_V6B1 */
    static syncSalesInvoiceSource(sourceIdValue: unknown) {
        this.ensureSchema();

        const db = getDb();
        const sourceId = Number(sourceIdValue);

        if (!Number.isInteger(sourceId) || sourceId <= 0) {
            throw new Error("Invalid Sales Invoice accounting source ID.");
        }

        const run = db.transaction(() => {
            const row = db.prepare(`
                SELECT
                    id,
                    invoice_number,
                    invoice_date,
                    customer_id,
                    total_amount,
                    total,
                    tax,
                    status,
                    created_by
                FROM invoices
                WHERE id = ?
                LIMIT 1
            `).get(sourceId) as any;

            if (!row) {
                return {
                    posted: 0,
                    voided: this.voidSource(
                        db,
                        "SALES_INVOICE",
                        sourceId
                    ) ? 1 : 0,
                };
            }

            const status =
                String(row.status ?? "").toLowerCase();

            const total =
                this.money(
                    Number(row.total_amount)
                    ||
                    Number(row.total)
                    ||
                    0
                );

            if (
                total <= 0
                ||
                status.includes("cancel")
                ||
                status.includes("void")
                ||
                status.includes("delete")
            ) {
                return {
                    posted: 0,
                    voided: this.voidSource(
                        db,
                        "SALES_INVOICE",
                        sourceId
                    ) ? 1 : 0,
                };
            }

            const tax =
                Math.min(
                    total,
                    Math.max(
                        0,
                        this.money(row.tax)
                    )
                );

            const revenue =
                this.money(total - tax);

            const lines: SourceLine[] = [
                {
                    system_key: "AR",
                    debit: total,
                    party_type: "Customer",
                    party_id: row.customer_id
                        ? Number(row.customer_id)
                        : null,
                },
            ];

            if (revenue > 0) {
                lines.push({
                    system_key: "SALES_REVENUE",
                    credit: revenue,
                });
            }

            if (tax > 0) {
                lines.push({
                    system_key: "TAX_PAYABLE",
                    credit: tax,
                });
            }

            this.postSource(db, {
                source_type: "SALES_INVOICE",
                source_id: sourceId,
                entry_date: row.invoice_date,
                memo: `Sales invoice ${row.invoice_number ?? row.id}`,
                reference: row.invoice_number ?? null,
                created_by: row.created_by ?? null,
                lines,
            });

            const journal = db.prepare(`
                SELECT id
                FROM journal_entries
                WHERE source_type = 'SALES_INVOICE'
                  AND source_id = ?
                  AND status = 'Posted' AND is_current = 1
                LIMIT 1
            `).get(sourceId) as any;

            if (!journal?.id) {
                throw new Error(
                    `Sales Invoice #${sourceId} accounting journal was not posted.`
                );
            }

            return {
                posted: 1,
                voided: 0,
            };
        });

        return run();
    }


    static syncInvoicePaymentSource(sourceIdValue: unknown) {
        this.ensureSchema();

        const db = getDb();
        const sourceId = Number(sourceIdValue);

        if (!Number.isInteger(sourceId) || sourceId <= 0) {
            throw new Error("Invalid Invoice Payment accounting source ID.");
        }

        const run = db.transaction(() => {
            const row = db.prepare(`
                SELECT
                    id,
                    invoice_id,
                    payment_date,
                    amount,
                    payment_method,
                    reference,
                    receipt_number,
                    bank_account_id,
                    mobile_banking_account_id,
                    cheque_status,
                    cheque_deposit_bank_account_id,
                    cheque_cleared_bank_account_id,
                    created_by
                FROM invoice_payments
                WHERE id = ?
                LIMIT 1
            `).get(sourceId) as any;

            if (!row) {
                return {
                    posted: 0,
                    voided: this.voidSource(
                        db,
                        "INVOICE_PAYMENT",
                        sourceId
                    ) ? 1 : 0,
                };
            }

            const amount =
                this.money(row.amount);

            const method =
                String(
                    row.payment_method
                    ??
                    ""
                ).toLowerCase();

            const chequeStatus =
                String(
                    row.cheque_status
                    ??
                    ""
                ).toLowerCase();

            const bounced =
                (
                    method.includes("cheque")
                    ||
                    method.includes("check")
                )
                &&
                (
                    chequeStatus.includes("bounce")
                    ||
                    chequeStatus.includes("cancel")
                    ||
                    chequeStatus.includes("void")
                );

            if (amount <= 0 || bounced) {
                return {
                    posted: 0,
                    voided: this.voidSource(
                        db,
                        "INVOICE_PAYMENT",
                        sourceId
                    ) ? 1 : 0,
                };
            }

            this.postSource(db, {
                source_type: "INVOICE_PAYMENT",
                source_id: sourceId,
                entry_date: row.payment_date,
                memo: `Customer receipt for invoice #${row.invoice_id}`,
                reference:
                    row.receipt_number
                    ||
                    row.reference
                    ||
                    null,
                created_by: row.created_by ?? null,
                lines: [
                    {
                        system_key: this.receiptAccountKey(row),
                        debit: amount,
                    },
                    {
                        system_key: "AR",
                        credit: amount,
                    },
                ],
            });

            const journal = db.prepare(`
                SELECT id
                FROM journal_entries
                WHERE source_type = 'INVOICE_PAYMENT'
                  AND source_id = ?
                  AND status = 'Posted' AND is_current = 1
                LIMIT 1
            `).get(sourceId) as any;

            if (!journal?.id) {
                throw new Error(
                    `Invoice Payment #${sourceId} accounting journal was not posted.`
                );
            }

            return {
                posted: 1,
                voided: 0,
            };
        });

        return run();
    }

    /* SPECTRA_FINANCE_MOVEMENT_TARGETED_SYNC_V6B2A */
    /* =====================================================
       SPECTRA_EXPENSE_WRITE_TIME_ACCOUNTING_V6B2B
    ===================================================== */


    /* =====================================================
       SPECTRA_OPENING_CUSTOMER_SUPPLIER_TARGETED_V6B3A
    ===================================================== */

    private static syncOpeningCustomerSourceInDb(
        db: any,
        sourceIdValue: unknown
    ) {

        const sourceId =
            Number(
                sourceIdValue
            );


        if (
            !Number.isInteger(
                sourceId
            )
            ||
            sourceId <= 0
        ) {

            throw new Error(
                "Invalid Customer Opening Source ID."
            );
        }


        const row =
            db.prepare(`
                SELECT
                    id,
                    name,
                    opening_balance,
                    opening_balance_type,
                    created_by,
                    created_at

                FROM customers

                WHERE id = ?

                LIMIT 1
            `).get(
                sourceId
            ) as any;


        if (!row) {

            return {
                posted:
                    0,

                voided:
                    this.voidSource(
                        db,
                        "OPENING_CUSTOMER",
                        sourceId
                    )
                        ? 1
                        : 0,
            };
        }


        const amount =
            Math.abs(
                this.money(
                    row.opening_balance
                )
            );


        if (
            amount <= 0
        ) {

            return {
                posted:
                    0,

                voided:
                    this.voidSource(
                        db,
                        "OPENING_CUSTOMER",
                        sourceId
                    )
                        ? 1
                        : 0,
            };
        }


        const type =
            String(
                row.opening_balance_type
                ??
                "Due"
            ).toLowerCase();


        const advance =
            type.includes(
                "advance"
            )
            ||
            type.includes(
                "credit"
            )
            ||
            type.includes(
                "received"
            );


        this.postSource(
            db,
            {
                source_type:
                    "OPENING_CUSTOMER",

                source_id:
                    sourceId,

                entry_date:
                    row.created_at,

                memo:
                    `Customer opening balance - ${row.name ?? "Customer"}`,

                created_by:
                    row.created_by
                    ??
                    null,

                lines:
                    advance
                        ? [
                            {
                                system_key:
                                    "OPENING_EQUITY",

                                debit:
                                    amount,
                            },
                            {
                                system_key:
                                    "CUSTOMER_ADVANCES",

                                credit:
                                    amount,

                                party_type:
                                    "Customer",

                                party_id:
                                    sourceId,
                            },
                        ]
                        : [
                            {
                                system_key:
                                    "AR",

                                debit:
                                    amount,

                                party_type:
                                    "Customer",

                                party_id:
                                    sourceId,
                            },
                            {
                                system_key:
                                    "OPENING_EQUITY",

                                credit:
                                    amount,
                            },
                        ],
            }
        );


        const journal =
            db.prepare(`
                SELECT id

                FROM journal_entries

                WHERE source_type =
                        'OPENING_CUSTOMER'

                  AND source_id = ?

                  AND status =
                        'Posted' AND is_current = 1

                LIMIT 1
            `).get(
                sourceId
            ) as any;


        if (!journal?.id) {

            throw new Error(
                `Customer Opening #${sourceId} accounting journal was not posted.`
            );
        }


        return {
            posted:
                1,

            voided:
                0,
        };
    }


    static syncOpeningCustomerSource(
        sourceIdValue:
            unknown
    ) {

        this.ensureSchema();


        const db =
            getDb();


        const run =
            db.transaction(
                () =>
                    this.syncOpeningCustomerSourceInDb(
                        db,
                        sourceIdValue
                    )
            );


        return run();
    }


    private static syncOpeningSupplierSourceInDb(
        db: any,
        sourceIdValue: unknown
    ) {

        const sourceId =
            Number(
                sourceIdValue
            );


        if (
            !Number.isInteger(
                sourceId
            )
            ||
            sourceId <= 0
        ) {

            throw new Error(
                "Invalid Supplier Opening Source ID."
            );
        }


        const row =
            db.prepare(`
                SELECT
                    id,
                    name,
                    opening_balance,
                    opening_balance_type,
                    created_by,
                    created_at

                FROM suppliers

                WHERE id = ?

                LIMIT 1
            `).get(
                sourceId
            ) as any;


        if (!row) {

            return {
                posted:
                    0,

                voided:
                    this.voidSource(
                        db,
                        "OPENING_SUPPLIER",
                        sourceId
                    )
                        ? 1
                        : 0,
            };
        }


        const amount =
            Math.abs(
                this.money(
                    row.opening_balance
                )
            );


        if (
            amount <= 0
        ) {

            return {
                posted:
                    0,

                voided:
                    this.voidSource(
                        db,
                        "OPENING_SUPPLIER",
                        sourceId
                    )
                        ? 1
                        : 0,
            };
        }


        const type =
            String(
                row.opening_balance_type
                ??
                "Payable"
            ).toLowerCase();


        const advance =
            type.includes(
                "advance"
            )
            ||
            type.includes(
                "receiv"
            )
            ||
            type.includes(
                "debit"
            );


        this.postSource(
            db,
            {
                source_type:
                    "OPENING_SUPPLIER",

                source_id:
                    sourceId,

                entry_date:
                    row.created_at,

                memo:
                    `Supplier opening balance - ${row.name ?? "Supplier"}`,

                created_by:
                    row.created_by
                    ??
                    null,

                lines:
                    advance
                        ? [
                            {
                                system_key:
                                    "SUPPLIER_ADVANCES",

                                debit:
                                    amount,

                                party_type:
                                    "Supplier",

                                party_id:
                                    sourceId,
                            },
                            {
                                system_key:
                                    "OPENING_EQUITY",

                                credit:
                                    amount,
                            },
                        ]
                        : [
                            {
                                system_key:
                                    "OPENING_EQUITY",

                                debit:
                                    amount,
                            },
                            {
                                system_key:
                                    "AP",

                                credit:
                                    amount,

                                party_type:
                                    "Supplier",

                                party_id:
                                    sourceId,
                            },
                        ],
            }
        );


        const journal =
            db.prepare(`
                SELECT id

                FROM journal_entries

                WHERE source_type =
                        'OPENING_SUPPLIER'

                  AND source_id = ?

                  AND status =
                        'Posted' AND is_current = 1

                LIMIT 1
            `).get(
                sourceId
            ) as any;


        if (!journal?.id) {

            throw new Error(
                `Supplier Opening #${sourceId} accounting journal was not posted.`
            );
        }


        return {
            posted:
                1,

            voided:
                0,
        };
    }


    static syncOpeningSupplierSource(
        sourceIdValue:
            unknown
    ) {

        this.ensureSchema();


        const db =
            getDb();


        const run =
            db.transaction(
                () =>
                    this.syncOpeningSupplierSourceInDb(
                        db,
                        sourceIdValue
                    )
            );


        return run();
    }



    /* =====================================================
       SPECTRA_OPENING_BANK_MOBILE_TARGETED_V6B3B
    ===================================================== */

    private static syncOpeningBankSourceInDb(
        db: any,
        sourceIdValue: unknown
    ) {

        const sourceId =
            Number(
                sourceIdValue
            );


        if (
            !Number.isInteger(
                sourceId
            )
            ||
            sourceId <= 0
        ) {

            throw new Error(
                "Invalid Bank Opening Source ID."
            );
        }


        const row =
            db.prepare(`
                SELECT
                    id,
                    bank_name,
                    account_number,
                    opening_balance

                FROM bank_accounts

                WHERE id = ?

                LIMIT 1
            `).get(
                sourceId
            ) as any;


        if (!row) {

            return {
                posted:
                    0,

                voided:
                    this.voidSource(
                        db,
                        "OPENING_BANK",
                        sourceId
                    )
                        ? 1
                        : 0,
            };
        }


        const value =
            this.money(
                row.opening_balance
            );


        const amount =
            Math.abs(
                value
            );


        if (
            amount <= 0
        ) {

            return {
                posted:
                    0,

                voided:
                    this.voidSource(
                        db,
                        "OPENING_BANK",
                        sourceId
                    )
                        ? 1
                        : 0,
            };
        }


        this.postSource(
            db,
            {
                source_type:
                    "OPENING_BANK",

                source_id:
                    sourceId,

                entry_date:
                    null,

                memo:
                    `Bank opening balance - ${row.bank_name ?? "Bank"}`,

                reference:
                    row.account_number
                    ??
                    null,

                lines:
                    value >= 0
                        ? [
                            {
                                system_key:
                                    "BANK",

                                debit:
                                    amount,
                            },
                            {
                                system_key:
                                    "OPENING_EQUITY",

                                credit:
                                    amount,
                            },
                        ]
                        : [
                            {
                                system_key:
                                    "OPENING_EQUITY",

                                debit:
                                    amount,
                            },
                            {
                                system_key:
                                    "BANK",

                                credit:
                                    amount,
                            },
                        ],
            }
        );


        const journal =
            db.prepare(`
                SELECT id

                FROM journal_entries

                WHERE source_type =
                        'OPENING_BANK'

                  AND source_id = ?

                  AND status =
                        'Posted' AND is_current = 1

                LIMIT 1
            `).get(
                sourceId
            ) as any;


        if (!journal?.id) {

            throw new Error(
                `Bank Opening #${sourceId} accounting journal was not posted.`
            );
        }


        return {
            posted:
                1,

            voided:
                0,
        };
    }


    static syncOpeningBankSource(
        sourceIdValue:
            unknown
    ) {

        this.ensureSchema();


        const db =
            getDb();


        const run =
            db.transaction(
                () =>
                    this.syncOpeningBankSourceInDb(
                        db,
                        sourceIdValue
                    )
            );


        return run();
    }


    private static syncOpeningMobileSourceInDb(
        db: any,
        sourceIdValue: unknown
    ) {

        const sourceId =
            Number(
                sourceIdValue
            );


        if (
            !Number.isInteger(
                sourceId
            )
            ||
            sourceId <= 0
        ) {

            throw new Error(
                "Invalid Mobile Opening Source ID."
            );
        }


        const row =
            db.prepare(`
                SELECT
                    id,
                    provider,
                    account_number,
                    opening_balance,
                    created_at

                FROM mobile_banking_accounts

                WHERE id = ?

                LIMIT 1
            `).get(
                sourceId
            ) as any;


        if (!row) {

            return {
                posted:
                    0,

                voided:
                    this.voidSource(
                        db,
                        "OPENING_MOBILE",
                        sourceId
                    )
                        ? 1
                        : 0,
            };
        }


        const value =
            this.money(
                row.opening_balance
            );


        const amount =
            Math.abs(
                value
            );


        if (
            amount <= 0
        ) {

            return {
                posted:
                    0,

                voided:
                    this.voidSource(
                        db,
                        "OPENING_MOBILE",
                        sourceId
                    )
                        ? 1
                        : 0,
            };
        }


        this.postSource(
            db,
            {
                source_type:
                    "OPENING_MOBILE",

                source_id:
                    sourceId,

                entry_date:
                    row.created_at,

                memo:
                    `Mobile banking opening balance - ${row.provider ?? "Mobile Banking"}`,

                reference:
                    row.account_number
                    ??
                    null,

                lines:
                    value >= 0
                        ? [
                            {
                                system_key:
                                    "MOBILE",

                                debit:
                                    amount,
                            },
                            {
                                system_key:
                                    "OPENING_EQUITY",

                                credit:
                                    amount,
                            },
                        ]
                        : [
                            {
                                system_key:
                                    "OPENING_EQUITY",

                                debit:
                                    amount,
                            },
                            {
                                system_key:
                                    "MOBILE",

                                credit:
                                    amount,
                            },
                        ],
            }
        );


        const journal =
            db.prepare(`
                SELECT id

                FROM journal_entries

                WHERE source_type =
                        'OPENING_MOBILE'

                  AND source_id = ?

                  AND status =
                        'Posted' AND is_current = 1

                LIMIT 1
            `).get(
                sourceId
            ) as any;


        if (!journal?.id) {

            throw new Error(
                `Mobile Opening #${sourceId} accounting journal was not posted.`
            );
        }


        return {
            posted:
                1,

            voided:
                0,
        };
    }


    static syncOpeningMobileSource(
        sourceIdValue:
            unknown
    ) {

        this.ensureSchema();


        const db =
            getDb();


        const run =
            db.transaction(
                () =>
                    this.syncOpeningMobileSourceInDb(
                        db,
                        sourceIdValue
                    )
            );


        return run();
    }


    private static syncExpenseSourceInDb(
        db: any,
        sourceIdValue: unknown
    ) {

        const sourceId =
            Number(
                sourceIdValue
            );


        if (
            !Number.isInteger(
                sourceId
            )
            ||
            sourceId <= 0
        ) {

            throw new Error(
                "Invalid Expense Source ID."
            );
        }


        const row =
            db.prepare(`
                SELECT
                    id,
                    category,
                    expense_category_id,
                    amount,
                    expense_date,
                    notes,
                    expense_number,
                    payment_method,
                    bank_account_id,
                    mobile_banking_account_id,
                    reference,
                    is_active,
                    created_by

                FROM expenses

                WHERE id = ?

                LIMIT 1
            `).get(
                sourceId
            ) as any;


        if (!row) {

            return {
                posted:
                    0,

                voided:
                    this.voidSource(
                        db,
                        "EXPENSE",
                        sourceId
                    )
                        ? 1
                        : 0,
            };
        }


        const amount =
            this.money(
                row.amount
            );


        if (
            Number(
                row.is_active
                ??
                1
            ) !== 1
            ||
            amount <= 0
        ) {

            return {
                posted:
                    0,

                voided:
                    this.voidSource(
                        db,
                        "EXPENSE",
                        sourceId
                    )
                        ? 1
                        : 0,
            };
        }


        /* SPECTRA_EXPENSE_CATEGORY_CANONICAL_V6B3D1
 *
 * expense_category_id -> expense_categories.name is the
 * canonical category for accounting classification.
 *
 * expenses.category is retained only as a legacy fallback.
 */

        const linkedCategory:
            any =
            (
                Number(
                    row.expense_category_id
                ) > 0
                &&
                this.tableExists(
                    db,
                    "expense_categories"
                )
            )
                ? db.prepare(`
                    SELECT
                        name

                    FROM expense_categories

                    WHERE id = ?

                    LIMIT 1
                `).get(
                    Number(
                        row.expense_category_id
                    )
                )
                : null;


        const linkedCategoryName =
            String(
                linkedCategory?.name
                ??
                ""
            ).trim();


        const category =
            String(
                linkedCategoryName
                ||
                row.category
                ||
                ""
            ).toLowerCase();


        const debitKey =
            category.includes(
                "interest"
            )
                ? "INTEREST_EXPENSE"
                : "OPERATING_EXPENSES";


        const method =
            String(
                row.payment_method
                ??
                ""
            ).toLowerCase();


        let creditKey:
            string;


        if (
            row.mobile_banking_account_id
            ||
            method.includes(
                "mobile"
            )
            ||
            method.includes(
                "bkash"
            )
            ||
            method.includes(
                "nagad"
            )
            ||
            method.includes(
                "rocket"
            )
        ) {

            creditKey =
                "MOBILE";
        }
        else if (
            row.bank_account_id
            ||
            method.includes(
                "bank"
            )
        ) {

            creditKey =
                "BANK";
        }
        else if (
            !method
            ||
            method.includes(
                "cheque"
            )
            ||
            method.includes(
                "check"
            )
        ) {

            creditKey =
                "ACCRUED_EXPENSES";
        }
        else {

            creditKey =
                "CASH";
        }


        this.postSource(
            db,
            {
                source_type:
                    "EXPENSE",

                source_id:
                    sourceId,

                entry_date:
                    row.expense_date,

                memo:
                    row.notes
                    ||
                    `Expense - ${row.category ?? "Expense"}`,

                reference:
                    row.expense_number
                    ||
                    row.reference
                    ||
                    null,

                created_by:
                    row.created_by
                    ??
                    null,

                lines: [
                    {
                        system_key:
                            debitKey,

                        debit:
                            amount,
                    },
                    {
                        system_key:
                            creditKey,

                        credit:
                            amount,
                    },
                ],
            }
        );


        const journal =
            db.prepare(`
                SELECT id

                FROM journal_entries

                WHERE source_type = 'EXPENSE'
                  AND source_id = ?
                  AND status = 'Posted' AND is_current = 1

                LIMIT 1
            `).get(
                sourceId
            ) as any;


        if (!journal?.id) {

            throw new Error(
                `Expense #${sourceId} accounting journal was not posted.`
            );
        }


        return {
            posted:
                1,

            voided:
                0,
        };
    }


    static syncExpenseSource(
        sourceIdValue:
            unknown
    ) {

        this.ensureSchema();


        const db =
            getDb();


        const run =
            db.transaction(
                () =>
                    this.syncExpenseSourceInDb(
                        db,
                        sourceIdValue
                    )
            );


        return run();
    }



    /* =====================================================
       SPECTRA_OPENING_LIABILITY_TARGETED_V6B3C
    ===================================================== */

    private static syncOpeningLiabilitySourceInDb(
        db: any,
        sourceIdValue: unknown
    ) {

        const sourceId =
            Number(
                sourceIdValue
            );


        if (
            !Number.isInteger(
                sourceId
            )
            ||
            sourceId <= 0
        ) {

            throw new Error(
                "Invalid Opening Liability Source ID."
            );
        }


        const row =
            db.prepare(`
                SELECT
                    id,
                    title,
                    liability_number,
                    start_date,
                    opening_amount,
                    created_by

                FROM liabilities

                WHERE id = ?

                LIMIT 1
            `).get(
                sourceId
            ) as any;


        if (!row) {

            return {
                posted:
                    0,

                voided:
                    this.voidSource(
                        db,
                        "OPENING_LIABILITY",
                        sourceId
                    )
                        ? 1
                        : 0,
            };
        }


        const amount =
            Math.abs(
                this.money(
                    row.opening_amount
                )
            );


        if (
            amount <= 0
        ) {

            return {
                posted:
                    0,

                voided:
                    this.voidSource(
                        db,
                        "OPENING_LIABILITY",
                        sourceId
                    )
                        ? 1
                        : 0,
            };
        }


        this.postSource(
            db,
            {
                source_type:
                    "OPENING_LIABILITY",

                source_id:
                    sourceId,

                entry_date:
                    row.start_date,

                memo:
                    `Liability opening balance - ${row.title ?? "Liability"}`,

                reference:
                    row.liability_number
                    ??
                    null,

                created_by:
                    row.created_by
                    ??
                    null,

                lines: [
                    {
                        system_key:
                            "OPENING_EQUITY",

                        debit:
                            amount,
                    },

                    {
                        system_key:
                            "LOANS",

                        credit:
                            amount,
                    },
                ],
            }
        );


        const journal =
            db.prepare(`
                SELECT id

                FROM journal_entries

                WHERE source_type =
                        'OPENING_LIABILITY'

                  AND source_id = ?

                  AND status =
                        'Posted' AND is_current = 1

                LIMIT 1
            `).get(
                sourceId
            ) as any;


        if (!journal?.id) {

            throw new Error(
                `Opening Liability #${sourceId} journal was not posted.`
            );
        }


        return {
            posted:
                1,

            voided:
                0,
        };
    }


    static syncOpeningLiabilitySource(
        sourceIdValue:
            unknown
    ) {

        this.ensureSchema();


        const db =
            getDb();


        const run =
            db.transaction(
                () =>
                    this.syncOpeningLiabilitySourceInDb(
                        db,
                        sourceIdValue
                    )
            );


        return run();
    }


    private static syncFinanceMovementSourceInDb(
        db:
            any,

        sourceId:
            number
    ) {

        const row =
            db.prepare(`
                SELECT
                    id,
                    transaction_number,
                    transaction_date,
                    transaction_type,
                    from_account_type,
                    to_account_type,
                    reference_type,
                    reference_id,
                    amount,
                    reference_number,
                    note,
                    created_by

                FROM finance_transactions

                WHERE id = ?

                LIMIT 1
            `).get(
                sourceId
            ) as any;


        if (!row) {

            return {
                posted:
                    0,

                voided:
                    this.voidSource(
                        db,
                        "FINANCE_INTERNAL_TRANSFER",
                        sourceId
                    )
                        ? 1
                        : 0,
            };
        }


        const amount =
            this.money(
                row.amount
            );


        const transactionType =
            String(
                row.transaction_type
                ??
                ""
            )
                .trim()
                .toLowerCase();


        /*
         * Cheque Bounce is an AUDIT movement only.
         *
         * The accounting reversal happens by voiding the
         * original INVOICE_PAYMENT receipt.
         */
        if (
            transactionType.includes(
                "cheque bounce"
            )
        ) {

            return {
                posted:
                    0,

                voided:
                    this.voidSource(
                        db,
                        "FINANCE_INTERNAL_TRANSFER",
                        sourceId
                    )
                        ? 1
                        : 0,
            };
        }


        let fromKey:
            string |
            null =
                null;

        let toKey:
            string |
            null =
                null;


        /*
         * Cheque Clear has explicit accounting semantics:
         *
         *   Dr Bank / Cash
         *       Cr Cheques Receivable
         */
        /* SPECTRA_LIABILITY_FINANCE_ACCOUNTING_V6B3D */

        const referenceType =
            String(
                row.reference_type
                ??
                ""
            )
                .trim()
                .toLowerCase();


        if (
            referenceType ===
                "liability"
            &&
            transactionType ===
                "liability borrowing"
        ) {

            /*
             * New / Additional Liability:
             *
             *   Dr Cash / Bank / Mobile
             *       Cr Loans
             */

            fromKey =
                "LOANS";

            toKey =
                this.financeKey(
                    row.to_account_type
                );
        }
        else if (
            referenceType ===
                "liability"
            &&
            transactionType ===
                "liability repayment"
        ) {

            /*
             * Principal repayment only:
             *
             *   Dr Loans
             *       Cr Cash / Bank / Mobile
             *
             * Interest is intentionally excluded here.
             * ExpenseService owns interest accounting.
             */

            fromKey =
                this.financeKey(
                    row.from_account_type
                );

            toKey =
                "LOANS";
        }
        else if (
            transactionType.includes(
                "cheque clear"
            )
        ) {

            fromKey =
                "CHEQUES_RECEIVABLE";


            const destination =
                String(
                    row.to_account_type
                    ??
                    ""
                )
                    .trim()
                    .toLowerCase();


            if (
                destination ===
                "bank"
            ) {

                toKey =
                    "BANK";
            }
            else if (
                destination ===
                "cash"
            ) {

                toKey =
                    "CASH";
            }
        }
        else {

            fromKey =
                this.financeKey(
                    row.from_account_type
                );

            toKey =
                this.financeKey(
                    row.to_account_type
                );
        }


        if (
            amount <= 0
            ||
            !fromKey
            ||
            !toKey
        ) {

            return {
                posted:
                    0,

                voided:
                    this.voidSource(
                        db,
                        "FINANCE_INTERNAL_TRANSFER",
                        sourceId
                    )
                        ? 1
                        : 0,
            };
        }


        this.postSource(
            db,
            {
                source_type:
                    "FINANCE_INTERNAL_TRANSFER",

                source_id:
                    sourceId,

                entry_date:
                    row.transaction_date,

                memo:
                    row.note
                    ||
                    (
                        transactionType.includes(
                            "cheque clear"
                        )
                            ? "Customer cheque cleared"
                            : "Internal finance transfer"
                    ),

                reference:
                    row.transaction_number
                    ||
                    row.reference_number
                    ||
                    null,

                created_by:
                    row.created_by
                    ??
                    null,

                lines: [
                    {
                        system_key:
                            toKey,

                        debit:
                            amount,
                    },
                    {
                        system_key:
                            fromKey,

                        credit:
                            amount,
                    },
                ],
            }
        );


        const journal =
            db.prepare(`
                SELECT id

                FROM journal_entries

                WHERE
                    source_type =
                        'FINANCE_INTERNAL_TRANSFER'

                    AND
                    source_id = ?

                    AND
                    status = 'Posted' AND is_current = 1

                LIMIT 1
            `).get(
                sourceId
            ) as any;


        if (
            !journal?.id
        ) {

            throw new Error(
                `Finance Movement #${sourceId} accounting journal was not posted.`
            );
        }


        return {
            posted:
                1,

            voided:
                0,
        };
    }


    static syncFinanceMovementSource(
        sourceIdValue:
            unknown
    ) {

        this.ensureSchema();


        const sourceId =
            Number(
                sourceIdValue
            );


        if (
            !Number.isInteger(
                sourceId
            )
            ||
            sourceId <= 0
        ) {

            throw new Error(
                "Invalid Finance Movement accounting source ID."
            );
        }


        const db =
            getDb();


        const run =
            db.transaction(
                () => {

                    return this
                        .syncFinanceMovementSourceInDb(
                            db,
                            sourceId
                        );
                }
            );


        return run();
    }


    static syncVerifiedSources() {

        this.ensureSchema();

        const db =
            getDb();

        /* SPECTRA_ACCOUNTING_CORE_ATOMIC_SYNC_V6A */
        const run = db.transaction(() => {

            let posted =
                0;

            let voided =
                0;

            const warnings:
                string[] = [];

            const sync =
                (
                    input:
                        any
                ) => {
                    this.postSource(
                        db,
                        input
                    );

                    posted +=
                        1;
                };

            const voidOne =
                (
                    sourceType:
                        string,
                    sourceId:
                        number
                ) => {
                    if (
                        this.voidSource(
                            db,
                            sourceType,
                            sourceId
                        )
                    ) {
                        voided +=
                            1;
                    }
                };

            if (
                this.tableExists(
                    db,
                    "customers"
                )
            ) {

                const rows =
                    db.prepare(`
                        SELECT
                            id

                        FROM customers

                        UNION

                        SELECT DISTINCT
                            source_id AS id

                        FROM journal_entries

                        WHERE source_type =
                                'OPENING_CUSTOMER'

                          AND source_id IS NOT NULL
                    `).all() as any[];


                for (
                    const row
                    of rows
                ) {

                    const result =
                        this.syncOpeningCustomerSourceInDb(
                            db,
                            Number(
                                row.id
                            )
                        );


                    posted +=
                        Number(
                            result.posted
                            ??
                            0
                        );


                    voided +=
                        Number(
                            result.voided
                            ??
                            0
                        );
                }
            }

            if (
                this.tableExists(
                    db,
                    "suppliers"
                )
            ) {

                const rows =
                    db.prepare(`
                        SELECT
                            id

                        FROM suppliers

                        UNION

                        SELECT DISTINCT
                            source_id AS id

                        FROM journal_entries

                        WHERE source_type =
                                'OPENING_SUPPLIER'

                          AND source_id IS NOT NULL
                    `).all() as any[];


                for (
                    const row
                    of rows
                ) {

                    const result =
                        this.syncOpeningSupplierSourceInDb(
                            db,
                            Number(
                                row.id
                            )
                        );


                    posted +=
                        Number(
                            result.posted
                            ??
                            0
                        );


                    voided +=
                        Number(
                            result.voided
                            ??
                            0
                        );
                }
            }

            if (
                this.tableExists(
                    db,
                    "bank_accounts"
                )
            ) {

                const rows =
                    db.prepare(`
                        SELECT
                            id

                        FROM bank_accounts

                        UNION

                        SELECT DISTINCT
                            source_id AS id

                        FROM journal_entries

                        WHERE source_type =
                                'OPENING_BANK'

                          AND source_id IS NOT NULL
                    `).all() as any[];


                for (
                    const row
                    of rows
                ) {

                    const result =
                        this.syncOpeningBankSourceInDb(
                            db,
                            Number(
                                row.id
                            )
                        );


                    posted +=
                        Number(
                            result.posted
                            ??
                            0
                        );


                    voided +=
                        Number(
                            result.voided
                            ??
                            0
                        );
                }
            }

            if (
                this.tableExists(
                    db,
                    "mobile_banking_accounts"
                )
            ) {

                const rows =
                    db.prepare(`
                        SELECT
                            id

                        FROM mobile_banking_accounts

                        UNION

                        SELECT DISTINCT
                            source_id AS id

                        FROM journal_entries

                        WHERE source_type =
                                'OPENING_MOBILE'

                          AND source_id IS NOT NULL
                    `).all() as any[];


                for (
                    const row
                    of rows
                ) {

                    const result =
                        this.syncOpeningMobileSourceInDb(
                            db,
                            Number(
                                row.id
                            )
                        );


                    posted +=
                        Number(
                            result.posted
                            ??
                            0
                        );


                    voided +=
                        Number(
                            result.voided
                            ??
                            0
                        );
                }
            }

            if (
                this.tableExists(
                    db,
                    "liabilities"
                )
            ) {

                const rows =
                    db.prepare(`
                        SELECT
                            id

                        FROM liabilities

                        UNION

                        SELECT DISTINCT
                            source_id AS id

                        FROM journal_entries

                        WHERE source_type =
                                'OPENING_LIABILITY'

                          AND source_id IS NOT NULL
                    `).all() as any[];


                for (
                    const row
                    of rows
                ) {

                    const result =
                        this.syncOpeningLiabilitySourceInDb(
                            db,
                            Number(
                                row.id
                            )
                        );


                    posted +=
                        Number(
                            result.posted
                            ??
                            0
                        );


                    voided +=
                        Number(
                            result.voided
                            ??
                            0
                        );
                }
            }

            if (
                this.tableExists(
                    db,
                    "invoices"
                )
            ) {

                const rows =
                    db.prepare(`
                        SELECT
                            id,
                            invoice_number,
                            invoice_date,
                            customer_id,
                            total_amount,
                            total,
                            tax,
                            status,
                            created_by
                        FROM invoices
                    `).all() as any[];

                for (
                    const row
                    of rows
                ) {

                    const status =
                        String(
                            row.status
                            ??
                            ""
                        ).toLowerCase();

                    const total =
                        this.money(
                            Number(row.total_amount)
                            ||
                            Number(row.total)
                            ||
                            0
                        );

                    if (
                        total <= 0
                        ||
                        status.includes("cancel")
                        ||
                        status.includes("void")
                        ||
                        status.includes("delete")
                    ) {
                        voidOne(
                            "SALES_INVOICE",
                            Number(row.id)
                        );

                        continue;
                    }

                    const tax =
                        Math.min(
                            total,
                            Math.max(
                                0,
                                this.money(
                                    row.tax
                                )
                            )
                        );

                    const revenue =
                        this.money(
                            total
                            -
                            tax
                        );

                    const lines:
                        SourceLine[] = [
                            {
                                system_key: "AR",
                                debit: total,
                                party_type: "Customer",
                                party_id: row.customer_id
                                    ? Number(row.customer_id)
                                    : null,
                            },
                        ];

                    if (
                        revenue > 0
                    ) {
                        lines.push({
                            system_key: "SALES_REVENUE",
                            credit: revenue,
                        });
                    }

                    if (
                        tax > 0
                    ) {
                        lines.push({
                            system_key: "TAX_PAYABLE",
                            credit: tax,
                        });
                    }

                    sync({
                        source_type: "SALES_INVOICE",
                        source_id: Number(row.id),
                        entry_date: row.invoice_date,
                        memo: `Sales invoice ${row.invoice_number ?? row.id}`,
                        reference: row.invoice_number
                            ??
                            null,
                        created_by: row.created_by
                            ??
                            null,
                        lines,
                    });
                }
            }

            const invoicePaymentRows:
                any[] =
                    this.tableExists(
                        db,
                        "invoice_payments"
                    )
                        ? db.prepare(`
                            SELECT
                                id,
                                invoice_id,
                                payment_date,
                                amount,
                                payment_method,
                                reference,
                                receipt_number,
                                bank_account_id,
                                mobile_banking_account_id,
                                cheque_status,
                                cheque_deposit_bank_account_id,
                                cheque_cleared_bank_account_id,
                                created_by
                            FROM invoice_payments
                        `).all() as any[]
                        : [];

            for (
                const row
                of invoicePaymentRows
            ) {

                const amount =
                    this.money(
                        row.amount
                    );

                const method =
                    String(
                        row.payment_method
                        ??
                        ""
                    ).toLowerCase();

                const chequeStatus =
                    String(
                        row.cheque_status
                        ??
                        ""
                    ).toLowerCase();

                const bounced =
                    (
                        method.includes("cheque")
                        ||
                        method.includes("check")
                    )
                    &&
                    (
                        chequeStatus.includes("bounce")
                        ||
                        chequeStatus.includes("cancel")
                        ||
                        chequeStatus.includes("void")
                    );

                if (
                    amount <= 0
                    ||
                    bounced
                ) {
                    voidOne(
                        "INVOICE_PAYMENT",
                        Number(row.id)
                    );

                    continue;
                }

                sync({
                    source_type: "INVOICE_PAYMENT",
                    source_id: Number(row.id),
                    entry_date: row.payment_date,
                    memo: `Customer receipt for invoice #${row.invoice_id}`,
                    reference: row.receipt_number
                        ||
                        row.reference
                        ||
                        null,
                    created_by: row.created_by
                        ??
                        null,
                    lines: [
                        {
                            system_key: this.receiptAccountKey(row),
                            debit: amount,
                        },
                        {
                            system_key: "AR",
                            credit: amount,
                        },
                    ],
                });
            }

            if (
                this.tableExists(
                    db,
                    "payments"
                )
            ) {

                const invoicePaymentKeys =
                    new Set(
                        invoicePaymentRows.map(
                            (
                                row
                            ) =>
                                [
                                    Number(row.invoice_id || 0),
                                    this.cleanDate(row.payment_date) || "",
                                    this.money(row.amount).toFixed(2),
                                    String(row.payment_method || "").trim().toLowerCase(),
                                    String(row.reference || "").trim().toLowerCase(),
                                ].join("|")
                        )
                    );

                const rows =
                    db.prepare(`
                        SELECT
                            id,
                            invoice_id,
                            customer_id,
                            received_by,
                            bank_account_id,
                            amount,
                            method,
                            provider,
                            pay_type,
                            pay_date,
                            reference_number
                        FROM payments
                    `).all() as any[];

                for (
                    const row
                    of rows
                ) {

                    const duplicateKey =
                        [
                            Number(row.invoice_id || 0),
                            this.cleanDate(row.pay_date) || "",
                            this.money(row.amount).toFixed(2),
                            String(row.method || "").trim().toLowerCase(),
                            String(row.reference_number || "").trim().toLowerCase(),
                        ].join("|");

                    if (
                        invoicePaymentKeys.has(
                            duplicateKey
                        )
                    ) {
                        voidOne(
                            "LEGACY_CUSTOMER_PAYMENT",
                            Number(row.id)
                        );

                        continue;
                    }

                    const amount =
                        this.money(
                            row.amount
                        );

                    if (
                        amount <= 0
                        ||
                        (
                            !row.invoice_id
                            &&
                            !row.customer_id
                        )
                    ) {
                        voidOne(
                            "LEGACY_CUSTOMER_PAYMENT",
                            Number(row.id)
                        );

                        continue;
                    }

                    const payType =
                        String(
                            row.pay_type
                            ??
                            ""
                        ).toLowerCase();

                    const creditKey =
                        payType.includes("advance")
                        ||
                        !row.invoice_id
                            ? "CUSTOMER_ADVANCES"
                            : "AR";

                    sync({
                        source_type: "LEGACY_CUSTOMER_PAYMENT",
                        source_id: Number(row.id),
                        entry_date: row.pay_date,
                        memo: "Customer payment / receipt",
                        reference: row.reference_number
                            ??
                            null,
                        created_by: row.received_by
                            ??
                            null,
                        lines: [
                            {
                                system_key: this.receiptAccountKey(row),
                                debit: amount,
                            },
                            {
                                system_key: creditKey,
                                credit: amount,
                                party_type: "Customer",
                                party_id: row.customer_id
                                    ? Number(row.customer_id)
                                    : null,
                            },
                        ],
                    });
                }
            }

            if (
                this.tableExists(
                    db,
                    "expenses"
                )
            ) {

                const rows =
                    db.prepare(`
                        SELECT id
                        FROM expenses
                    `).all() as any[];


                for (
                    const row
                    of rows
                ) {

                    const result =
                        this.syncExpenseSourceInDb(
                            db,
                            Number(
                                row.id
                            )
                        );


                    posted +=
                        Number(
                            result.posted
                            ??
                            0
                        );


                    voided +=
                        Number(
                            result.voided
                            ??
                            0
                        );
                }
            }

            /* SPECTRA_FINANCE_BROAD_SYNC_CANONICAL_V6B2A */
            if (
                this.tableExists(
                    db,
                    "finance_transactions"
                )
            ) {

                const rows =
                    db.prepare(`
                        SELECT id

                        FROM finance_transactions
                    `).all() as any[];


                for (
                    const row
                    of rows
                ) {

                    const result =
                        this.syncFinanceMovementSourceInDb(
                            db,
                            Number(
                                row.id
                            )
                        );


                    posted +=
                        Number(
                            result?.posted
                            ??
                            0
                        );


                    voided +=
                        Number(
                            result?.voided
                            ??
                            0
                        );
                }
            }

            /* SPECTRA PURCHASE COGS ACCOUNTING SYNC V1 */
            const purchaseCogsSync =
                PurchaseCogsService
                    .syncAccounting();

            posted +=
                Number(
                    purchaseCogsSync?.posted
                    ??
                    0
                );

            voided +=
                Number(
                    purchaseCogsSync?.voided
                    ??
                    0
                );

            if (
                Array.isArray(
                    purchaseCogsSync?.warnings
                )
            ) {
                warnings.push(
                    ...purchaseCogsSync.warnings
                );
            }


            const unsupported = [
                [
                    "assets",
                    "Asset acquisition/disposal posting is not auto-mapped in Accounting Core V1."
                ],
                [
                    "employee_payments",
                    "Payroll payment posting is not auto-mapped in Accounting Core V1."
                ],
                [
                    "partner_transactions",
                    "Partner capital/drawing transactions are not auto-mapped in Accounting Core V1."
                ],
                /* SPECTRA_LIABILITY_WARNING_REMOVED_V6B3D3
                 *
                 * Liability accounting semantics are now owned by:
                 * - OPENING_LIABILITY for opening balances
                 * - FINANCE_INTERNAL_TRANSFER for borrowing/principal repayment
                 * - EXPENSE for repayment interest
                 */

            ] as const;

            for (
                const item
                of unsupported
            ) {

                const count =
                    this.countRows(
                        db,
                        item[0]
                    );

                if (
                    count > 0
                ) {
                    warnings.push(
                        `${item[1]} Rows: ${count}.`
                    );
                }
            }

            return {
                posted,
                voided,
                warnings,
            };
        
        });

        return run();
    }


    private static card(
        label:
            string,
        value:
            unknown,
        format:
            "money" |
            "number" |
            "text" =
                "money"
    ) {

        return {
            label,
            value,
            format,
        };
    }


    private static columns(
        items:
            Array<[
                string,
                string,
                ("left" | "right")?
            ]>
    ) {

        return items.map(
            (
                item
            ) => ({
                key: item[0],
                label: item[1],
                align: item[2]
                ??
                "left",
            })
        );
    }


    static chartOfAccounts() {

        this.ensureSchema();

        return getDb()
            .prepare(`
                SELECT
                    id,
                    account_code,
                    account_name,
                    account_type,
                    account_subtype,
                    normal_balance,
                    parent_id,
                    system_key,
                    is_postable,
                    is_active
                FROM chart_of_accounts
                ORDER BY account_code
            `)
            .all();
    }


    static trialBalance(
        input:
            AccountingReportInput |
            any =
                {}
    ) {

        /* SPECTRA_REPORTS_PURE_READ_V6B4
         *
         * Preserve existing report response metadata shape
         * without performing write-on-read reconciliation.
         */

        const sync = {
            posted: 0,
            voided: 0,
            warnings: [] as string[],
        };

        const db =
            getDb();

        const asOf =
            this.cleanDate(
                input?.to_date
            )
            ??
            this.today();

        const sourceRows =
            db.prepare(`
                SELECT
                    coa.account_code,
                    coa.account_name,
                    coa.account_type,
                    COALESCE(SUM(jel.debit), 0) AS total_debit,
                    COALESCE(SUM(jel.credit), 0) AS total_credit
                FROM chart_of_accounts coa
                LEFT JOIN journal_entry_lines jel
                    ON jel.account_id = coa.id
                LEFT JOIN journal_entries je
                    ON je.id = jel.journal_entry_id
                   AND je.status = 'Posted'
                   AND date(je.entry_date) <= date(?)
                WHERE coa.is_postable = 1
                  AND coa.is_active = 1
                GROUP BY
                    coa.id,
                    coa.account_code,
                    coa.account_name,
                    coa.account_type
                ORDER BY coa.account_code
            `).all(
                asOf
            ) as any[];

        const rows =
            sourceRows
                .map(
                    (
                        row
                    ) => {

                        const debit =
                            this.money(
                                row.total_debit
                            );

                        const credit =
                            this.money(
                                row.total_credit
                            );

                        const net =
                            this.money(
                                debit
                                -
                                credit
                            );

                        return {
                            code: row.account_code,
                            account: row.account_name,
                            type: row.account_type,
                            debit: net > 0
                                ? net
                                : 0,
                            credit: net < 0
                                ? Math.abs(net)
                                : 0,
                        };
                    }
                )
                .filter(
                    (
                        row
                    ) =>
                        row.debit > 0
                        ||
                        row.credit > 0
                );

        const totalDebit =
            this.money(
                rows.reduce(
                    (
                        total,
                        row
                    ) =>
                        total
                        +
                        row.debit,
                    0
                )
            );

        const totalCredit =
            this.money(
                rows.reduce(
                    (
                        total,
                        row
                    ) =>
                        total
                        +
                        row.credit,
                    0
                )
            );

        const difference =
            this.money(
                totalDebit
                -
                totalCredit
            );

        return {
            title: "Trial Balance",
            subtitle: `Double-entry Trial Balance as of ${asOf}`,
            status: "live",
            summary_cards: [
                this.card("Debit Balance", totalDebit),
                this.card("Credit Balance", totalCredit),
                this.card("Difference", difference),
                this.card("Accounts", rows.length, "number"),
            ],
            columns: this.columns([
                ["code", "Code"],
                ["account", "Account"],
                ["type", "Type"],
                ["debit", "Debit", "right"],
                ["credit", "Credit", "right"],
            ]),
            rows,
            coverage:
                `Live from posted journal entries. Accounting Core synchronized ${sync.posted} verified source records. `
                +
                `Purchase/COGS, asset acquisitions, payroll, partner transactions and unverified liability movements require explicit accounting integration or journal posting. `
                +
                (
                    sync.warnings.length
                        ? sync.warnings.join(" ")
                        : "No unsupported populated source tables were detected during this run."
                ),
        };
    }


    static profitLoss(
        input:
            AccountingReportInput |
            any =
                {}
    ) {

        /* SPECTRA_REPORTS_PURE_READ_V6B4
         *
         * Preserve existing report response metadata shape
         * without performing write-on-read reconciliation.
         */

        const sync = {
            posted: 0,
            voided: 0,
            warnings: [] as string[],
        };

        const db =
            getDb();

        const fromDate =
            this.cleanDate(
                input?.from_date
            );

        const toDate =
            this.cleanDate(
                input?.to_date
            );

        const sourceRows =
            db.prepare(`
                SELECT
                    coa.account_code,
                    coa.account_name,
                    coa.account_type,
                    COALESCE(SUM(jel.debit), 0) AS total_debit,
                    COALESCE(SUM(jel.credit), 0) AS total_credit
                FROM chart_of_accounts coa
                INNER JOIN journal_entry_lines jel
                    ON jel.account_id = coa.id
                INNER JOIN journal_entries je
                    ON je.id = jel.journal_entry_id
                WHERE je.status = 'Posted'
                  AND coa.account_type IN ('Revenue', 'Expense', 'COGS')
                  AND (? IS NULL OR date(je.entry_date) >= date(?))
                  AND (? IS NULL OR date(je.entry_date) <= date(?))
                GROUP BY
                    coa.id,
                    coa.account_code,
                    coa.account_name,
                    coa.account_type
                ORDER BY coa.account_code
            `).all(
                fromDate,
                fromDate,
                toDate,
                toDate
            ) as any[];

        const rows =
            sourceRows.map(
                (
                    row
                ) => {

                    const debit =
                        this.money(
                            row.total_debit
                        );

                    const credit =
                        this.money(
                            row.total_credit
                        );

                    const amount =
                        row.account_type === "Revenue"
                            ? this.money(
                                credit
                                -
                                debit
                            )
                            : this.money(
                                debit
                                -
                                credit
                            );

                    return {
                        section: row.account_type,
                        code: row.account_code,
                        account: row.account_name,
                        amount,
                    };
                }
            );

        const revenue =
            this.money(
                rows
                    .filter(
                        row => row.section === "Revenue"
                    )
                    .reduce(
                        (
                            total,
                            row
                        ) => total + row.amount,
                        0
                    )
            );

        const cogs =
            this.money(
                rows
                    .filter(
                        row => row.section === "COGS"
                    )
                    .reduce(
                        (
                            total,
                            row
                        ) => total + row.amount,
                        0
                    )
            );

        const expenses =
            this.money(
                rows
                    .filter(
                        row => row.section === "Expense"
                    )
                    .reduce(
                        (
                            total,
                            row
                        ) => total + row.amount,
                        0
                    )
            );

        const grossProfit =
            this.money(
                revenue
                -
                cogs
            );

        const netProfit =
            this.money(
                grossProfit
                -
                expenses
            );

        return {
            title: "Profit & Loss Account",
            subtitle: "Ledger-based income statement",
            status: "live",
            summary_cards: [
                this.card("Revenue", revenue),
                this.card("Cost of Sales", cogs),
                this.card("Operating Expenses", expenses),
                this.card("Net Profit / (Loss)", netProfit),
            ],
            columns: this.columns([
                ["section", "Section"],
                ["code", "Code"],
                ["account", "Account"],
                ["amount", "Amount", "right"],
            ]),
            rows,
            coverage:
                `Ledger-based P&L. Verified auto-posting covers sales invoices, customer receipts and recorded expenses. `
                +
                `No purchase module currently exists, so Purchases/COGS remains zero unless journal entries are posted from a future purchase integration. `
                +
                (
                    sync.warnings.length
                        ? sync.warnings.join(" ")
                        : "No unsupported populated source tables were detected during this run."
                ),
        };
    }


    static balanceSheet(
        input:
            AccountingReportInput |
            any =
                {}
    ) {

        /* SPECTRA_REPORTS_PURE_READ_V6B4
         *
         * Preserve existing report response metadata shape
         * without performing write-on-read reconciliation.
         */

        const sync = {
            posted: 0,
            voided: 0,
            warnings: [] as string[],
        };

        const db =
            getDb();

        const asOf =
            this.cleanDate(
                input?.to_date
            )
            ??
            this.today();

        const sourceRows =
            db.prepare(`
                SELECT
                    coa.account_code,
                    coa.account_name,
                    coa.account_type,
                    COALESCE(SUM(jel.debit), 0) AS total_debit,
                    COALESCE(SUM(jel.credit), 0) AS total_credit
                FROM chart_of_accounts coa
                INNER JOIN journal_entry_lines jel
                    ON jel.account_id = coa.id
                INNER JOIN journal_entries je
                    ON je.id = jel.journal_entry_id
                WHERE je.status = 'Posted'
                  AND date(je.entry_date) <= date(?)
                  AND coa.account_type IN ('Asset', 'Liability', 'Equity')
                GROUP BY
                    coa.id,
                    coa.account_code,
                    coa.account_name,
                    coa.account_type
                ORDER BY coa.account_code
            `).all(
                asOf
            ) as any[];

        const rows =
            sourceRows
                .map(
                    (
                        row
                    ) => {

                        const debit =
                            this.money(
                                row.total_debit
                            );

                        const credit =
                            this.money(
                                row.total_credit
                            );

                        const amount =
                            row.account_type === "Asset"
                                ? this.money(
                                    debit
                                    -
                                    credit
                                )
                                : this.money(
                                    credit
                                    -
                                    debit
                                );

                        return {
                            section: row.account_type,
                            code: row.account_code,
                            account: row.account_name,
                            amount,
                        };
                    }
                )
                .filter(
                    row =>
                        Math.abs(
                            row.amount
                        ) > 0.004
                );

        const earningsRow =
            db.prepare(`
                SELECT
                    COALESCE(SUM(
                        CASE
                            WHEN coa.account_type = 'Revenue'
                                THEN jel.credit - jel.debit
                            WHEN coa.account_type IN ('Expense', 'COGS')
                                THEN -(jel.debit - jel.credit)
                            ELSE 0
                        END
                    ), 0) AS current_earnings
                FROM journal_entry_lines jel
                INNER JOIN journal_entries je
                    ON je.id = jel.journal_entry_id
                INNER JOIN chart_of_accounts coa
                    ON coa.id = jel.account_id
                WHERE je.status = 'Posted'
                  AND date(je.entry_date) <= date(?)
                  AND coa.account_type IN ('Revenue', 'Expense', 'COGS')
            `).get(
                asOf
            ) as any;

        const currentEarnings =
            this.money(
                earningsRow?.current_earnings
            );

        if (
            Math.abs(
                currentEarnings
            ) > 0.004
        ) {
            rows.push({
                section: "Equity",
                code: "CURRENT",
                account: "Current Earnings",
                amount: currentEarnings,
            });
        }

        const totalAssets =
            this.money(
                rows
                    .filter(
                        row => row.section === "Asset"
                    )
                    .reduce(
                        (
                            total,
                            row
                        ) => total + row.amount,
                        0
                    )
            );

        const totalLiabilities =
            this.money(
                rows
                    .filter(
                        row => row.section === "Liability"
                    )
                    .reduce(
                        (
                            total,
                            row
                        ) => total + row.amount,
                        0
                    )
            );

        const totalEquity =
            this.money(
                rows
                    .filter(
                        row => row.section === "Equity"
                    )
                    .reduce(
                        (
                            total,
                            row
                        ) => total + row.amount,
                        0
                    )
            );

        const liabilitiesAndEquity =
            this.money(
                totalLiabilities
                +
                totalEquity
            );

        const difference =
            this.money(
                totalAssets
                -
                liabilitiesAndEquity
            );

        return {
            title: "Balance Sheet",
            subtitle: `Ledger-based statement of financial position as of ${asOf}`,
            status: "live",
            summary_cards: [
                this.card("Total Assets", totalAssets),
                this.card("Total Liabilities", totalLiabilities),
                this.card("Total Equity", totalEquity),
                this.card("Balance Difference", difference),
            ],
            columns: this.columns([
                ["section", "Section"],
                ["code", "Code"],
                ["account", "Account"],
                ["amount", "Amount", "right"],
            ]),
            rows,
            coverage:
                `Live from the double-entry General Ledger. Current earnings are included in Equity without requiring year-end closing entries. `
                +
                `Unsupported populated modules are disclosed rather than fabricated. `
                +
                (
                    sync.warnings.length
                        ? sync.warnings.join(" ")
                        : "No unsupported populated source tables were detected during this run."
                ),
        };
    }


    static finalAccounts(
        input:
            AccountingReportInput |
            any =
                {}
    ) {

        const pnl =
            this.profitLoss(
                input
            );

        const balance =
            this.balanceSheet(
                input
            );

        const revenue =
            Number(
                pnl.summary_cards?.[0]?.value
                ??
                0
            );

        const cogs =
            Number(
                pnl.summary_cards?.[1]?.value
                ??
                0
            );

        const expenses =
            Number(
                pnl.summary_cards?.[2]?.value
                ??
                0
            );

        const netProfit =
            Number(
                pnl.summary_cards?.[3]?.value
                ??
                0
            );

        const totalAssets =
            Number(
                balance.summary_cards?.[0]?.value
                ??
                0
            );

        const totalLiabilities =
            Number(
                balance.summary_cards?.[1]?.value
                ??
                0
            );

        const totalEquity =
            Number(
                balance.summary_cards?.[2]?.value
                ??
                0
            );

        const difference =
            Number(
                balance.summary_cards?.[3]?.value
                ??
                0
            );

        const rows:
            any[] = [
                {
                    section: "Profit & Loss",
                    item: "Revenue",
                    amount: revenue,
                },
                {
                    section: "Profit & Loss",
                    item: "Cost of Sales",
                    amount: cogs,
                },
                {
                    section: "Profit & Loss",
                    item: "Operating Expenses",
                    amount: expenses,
                },
                {
                    section: "Profit & Loss",
                    item: "Net Profit / (Loss)",
                    amount: netProfit,
                },
                {
                    section: "Balance Sheet",
                    item: "Total Assets",
                    amount: totalAssets,
                },
                {
                    section: "Balance Sheet",
                    item: "Total Liabilities",
                    amount: totalLiabilities,
                },
                {
                    section: "Balance Sheet",
                    item: "Total Equity",
                    amount: totalEquity,
                },
                {
                    section: "Balance Sheet",
                    item: "Balance Difference",
                    amount: difference,
                },
            ];

        return {
            title: "Final Accounts",
            subtitle: "Ledger-based Profit & Loss and Balance Sheet summary",
            status: "live",
            summary_cards: [
                this.card("Revenue", revenue),
                this.card("Net Profit / (Loss)", netProfit),
                this.card("Total Assets", totalAssets),
                this.card("Liabilities + Equity", totalLiabilities + totalEquity),
            ],
            columns: this.columns([
                ["section", "Statement"],
                ["item", "Item"],
                ["amount", "Amount", "right"],
            ]),
            rows,
            coverage:
                `${pnl.coverage} ${balance.coverage}`,
        };
    }


    static generalLedger(
        input:
            AccountingReportInput & {
                account_id?:
                    number |
                    null;
            } =
                {}
    ) {

        /* SPECTRA_REPORTS_PURE_READ_V6B4
         *
         * Reports must never mutate accounting state.
         * Broad reconciliation remains available explicitly
         * through syncVerifiedSources(), but is not triggered
         * by report reads.
         */

const db =
            getDb();

        const fromDate =
            this.cleanDate(
                input?.from_date
            );

        const toDate =
            this.cleanDate(
                input?.to_date
            );

        const accountId =
            Number(
                input?.account_id
                ??
                0
            );

        return db.prepare(`
            SELECT *
            FROM general_ledger
            WHERE status = 'Posted'
              AND (? = 0 OR account_id = ?)
              AND (? IS NULL OR date(entry_date) >= date(?))
              AND (? IS NULL OR date(entry_date) <= date(?))
            ORDER BY
                entry_date,
                journal_entry_id,
                line_order
        `).all(
            accountId,
            accountId,
            fromDate,
            fromDate,
            toDate,
            toDate
        );
    }
}


export default AccountingCoreService;