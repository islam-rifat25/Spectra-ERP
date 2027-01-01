import {
    getDb,
} from "../db/database";

import {
    ensureFinanceLedgerSchema,
} from "./finance-ledger.service";


/* ==========================================================
   SPECTRA_REPORTS_PHASE1_ACCOUNT_FOUNDATION_V1
========================================================== */


export class ReportingService {


    static catalog(): any[] {

        return [
            {
                key:
                    "customer-ledger",

                name:
                    "Customer Ledger",
            },

            {
                key:
                    "customer-outstanding",

                name:
                    "Customer Outstanding",
            },

            {
                key:
                    "supplier-ledger",

                name:
                    "Supplier Ledger",
            },

            {
                key:
                    "account-statement",

                name:
                    "Account Statement",
            },
        ];
    }



    static statementAccounts(): any[] {

        /*
         * Keep the Finance Ledger synchronized before
         * exposing Bank Account statement options.
         */
        ensureFinanceLedgerSchema();


        return getDb()
            .prepare(`
                SELECT
                    bank.id,

                    bank.bank_name,

                    bank.account_name,

                    bank.account_number,

                    COALESCE(
                        bank.opening_balance,
                        0
                    ) AS opening_balance,

                    COALESCE(
                        bank.is_active,
                        1
                    ) AS is_active,

                    TRIM(
                        COALESCE(
                            bank.bank_name,
                            ''
                        )
                        ||
                        CASE
                            WHEN TRIM(
                                COALESCE(
                                    bank.account_name,
                                    ''
                                )
                            ) <> ''
                            THEN
                                ' - '
                                ||
                                bank.account_name
                            ELSE
                                ''
                        END
                        ||
                        CASE
                            WHEN TRIM(
                                COALESCE(
                                    bank.account_number,
                                    ''
                                )
                            ) <> ''
                            THEN
                                ' - '
                                ||
                                bank.account_number
                            ELSE
                                ''
                        END
                    ) AS name,

                    COALESCE(
                        ledger.current_balance,
                        bank.opening_balance,
                        0
                    ) AS current_balance

                FROM bank_accounts bank

                LEFT JOIN finance_ledger_accounts ledger
                    ON ledger.source_type = 'bank'
                    AND ledger.source_id = bank.id

                WHERE
                    COALESCE(
                        bank.is_active,
                        1
                    ) = 1

                ORDER BY
                    bank.bank_name,
                    bank.account_name,
                    bank.account_number
            `)
            .all();
    }



    static customerLedgerCustomers(): any[] {

        return getDb()
            .prepare(`
                SELECT
                    id,
                    name,
                    company_name,
                    mobile

                FROM customers

                ORDER BY name
            `)
            .all();
    }



    /* SPECTRA_CUSTOMER_OUTSTANDING_NAME_V1 */

    static customerOutstanding(): any[] {

        return getDb()
            .prepare(`
                SELECT
                    i.id,

                    i.invoice_number,

                    i.invoice_date,

                    i.customer_id,

                    COALESCE(
                        NULLIF(
                            TRIM(
                                c.company_name
                            ),
                            ''
                        ),

                        NULLIF(
                            TRIM(
                                c.name
                            ),
                            ''
                        ),

                        'Customer #'
                        ||
                        i.customer_id
                    ) AS customer_name,

                    COALESCE(
                        c.name,
                        ''
                    ) AS contact_name,

                    COALESCE(
                        i.total_amount,
                        0
                    ) AS total_amount,

                    COALESCE(
                        i.paid_amount,
                        0
                    ) AS paid_amount,

                    COALESCE(
                        i.due_amount,
                        0
                    ) AS due_amount,

                    COALESCE(
                        i.status,
                        ''
                    ) AS status

                FROM invoices i

                LEFT JOIN customers c
                    ON c.id = i.customer_id

                WHERE
                    COALESCE(
                        i.due_amount,
                        0
                    ) > 0

                ORDER BY
                    date(
                        i.invoice_date
                    ) DESC,

                    i.id DESC
            `)
            .all();
    }



