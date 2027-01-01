import { AccountingCoreService } from "../services/accounting-core.service";
import CustomerAdvanceReceiptService from "../services/customer-advance-receipt.service";
import PaymentReceiptCommunicationService from "../services/payment-receipt-communication.service";
import { InvoiceCommunicationService } from "../services/invoice-communication.service";
import PaymentReceivingAccountService from "../services/payment-receiving-account.service";
import { ipcMain } from "electron";
import { getDb } from "../db/database";
import { invoiceService } from "../services/invoice.service";
import {
    TransactionBackupService,
} from "../services/transaction-backup.service";

export function registerInvoiceIPC(): void {

    /* SPECTRA INVOICE SOLD BY SCHEMA */

    const soldByDb =
        getDb();

    const soldByInvoiceColumns =
        soldByDb
            .prepare(
                "PRAGMA table_info(invoices)"
            )
            .all() as Array<{
                name:
                    string;
            }>;

    if (
        !soldByInvoiceColumns.some(
            (column) =>
                column.name ===
                "sold_by"
        )
    ) {

        soldByDb.exec(`
            ALTER TABLE invoices
            ADD COLUMN sold_by TEXT
        `);
    }




    /* ==========================================================
       NEXT NUMBER
    ========================================================== */
    ipcMain.handle("invoices:nextNumber", () => {
        return invoiceService.nextNumber();
    });

    /* ==========================================================
       CREATE
    ========================================================== */
    ipcMain.handle(
        "invoices:create",
        (
            _event,
            data: {
                invoice: any;
                items: any[];
            }
        ) => {

            console.log(
                "[INVOICE CREATE] RECEIVED",
                {
                    invoice_number:
                        data?.invoice?.invoice_number,

                    customer_id:
                        data?.invoice?.customer_id,

                    invoice_date:
                        data?.invoice?.invoice_date,

                    item_count:
                        Array.isArray(
                            data?.items
                        )
                            ? data.items.length
                            : -1,
                }
            );

            try {

                const invoiceId =
                    invoiceService.create(
                        data.invoice,
                        data.items
                    );

                console.log(
                    "[INVOICE CREATE] SUCCESS",
                    {
                        invoice_id:
                            invoiceId,
                    }
                );

                TransactionBackupService.enqueue("INVOICE_CREATED");

                return invoiceId;

            }
            catch (
                error
            ) {

                console.error(
                    "[INVOICE CREATE] FAILED",
                    error
                );

                throw error;
            }
        }
    );

    /* ==========================================================
       SAVE INVOICE JPG + QUEUE EVENT
    ========================================================== */

    ipcMain.handle(
        "invoices:saveJpegAndQueue",
        (
            _event,
            data: {
                invoice_id: number;
                data_url: string;
            }
        ) => {

            return InvoiceCommunicationService
                .saveJpegAndQueue(
                    data
                );
        }
    );


    /* ==========================================================
       LIST
    ========================================================== */
    ipcMain.handle("invoices:list", (_event, filters?: any) => {
        return invoiceService.list(filters);
    });

    /* ==========================================================
       GET BY ID
    ========================================================== */
    ipcMain.handle("invoices:getById", (_event, id: number) => {
        return invoiceService.getById(id);
    });

    /* ==========================================================
       GET BY ID WITH ITEMS
    ========================================================== */
    ipcMain.handle("invoices:getByIdWithItems", (_event, id: number) => {
        return invoiceService.getByIdWithItems(id);
    });

    /* ==========================================================
       GET BY INVOICE NUMBER
    ========================================================== */
    ipcMain.handle("invoices:getByInvoiceNumber", (_event, number: string) => {
        return invoiceService.getByInvoiceNumber(number);
    });

    /* ==========================================================
       UPDATE
    ========================================================== */
    ipcMain.handle("invoices:update", (_event, data: { id: number; invoice: any; items?: any[] }) => {
        return invoiceService.update(data.id, data.invoice, data.items);
    });

    /* ==========================================================
       UPDATE STATUS
    ========================================================== */
    ipcMain.handle("invoices:updateStatus", (_event, data: { id: number; status: any }) => {
        return invoiceService.updateStatus(data.id, data.status as any);
    });

    /* ==========================================================
       DELETE
    ========================================================== */
    ipcMain.handle("invoices:delete", (_event, id: number) => {
        const db = getDb();
        const hasAdvanceTable = db.prepare(`SELECT name FROM sqlite_master
          WHERE type='table' AND name='customer_advance_receipts'`).get();
        if (hasAdvanceTable) {
          const linked = db.prepare(`SELECT a.id FROM customer_advance_receipts a
            JOIN invoice_payments ip ON ip.payment_group_id=a.payment_group_id
            WHERE ip.invoice_id=? LIMIT 1`).get(id);
          if (linked) throw new Error('This invoice has an advance-linked receipt and cannot be deleted without an audited reversal.');
        }
        return invoiceService.delete(id);
    });

    /* ==========================================================
       ADD PAYMENT
    ========================================================== */
    ipcMain.handle(
        "invoices:addPayment",
        (
            _event,
            payment: any
        ) => {

            const invoiceId =
                Number(
                    payment?.invoice_id
                );

            const amount =
                Number(
                    payment?.amount
                );


            if (
                !Number.isInteger(
                    invoiceId
                )
                ||
                invoiceId <= 0
            ) {

                throw new Error(
                    "Valid Invoice ID is required."
                );
            }


            if (
                !Number.isFinite(
                    amount
                )
                ||
                amount <= 0
            ) {

                throw new Error(
                    "Payment Amount must be greater than zero."
                );
            }


            const db =
                getDb();


            /* SPECTRA_INVOICE_PAYMENT_CREATE_ATOMIC_V6B1 */
            const run = db.transaction(() => {
                const receivingAccount =
                    PaymentReceivingAccountService
                        .validatePaymentSelection(
                            payment
                        );


                const invoice =
                    db.prepare(`
                        SELECT
                            id,
                            total,
                            total_amount,
                            status

                        FROM invoices

                        WHERE id = ?

                        LIMIT 1
                    `).get(
                        invoiceId
                    ) as {
                        id: number;
                        total: number;
                        total_amount: number;
                        status: string;
                    } | undefined;


                if (!invoice) {

                    throw new Error(
                        "Invoice was not found."
                    );
                }


                /* SPECTRA_PAYMENTS_FINAL_FIX_V2_CREATE */

                const normalizedInvoiceStatus =
                    String(
                        invoice.status
                        ||
                        ""
                    )
                        .trim()
                        .toLowerCase();


                if (
                    normalizedInvoiceStatus ===
                        "cancelled"
                    ||
                    normalizedInvoiceStatus ===
                        "canceled"
                ) {

                    throw new Error(
                        "Payment cannot be added to a cancelled Invoice."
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


                const existing =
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
                        invoiceId
                    ) as {
                        paid: number;
                    };


                const existingPaid =
                    Math.max(
                        0,
                        Number(
                            existing?.paid
                            ||
                            0
                        )
                    );


                if (
                    existingPaid
                    +
                    amount
                    >
                    invoiceTotal
                    +
                    0.0001
                ) {

                    throw new Error(
                        "Paid Amount cannot exceed the current Invoice Total."
                    );
                }


                const paymentId =
                    invoiceService.addPayment({
                        ...payment,
                        invoice_id:
                            invoiceId,
                        amount,
                    });


                PaymentReceivingAccountService
                    .attachToInvoicePayment(
                        paymentId,
                        receivingAccount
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
                        invoiceId
                    ) as {
                        paid: number;
                    };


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
                    due <= 0.0001
                        ? "Paid"
                        : paid > 0
                            ? "Partial"
                            : "Unpaid";


                db.prepare(`
                    UPDATE invoices

                    SET
                        paid = ?,
                        paid_amount = ?,
                        due_amount = ?,
                        status = ?,
                        updated_at = CURRENT_TIMESTAMP

                    WHERE id = ?
                `).run(
                    paid,
                    paid,
                    due,
                    status,
                    invoiceId
                );



                AccountingCoreService.syncInvoicePaymentSource(paymentId);

                TransactionBackupService.enqueue("PAYMENT_RECEIVED");

                return paymentId;
            });

            return run();
        }
    );


    /* ==========================================================
       SPECTRA_PAYMENTS_FIFO_AUTO_ALLOCATION_V1

       One customer payment may be distributed across multiple
       outstanding invoices.

       Default order:
       oldest Invoice Date -> oldest ID.

       invoice_id is treated as the starting Invoice, allowing
       manual override while keeping oldest as the UI default.
    ========================================================== */

    ipcMain.handle(
        "payments:receiveAutoAllocate",
        (
            _event,
            payment: any
        ) => {

            const db =
                getDb();


            const customerId =
                Number(
                    payment?.customer_id
                );



            const requestKey = String(payment?.request_key ?? '').trim();
            if (!/^[a-zA-Z0-9-]{10,120}$/.test(requestKey)) {
                throw new Error('Valid payment request identity is required.');
            }
            const amount =
                Number(
                    payment?.amount
                );


            const paymentDate =
                String(
                    payment?.payment_date
                    ||
                    ""
                ).trim();


            if (
                !Number.isInteger(
                    customerId
                )
                ||
                customerId <= 0
            ) {

                throw new Error(
                    "Valid Customer ID is required."
                );
            }


            // Customer-only payments are valid. A supplied invoice is no longer mandatory.


            if (
                !Number.isFinite(
                    amount
                )
                ||
                amount <= 0
            ) {

                throw new Error(
                    "Payment Amount must be greater than zero."
                );
            }


            if (
                !/^\d{4}-\d{2}-\d{2}$/
                    .test(
                        paymentDate
                    )
            ) {

                throw new Error(
                    "A valid Payment Date is required."
                );
            }


            const money =
                (
                    value: number
                ) =>
                    Number(
                        Number(
                            value
                        ).toFixed(
                            2
                        )
                    );


            // Ensure the receipt columns and unique receipt index exist
            // before beginning the payment transaction (new companies too).
            PaymentReceiptCommunicationService.ensureSchema();
            CustomerAdvanceReceiptService.ensureSchema();
            AccountingCoreService.ensureSchema();

            const run =
                db.transaction(
                    () => {
                        const prior = db.prepare(`SELECT * FROM customer_payment_request_log
                          WHERE request_key=?`).get(requestKey) as any;
                        if (prior) {
                          if (Number(prior.customer_id)!==customerId ||
                              Math.abs(Number(prior.amount)-amount)>0.0001 ||
                              String(prior.payment_date)!==paymentDate ||
                              String(prior.payment_method)!==String(payment?.payment_method)) {
                            throw new Error('Payment request key reused with different details.');
                          }
                          return JSON.parse(String(prior.result_json));
                        }
                        const receivingAccount =
                            PaymentReceivingAccountService
                                .validatePaymentSelection(
                                    payment
                                );


                        /*
                         * SPECTRA_PAYMENTS_FIFO_GROUPED_DELETE_V1
                         *
                         * One unique ID represents the original
                         * customer receipt even when it creates
                         * several invoice payment rows.
                         */
                        const groupRow =
                            db.prepare(`
                                SELECT
                                    'FIFO-'
                                    ||
                                    lower(
                                        hex(
                                            randomblob(16)
                                        )
                                    )
                                    AS id
                            `).get() as {
                                id:
                                    string;
                            };


                        const paymentGroupId =
                            String(
                                groupRow?.id
                                ||
                                ""
                            )
                                .trim();


                        if (!paymentGroupId) {

                            throw new Error(
                                "Payment Group ID could not be generated."
                            );
                        }


                        const outstanding =
                            db.prepare(`
                                SELECT
                                    id,
                                    invoice_number,
                                    invoice_date,
                                    total,
                                    total_amount,
                                    paid_amount,
                                    due_amount,
                                    status

                                FROM invoices

                                WHERE customer_id = ?

                                  AND COALESCE(
                                        due_amount,
                                        0
                                      ) > 0.0001

                                  AND LOWER(
                                        COALESCE(
                                            status,
                                            ''
                                        )
                                      ) NOT IN (
                                        'cancelled',
                                        'canceled'
                                      )

                                ORDER BY
                                    date(invoice_date) ASC,
                                    id ASC
                            `).all(
                                customerId
                            ) as any[];


                        // No outstanding invoices -> entire receipt becomes Customer Advance.


                        // Always apply to oldest outstanding invoice first (FIFO).
                        const targets = outstanding;
                        let remaining =
                            money(
                                amount
                            );


                        const allocations:
                            any[] =
                            [];


                        for (
                            const invoice
                            of targets
                        ) {

                            if (
                                remaining <=
                                0.0001
                            ) {
                                break;
                            }


                            const invoiceDue =
                                Math.max(
                                    0,
                                    Number(
                                        invoice.due_amount
                                        ||
                                        0
                                    )
                                );


                            if (
                                invoiceDue <=
                                0.0001
                            ) {
                                continue;
                            }


                            const allocatedAmount =
                                money(
                                    Math.min(
                                        remaining,
                                        invoiceDue
                                    )
                                );


                            if (
                                allocatedAmount <=
                                0
                            ) {
                                continue;
                            }


                            const paymentId =
                                invoiceService
                                    .addPayment({
                                        ...payment,

                                        invoice_id:
                                            Number(
                                                invoice.id
                                            ),

                                        amount:
                                            allocatedAmount,
                                    });


                            PaymentReceivingAccountService
                                .attachToInvoicePayment(
                                    paymentId,
                                    receivingAccount
                                );


                            db.prepare(`
                                UPDATE invoice_payments

                                SET payment_group_id = ?

                                WHERE id = ?
                            `).run(
                                paymentGroupId,
                                paymentId
                            );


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


                            const totalRow =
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
                                    Number(
                                        invoice.id
                                    )
                                ) as any;


                            const paid =
                                Math.min(
                                    invoiceTotal,
                                    Math.max(
                                        0,
                                        Number(
                                            totalRow?.paid
                                            ||
                                            0
                                        )
                                    )
                                );


                            const due =
                                Math.max(
                                    0,
                                    money(
                                        invoiceTotal
                                        -
                                        paid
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


                            db.prepare(`
                                UPDATE invoices

                                SET
                                    paid = ?,
                                    paid_amount = ?,
                                    due_amount = ?,
                                    status = ?,
                                    updated_at = CURRENT_TIMESTAMP

                                WHERE id = ?
                            `).run(
                                paid,
                                paid,
                                due,
                                status,
                                Number(
                                    invoice.id
                                )
                            );


                            AccountingCoreService
                                .syncInvoicePaymentSource(
                                    paymentId
                                );


                            allocations.push({
                                payment_id:
                                    paymentId,

                                invoice_id:
                                    Number(
                                        invoice.id
                                    ),

                                invoice_number:
                                    String(
                                        invoice.invoice_number
                                        ||
                                        ""
                                    ),

                                amount:
                                    allocatedAmount,

                                previous_due:
                                    invoiceDue,

                                remaining_due:
                                    due,
                            });


                            remaining =
                                money(
                                    remaining
                                    -
                                    allocatedAmount
                                );
                        }


                        // Original cash receipt may exceed the invoices; the excess is a LIABILITY.
                        const advanceAmount = money(remaining);
                        let advanceRecord: { id:number; amount:number } | null = null;
                        if (advanceAmount > 0 && String(payment?.payment_method) === 'Cheque') {
                            throw new Error('Cheque advance is unavailable until audited cheque-clear/reversal support is added.');
                        }
                        if (advanceAmount > 0) {
                            advanceRecord = CustomerAdvanceReceiptService.record({
                                ...payment,
                                customer_id: customerId,
                                amount: advanceAmount,
                                payment_group_id: paymentGroupId,
                                payment_date: paymentDate,
                                bank_account_id: receivingAccount.bank_account_id,
                                mobile_banking_account_id: receivingAccount.mobile_banking_account_id,
                            });
                        }

                        /* SPECTRA_RECEIPT_RESERVE_ON_PAYMENT_COMMIT_V3
                         * A FIFO allocation can span multiple invoices;
                         * only its first row owns the money receipt.
                         * Reserve the identity inside the SAME transaction
                         * as the financial entries, independent of JPEG/PDF.
                         * receipt_generated_at remains NULL until an actual
                         * receipt image has been archived.
                         */
                        const leadPaymentId = allocations.length
                            ? Number(allocations[0].payment_id) : null;
                        // Distinct numbering namespace for advance-only receipts, avoids
                        // collision with invoice payment MR numbers without rewriting history.
                        const moneyReceiptNumber = leadPaymentId
                            ? `MR-${String(leadPaymentId).padStart(5, "0")}`
                            : `MRA-${String(advanceRecord!.id).padStart(5, "0")}`;
                        if (leadPaymentId) {
                            const conflict = db.prepare(`
                                SELECT id FROM invoice_payments
                                WHERE receipt_number = ? AND id <> ? LIMIT 1
                            `).get(moneyReceiptNumber, leadPaymentId);
                            if (conflict) throw new Error('Money Receipt number collision.');
                            const assigned = db.prepare(`
                                UPDATE invoice_payments SET receipt_number = ?
                                WHERE id = ? AND (receipt_number IS NULL OR TRIM(receipt_number)='')
                            `).run(moneyReceiptNumber, leadPaymentId);
                            if (assigned.changes !== 1) throw new Error('Money Receipt reservation failed.');
                        }
                        if (advanceRecord) {
                            db.prepare(`UPDATE customer_advance_receipts
                                SET receipt_number = ? WHERE id = ?`
                            ).run(moneyReceiptNumber, advanceRecord.id);
                        }

                        TransactionBackupService
                            .enqueue(
                                "PAYMENT_RECEIVED"
                            );


                        const result = {
                            success:
                                true,

                            customer_id:
                                customerId,

                            total_amount:
                                money(
                                    amount
                                ),

                            payment_id: leadPaymentId,

                            receipt_number: moneyReceiptNumber,
                            advance_amount: advanceAmount,
                            advance_id: advanceRecord?.id ?? null,
                            invoice_allocated_amount: money(amount - advanceAmount),

                            payment_ids:
                                allocations.map(
                                    (
                                        row
                                    ) =>
                                        row.payment_id
                                ),

                            payment_group_id:
                                paymentGroupId,

                            allocations,
                        };
                        db.prepare(`INSERT INTO customer_payment_request_log
                          (request_key,customer_id,amount,payment_date,payment_method,result_json)
                          VALUES(?,?,?,?,?,?)`).run(requestKey,customerId,amount,paymentDate,
                          String(payment?.payment_method),JSON.stringify(result));
                        return result;
                    }
                );


            return run();
        }
    );


    /* ==========================================================
       SPECTRA MONEY RECEIPT AUTOMATION V2
       SAVE RECEIPT JPG + QUEUE PAYMENT EVENT
    ========================================================== */

    ipcMain.handle(
        "payments:saveReceiptAndQueue",
        (
            _event,
            data: {
                payment_id:
                    number;

                data_url:
                    string;
            }
        ) => {

            return PaymentReceiptCommunicationService
                .saveJpegAndQueue(
                    data
                );
        }
    );


    /* ==========================================================
       GET PAYMENTS
    ========================================================== */
    ipcMain.handle("invoices:getPayments", (_event, invoiceId: number) => {
        return invoiceService.getPayments(invoiceId);
    });

    /* ==========================================================
       DELETE PAYMENT
    ========================================================== */
    ipcMain.handle("invoices:deletePayment", (_event, id: number) => {
        return invoiceService.deletePayment(id);
    });

    /* ==========================================================
       GET SUMMARY
    ========================================================== */
    ipcMain.handle("invoices:getSummary", () => {
        return invoiceService.getSummary();
    });

    /* ==========================================================
       FIND BY CUSTOMER
    ========================================================== */
    ipcMain.handle("invoices:findByCustomer", (_event, customerId: number) => {
        return invoiceService.findByCustomer(customerId);
    });

    /* ==========================================================
       FIND BY STATUS
    ========================================================== */
    ipcMain.handle("invoices:findByStatus", (_event, status: any) => {
        return invoiceService.findByStatus(status as any);
    });

    /* ==========================================================
       SEARCH
    ========================================================== */
    ipcMain.handle("invoices:search", (_event, keyword: string) => {
        return invoiceService.search(keyword);
    });

    /* ==========================================================
       CHECK EXISTS
    ========================================================== */
    ipcMain.handle("invoices:checkExists", (_event, id: number) => {
        return invoiceService.checkExists(id);
    });

}
