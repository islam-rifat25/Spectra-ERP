/* ===========================================================
   SUPPLIER
=========================================================== */

export interface Supplier {

    id: number;

    supplier_code: string;

    name: string;

    company_name: string | null;

    contact_person: string | null;

    mobile: string;

    alternate_mobile: string | null;

    email: string | null;

    website: string | null;

    billing_address: string | null;

    pickup_address: string | null;

    area: string | null;

    district: string | null;

    postal_code: string | null;

    supplier_type:
        | "Manufacturer"
        | "Wholesaler"
        | "Distributor"
        | "Importer"
        | "Local Supplier"
        | "Service Provider";

    trade_license: string | null;

    tin_no: string | null;

    vat_no: string | null;

    nid: string | null;

    opening_balance: number;

    opening_balance_type:
        | "Payable"
        | "Advance";

    credit_limit: number;

    preferred_payment_method:
        | "Cash"
        | "Bank"
        | "Mobile Banking"
        | "Cheque";

    bank_name: string | null;

    bank_account_name: string | null;

    bank_account_number: string | null;

    bank_branch: string | null;

    notes: string | null;

    tags: string | null;

    is_active: boolean;

    created_by: number | null;

    updated_by: number | null;

    created_at: string;

    updated_at: string;
}

/* ===========================================================
   DTO
=========================================================== */

export type CreateSupplierDto = Omit<
    Supplier,
    | "id"
    | "created_at"
    | "updated_at"
>;

export type UpdateSupplierDto =
    Partial<CreateSupplierDto>;

/* ===========================================================
   SEARCH FILTER
=========================================================== */

export interface SupplierSearchFilters {

    keyword?: string;

    supplier_type?: Supplier["supplier_type"];

    is_active?: boolean;

}

/* ===========================================================
   LEDGER SUMMARY
=========================================================== */

export interface SupplierLedgerSummary {

    total_purchase: number;

    total_paid: number;

    total_due: number;

}

/* ===========================================================
   LEDGER
=========================================================== */

export interface SupplierLedger {

    purchases: unknown[];

    payments: unknown[];

    summary: SupplierLedgerSummary;

}