    /* SPECTRA_CUSTOMER_LEDGER_MONEY_RECEIPT_V2 */
    /* SPECTRA_CUSTOMER_TRANSACTION_LEDGER_V2 */
    static customerLedger(input: any): any {
        const customerId = Number(input?.customer_id ?? 0);

        if (!Number.isInteger(customerId) || customerId <= 0) {
            return [];
        }

        const validateDate = (value: unknown, name: string): string => {
            const date = String(value ?? "").trim();

            if (!date) return "";

            if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
                throw new Error("Invalid " + name);
            }

            const parsed = new Date(date + "T00:00:00.000Z");

            if (
                !Number.isFinite(parsed.getTime()) ||
                parsed.toISOString().slice(0, 10) !== date
            ) {
                throw new Error("Invalid " + name);
            }

            return date;
        };

        const fromDate = validateDate(input?.from_date, "From Date");
        const toDate = validateDate(input?.to_date, "To Date");

        if (fromDate && toDate && fromDate > toDate) {
            throw new Error("From Date cannot exceed To Date.");
        }

        const rowDate = (value: unknown, name: string): string => {
            const date = String(value ?? "").trim().slice(0, 10);
            return validateDate(date, name);
        };

        const money = (value: unknown, name: string): number => {
            const amount = Number(value ?? 0);

            if (!Number.isFinite(amount) || amount < 0) {
                throw new Error("Invalid amount: " + name);
            }

            return Math.round(amount * 100) / 100;
        };

        const round = (value: number): number =>
            Math.round(value * 100) / 100;

        const db = getDb();

        const customer = db.prepare(`
            SELECT
                id,
                name,
                opening_balance,
                opening_balance_type
            FROM customers
            WHERE id = ?
        `).get(customerId) as any;

        if (!customer) {
            throw new Error("Customer not found.");
        }

        const openingAmount = money(
            customer.opening_balance,
            "Customer opening balance"
        );

        const openingType = String(
            customer.opening_balance_type ?? "Due"
        ).trim().toLowerCase();

        if (
            openingAmount > 0 &&
            openingType !== "due" &&
            openingType !== "credit"
        ) {
            throw new Error(
                "Unsupported customer opening balance type: " +
                openingType
            );
        }

        const originalOpening =
            openingType === "credit"
                ? -openingAmount
                : openingAmount;

        const invoices = db.prepare(`
            SELECT
                id,
                invoice_number,
                invoice_date,
                total_amount,
                paid_amount
            FROM invoices
            WHERE customer_id = ?
            ORDER BY invoice_date, id
        `).all(customerId) as any[];

        const payments = db.prepare(`
            SELECT
                ip.id,
                ip.invoice_id,
                ip.payment_date,
                ip.amount,
                ip.reference,
                COALESCE(
                    NULLIF(TRIM(ip.receipt_number), ''),
                    (
                        SELECT group_receipt.receipt_number
                        FROM invoice_payments AS group_receipt
                        WHERE ip.payment_group_id IS NOT NULL
                          AND group_receipt.payment_group_id =
                              ip.payment_group_id
                          AND NULLIF(
                              TRIM(group_receipt.receipt_number),
                              ''
                          ) IS NOT NULL
                        ORDER BY group_receipt.id ASC
                        LIMIT 1
                    )
                ) AS receipt_number,
                i.invoice_number
            FROM invoice_payments ip
            INNER JOIN invoices i ON i.id = ip.invoice_id
            WHERE i.customer_id = ?
            ORDER BY ip.payment_date, ip.id
        `).all(customerId) as any[];

        type Entry = {
            date: string;
            order: number;
            id: number;
            invoice_number: string;
            transaction_type: "invoice" | "payment";
            particulars: string;
            debit: number;
            credit: number;
        };

        const entries: Entry[] = [];
        const paidByInvoice = new Map<number, number>();

