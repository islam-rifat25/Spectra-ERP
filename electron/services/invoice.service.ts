import { AccountingCoreService } from "./accounting-core.service";
import { getDb } from "../db/database";
import { InvoiceRepository } from "../repositories/InvoiceRepository";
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

export class InvoiceService {

    private repository: InvoiceRepository;

    constructor() {
        this.repository = new InvoiceRepository();
    }

    /* ==========================================================
       NEXT INVOICE NUMBER
    ========================================================== */

    public nextNumber(): string {

        const rows =
            this.repository.getAll<{
                invoice_number:
                    string;
            }>(
                `
                SELECT invoice_number

                FROM invoices

                WHERE invoice_number
                    LIKE 'INV-%'

                ORDER BY id DESC
                `
            );


        let maximum =
            0;


        for (
            const row
            of rows
        ) {

            const match =
                /^INV-(\d+)$/.exec(
                    String(
                        row.invoice_number
                        ||
                        ""
                    ).trim()
                );


            if (!match) {
                continue;
            }


            maximum =
                Math.max(
                    maximum,
                    Number(
                        match[1]
                    )
                    ||
                    0
                );
        }


        return `INV-${String(
            maximum + 1
        ).padStart(
            5,
            "0"
        )}`;
    }


    /* ==========================================================
       CREATE INVOICE
    ========================================================== */

