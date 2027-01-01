/* ===========================================================
   INCOME
=========================================================== */

export interface Income {

    id: number;

    income_number: string;

    category_id: number | null;

    description: string;

    amount: number;

    income_date: string;

    source:
        | "Sales"
        | "Service"
        | "Investment"
        | "Other";

    payment_method:
        | "Cash"
        | "Bank Transfer"
        | "Check"
        | "Credit Card";

    reference: string | null;

    invoice_id: number | null;

    notes: string | null;

    created_by: number | null;

    updated_by: number | null;

    created_at: string;

    updated_at: string;

}

/* ===========================================================
   DTO
=========================================================== */

export type CreateIncomeDto = Omit<
    Income,
    | "id"
    | "created_at"
    | "updated_at"
>;

export type UpdateIncomeDto = Partial<CreateIncomeDto>;

/* ===========================================================
   INCOME SUMMARY
=========================================================== */

export interface IncomeSummary {

    total_income: number;

    total_amount: number;

    by_source: Record<string, number>;

    by_category: Record<string, number>;

}
