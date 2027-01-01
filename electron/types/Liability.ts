export type LiabilityType =
    | "Bank Loan"
    | "Personal Loan"
    | "Owner/Director Loan"
    | "Supplier/Trade Payable"
    | "Tax/VAT Payable"
    | "Accrued Expense"
    | "Rent Dues"
    | "Other";


export type LiabilityStatus =
    | "Active"
    | "Paid"
    | "Closed";


export type LiabilityTransactionType =
    | "Opening"
    | "New Liability"
    | "Additional Liability"
    | "Repayment";


export interface Liability {

    id:
        number;

    liability_number:
        string;

    title:
        string;

    liability_type:
        LiabilityType;

    creditor_name:
        string | null;

    creditor_company:
        string | null;

    creditor_mobile:
        string | null;

    creditor_address:
        string | null;

    reference_number:
        string | null;

    start_date:
        string;

    due_date:
        string | null;

    interest_rate:
        number;

    opening_amount:
        number;

    status:
        LiabilityStatus;

    is_active:
        number;

    notes:
        string | null;

    created_by:
        number | null;

    updated_by:
        number | null;

    created_at:
        string;

    updated_at:
        string;
}


export interface LiabilityTransaction {

    id:
        number;

    transaction_number:
        string;

    liability_id:
        number;

    transaction_date:
        string;

    transaction_type:
        LiabilityTransactionType;

    amount:
        number;

    principal_amount:
        number;

    interest_amount:
        number;

    finance_account_type:
        string | null;

    finance_account_id:
        number | null;

    reference:
        string | null;

    notes:
        string | null;

    finance_transaction_id:
        number | null;

    expense_id:
        number | null;

    created_by:
        number | null;

    created_at:
        string;
}


export interface LiabilityListItem
    extends Liability {

    total_added:
        number;

    principal_paid:
        number;

    interest_paid:
        number;

    outstanding:
        number;

    transaction_count:
        number;
}
