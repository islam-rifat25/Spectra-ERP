import { BaseRepository } from "./BaseRepository";

import {
    Payment,
    PaymentMethod,
    CreatePaymentDto,
    UpdatePaymentDto,
    CreatePaymentMethodDto,
    UpdatePaymentMethodDto,
    PaymentDetailWithEntity
} from "../types/Payment";

export class PaymentRepository extends BaseRepository {

    /* ==========================================================
       PAYMENT METHODS
    ========================================================== */

    /* --- CREATE PAYMENT METHOD --- */
    public createPaymentMethod(method: CreatePaymentMethodDto): number {
        const sql = `
            INSERT INTO payment_methods (name, description, is_active, created_at, updated_at)
            VALUES (?, ?, ?, datetime('now'), datetime('now'))
        `;
        const result = this.execute(sql, [
            method.name,
            method.description ?? null,
            method.is_active ?? 1
        ]);
        return Number(result.lastInsertRowid);
    }

    /* --- UPDATE PAYMENT METHOD --- */
    public updatePaymentMethod(id: number, method: UpdatePaymentMethodDto): boolean {
        const sql = `
            UPDATE payment_methods
            SET name = ?, description = ?, is_active = ?, updated_at = datetime('now')
            WHERE id = ?
        `;
        const result = this.execute(sql, [
            method.name,
            method.description ?? null,
            method.is_active ?? 1,
            id
        ]);
        return result.changes > 0;
    }

    /* --- DELETE PAYMENT METHOD --- */
    public deletePaymentMethod(id: number): boolean {
        const result = this.execute("DELETE FROM payment_methods WHERE id = ?", [id]);
        return result.changes > 0;
    }

    /* --- FIND PAYMENT METHOD BY ID --- */
    public findPaymentMethodById(id: number): PaymentMethod | undefined {
        return this.queryOne<PaymentMethod>(
            "SELECT * FROM payment_methods WHERE id = ? LIMIT 1",
            [id]
        );
    }

    /* --- FIND ALL PAYMENT METHODS --- */
    public findAllPaymentMethods(): PaymentMethod[] {
        return this.queryAll<PaymentMethod>(
            "SELECT * FROM payment_methods ORDER BY name"
        );
    }

    /* --- FIND ACTIVE PAYMENT METHODS --- */
    public findActivePaymentMethods(): PaymentMethod[] {
        return this.queryAll<PaymentMethod>(
            "SELECT * FROM payment_methods WHERE is_active = 1 ORDER BY name"
        );
    }

    /* ==========================================================
       PAYMENTS
    ========================================================== */

    /* --- CREATE PAYMENT --- */
    public create(payment: CreatePaymentDto): number {
        const sql = `
            INSERT INTO payments (
                payment_number, payment_type, entity_id, payment_method_id,
                payment_date, amount, payment_status, reference, notes,
                invoice_id, created_by, created_at, updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `;
        const result = this.execute(sql, [
            payment.payment_number,
            payment.payment_type,
            payment.entity_id,
            payment.payment_method_id ?? null,
            payment.payment_date,
            payment.amount,
            payment.payment_status ?? "Pending",
            payment.reference ?? null,
            payment.notes ?? null,
            payment.invoice_id ?? null,
            payment.created_by ?? null
        ]);
        return Number(result.lastInsertRowid);
    }

    /* --- UPDATE PAYMENT --- */
    public update(id: number, payment: UpdatePaymentDto): boolean {
        const sql = `
            UPDATE payments
            SET payment_type = ?, entity_id = ?, payment_method_id = ?,
                payment_date = ?, amount = ?, payment_status = ?,
                reference = ?, notes = ?, invoice_id = ?,
                updated_at = datetime('now')
            WHERE id = ?
        `;
        const result = this.execute(sql, [
            payment.payment_type,
            payment.entity_id,
            payment.payment_method_id ?? null,
            payment.payment_date,
            payment.amount,
            payment.payment_status,
            payment.reference ?? null,
            payment.notes ?? null,
            payment.invoice_id ?? null,
            id
        ]);
        return result.changes > 0;
    }

    /* --- DELETE PAYMENT --- */
    public delete(id: number): boolean {
        const result = this.execute("DELETE FROM payments WHERE id = ?", [id]);
        return result.changes > 0;
    }

    /* --- FIND BY ID --- */
    public findById(id: number): Payment | undefined {
        return this.queryOne<Payment>(
            "SELECT * FROM payments WHERE id = ? LIMIT 1",
            [id]
        );
    }

