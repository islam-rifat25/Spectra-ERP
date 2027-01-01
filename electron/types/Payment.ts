/* ===========================================================
   PAYMENT METHOD
=========================================================== */

export interface PaymentMethod {
    id: number;
    name: string;
    description: string | null;
    is_active: number;
    created_at: string;
    updated_at: string;
}

/* ===========================================================
   PAYMENT
=========================================================== */

export interface Payment {
    id: number;
    payment_number: string;
    payment_type: "Customer" | "Supplier";
    entity_id: number;
    payment_method_id: number | null;
    payment_date: string;
    amount: number;
    payment_status: "Pending" | "Completed" | "Cancelled" | "Refunded";
    reference: string | null;
    notes: string | null;
    invoice_id: number | null;
    created_by: number | null;
    created_at: string;
    updated_at: string;
}

/* ===========================================================
   DTO
=========================================================== */

export type CreatePaymentMethodDto = Omit<
    PaymentMethod,
    | "id"
    | "created_at"
    | "updated_at"
>;

export type UpdatePaymentMethodDto = Partial<CreatePaymentMethodDto>;

export type CreatePaymentDto = Omit<
    Payment,
    | "id"
    | "created_at"
    | "updated_at"
>;

export type UpdatePaymentDto = Partial<CreatePaymentDto>;

/* ===========================================================
   PAYMENT SUMMARY
=========================================================== */

export interface PaymentSummary {
    total_payments: number;
    total_amount: number;
    customer_payments: number;
    supplier_payments: number;
    by_status: Record<string, number>;
    by_method: Record<string, number>;
}

/* ===========================================================
   PAYMENT DETAIL WITH ENTITY
=========================================================== */

export interface PaymentDetailWithEntity {
    payment: Payment;
    payment_method_name?: string;
    entity_name?: string;
    invoice_number?: string;
}