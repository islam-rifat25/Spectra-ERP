/* ===========================================================
   PURCHASE
=========================================================== */

export interface Purchase {

    id: number;

    purchase_no: string;

    supplier_id: number;

    invoice_no: string | null;

    bill_no: string | null;

    reference_no: string | null;

    purchase_date: string;

    expected_delivery_date: string | null;

    warehouse_id: number | null;

    subtotal: number;

    discount_type:
        | "Fixed"
        | "Percentage";

    discount: number;

    vat: number;

    tax: number;

    shipping_cost: number;

    labour_cost: number;

    other_cost: number;

    grand_total: number;

    paid_amount: number;

    due_amount: number;

    payment_status:
        | "Unpaid"
        | "Partial"
        | "Paid";

    payment_method:
        | "Cash"
        | "Bank"
        | "Mobile Banking"
        | "Cheque"
        | "Credit";

    status:
        | "Draft"
        | "Pending"
        | "Approved"
        | "Received"
        | "Cancelled";

    remarks: string | null;

    attachment: string | null;

    is_active: boolean;

    created_by: number | null;

    updated_by: number | null;

    created_at: string;

    updated_at: string;

}

/* ===========================================================
   PURCHASE ITEM
=========================================================== */

export interface PurchaseItem {

    id: number;

    purchase_id: number;

    product_id: number;

    description: string | null;

    quantity: number;

    unit: string;

    unit_price: number;

    discount: number;

    vat: number;

    total: number;

}

/* ===========================================================
   DTO
=========================================================== */

export type CreatePurchaseDto = Omit<
    Purchase,
    | "id"
    | "created_at"
    | "updated_at"
>;

export type UpdatePurchaseDto =
    Partial<CreatePurchaseDto>;

/* ===========================================================
   SEARCH FILTERS
=========================================================== */

export interface PurchaseSearchFilters {

    keyword?: string;

    supplier_id?: number;

    payment_status?: Purchase["payment_status"];

    status?: Purchase["status"];

    from_date?: string;

    to_date?: string;

    is_active?: boolean;

}

/* ===========================================================
   PURCHASE SUMMARY
=========================================================== */

export interface PurchaseSummary {

    total_purchase: number;

    total_paid: number;

    total_due: number;

}

/* ===========================================================
   PURCHASE DETAILS
=========================================================== */

export interface PurchaseDetails {

    purchase: Purchase;

    items: PurchaseItem[];

    summary: PurchaseSummary;

}