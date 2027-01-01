export interface Customer {
    id: number;
    customer_code: string;
    name: string;
    company_name: string | null;
    contact_person: string | null;
    mobile: string;
    alternate_mobile: string | null;
    email: string | null;
    website: string | null;
    billing_address: string | null;
    delivery_address: string | null;
    area: string | null;
    district: string | null;
    postal_code: string | null;
    customer_type: string;
    trade_license: string | null;
    tin_no: string | null;
    vat_no: string | null;
    nid: string | null;
    opening_balance: number;
    opening_balance_type: string;
    credit_limit: number;
    default_discount: number;
    preferred_payment_method: string;
    assigned_sales_person: number | null;
    tags: string | null;
    notes: string | null;
    is_active: boolean;
    created_by: number | null;
    updated_by: number | null;
    created_at: string;
    updated_at: string;
}

export type CreateCustomerDto = Omit<
    Customer,
    | "id"
    | "created_at"
    | "updated_at"
>;

export type UpdateCustomerDto = Partial<CreateCustomerDto>;

export interface CustomerSearchFilters {
    keyword?: string;
    customer_type?: string;
    is_active?: boolean;
}

export interface CustomerLedger {
    invoices: any[];
    payments: any[];
    summary: {
        total_billed: number;
        total_paid: number;
        total_due: number;
    };
}