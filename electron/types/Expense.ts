/* ===========================================================
   EXPENSE
=========================================================== */

export interface Expense {

    id: number;

    expense_number: string;

    category_id: number | null;

    description: string;

    amount: number;

    expense_date: string;

    payment_method:
        | "Cash"
        | "Bank Transfer"
        | "Check"
        | "Credit Card";

    reference: string | null;

    is_recurring: boolean;

    recurring_period: "Monthly" | "Quarterly" | "Yearly" | null;

    notes: string | null;

    created_by: number | null;

    updated_by: number | null;

    created_at: string;

    updated_at: string;

}

/* ===========================================================
   DTO
=========================================================== */

export type CreateExpenseDto = Omit<
    Expense,
    | "id"
    | "created_at"
    | "updated_at"
>;

export type UpdateExpenseDto = Partial<CreateExpenseDto>;

/* ===========================================================
   EXPENSE SUMMARY
=========================================================== */

export interface ExpenseSummary {

    total_expenses: number;

    total_amount: number;

    recurring_expenses: number;

    by_category: Record<string, number>;

}
