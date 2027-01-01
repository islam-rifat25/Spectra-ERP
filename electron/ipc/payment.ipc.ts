import { AccountingCoreService } from "../services/accounting-core.service";
import { ipcMain } from "electron";
import paymentService from "../services/payment.service";
import PaymentReceivingAccountService from "../services/payment-receiving-account.service";
import PaymentReceiptCommunicationService from "../services/payment-receipt-communication.service";
import { getDb } from "../db/database";

/* ===========================================================
   PAYMENT IPC HANDLERS
=========================================================== */

export function registerPaymentIPC() {

    /* ==========================================================
       SPECTRA PAYMENT RECEIVING ACCOUNT V1
    ========================================================== */

    ipcMain.handle(
        "payment-accounts:bank-list",
        async () => {

            return PaymentReceivingAccountService
                .listBankAccounts();
        }
    );


    ipcMain.handle(
        "payment-accounts:mobile-list",
        async () => {

            return PaymentReceivingAccountService
                .listMobileBankingAccounts();
        }
    );

    /* ==========================================================
       PAYMENT METHODS
    ========================================================== */
    
    ipcMain.handle("payment-method:create", async (_event, method: any) => {
        return paymentService.createPaymentMethod(method);
    });

    ipcMain.handle("payment-method:update", async (_event, id: number, method: any) => {
        return paymentService.updatePaymentMethod(id, method);
    });

    ipcMain.handle("payment-method:delete", async (_event, id: number) => {
        return paymentService.deletePaymentMethod(id);
    });

    ipcMain.handle("payment-method:getById", async (_event, id: number) => {
        return paymentService.getPaymentMethodById(id);
    });

    ipcMain.handle("payment-method:getAll", async () => {
        return paymentService.getAllPaymentMethods();
    });

    ipcMain.handle("payment-method:getActive", async () => {
        return paymentService.getActivePaymentMethods();
    });

    /* ==========================================================
       PAYMENTS
    ========================================================== */

    ipcMain.handle("payment:nextNumber", async () => {
        return paymentService.getNextPaymentNumber();
    });

    ipcMain.handle("payment:create", async (_event, payment: any) => {
        return paymentService.createPayment(payment);
    });

    ipcMain.handle("payment:update", async (_event, id: number, payment: any) => {
        return paymentService.updatePayment(id, payment);
    });

    ipcMain.handle("payment:delete", async (_event, id: number) => {
        return paymentService.deletePayment(id);
    });

    ipcMain.handle("payment:getById", async (_event, id: number) => {
        return paymentService.getPaymentById(id);
    });

    ipcMain.handle("payment:getByIdWithEntity", async (_event, id: number) => {
        return paymentService.getPaymentByIdWithEntity(id);
    });

    ipcMain.handle("payment:getAll", async () => {
        return paymentService.getAllPayments();
    });

    ipcMain.handle("payment:getByNumber", async (_event, paymentNumber: string) => {
        return paymentService.getPaymentByNumber(paymentNumber);
    });

    ipcMain.handle("payment:getByEntity", async (_event, entityId: number, paymentType: string) => {
        return paymentService.getPaymentsByEntity(entityId, paymentType as "Customer" | "Supplier");
    });

    ipcMain.handle("payment:getByInvoice", async (_event, invoiceId: number) => {
        return paymentService.getPaymentsByInvoice(invoiceId);
    });

    ipcMain.handle("payment:getByStatus", async (_event, status: string) => {
        return paymentService.getPaymentsByStatus(status);
    });

    ipcMain.handle("payment:getByDateRange", async (_event, fromDate: string, toDate: string) => {
        return paymentService.getPaymentsByDateRange(fromDate, toDate);
    });

    ipcMain.handle("payment:search", async (_event, keyword: string) => {
        return paymentService.searchPayments(keyword);
    });

    ipcMain.handle("payment:checkExists", async (_event, id: number) => {
        return paymentService.paymentExists(id);
    });

    ipcMain.handle("payment:updateStatus", async (_event, id: number, status: string) => {
        return paymentService.updatePaymentStatus(id, status);
    });

    ipcMain.handle("payment:getSummary", async () => {
        return paymentService.getPaymentSummary();
    });
    ipcMain.handle(
        "payment:getCustomerPosition",
        async (
            _event,
            customerId:number
        ) => {

            return paymentService
                .getCustomerPaymentPosition(
                    customerId
                );

        }
    );



    /* ==========================================================
       SPECTRA CANONICAL CUSTOMER PAYMENT LEDGER

       Financial source of truth:
       invoice_payments
    ========================================================== */

    ipcMain.handle(
        "payment-ledger:list",
        async () => {

            PaymentReceivingAccountService
                .ensureSchema();

            const db =
                getDb();

            const invoiceRows = db
                .prepare(`
                    SELECT
                        ip.id,
                        ip.invoice_id,
                        ip.payment_date,
                        ip.amount,
                        ip.payment_method,
                        ip.reference,
                        ip.notes,
                        ip.created_by,
                        ip.created_at,

                        /* SPECTRA_PAYMENTS_RECEIPT_OPEN_FILE_V1 */
                        ip.payment_group_id,

                        COALESCE(
                            ip.receipt_number,

                            (
                                SELECT
                                    group_receipt.receipt_number

                                FROM invoice_payments
                                    AS group_receipt

                                WHERE
                                    ip.payment_group_id
                                    IS NOT NULL

                                    AND
                                    group_receipt.payment_group_id =
                                        ip.payment_group_id

                                    AND
                                    group_receipt.receipt_number
                                    IS NOT NULL

                                ORDER BY
                                    group_receipt.id ASC

                                LIMIT 1
                            )
                        ) AS receipt_number,

                        COALESCE(
                            ip.receipt_path,

                            (
                                SELECT
                                    group_receipt.receipt_path

                                FROM invoice_payments
                                    AS group_receipt

                                WHERE
                                    ip.payment_group_id
                                    IS NOT NULL

                                    AND
                                    group_receipt.payment_group_id =
                                        ip.payment_group_id

                                    AND
                                    group_receipt.receipt_path
                                    IS NOT NULL

                                ORDER BY
                                    group_receipt.id ASC

                                LIMIT 1
                            )
                        ) AS receipt_path,

                        COALESCE(
                            ip.receipt_archive_path,

                            (
                                SELECT
                                    group_receipt.receipt_archive_path

                                FROM invoice_payments
                                    AS group_receipt

                                WHERE
                                    ip.payment_group_id
                                    IS NOT NULL

                                    AND
                                    group_receipt.payment_group_id =
                                        ip.payment_group_id

                                    AND
                                    group_receipt.receipt_archive_path
                                    IS NOT NULL

                                ORDER BY
                                    group_receipt.id ASC

                                LIMIT 1
                            )
                        ) AS receipt_archive_path,

                        COALESCE(
                            ip.receipt_generated_at,

                            (
                                SELECT
                                    group_receipt.receipt_generated_at

                                FROM invoice_payments
                                    AS group_receipt

                                WHERE
                                    ip.payment_group_id
                                    IS NOT NULL

                                    AND
                                    group_receipt.payment_group_id =
                                        ip.payment_group_id

                                    AND
                                    group_receipt.receipt_generated_at
                                    IS NOT NULL

                                ORDER BY
                                    group_receipt.id ASC

                                LIMIT 1
                            )
                        ) AS receipt_generated_at,

                        ip.bank_account_id,
                        ip.mobile_banking_account_id,
                        ip.receiving_account_label,

                        ip.cheque_bank_name,
                        ip.cheque_branch_name,
                        ip.cheque_account_name,
                        ip.cheque_account_number,
                        ip.cheque_number,
                        ip.cheque_date,

                        i.invoice_number,
                        i.customer_id,

                        COALESCE(
                            c.name,
                            'Unknown Customer'
                        ) AS customer_name,

                        c.company_name,

                        c.mobile
                            AS customer_mobile,

                        c.address
                            AS customer_address,

                        i.total_amount
                            AS invoice_total,

                        i.paid_amount
                            AS invoice_paid,

                        i.due_amount
                            AS invoice_due,

                        i.status
                            AS invoice_status,

                        COALESCE(
                            u.full_name,
                            u.username
                        ) AS received_by_name

                    FROM invoice_payments ip

                    INNER JOIN invoices i
                        ON i.id =
                            ip.invoice_id

                    LEFT JOIN customers c
                        ON c.id =
                            i.customer_id

                    LEFT JOIN users u
                        ON u.id =
                            ip.created_by

                    ORDER BY
                        ip.payment_date DESC,
                        ip.id DESC
                `)
                .all() as any[];
            const hasAdvances = db.prepare(`SELECT name FROM sqlite_master
              WHERE type='table' AND name='customer_advance_receipts'`).get();
            const advances = hasAdvances ? db.prepare(`
                SELECT -a.id AS id,0 AS invoice_id,a.payment_date,a.amount,
                  a.payment_method,a.reference,a.notes,a.created_by,a.created_at,
                  a.payment_group_id,a.receipt_number,a.receipt_path,
                  a.receipt_archive_path,a.receipt_generated_at,a.bank_account_id,
                  a.mobile_banking_account_id,NULL AS receiving_account_label,
                  NULL AS cheque_bank_name,NULL AS cheque_branch_name,
                  NULL AS cheque_account_name,NULL AS cheque_account_number,
                  NULL AS cheque_number,NULL AS cheque_date,
                  'Customer Advance' AS invoice_number,a.customer_id,
                  c.name AS customer_name,c.company_name,c.mobile AS customer_mobile,
                  c.address AS customer_address,0 AS invoice_total,0 AS invoice_paid,
                  0 AS invoice_due,'Advance' AS invoice_status,
                  COALESCE(u.full_name,u.username) AS received_by_name
                FROM customer_advance_receipts a
                JOIN customers c ON c.id=a.customer_id
                LEFT JOIN users u ON u.id=a.created_by
            `).all() as any[] : [];
            return [...invoiceRows, ...advances].sort((a,b) =>
              String(b.payment_date).localeCompare(String(a.payment_date)) || Number(b.id)-Number(a.id));
        }
    );



    /* ==========================================================
       PAYMENT LEDGER ACTIONS
       Canonical source: invoice_payments
    ========================================================== */

    ipcMain.handle(
        "payment-ledger:update",
        async (
            _event,
            id: number,
            input: any
        ) => {

            PaymentReceivingAccountService
                .ensureSchema();

            const db =
                getDb();

            const paymentId =
                Number(id);

            const amount =
                Number(
                    input?.amount
                );

            const paymentDate =
                String(
                    input?.payment_date
                    ||
                    ""
                ).trim();


            if (
                !Number.isInteger(paymentId)
                ||
                paymentId <= 0
            ) {

                throw new Error(
                    "Valid Payment ID is required."
                );
            }


            if (
                !Number.isFinite(amount)
                ||
                amount <= 0
            ) {

                throw new Error(
                    "Payment Amount must be greater than zero."
                );
            }


            if (
                !/^\d{4}-\d{2}-\d{2}$/
                    .test(paymentDate)
            ) {

                throw new Error(
                    "A valid Payment Date is required."
                );
            }


            const run =
                db.transaction(
                    () => {

                        const advanceTable = db.prepare(`SELECT name FROM sqlite_master
                          WHERE type='table' AND name='customer_advance_receipts'`).get();
                        if (advanceTable) {
                          const linked = db.prepare(`SELECT a.id FROM customer_advance_receipts a
                            JOIN invoice_payments ip ON ip.payment_group_id=a.payment_group_id
                            WHERE ip.id=? LIMIT 1`).get(paymentId);
                          if (linked) throw new Error('Advance-linked payments need audited correction; standard edit is blocked.');
                        }

                        const payment =
                            db.prepare(`
                                SELECT
                                    id,
                                    invoice_id,
                                    amount,
                                    payment_method

                                FROM invoice_payments

                                WHERE id = ?

                                LIMIT 1
                            `).get(
                                paymentId
                            ) as any;


                        if (!payment) {

                            throw new Error(
                                "Payment was not found."
                            );
                        }


                        /*
                         * Do not change a transaction that has already
                         * produced a canonical Finance settlement.
                         */
                        const financeTable =
                            db.prepare(`
                                SELECT 1

                                FROM sqlite_master

                                WHERE type = 'table'
                                  AND name = 'finance_transactions'

                                LIMIT 1
                            `).get();


                        if (financeTable) {

                            const linked =
                                db.prepare(`
                                    SELECT 1

                                    FROM finance_transactions

                                    WHERE reference_type = 'Invoice Payment'
                                      AND reference_id = ?

                                    LIMIT 1
                                `).get(
                                    paymentId
                                );


                            if (linked) {

                                throw new Error(
                                    "This Payment has a settled Finance transaction and cannot be edited."
                                );
                            }
                        }


                        const invoice =
                            db.prepare(`
                                SELECT
                                    id,
                                    total,
                                    total_amount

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
                                    ||
                                    invoice.total
                                    ||
                                    0
                                )
                            );


                        const otherPayments =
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
                                    ) AS total

                                FROM invoice_payments

                                WHERE invoice_id = ?
                                  AND id <> ?
                            `).get(
                                payment.invoice_id,
                                paymentId
                            ) as any;


                        const otherPaid =
                            Number(
                                otherPayments?.total
                                ||
                                0
                            );


                        if (
                            otherPaid
                            +
                            amount
                            >
                            invoiceTotal
                            +
                            0.0001
                        ) {

                            throw new Error(
                                "Payment Amount cannot exceed the Invoice Total."
                            );
                        }


                        db.prepare(`
                            UPDATE invoice_payments

                            SET
                                payment_date = ?,
                                amount = ?,
                                reference = ?,
                                notes = ?

                            WHERE id = ?
                        `).run(
                            paymentDate,
                            Number(
                                amount.toFixed(2)
                            ),

                            String(
                                input?.reference
                                ??
                                ""
                            ).trim()
                            ||
                            null,

                            String(
                                input?.notes
                                ??
                                ""
                            ).trim()
                            ||
                            null,

                            paymentId
                        );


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


                        const paid =
                            Math.min(
                                invoiceTotal,
                                Math.max(
                                    0,
                                    Number(
                                        totals?.paid
                                        ||
                                        0
                                    )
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
                            paid <= 0.0001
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
                                updated_at = datetime('now')

                            WHERE id = ?
                        `).run(
                            paid,
                            due,
                            paid,
                            status,
                            payment.invoice_id
                        );


                        /* SPECTRA_PAYMENT_LEDGER_UPDATE_ACCOUNTING_V6B1 */
                        AccountingCoreService.syncInvoicePaymentSource(Number(payment.id));

                        return {
                            success:
                                true,

                            id:
                                paymentId,

                            invoice_id:
                                payment.invoice_id,

                            paid_amount:
                                paid,

                            due_amount:
                                due,

                            status,
                        };
                    }
                );


            return run();
        }
    );


    /*
     * SPECTRA_PAYMENTS_FIFO_GROUPED_DELETE_V1
     *
     * FIFO payments are deleted as one original receipt group.
     * Legacy/single payments continue to delete individually.
     */
    ipcMain.handle(
        "payment-ledger:delete",
        async (
            _event,
            id:
                number
        ) => {

            PaymentReceivingAccountService
                .ensureSchema();


            const db =
                getDb();


            const paymentId =
                Number(
                    id
                );


            if (
                !Number.isInteger(
                    paymentId
                )
                ||
                paymentId <= 0
            ) {

                throw new Error(
                    "Valid Payment ID is required."
                );
            }


            const run =
                db.transaction(
                    () => {

                        const seed =
                            db.prepare(`
                                SELECT
                                    id,
                                    invoice_id,
                                    amount,

                                    payment_date,
                                    receipt_number,
                                    receipt_path,
                                    receipt_archive_path,

                                    NULLIF(
                                        TRIM(
                                            COALESCE(
                                                payment_group_id,
                                                ''
                                            )
                                        ),
                                        ''
                                    ) AS payment_group_id

                                FROM invoice_payments

                                WHERE id = ?

                                LIMIT 1
                            `).get(
                                paymentId
                            ) as any;


                        if (!seed) {

                            throw new Error(
                                "Payment was not found."
                            );
                        }


                        const groupId =
                            String(
                                seed.payment_group_id
                                ||
                                ""
                            )
                                .trim();


                        if (groupId) {
                          const existsAdvanceTable = db.prepare(`SELECT name FROM sqlite_master
                            WHERE type='table' AND name='customer_advance_receipts'`).get();
                          if (existsAdvanceTable) {
                            const linkedAdvance = db.prepare(`SELECT id FROM customer_advance_receipts
                              WHERE payment_group_id=? LIMIT 1`).get(groupId);
                            if (linkedAdvance) throw new Error(
                              'This receipt contains a Customer Advance; audited group reversal is required.'
                            );
                          }
                        }

                        const groupPayments =
                            (
                                groupId

                                    ? db.prepare(`
                                        SELECT
                                            id,
                                            invoice_id,
                                            amount,

                                            payment_date,
                                            receipt_number,
                                            receipt_path,
                                            receipt_archive_path

                                        FROM invoice_payments

                                        WHERE payment_group_id = ?

                                        ORDER BY id ASC
                                    `).all(
                                        groupId
                                    )

                                    : [
                                        {
                                            id:
                                                Number(
                                                    seed.id
                                                ),

                                            invoice_id:
                                                Number(
                                                    seed.invoice_id
                                                ),

                                            amount:
                                                Number(
                                                    seed.amount
                                                ),

                                            payment_date:
                                                seed.payment_date
                                                ||
                                                null,

                                            receipt_number:
                                                seed.receipt_number
                                                ||
                                                null,

                                            receipt_path:
                                                seed.receipt_path
                                                ||
                                                null,

                                            receipt_archive_path:
                                                seed.receipt_archive_path
                                                ||
                                                null,
                                        }
                                    ]
                            ) as any[];


                        if (
                            groupPayments.length ===
                            0
                        ) {

                            throw new Error(
                                "Payment Group has no allocation rows."
                            );
                        }


                        /*
                         * If Finance has already settled ANY row in this
                         * original receipt, do not partially reverse it.
                         */
                        const financeTable =
                            db.prepare(`
                                SELECT 1

                                FROM sqlite_master

                                WHERE type = 'table'
                                  AND name = 'finance_transactions'

                                LIMIT 1
                            `).get();


                        if (financeTable) {

                            const financeCheck =
                                db.prepare(`
                                    SELECT 1

                                    FROM finance_transactions

                                    WHERE reference_type = 'Invoice Payment'
                                      AND reference_id = ?

                                    LIMIT 1
                                `);


                            for (
                                const row
                                of groupPayments
                            ) {

                                const linked =
                                    financeCheck.get(
                                        Number(
                                            row.id
                                        )
                                    );


                                if (linked) {

                                    throw new Error(
                                        "This Payment Group has a settled Finance transaction and cannot be deleted."
                                    );
                                }
                            }
                        }


                        /*
                         * Cancel unsent receipt communication for a Payment
                         * that is being rolled back.
                         */
                        const businessEventsTable =
                            db.prepare(`
                                SELECT 1

                                FROM sqlite_master

                                WHERE type = 'table'
                                  AND name = 'business_events'

                                LIMIT 1
                            `).get();


                        if (businessEventsTable) {

                            const deletePendingReceiptEvent =
                                db.prepare(`
                                    DELETE FROM business_events

                                    WHERE event_key = ?

                                      AND COALESCE(
                                            status,
                                            'Pending'
                                          ) <> 'Processed'
                                `);


                            for (
                                const row
                                of groupPayments
                            ) {

                                deletePendingReceiptEvent
                                    .run(
                                        `PAYMENT_RECEIVED:invoice-payment:${Number(
                                            row.id
                                        )}`
                                    );
                            }
                        }


                        const invoiceIds =
                            Array.from(
                                new Set(
                                    groupPayments.map(
                                        (
                                            row
                                        ) =>
                                            Number(
                                                row.invoice_id
                                            )
                                    )
                                )
                            )
                                .filter(
                                    (
                                        invoiceId
                                    ) =>
                                        Number.isInteger(
                                            invoiceId
                                        )
                                        &&
                                        invoiceId > 0
                                );


                        if (
                            invoiceIds.length ===
                            0
                        ) {

                            throw new Error(
                                "No affected Invoice was found."
                            );
                        }


                        const invoiceTotals =
                            new Map<
                                number,
                                number
                            >();


                        const invoiceQuery =
                            db.prepare(`
                                SELECT
                                    id,
                                    total,
                                    total_amount

                                FROM invoices

                                WHERE id = ?

                                LIMIT 1
                            `);


                        for (
                            const invoiceId
                            of invoiceIds
                        ) {

                            const invoice =
                                invoiceQuery.get(
                                    invoiceId
                                ) as any;


                            if (!invoice) {

                                throw new Error(
                                    `Invoice ${invoiceId} was not found.`
                                );
                            }


                            invoiceTotals.set(
                                invoiceId,

                                Math.max(
                                    0,
                                    Number(
                                        invoice.total_amount
                                        ||
                                        invoice.total
                                        ||
                                        0
                                    )
                                )
                            );
                        }


                        /*
                         * Preserve the same Accounting Core lifecycle used
                         * by the previous single-payment delete.
                         */
                        for (
                            const row
                            of groupPayments
                        ) {

                            AccountingCoreService
                                .syncInvoicePaymentSource(
                                    Number(
                                        row.id
                                    )
                                );
                        }


                        if (groupId) {

                            db.prepare(`
                                DELETE FROM invoice_payments

                                WHERE payment_group_id = ?
                            `).run(
                                groupId
                            );

                        }
                        else {

                            db.prepare(`
                                DELETE FROM invoice_payments

                                WHERE id = ?
                            `).run(
                                paymentId
                            );
                        }


                        const remainingPaymentTotal =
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
                            `);


                        const updateInvoice =
                            db.prepare(`
                                UPDATE invoices

                                SET
                                    paid_amount = ?,
                                    due_amount = ?,
                                    paid = ?,
                                    status = ?,
                                    updated_at = datetime('now')

                                WHERE id = ?
                            `);


                        const affectedInvoices:
                            any[] =
                            [];


                        for (
                            const invoiceId
                            of invoiceIds
                        ) {

                            const invoiceTotal =
                                Number(
                                    invoiceTotals.get(
                                        invoiceId
                                    )
                                    ||
                                    0
                                );


                            const totals =
                                remainingPaymentTotal
                                    .get(
                                        invoiceId
                                    ) as any;


                            const paid =
                                Math.min(
                                    invoiceTotal,

                                    Math.max(
                                        0,
                                        Number(
                                            totals?.paid
                                            ||
                                            0
                                        )
                                    )
                                );


                            const due =
                                Math.max(
                                    0,
                                    Number(
                                        (
                                            invoiceTotal
                                            -
                                            paid
                                        ).toFixed(
                                            2
                                        )
                                    )
                                );


                            const status =
                                paid <=
                                0.0001

                                    ? "Unpaid"

                                    : due <=
                                        0.0001

                                        ? "Paid"

                                        : "Partial";


                            updateInvoice.run(
                                paid,
                                due,
                                paid,
                                status,
                                invoiceId
                            );


                            affectedInvoices.push({
                                invoice_id:
                                    invoiceId,

                                paid_amount:
                                    paid,

                                due_amount:
                                    due,

                                status,
                            });
                        }


                        /*
                         * Payment rows no longer exist now, so Accounting
                         * Core can remove/reconcile their source entries.
                         */
                        for (
                            const row
                            of groupPayments
                        ) {

                            AccountingCoreService
                                .syncInvoicePaymentSource(
                                    Number(
                                        row.id
                                    )
                                );
                        }


                        return {
                            success:
                                true,

                            id:
                                paymentId,

                            payment_group_id:
                                groupId
                                ||
                                null,

                            deleted_payment_ids:
                                groupPayments.map(
                                    (
                                        row
                                    ) =>
                                        Number(
                                            row.id
                                        )
                                ),

                            deleted_count:
                                groupPayments.length,

                            deleted_receipts:
                                groupPayments.map(
                                    (
                                        row
                                    ) => ({

                                        payment_date:
                                            row.payment_date
                                            ||
                                            null,

                                        receipt_number:
                                            row.receipt_number
                                            ||
                                            null,

                                        receipt_path:
                                            row.receipt_path
                                            ||
                                            null,

                                        receipt_archive_path:
                                            row.receipt_archive_path
                                            ||
                                            null,
                                    })
                                ),

                            affected_invoices:
                                affectedInvoices,
                        };
                    }
                );


            const result =
                run();


            /*
             * Financial rollback has committed successfully.
             * File cleanup is intentionally post-commit.
             */
            for (
                const receipt
                of (
                    result.deleted_receipts
                    ||
                    []
                )
            ) {

                PaymentReceiptCommunicationService
                    .deleteGeneratedArtifacts(
                        receipt
                    );
            }


            return result;
        }
    );


    ipcMain.handle(
        "payment-ledger:summary",
        async () => {

            const db =
                getDb();


            const totals =
                db.prepare(`
                    SELECT

                        COUNT(*)
                            AS payment_count,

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
                        )
                            AS total_received,

                        COALESCE(
                            SUM(
                                CASE
                                    WHEN
                                        date(payment_date)
                                        =
                                        date(
                                            'now',
                                            'localtime'
                                        )
                                    THEN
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
                                    ELSE 0
                                END
                            ),
                            0
                        )
                            AS today_received,

                        /*
                         * SPECTRA PAYMENT THIS WEEK SUMMARY V1
                         * Saturday through today, local time.
                         */
                        COALESCE(
                            SUM(
                                CASE
                                    WHEN
                                        date(
                                            payment_date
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
                                            payment_date
                                        )
                                        <=
                                        date(
                                            'now',
                                            'localtime'
                                        )

                                    THEN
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

                                    ELSE 0
                                END
                            ),
                            0
                        )
                            AS week_received,

                        COALESCE(
                            SUM(
                                CASE
                                    WHEN
                                        strftime(
                                            '%Y-%m',
                                            payment_date
                                        )
                                        =
                                        strftime(
                                            '%Y-%m',
                                            'now',
                                            'localtime'
                                        )
                                    THEN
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
                                    ELSE 0
                                END
                            ),
                            0
                        )
                            AS month_received

                    FROM invoice_payments
                `)
                .get() as any;


            const methodRows =
                db.prepare(`
                    SELECT
                        payment_method,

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
                        ) AS amount

                    FROM invoice_payments

                    GROUP BY
                        payment_method

                    ORDER BY
                        payment_method
                `)
                .all() as Array<{
                    payment_method: string;
                    amount: number;
                }>;


            const byMethod:
                Record<string, number> =
                    {};


            for (
                const row
                of methodRows
            ) {

                byMethod[
                    row.payment_method
                ] =
                    Number(
                        row.amount
                        ||
                        0
                    );
            }


            const hasAdvances = db.prepare(`SELECT name FROM sqlite_master
              WHERE type='table' AND name='customer_advance_receipts'`).get();
            const a = hasAdvances ? db.prepare(`SELECT
              COUNT(*) AS count, COALESCE(SUM(amount),0) AS total,
              COALESCE(SUM(CASE WHEN date(payment_date)=date('now','localtime') THEN amount ELSE 0 END),0) AS today,
              COALESCE(SUM(CASE WHEN date(payment_date)>=date('now','localtime','-' ||
                 ((CAST(strftime('%w','now','localtime') AS INTEGER)+1)%7) || ' days')
                  AND date(payment_date)<=date('now','localtime') THEN amount ELSE 0 END),0) AS week,
              COALESCE(SUM(CASE WHEN strftime('%Y-%m',payment_date)=strftime('%Y-%m','now','localtime')
                 THEN amount ELSE 0 END),0) AS month
              FROM customer_advance_receipts`).get() as any : {} as any;
            if (hasAdvances) {
              const extraMethods = db.prepare(`SELECT payment_method,COALESCE(SUM(amount),0) AS total
                 FROM customer_advance_receipts GROUP BY payment_method`).all() as any[];
              for (const row of extraMethods) {
                byMethod[String(row.payment_method)] = Number(byMethod[String(row.payment_method)]||0)
                  + Number(row.total||0);
              }
            }
            return {

                payment_count:
                    Number(a?.count||0) + Number(
                        totals
                            ?.payment_count
                        ||
                        0
                    ),

                total_received:
                    Number(a?.total||0) + Number(
                        totals
                            ?.total_received
                        ||
                        0
                    ),

                today_received:
                    Number(a?.today||0) + Number(
                        totals
                            ?.today_received
                        ||
                        0
                    ),

                /* SPECTRA_PAYMENTS_FINAL_FIX_V2_SUMMARY */
                week_received:
                    Number(a?.week||0) + Number(
                        totals
                            ?.week_received
                        ||
                        0
                    ),

                month_received:
                    Number(a?.month||0) + Number(
                        totals
                            ?.month_received
                        ||
                        0
                    ),

                by_method:
                    byMethod,
            };
        }
    );

}

