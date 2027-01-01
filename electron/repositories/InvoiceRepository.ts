import { BaseRepository } from "./BaseRepository";

import {
    Invoice,
    InvoiceItem,
    InvoicePayment,
    CreateInvoiceDto,
    UpdateInvoiceDto,
    CreateInvoiceItemDto,
    CreateInvoicePaymentDto,
    InvoiceDetailWithItems,
    InvoiceSummary
} from "../types/Invoice";

export class InvoiceRepository extends BaseRepository {

    /* ==========================================================
       CREATE INVOICE
    ========================================================== */

    public create(
        invoice:
            CreateInvoiceDto
    ): number {

        const totalAmount =
            Math.max(
                0,
                Number(
                    invoice.total_amount
                    ||
                    0
                )
            );


        const taxRate =
            Math.max(
                0,
                Number(
                    invoice.tax_rate
                    ||
                    0
                )
            );


        const serviceCharge =
            Math.max(
                0,
                Number(
                    invoice.shipping
                    ||
                    0
                )
            );


        const sql = `
            INSERT INTO invoices
            (
                invoice_number,
                customer_id,
                job_id,

                invoice_date,
                due_date,

                service_charge,
                discount,
                vat_percent,

                total,
                paid,

                status,

                subtotal,
                discount_type,

                tax,
                tax_rate,
                shipping,

                total_amount,
                paid_amount,
                due_amount,

                notes,
                terms,

                created_by,
                updated_by,

                created_at,
                updated_at
            )

            VALUES
            (
                ?, ?, ?,
                ?, ?,
                ?, ?, ?,
                ?, ?,
                ?,
                ?, ?,
                ?, ?, ?,
                ?, ?, ?,
                ?, ?,
                ?, ?,
                datetime('now'),
                datetime('now')
            )
        `;


        const result =
            this.execute(
                sql,
                [
                    invoice.invoice_number,
                    invoice.customer_id,
                    invoice.job_id
                    ??
                    null,

                    invoice.invoice_date,
                    invoice.due_date
                    ??
                    null,

                    serviceCharge,
                    invoice.discount
                    ??
                    0,
                    taxRate,

                    totalAmount,
                    0,

                    "Unpaid",

                    invoice.subtotal
                    ??
                    0,

                    invoice.discount_type
                    ??
                    "Fixed",

                    invoice.tax
                    ??
                    0,

                    taxRate,
                    serviceCharge,

                    totalAmount,
                    0,
                    totalAmount,

                    invoice.notes
                    ??
                    null,

                    invoice.terms
                    ??
                    null,

                    invoice.created_by
                    ??
                    null,

                    invoice.updated_by
                    ??
                    null,
                ]
            );


        /* SPECTRA INVOICE SOLD BY CREATE */

        const createdInvoiceId =
            Number(
                result.lastInsertRowid
            );

        this.execute(
            `
            UPDATE invoices
            SET sold_by = ?
            WHERE id = ?
            `,
            [
                invoice.sold_by
                ??
                null,

                createdInvoiceId,
            ]
        );

        return createdInvoiceId;
    }


    /* ==========================================================
       UPDATE INVOICE
    ========================================================== */

    public update(
        id: number,
        invoice: UpdateInvoiceDto
    ): boolean {

        const sql = `
            UPDATE invoices
            SET
                customer_id = ?,
                job_id = ?,
                invoice_date = ?,
                due_date = ?,
                status = ?,
                subtotal = ?,
                discount = ?,
                discount_type = ?,
                tax = ?,
                tax_rate = ?,
                shipping = ?,
                total_amount = ?,
                notes = ?,
                terms = ?,
                updated_by = ?,
                updated_at = datetime('now')
            WHERE id = ?
        `;

        const result = this.execute(sql, [
            invoice.customer_id,
            invoice.job_id ?? null,
            invoice.invoice_date,
            invoice.due_date ?? null,
            invoice.status,
            invoice.subtotal ?? 0,
            invoice.discount ?? 0,
            invoice.discount_type ?? "Percentage",
            invoice.tax ?? 0,
            invoice.tax_rate ?? 0,
            invoice.shipping ?? 0,
            invoice.total_amount ?? 0,
            invoice.notes ?? null,
            invoice.terms ?? null,
            invoice.updated_by ?? null,
            id
        ]);

        /* SPECTRA INVOICE EDIT RECONCILE */

        if (
            result.changes >
            0
        ) {

            this.execute(
                `
                UPDATE invoices

                SET
                    sold_by = ?,

                    due_amount =
                        MAX(
                            total_amount
                            -
                            COALESCE(
                                paid_amount,
                                0
                            ),
                            0
                        ),

                    status =
                        CASE

                            WHEN status = 'Cancelled'
                                THEN 'Cancelled'

                            WHEN COALESCE(
                                paid_amount,
                                0
                            ) <= 0.0001
                                THEN 'Unpaid'

                            WHEN MAX(
                                total_amount
                                -
                                COALESCE(
                                    paid_amount,
                                    0
                                ),
                                0
                            ) <= 0.0001
                                THEN 'Paid'

                            ELSE 'Partial'

                        END,

                    updated_at =
                        datetime('now')

                WHERE id = ?
                `,
                [
                    (invoice as any)
                        .sold_by
                    ??
                    null,

                    id,
                ]
            );
        }


        return result.changes > 0;

    }