        for (const payment of payments) {
            const amount = money(
                payment.amount,
                "Payment " + payment.id
            );

            const invoiceId = Number(payment.invoice_id);

            paidByInvoice.set(
                invoiceId,
                round((paidByInvoice.get(invoiceId) ?? 0) + amount)
            );

            const reference = String(payment.reference ?? "").trim();
            // Display the official receipt number, never the invoice number
            // in the Money Receipt column for payment transactions.
            const receiptNumber = String(
                payment.receipt_number ?? ""
            ).trim();

            entries.push({
                date: rowDate(
                    payment.payment_date,
                    "Payment date " + payment.id
                ),
                order: 2,
                id: Number(payment.id),
                invoice_number: receiptNumber || "Money Receipt not issued",
                transaction_type: "payment",
                particulars: reference
                    ? "Payment Received - " + reference
                    : "Payment Received",
                debit: 0,
                credit: amount,
            });
        }

        const advanceTable = db.prepare(`SELECT name FROM sqlite_master
            WHERE type='table' AND name='customer_advance_receipts'`).get();
        if (advanceTable) {
            const advances = db.prepare(`
              SELECT id, payment_date, amount, receipt_number
              FROM customer_advance_receipts WHERE customer_id = ?
              ORDER BY payment_date,id
            `).all(customerId) as any[];
            for (const advance of advances) {
                const amount = money(advance.amount, 'Advance ' + advance.id);
                entries.push({
                    date: rowDate(advance.payment_date, 'Advance date'),
                    order: 2,
                    id: 1000000000 + Number(advance.id),
                    invoice_number: String(advance.receipt_number || 'Advance receipt pending'),
                    transaction_type: 'payment',
                    particulars: 'Customer Advance Received',
                    debit: 0,
                    credit: amount,
                });
            }
        }

        for (const invoice of invoices) {
            const total = money(
                invoice.total_amount,
                "Invoice " + invoice.invoice_number
            );

            const paid = money(
                invoice.paid_amount,
                "Invoice paid amount " + invoice.invoice_number
            );

            const transactionsPaid =
                paidByInvoice.get(Number(invoice.id)) ?? 0;

            if (Math.abs(paid - transactionsPaid) > 0.01) {
                throw new Error(
                    "Payment reconciliation mismatch: " +
                    invoice.invoice_number
                );
            }

            entries.push({
                date: rowDate(
                    invoice.invoice_date,
                    "Invoice date " + invoice.id
                ),
                order: 1,
                id: Number(invoice.id),
                invoice_number: String(invoice.invoice_number ?? ""),
                transaction_type: "invoice",
                particulars: "Sales Invoice",
                debit: total,
                credit: 0,
            });
        }

        entries.sort((a, b) =>
            a.date.localeCompare(b.date) ||
            a.order - b.order ||
            a.id - b.id
        );

        let opening = originalOpening;

        if (fromDate) {
            for (const entry of entries) {
                if (entry.date < fromDate) {
                    opening = round(
                        opening + entry.debit - entry.credit
                    );
                }
            }
        }

        let balance = opening;
        let totalDebit = 0;
        let totalCredit = 0;
        let invoiceCount = 0;
        let paymentCount = 0;

        const rows: any[] = [{
            date: fromDate || "",
            invoice_number: "",
            transaction_type: "opening",
            particulars: fromDate
                ? "Balance Brought Forward"
                : "Opening Balance",
            debit: opening > 0 ? opening : 0,
            credit: opening < 0 ? -opening : 0,
            balance: opening,
        }];

        for (const entry of entries) {
            if (fromDate && entry.date < fromDate) continue;
            if (toDate && entry.date > toDate) continue;

            balance = round(
                balance + entry.debit - entry.credit
            );

            totalDebit = round(totalDebit + entry.debit);
            totalCredit = round(totalCredit + entry.credit);

            if (entry.order === 1) invoiceCount++;
            if (entry.order === 2) paymentCount++;

            rows.push({
                date: entry.date,
                invoice_number: entry.invoice_number,
                transaction_type: entry.transaction_type,
                particulars: entry.particulars,
                debit: entry.debit,
                credit: entry.credit,
                balance,
            });
        }