    /* --- FIND BY ID WITH ENTITY --- */
    public findByIdWithEntity(id: number): PaymentDetailWithEntity | undefined {
        const sql = `
            SELECT 
                p.*,
                pm.name as payment_method_name,
                CASE 
                    WHEN p.payment_type = 'Customer' THEN c.name
                    WHEN p.payment_type = 'Supplier' THEN s.name
                END as entity_name,
                i.invoice_number
            FROM payments p
            LEFT JOIN payment_methods pm ON p.payment_method_id = pm.id
            LEFT JOIN customers c ON p.payment_type = 'Customer' AND p.entity_id = c.id
            LEFT JOIN suppliers s ON p.payment_type = 'Supplier' AND p.entity_id = s.id
            LEFT JOIN invoices i ON p.invoice_id = i.id
            WHERE p.id = ?
            LIMIT 1
        `;
        const row = this.queryOne<any>(sql, [id]);
        if (!row) return undefined;
        return {
            payment: {
                id: row.id,
                payment_number: row.payment_number,
                payment_type: row.payment_type,
                entity_id: row.entity_id,
                payment_method_id: row.payment_method_id,
                payment_date: row.payment_date,
                amount: row.amount,
                payment_status: row.payment_status,
                reference: row.reference,
                notes: row.notes,
                invoice_id: row.invoice_id,
                created_by: row.created_by,
                created_at: row.created_at,
                updated_at: row.updated_at
            },
            payment_method_name: row.payment_method_name,
            entity_name: row.entity_name,
            invoice_number: row.invoice_number
        };
    }

    /* --- FIND ALL --- */
    public findAll(): Payment[] {
        return this.queryAll<Payment>(
            "SELECT * FROM payments ORDER BY payment_date DESC, id DESC"
        );
    }

    /* --- FIND BY NUMBER --- */
    public findByNumber(paymentNumber: string): Payment | undefined {
        return this.queryOne<Payment>(
            "SELECT * FROM payments WHERE payment_number = ? LIMIT 1",
            [paymentNumber]
        );
    }

    /* --- FIND BY ENTITY --- */
    public findByEntity(entityId: number, paymentType: "Customer" | "Supplier"): Payment[] {
        return this.queryAll<Payment>(
            "SELECT * FROM payments WHERE entity_id = ? AND payment_type = ? ORDER BY payment_date DESC",
            [entityId, paymentType]
        );
    }

    /* --- FIND BY INVOICE --- */
    public findByInvoice(invoiceId: number): Payment[] {
        return this.queryAll<Payment>(
            "SELECT * FROM payments WHERE invoice_id = ? ORDER BY payment_date DESC",
            [invoiceId]
        );
    }

    /* --- FIND BY STATUS --- */
    public findByStatus(status: string): Payment[] {
        return this.queryAll<Payment>(
            "SELECT * FROM payments WHERE payment_status = ? ORDER BY payment_date DESC",
            [status]
        );
    }

    /* --- FIND BY DATE RANGE --- */
    public findByDateRange(fromDate: string, toDate: string): Payment[] {
        return this.queryAll<Payment>(
            "SELECT * FROM payments WHERE payment_date BETWEEN ? AND ? ORDER BY payment_date DESC",
            [fromDate, toDate]
        );
    }

    /* --- SEARCH --- */
    public search(keyword: string): Payment[] {
        const value = `%${keyword}%`;
        return this.queryAll<Payment>(
            `
            SELECT * FROM payments
            WHERE payment_number LIKE ?
               OR reference LIKE ?
               OR notes LIKE ?
            ORDER BY payment_date DESC
            `,
            [value, value, value]
        );
    }

    /* --- CHECK EXISTS --- */
    public checkExists(id: number): boolean {
        return super.existsQuery(
            "SELECT id FROM payments WHERE id = ?",
            [id]
        );
    }

    /* --- UPDATE STATUS --- */
    public updateStatus(id: number, status: string): boolean {
        const result = this.execute(
            "UPDATE payments SET payment_status = ?, updated_at = datetime('now') WHERE id = ?",
            [status, id]
        );
        return result.changes > 0;
    }

    /* --- GET SUMMARY --- */
    public getSummary(): any {
        const summary = {
            total_payments: 0,
            total_amount: 0,
            customer_payments: 0,
            supplier_payments: 0,
            by_status: {} as Record<string, number>,
            by_method: {} as Record<string, number>
        };

        const totalRow = this.queryOne<{ count: number; sum: number }>(
            "SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as sum FROM payments"
        );
        summary.total_payments = totalRow?.count || 0;
        summary.total_amount = totalRow?.sum || 0;

        const customerRow = this.queryOne<{ sum: number }>(
            "SELECT COALESCE(SUM(amount), 0) as sum FROM payments WHERE payment_type = 'Customer'"
        );
        summary.customer_payments = customerRow?.sum || 0;

        const supplierRow = this.queryOne<{ sum: number }>(
            "SELECT COALESCE(SUM(amount), 0) as sum FROM payments WHERE payment_type = 'Supplier'"
        );
        summary.supplier_payments = supplierRow?.sum || 0;

        const statusRows = this.queryAll<{ payment_status: string; sum: number }>(
            "SELECT payment_status, COALESCE(SUM(amount), 0) as sum FROM payments GROUP BY payment_status"
        );
        statusRows.forEach(row => {
            summary.by_status[row.payment_status] = row.sum;
        });

        const methodRows = this.queryAll<{ payment_method_id: number; sum: number }>(
            "SELECT payment_method_id, COALESCE(SUM(amount), 0) as sum FROM payments WHERE payment_method_id IS NOT NULL GROUP BY payment_method_id"
        );
        methodRows.forEach(row => {
            const method = this.findPaymentMethodById(row.payment_method_id);
            if (method) {
                summary.by_method[method.name] = row.sum;
            }
        });

        return summary;
    }