    /* ==========================================================
       DELETE INVOICE
    ========================================================== */

    public delete(
        id: number
    ): boolean {

        this.execute("DELETE FROM invoice_payments WHERE invoice_id = ?", [id]);
        this.execute("DELETE FROM invoice_items WHERE invoice_id = ?", [id]);
        
        const result = this.execute(
            "DELETE FROM invoices WHERE id = ?",
            [id]
        );

        return result.changes > 0;

    }

    /* ==========================================================
       FIND BY ID
    ========================================================== */

    public findById(
        id: number
    ): Invoice | undefined {

        return this.queryOne<Invoice>(
            "SELECT * FROM invoices WHERE id = ? LIMIT 1",
            [id]
        );

    }

    /* ==========================================================
       FIND BY ID WITH ITEMS
    ========================================================== */

    public findByIdWithItems(
        id: number
    ): InvoiceDetailWithItems | undefined {

        const invoice = this.findById(id);
        if (!invoice) return undefined;

        const items = this.getInvoiceItems(id);
        const payments = this.getInvoicePayments(id);

        // Get related data
        const customer = this.queryOne<{
            name: string;
            mobile: string | null;
            company_name: string | null;
            address: string | null;
        }>(
            "SELECT name, mobile, company_name, address FROM customers WHERE id = ?",
            [invoice.customer_id]
        );

        const job = invoice.job_id ? this.queryOne<{ job_number: string }>(
            "SELECT job_number FROM jobs WHERE id = ?",
            [invoice.job_id]
        ) : null;


        const previousDue =
            this.queryOne<{ due: number }>(
                `
                SELECT
                    COALESCE(
                        SUM(due_amount),
                        0
                    ) AS due

                FROM invoices

                WHERE customer_id = ?
                AND id <> ?
                AND status <> 'Cancelled'
                AND due_amount > 0
                `,
                [
                    invoice.customer_id,
                    invoice.id
                ]
            )?.due
            ??
            0;


        return {
            invoice,
            items,
            payments,
            previousDue,
            customer_name:
                customer?.name ?? null,

            customer_mobile:
                customer?.mobile ?? null,

            customer_company_name:
                customer?.company_name ?? null,

            customer_address:
                customer?.address ?? null,

            job_number: job?.job_number
        };

    }

    /* ==========================================================
       FIND ALL
    ========================================================== */

    public findAll(): Invoice[] {

        return this.queryAll<Invoice>(
            "SELECT * FROM invoices ORDER BY invoice_date DESC, id DESC"
        );

    }

    /* ==========================================================
       FIND BY NUMBER
    ========================================================== */

    public findByNumber(
        invoiceNumber: string
    ): Invoice | undefined {

        return this.queryOne<Invoice>(
            "SELECT * FROM invoices WHERE invoice_number = ? LIMIT 1",
            [invoiceNumber]
        );

    }

    /* ==========================================================
       FIND BY CUSTOMER
    ========================================================== */

    public findByCustomer(
        customerId: number
    ): Invoice[] {

        return this.queryAll<Invoice>(
            "SELECT * FROM invoices WHERE customer_id = ? ORDER BY invoice_date DESC",
            [customerId]
        );

    }

    /* ==========================================================
       FIND BY STATUS
    ========================================================== */

    public findByStatus(
        status: Invoice["status"]
    ): Invoice[] {

        return this.queryAll<Invoice>(
            "SELECT * FROM invoices WHERE status = ? ORDER BY invoice_date DESC",
            [status]
        );

    }

    /* ==========================================================
       SEARCH
    ========================================================== */