    public create(
        invoice:
            CreateInvoiceDto,
        items:
            CreateInvoiceItemDto[]
    ): number {

        const customerId =
            Number(
                invoice.customer_id
                ||
                0
            );


        if (
            !Number.isInteger(
                customerId
            )
            ||
            customerId <= 0
        ) {

            throw new Error(
                "Select a valid Customer."
            );
        }


        const customer =
            this.repository.getOne<{
                id:
                    number;

                is_active:
                    number;
            }>(
                `
                SELECT
                    id,
                    is_active

                FROM customers

                WHERE id = ?

                LIMIT 1
                `,
                [
                    customerId
                ]
            );


        if (
            !customer
            ||
            Number(
                customer.is_active
            ) !== 1
        ) {

            throw new Error(
                "Customer is not active."
            );
        }


        if (
            !Array.isArray(
                items
            )
            ||
            items.length === 0
        ) {

            throw new Error(
                "Add at least one Product to the Invoice."
            );
        }


        const cleanItems =
            items.map(
                (
                    item,
                    index
                ) => {

                    const quantity =
                        Number(
                            item.quantity
                            ||
                            0
                        );


                    const unitPrice =
                        Number(
                            item.unit_price
                            ||
                            0
                        );


                    const itemDiscount =
                        Math.max(
                            0,
                            Number(
                                item.discount
                                ||
                                0
                            )
                        );


                    if (
                        !Number.isFinite(
                            quantity
                        )
                        ||
                        quantity <= 0
                    ) {

                        throw new Error(
                            `Product ${index + 1}: Quantity must be greater than zero.`
                        );
                    }


                    if (
                        !Number.isFinite(
                            unitPrice
                        )
                        ||
                        unitPrice < 0
                    ) {

                        throw new Error(
                            `Product ${index + 1}: Rate cannot be negative.`
                        );
                    }


                    return {
                        ...item,

                        product_name:
                            String(
                                item.product_name
                                ||
                                item.description
                                ||
                                `Product ${index + 1}`
                            ).trim(),

                        description:
                            String(
                                item.description
                                ||
                                item.product_name
                                ||
                                `Product ${index + 1}`
                            ).trim(),

                        quantity,

                        unit_price:
                            unitPrice,

                        discount:
                            itemDiscount,

                        tax:
                            0,
                    };
                }
            );


        const subtotal =
            cleanItems.reduce(
                (
                    sum,
                    item
                ) => {

                    const itemAmount =
                        (
                            item.quantity
                            *
                            item.unit_price
                        )
                        -
                        item.discount;


                    return (
                        sum
                        +
                        Math.max(
                            0,
                            itemAmount
                        )
                    );
                },
                0
            );


        const discountType =
            invoice.discount_type ===
                "Percentage"
                ? "Percentage"
                : "Fixed";


        const rawDiscount =
            Math.max(
                0,
                Number(
                    invoice.discount
                    ||
                    0
                )
            );


        const discountValue =
            discountType ===
                "Percentage"
                ? (
                    subtotal
                    *
                    Math.min(
                        rawDiscount,
                        100
                    )
                    /
                    100
                )
                : Math.min(
                    rawDiscount,
                    subtotal
                );


        const taxableAmount =
            Math.max(
                0,
                subtotal
                -
                discountValue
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


        const taxAmount =
            taxableAmount
            *
            taxRate
            /
            100;


        const serviceCharge =
            Math.max(
                0,
                Number(
                    invoice.shipping
                    ||
                    0
                )
            );


        const totalAmount =
            Math.round(
                (
                    taxableAmount
                    +
                    taxAmount
                    +
                    serviceCharge
                )
                *
                100
            )
            /
            100;


        const invoiceNumber =
            this.nextNumber();


        /* SPECTRA_INVOICE_CREATE_ATOMIC_V6B1 */
        const run = getDb().transaction(() => {
            const invoiceId =
                this.repository.create({
                    ...invoice,

                    invoice_number:
                        invoiceNumber,

                    customer_id:
                        customerId,

                    status:
                        "Unpaid",

                    subtotal,

                    discount:
                        rawDiscount,

                    discount_type:
                        discountType,

                    tax:
                        taxAmount,

                    tax_rate:
                        taxRate,

                    shipping:
                        serviceCharge,

                    total_amount:
                        totalAmount,
                });


            for (
                const item
                of cleanItems
            ) {

                this.repository
                    .addInvoiceItem({
                        ...item,

                        invoice_id:
                            invoiceId,
                    });
            }



            AccountingCoreService.syncSalesInvoiceSource(invoiceId);

            return invoiceId;
        });

        return run();
    }


    /* ==========================================================
       LIST INVOICES
    ========================================================== */

    public list(filters?: {
        search?: string;
        status?: Invoice["status"];
        customer_id?: number;
        from?: string;
        to?: string;
    }): Invoice[] {

        let query = `
            SELECT i.*
            FROM invoices i
            LEFT JOIN customers c
            ON i.customer_id = c.id
            WHERE 1=1
        `;
        const params: any[] = [];

        if (filters?.search) {
            const value = `%${filters.search}%`;
            query += `
                AND (
                    i.invoice_number LIKE ?
                    OR i.notes LIKE ?
                    OR c.name LIKE ?
                    OR c.company_name LIKE ?
                    OR c.mobile LIKE ?
                )
            `;

            params.push(
                value,
                value,
                value,
                value,
                value
            );
        }

        if (filters?.status) {
            query += " AND status = ?";
            params.push(filters.status);
        }

        if (filters?.customer_id) {
            query += " AND customer_id = ?";
            params.push(filters.customer_id);
        }

        if (filters?.from) {
            query += " AND invoice_date >= ?";
            params.push(filters.from);
        }

        if (filters?.to) {
            query += " AND invoice_date <= ?";
            params.push(filters.to);
        }

        query += " ORDER BY invoice_date DESC, id DESC";

        return this.repository.getAll<Invoice>(query, params);

    }

    /* ==========================================================
       GET BY ID
    ========================================================== */

    public getById(id: number): Invoice | undefined {
        return this.repository.findById(id);
    }

    /* ==========================================================
       GET BY ID WITH ITEMS
    ========================================================== */

    public getByIdWithItems(id: number): InvoiceDetailWithItems | undefined {
        return this.repository.findByIdWithItems(id);
    }

/* ==========================================================
   GET BY INVOICE NUMBER WITH ITEMS
========================================================== */

public getByInvoiceNumber(
    invoiceNumber: string
): InvoiceDetailWithItems | undefined {

    const invoice = this.repository.getOne<Invoice>(
        "SELECT * FROM invoices WHERE invoice_number = ?",
        [invoiceNumber]
    );

    if (!invoice) {
        return undefined;
    }

    return this.repository.findByIdWithItems(invoice.id);
}

    /* ==========================================================
       UPDATE INVOICE
    ========================================================== */

    public update(
        id: number,
        invoice: UpdateInvoiceDto,
        items?: CreateInvoiceItemDto[]
    ): boolean {

        /* SPECTRA PROTECTED INVOICE UPDATE */

        const currentInvoice =
            this.repository
                .getOne<Invoice>(
                    `
                    SELECT *
                    FROM invoices
                    WHERE id = ?
                    LIMIT 1
                    `,
                    [
                        id
                    ]
                );

        if (
            !currentInvoice
        ) {
            return false;
        }


        const linkedWorkOrder =
            this.repository
                .getOne<{
                    id:
                        number;
                }>(
                    `
                    SELECT id
                    FROM jobs
                    WHERE
                        id = ?
                        OR
                        invoice_number = ?
                    LIMIT 1
                    `,
                    [
                        currentInvoice.job_id
                        ??
                        -1,

                        currentInvoice.invoice_number,
                    ]
                );


        if (
            linkedWorkOrder
        ) {

            throw new Error(
                "This Invoice is linked to a Work Order and cannot be edited."
            );
        }


        const paymentHistory =
            this.repository
                .getOne<{
                    id:
                        number;
                }>(
                    `
                    SELECT id
                    FROM invoice_payments
                    WHERE invoice_id = ?
                    LIMIT 1
                    `,
                    [
                        id
                    ]
                );


        if (
            paymentHistory
            ||
            Number(
                currentInvoice.paid_amount
                ||
                0
            ) > 0.0001
        ) {

            throw new Error(
                "This Invoice has payment history and cannot be edited."
            );
        }


        if (
            currentInvoice.status ===
            "Cancelled"
        ) {

            throw new Error(
                "Cancelled Invoice cannot be edited."
            );
        }


        /* SPECTRA_INVOICE_UPDATE_ATOMIC_V6B1 */
        const run = getDb().transaction(() => {
            const updated = this.repository.update(id, invoice);

            if (updated && items) {
                // Delete existing items
                this.repository.run("DELETE FROM invoice_items WHERE invoice_id = ?", [id]);

                // Add new items
                for (const item of items) {
                    this.repository.addInvoiceItem({
                        ...item,
                        invoice_id: id
                    });
                }
            }


            if (updated) {
                AccountingCoreService.syncSalesInvoiceSource(id);
            }

            return updated;
        });

        return run();

    }

    /* ==========================================================
       UPDATE STATUS
    ========================================================== */

    public updateStatus(
        id: number,
        status: Invoice["status"]
    ): boolean {
        return this.repository.updateStatus(id, status);
    }

    /* ==========================================================
       DELETE INVOICE
    ========================================================== */

    public delete(id: number): boolean {
        /* SPECTRA PROTECTED INVOICE DELETE */

        const invoice =
            this.repository
                .getOne<Invoice>(
                    `
                    SELECT *
                    FROM invoices
                    WHERE id = ?
                    LIMIT 1
                    `,
                    [
                        id
                    ]
                );

        if (
            !invoice
        ) {
            return false;
        }


        const linkedWorkOrder =
            this.repository
                .getOne<{
                    id:
                        number;
                }>(
                    `
                    SELECT id
                    FROM jobs
                    WHERE
                        id = ?
                        OR
                        invoice_number = ?
                    LIMIT 1
                    `,
                    [
                        invoice.job_id
                        ??
                        -1,

                        invoice.invoice_number,
                    ]
                );


        if (
            linkedWorkOrder
        ) {

            throw new Error(
                "This Invoice is linked to a Work Order and cannot be deleted."
            );
        }


        const paymentHistory =
            this.repository
                .getOne<{
                    id:
                        number;
                }>(
                    `
                    SELECT id
                    FROM invoice_payments
                    WHERE invoice_id = ?
                    LIMIT 1
                    `,
                    [
                        id
                    ]
                );


        if (
            paymentHistory
            ||
            Number(
                invoice.paid_amount
                ||
                0
            ) > 0.0001
        ) {

            throw new Error(
                "This Invoice has payment history and cannot be deleted."
            );
        }


        /* SPECTRA_INVOICE_DELETE_ATOMIC_V6B1 */
        const run = getDb().transaction(() => {
            AccountingCoreService.syncSalesInvoiceSource(id);
        
            const deleted = this.repository.delete(id);
        
            if (deleted) {
                AccountingCoreService.syncSalesInvoiceSource(id);
            }
        
            return deleted;
        });
        
        return run();
    }

    /* ==========================================================
       ADD PAYMENT
    ========================================================== */

    public addPayment(payment: CreateInvoicePaymentDto): number {
        return this.repository.addInvoicePayment(payment);
    }

    /* ==========================================================
       GET PAYMENTS
    ========================================================== */

    public getPayments(invoiceId: number): InvoicePayment[] {
        return this.repository.getInvoicePayments(invoiceId);
    }

    /* ==========================================================
       DELETE PAYMENT
    ========================================================== */

    public deletePayment(
        id:
            number
    ): boolean {

        const db =
            getDb();


        const run =
            db.transaction(
                () => {

                    /* SPECTRA_INVOICE_PAYMENT_DELETE_ATOMIC_V6B1 */
                    /* SPECTRA_INVOICE_PAYMENT_SETTLEMENT_GUARD_V6B2A */

                    // Do not split a receipt that also created a Customer Advance.
                    const advanceTable = db.prepare(`SELECT name FROM sqlite_master
                      WHERE type='table' AND name='customer_advance_receipts'`).get();
                    if (advanceTable) {
                      const advanceLink = db.prepare(`
                        SELECT a.id FROM customer_advance_receipts a
                        INNER JOIN invoice_payments p ON p.payment_group_id=a.payment_group_id
                        WHERE p.id=? LIMIT 1
                      `).get(id);
                      if (advanceLink) throw new Error(
                        'This receipt includes an Advance and requires an audited group reversal.'
                      );
                    }

                    const payment =
                        db.prepare(`
                            SELECT
                                id,
                                payment_method,
                                cheque_status

                            FROM invoice_payments

                            WHERE id = ?

                            LIMIT 1
                        `).get(
                            id
                        ) as any;


                    if (
                        payment
                        &&
                        String(
                            payment.payment_method
                            ??
                            ""
                        )
                            .trim()
                            .toLowerCase()
                        ===
                        "cheque"
                    ) {

                        const status =
                            String(
                                payment.cheque_status
                                ??
                                "Received"
                            )
                                .trim()
                                .toLowerCase();


                        if (
                            status ===
                                "deposited"
                            ||
                            status ===
                                "cleared"
                            ||
                            status ===
                                "bounced"
                        ) {

                            throw new Error(
                                "This cheque has deposit or settlement history and cannot be deleted."
                            );
                        }
                    }


                    const financeTable =
                        db.prepare(`
                            SELECT 1

                            FROM sqlite_master

                            WHERE
                                type = 'table'

                                AND
                                name = 'finance_transactions'

                            LIMIT 1
                        `).get();


                    if (
                        financeTable
                    ) {

                        const settlement =
                            db.prepare(`
                                SELECT
                                    id,
                                    transaction_type

                                FROM finance_transactions

                                WHERE
                                    reference_type =
                                        'Invoice Payment'

                                    AND
                                    reference_id = ?

                                LIMIT 1
                            `).get(
                                id
                            ) as any;


                        if (
                            settlement
                        ) {

                            throw new Error(
                                "This payment has Finance settlement history and cannot be deleted."
                            );
                        }
                    }


                    AccountingCoreService
                        .syncInvoicePaymentSource(
                            id
                        );


                    const deleted =
                        this.repository
                            .deleteInvoicePayment(
                                id
                            );


                    if (
                        deleted
                    ) {

                        AccountingCoreService
                            .syncInvoicePaymentSource(
                                id
                            );
                    }


                    return deleted;
                }
            );


        return run();
    }

    /* ==========================================================
       GET SUMMARY
    ========================================================== */

    public getSummary(): InvoiceSummary {
        return this.repository.getSummary();
    }

    /* ==========================================================
       FIND BY CUSTOMER
    ========================================================== */

    public findByCustomer(customerId: number): Invoice[] {
        return this.repository.findByCustomer(customerId);
    }

    /* ==========================================================
       FIND BY STATUS
    ========================================================== */

    public findByStatus(status: Invoice["status"]): Invoice[] {
        return this.repository.findByStatus(status);
    }

    /* ==========================================================
       SEARCH
    ========================================================== */

    public search(keyword: string): Invoice[] {
        return this.repository.search(keyword);
    }

    /* ==========================================================
       CHECK EXISTS
    ========================================================== */

    public checkExists(id: number): boolean {
        return this.repository.checkExists(id);
    }

}

export const invoiceService = new InvoiceService();