    /* ==========================================================
       CUSTOMER PAYMENT POSITION V1
       
       Returns:
       - Outstanding invoice list
       - Customer advance balance
    ========================================================== */

    public getCustomerPaymentPosition(
        customerId: number
    ) {

        const invoices =
            this.queryAll<{
                invoice_id: number;
                invoice_number: string;
                invoice_date: string;
                total_amount: number;
                paid_amount: number;
                due_amount: number;
                status: string;
            }>(
                `
                SELECT
                    /* SPECTRA_PAYMENTS_FIFO_UI_SYNC_V2 */
                    id AS invoice_id,
                    invoice_number,
                    invoice_date,

                    COALESCE(
                        total_amount,
                        0
                    ) AS total_amount,

                    COALESCE(
                        paid_amount,
                        0
                    ) AS paid_amount,

                    COALESCE(
                        due_amount,
                        0
                    ) AS due_amount,

                    COALESCE(
                        status,
                        ''
                    ) AS status

                FROM invoices

                WHERE customer_id = ?

                AND LOWER(
                    COALESCE(
                        status,
                        ''
                    )
                ) NOT IN (
                    'cancelled',
                    'canceled'
                )

                AND COALESCE(due_amount,0) > 0

                ORDER BY
                    invoice_date ASC,
                    id ASC
                `,
                [
                    customerId
                ]
            );


        const dueAmount =
            invoices.reduce(
                (
                    total,
                    invoice
                ) =>
                    total +
                    Number(
                        invoice.due_amount
                    ),
                0
            );


        /* SPECTRA_PAYMENTS_FINAL_FIX_V2_POSITION */

        const paymentColumns =
            this.queryAll<{
                name:
                    string;
            }>(
                "PRAGMA table_info(payments)"
            );


        const paymentColumnNames =
            new Set(
                paymentColumns.map(
                    (
                        column
                    ) =>
                        String(
                            column.name
                        )
                )
            );


        let advanceAmount =
            0;


        if (
            paymentColumnNames.has(
                "payment_type"
            )
            &&
            paymentColumnNames.has(
                "entity_id"
            )
        ) {

            const advanceRow =
                this.queryOne<{
                    advance_amount:
                        number;
                }>(
                    `
                    SELECT
                        COALESCE(
                            SUM(amount),
                            0
                        ) AS advance_amount

                    FROM payments

                    WHERE payment_type = 'Customer'

                    AND entity_id = ?

                    AND invoice_id IS NULL
                    `,
                    [
                        customerId
                    ]
                );


            advanceAmount =
                Number(
                    advanceRow
                        ?.advance_amount
                    ||
                    0
                );

        }
        else if (
            paymentColumnNames.has(
                "customer_id"
            )
        ) {

            const advanceRow =
                this.queryOne<{
                    advance_amount:
                        number;
                }>(
                    `
                    SELECT
                        COALESCE(
                            SUM(amount),
                            0
                        ) AS advance_amount

                    FROM payments

                    WHERE customer_id = ?

                    AND invoice_id IS NULL
                    `,
                    [
                        customerId
                    ]
                );


            advanceAmount =
                Number(
                    advanceRow
                        ?.advance_amount
                    ||
                    0
                );
        }


        const advanceTable = this.queryOne<{name:string}>(
          "SELECT name FROM sqlite_master WHERE type='table' AND name='customer_advance_receipts'"
        );
        if (advanceTable) {
          const receiptAdvance = this.queryOne<{total:number}>(
            `SELECT COALESCE(SUM(amount),0) AS total FROM customer_advance_receipts
             WHERE customer_id = ?`, [customerId]
          );
          advanceAmount += Number(receiptAdvance?.total || 0);
        }

        return {

            customer_id:
                customerId,

            due_amount:
                dueAmount,

            advance_amount:
                advanceAmount,

            invoices

        };

    }

    /* --- NEXT PAYMENT NUMBER --- */
    public nextNumber(): string {
        const today = new Date().toISOString().split('T')[0].replace(/-/g, '');
        const prefix = `PAY${today}`;
        
        const row = this.queryOne<{ max_num: string }>(
            `SELECT MAX(payment_number) as max_num FROM payments WHERE payment_number LIKE ?`,
            [`${prefix}%`]
        );
        
        if (!row || !row.max_num) {
            return `${prefix}001`;
        }
        
        const lastNum = parseInt(row.max_num.slice(-3));
        const nextNum = String(lastNum + 1).padStart(3, '0');
        return `${prefix}${nextNum}`;
    }
}