    public search(
        keyword: string
    ): Invoice[] {

        const value = `%${keyword}%`;

        return this.queryAll<Invoice>(
            `
            SELECT i.*, c.name as customer_name, c.mobile as customer_mobile
            FROM invoices i
            LEFT JOIN customers c ON i.customer_id = c.id
            WHERE LOWER(i.invoice_number) LIKE LOWER(?)
               OR LOWER(i.notes) LIKE LOWER(?)
               OR LOWER(c.name) LIKE LOWER(?)
               OR LOWER(c.mobile) LIKE LOWER(?)
               OR LOWER(c.company_name) LIKE LOWER(?)
            ORDER BY i.invoice_date DESC
            `,
            [value, value, value, value, value]
        );

    }

    /* ==========================================================
       CHECK EXISTS
    ========================================================== */

    public checkExists(
        id: number
    ): boolean {

        return super.existsQuery(
            "SELECT id FROM invoices WHERE id = ?",
            [id]
        );

    }

    /* ==========================================================
       UPDATE PAID AMOUNT
    ========================================================== */

    public updatePaidAmount(
        id:
            number,
        amount:
            number
    ): boolean {

        const paymentAmount =
            Number(
                amount
            );


        if (
            !Number.isFinite(
                paymentAmount
            )
            ||
            paymentAmount <= 0
        ) {

            throw new Error(
                "Payment amount must be greater than zero."
            );
        }


        const invoice =
            this.queryOne<{
                total_amount:
                    number;

                paid_amount:
                    number;
            }>(
                `
                SELECT
                    total_amount,
                    paid_amount

                FROM invoices

                WHERE id = ?

                LIMIT 1
                `,
                [
                    id
                ]
            );


        if (!invoice) {

            throw new Error(
                "Invoice was not found."
            );
        }


        const nextPaid =
            Number(
                invoice.paid_amount
                ||
                0
            )
            +
            paymentAmount;


        const total =
            Number(
                invoice.total_amount
                ||
                0
            );


        if (
            nextPaid
            >
            total + 0.0001
        ) {

            throw new Error(
                "Payment cannot be greater than Invoice Due."
            );
        }


        const nextDue =
            Math.max(
                0,
                total
                -
                nextPaid
            );


        const nextStatus =
            nextDue <= 0.0001
                ? "Paid"
                : nextPaid > 0
                    ? "Partial"
                    : "Unpaid";


        const result =
            this.execute(
                `
                UPDATE invoices

                SET
                    paid_amount = ?,
                    due_amount = ?,

                    paid = ?,

                    status = ?,

                    updated_at =
                        datetime('now')

                WHERE id = ?
                `,
                [
                    nextPaid,
                    nextDue,
                    nextPaid,
                    nextStatus,
                    id,
                ]
            );


        return (
            result.changes >
            0
        );
    }


    /* ==========================================================
       UPDATE STATUS
    ========================================================== */

    public updateStatus(
        id: number,
        status: Invoice["status"]
    ): boolean {

        const result = this.execute(
            "UPDATE invoices SET status = ?, updated_at = datetime('now') WHERE id = ?",
            [status, id]
        );

        return result.changes > 0;

    }

    /* ==========================================================
       GET SUMMARY
    ========================================================== */

    public getSummary(): InvoiceSummary {

        const total = this.queryOne<{ count: number; amount: number; paid: number; due: number }>(
            `
            SELECT 
                COUNT(*) as count,
                COALESCE(SUM(total_amount), 0) as amount,
                COALESCE(SUM(paid_amount), 0) as paid,
                COALESCE(SUM(due_amount), 0) as due
            FROM invoices
            `
        );

        const overdue = this.queryOne<{ amount: number }>(
            `
            SELECT COALESCE(SUM(due_amount), 0) as amount
            FROM invoices
            WHERE status != 'Paid' AND status != 'Cancelled' AND due_date < date('now')
            `
        );

        return {
            total_invoices: total?.count ?? 0,
            total_amount: total?.amount ?? 0,
            total_paid: total?.paid ?? 0,
            total_due: total?.due ?? 0,
            overdue_amount: overdue?.amount ?? 0
        };

    }

    /* ==========================================================
       INVOICE ITEMS
    ========================================================== */

