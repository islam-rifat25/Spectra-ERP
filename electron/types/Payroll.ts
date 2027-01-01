/* ===========================================================
   PAYROLL
=========================================================== */

export interface Payroll {

    id: number;

    payroll_number: string;

    employee_id: number;

    period_start: string;

    period_end: string;

    basic_salary: number;

    overtime_hours: number;

    overtime_rate: number;

    overtime_amount: number;

    allowance: number;

    bonus: number;

    deductions: number;

    tax: number;

    net_salary: number;

    payment_date: string | null;

    payment_method:
        | "Cash"
        | "Bank Transfer"
        | "Check";

    status:
        | "Draft"
        | "Processed"
        | "Paid"
        | "Cancelled";

    notes: string | null;

    created_by: number | null;

    updated_by: number | null;

    created_at: string;

    updated_at: string;

}

/* ===========================================================
   DTO
=========================================================== */

export type CreatePayrollDto = Omit<
    Payroll,
    | "id"
    | "net_salary"
    | "created_at"
    | "updated_at"
>;

export type UpdatePayrollDto = Partial<CreatePayrollDto>;

/* ===========================================================
   PAYROLL SUMMARY
=========================================================== */

export interface PayrollSummary {

    total_payrolls: number;

    total_basic_salary: number;

    total_overtime: number;

    total_allowances: number;

    total_deductions: number;

    total_net_salary: number;

}