        return {
            rows,
            summary: {
                customer_id: customerId,
                opening_balance: opening,
                total_debit: totalDebit,
                total_credit: totalCredit,
                closing_balance: balance,
                invoice_count: invoiceCount,
                payment_count: paymentCount,
            },
        };
    }

    static accountStatement(
        input:
            any
    ): any {

        ensureFinanceLedgerSchema();


        const accountId =
            Number(
                input?.account_id
                ??
                0
            );


        if (
            !Number.isInteger(
                accountId
            )
            ||
            accountId <= 0
        ) {

            return {
                account:
                    null,

                rows:
                    [],

                summary: {
                    opening_balance:
                        0,

                    total_debit:
                        0,

                    total_credit:
                        0,

                    closing_balance:
                        0,
                },
            };
        }


        const db =
            getDb();


        const account =
            db.prepare(`
                SELECT
                    bank.id,

                    bank.bank_name,

                    bank.account_name,

                    bank.account_number,

                    COALESCE(
                        bank.opening_balance,
                        0
                    ) AS opening_balance,

                    ledger.id
                        AS ledger_account_id,

                    COALESCE(
                        ledger.current_balance,
                        bank.opening_balance,
                        0
                    ) AS current_balance

                FROM bank_accounts bank

                LEFT JOIN finance_ledger_accounts ledger
                    ON ledger.source_type = 'bank'
                    AND ledger.source_id = bank.id

                WHERE bank.id = ?

                LIMIT 1
            `)
            .get(
                accountId
            ) as any;


        if (
            !account
        ) {

            return {
                account:
                    null,

                rows:
                    [],

                summary: {
                    opening_balance:
                        0,

                    total_debit:
                        0,

                    total_credit:
                        0,

                    closing_balance:
                        0,
                },
            };
        }


        const ledgerAccountId =
            Number(
                account.ledger_account_id
                ??
                0
            );


        if (
            !Number.isInteger(
                ledgerAccountId
            )
            ||
            ledgerAccountId <= 0
        ) {

            return {
                account,

                rows:
                    [],

                summary: {
                    opening_balance:
                        Number(
                            account.opening_balance
                            ??
                            0
                        ),

                    total_debit:
                        0,

                    total_credit:
                        0,

                    closing_balance:
                        Number(
                            account.current_balance
                            ??
                            account.opening_balance
                            ??
                            0
                        ),
                },
            };
        }


        const rows =
            db.prepare(`
                SELECT
                    entry.id,

                    entry.entry_date
                        AS date,

                    COALESCE(
                        NULLIF(
                            TRIM(
                                entry.reference
                            ),
                            ''
                        ),
                        '-'
                    ) AS reference,

                    COALESCE(
                        NULLIF(
                            TRIM(
                                entry.description
                            ),
                            ''
                        ),
                        entry.entry_type
                    ) AS description,

                    ROUND(
                        COALESCE(
                            entry.debit,
                            0
                        ),
                        2
                    ) AS debit,

                    ROUND(
                        COALESCE(
                            entry.credit,
                            0
                        ),
                        2
                    ) AS credit,

                    ROUND(
                        COALESCE(
                            entry.balance_after,
                            0
                        ),
                        2
                    ) AS balance

                FROM finance_ledger_entries entry

                WHERE
                    entry.ledger_account_id = ?

                ORDER BY
                    datetime(
                        entry.entry_date
                    ),
                    entry.id
            `)
            .all(
                ledgerAccountId
            ) as any[];


        const totals =
            rows.reduce(
                (
                    result,
                    row
                ) => {

                    result.total_debit +=
                        Number(
                            row?.debit
                            ??
                            0
                        );

                    result.total_credit +=
                        Number(
                            row?.credit
                            ??
                            0
                        );

                    return result;
                },
                {
                    total_debit:
                        0,

                    total_credit:
                        0,
                }
            );


        const lastRow =
            rows.length > 0
                ? rows[
                    rows.length - 1
                ]
                : null;


        return {
            account,

            rows,

            summary: {
                opening_balance:
                    Number(
                        account.opening_balance
                        ??
                        0
                    ),

                total_debit:
                    Number(
                        totals.total_debit
                            .toFixed(
                                2
                            )
                    ),

                total_credit:
                    Number(
                        totals.total_credit
                            .toFixed(
                                2
                            )
                    ),

                closing_balance:
                    Number(
                        (
                            lastRow?.balance
                            ??
                            account.current_balance
                            ??
                            account.opening_balance
                            ??
                            0
                        )
                    ),
            },
        };
    }

}


export default ReportingService;