    public addInvoiceItem(
        item: CreateInvoiceItemDto
    ): number {

        /*
         * invoice_items.amount is a generated database column.
         * It must never be inserted or updated directly.
         */

        const sql = `
            INSERT INTO invoice_items
            (
                invoice_id,

                product_name,
                description,
                material_type,

                quantity,
                unit,
                unit_price,
                discount,
                tax,

                service_type,
                design_image_path,

                remarks,
                created_at
            )

            VALUES
            (
                ?,
                ?, ?, ?,
                ?, ?, ?, ?, ?,
                ?, ?,
                ?,
                datetime('now')
            )
        `;


        const result =
            this.execute(
                sql,
                [
                    item.invoice_id,

                    item.product_name
                        ?? item.description
                        ?? "Product",

                    item.description,

                    item.material_type
                        ?? null,

                    item.quantity,

                    item.unit
                        ?? null,

                    item.unit_price,

                    item.discount
                        ?? 0,

                    item.tax
                        ?? 0,

                    item.service_type
                        ?? null,

                    item.design_image_path
                        ?? null,

                    item.remarks
                        ?? null,
                ]
            );


        return Number(
            result.lastInsertRowid
        );
    }

    public getInvoiceItems(
        invoiceId: number
    ): InvoiceItem[] {

        return this.queryAll<InvoiceItem>(
            "SELECT * FROM invoice_items WHERE invoice_id = ?",
            [invoiceId]
        );

    }

    public deleteInvoiceItem(
        id: number
    ): boolean {

        const result = this.execute(
            "DELETE FROM invoice_items WHERE id = ?",
            [id]
        );

        return result.changes > 0;

    }

    /* ==========================================================
       INVOICE PAYMENTS
    ========================================================== */

    public addInvoicePayment(
        payment: CreateInvoicePaymentDto
    ): number {

        const sql = `
            INSERT INTO invoice_payments (
                invoice_id,
                payment_date,
                amount,
                payment_method,
                reference,
                notes,
                created_by
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        const result = this.execute(sql, [
            payment.invoice_id,
            payment.payment_date,
            payment.amount,
            payment.payment_method,
            payment.reference ?? null,
            payment.notes ?? null,
            payment.created_by ?? null
        ]);

        // Update invoice paid amount
        this.updatePaidAmount(payment.invoice_id, payment.amount);

        return Number(result.lastInsertRowid);

    }

    public getInvoicePayments(
        invoiceId: number
    ): InvoicePayment[] {

        return this.queryAll<InvoicePayment>(
            "SELECT * FROM invoice_payments WHERE invoice_id = ? ORDER BY payment_date DESC",
            [invoiceId]
        );

    }

    public deleteInvoicePayment(
        id:
            number
    ): boolean {

        const payment =
            this.queryOne<
                InvoicePayment
            >(
                `
                SELECT *

                FROM invoice_payments

                WHERE id = ?

                LIMIT 1
                `,
                [
                    id
                ]
            );


        if (!payment) {
            return false;
        }


        const invoice =
            this.queryOne<{
                total_amount:
                    number;

                paid_amount:
                    number;
            }>(
                `
                SELECT
                    total_amount,
                    paid_amount

                FROM invoices

                WHERE id = ?

                LIMIT 1
                `,
                [
                    payment.invoice_id
                ]
            );


        if (!invoice) {
            return false;
        }


        const nextPaid =
            Math.max(
                0,
                Number(
                    invoice.paid_amount
                    ||
                    0
                )
                -
                Number(
                    payment.amount
                    ||
                    0
                )
            );


        const total =
            Number(
                invoice.total_amount
                ||
                0
            );


        const nextDue =
            Math.max(
                0,
                total
                -
                nextPaid
            );


        const nextStatus =
            nextPaid <= 0.0001
                ? "Unpaid"
                : nextDue <= 0.0001
                    ? "Paid"
                    : "Partial";


        this.execute(
            `
            UPDATE invoices

            SET
                paid_amount = ?,
                due_amount = ?,

                paid = ?,

                status = ?,

                updated_at =
                    datetime('now')

            WHERE id = ?
            `,
            [
                nextPaid,
                nextDue,
                nextPaid,
                nextStatus,
                payment.invoice_id,
            ]
        );


        const result =
            this.execute(
                `
                DELETE FROM invoice_payments

                WHERE id = ?
                `,
                [
                    id
                ]
            );


        return (
            result.changes >
            0
        );
    }


            public getOne<T>(
            sql: string,
            params: unknown[] = []
        ): T | undefined {
            return this.queryOne<T>(sql, params);
        }


        public getAll<T>(
            sql: string,
            params: unknown[] = []
        ): T[] {
            return this.queryAll<T>(sql, params);
        }


        public run(
            sql: string,
            params: unknown[] = []
        ) {
            return this.execute(sql, params);
        
}
}
