/* ===========================================================
   SETTINGS
=========================================================== */

export interface Settings {

    id: number;

    company_name: string;

    company_address: string | null;

    company_phone: string | null;

    company_email: string | null;

    company_website: string | null;

    currency_symbol: string;

    tax_rate: number;

    invoice_prefix: string;

    work_order_prefix: string;

    expense_prefix: string;

    income_prefix: string;

    fiscal_year_start: string;

    default_payment_terms: number;

    notes: string | null;

    updated_by: number | null;

    updated_at: string;

}

/* ===========================================================
   DTO
=========================================================== */

export type CreateSettingsDto = Omit<
    Settings,
    | "id"
    | "updated_at"
>;

export type UpdateSettingsDto = Partial<CreateSettingsDto>;

