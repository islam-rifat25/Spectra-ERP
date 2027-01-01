/* ===========================================================
   INVOICE
=========================================================== */

export interface Invoice {

    sold_by?: string | null;

    id: number;

    invoice_number: string;

    customer_id: number;

    job_id: number | null;

    invoice_date: string;

    due_date: string | null;

    status:
        | "Unpaid"
        | "Partial"
        | "Paid"
        | "Cancelled";

    subtotal: number;

    discount: number;

    discount_type: "Percentage" | "Fixed";

    tax: number;

    tax_rate: number;

    shipping: number;

    total_amount: number;

    paid_amount: number;

    due_amount: number;

    notes: string | null;

    terms: string | null;

    created_by: number | null;

    updated_by: number | null;

    created_at: string;

    updated_at: string;
}

/* ===========================================================
   INVOICE ITEM
=========================================================== */

export interface InvoiceItem {

    id: number;

    invoice_id: number;

    product_name?: string | null;

    description: string;

    material_type?: string | null;

    service_type?: string | null;

    design_image_path?: string | null;

    quantity: number;

    unit: string | null;

    unit_price: number;

    discount: number;

    tax: number;

    amount: number;

    remarks: string | null;

    created_at: string;
}

/* ===========================================================
   INVOICE PAYMENT
=========================================================== */

export interface InvoicePayment {

    id: number;

    invoice_id: number;

    payment_date: string;

    amount: number;

    payment_method: "Cash" | "Bank" | "Mobile Banking" | "Cheque";

    reference: string | null;

    notes: string | null;

    created_by: number | null;

    created_at: string;
}

/* ===========================================================
   DTO
=========================================================== */

export type CreateInvoiceDto = Omit<
    Invoice,
    | "id"
    | "paid_amount"
    | "due_amount"
    | "created_at"
    | "updated_at"
>;

export type UpdateInvoiceDto = Partial<CreateInvoiceDto>;

export type CreateInvoiceItemDto = Omit<
    InvoiceItem,
    | "id"
    | "amount"
    | "created_at"
>;

export type CreateInvoicePaymentDto = Omit<
    InvoicePayment,
    | "id"
    | "created_at"
>;

/* ===========================================================
   INVOICE SUMMARY
=========================================================== */

export interface InvoiceSummary {

    total_invoices: number;

    total_amount: number;

    total_paid: number;

    total_due: number;

    overdue_amount: number;

}

/* ===========================================================
   INVOICE DETAIL WITH ITEMS
=========================================================== */

export interface InvoiceDetailWithItems {

    invoice: Invoice;

    previousDue?: number;

    items: InvoiceItem[];

    payments: InvoicePayment[];

    customer_name?: string | null;

    customer_mobile?: string | null;

    customer_company_name?: string | null;

    customer_address?: string | null;


job_number?: string;
}

