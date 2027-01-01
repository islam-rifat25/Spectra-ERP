/* ===========================================================
   PROFIT LOSS
=========================================================== */

export interface ProfitLoss {

    id: number;

    report_date: string;

    period_start: string;

    period_end: string;

    total_revenue: number;

    total_expenses: number;

    gross_profit: number;

    operating_expenses: number;

    operating_profit: number;

    other_income: number;

    other_expenses: number;

    net_profit: number;

    profit_margin: number;

    created_at: string;

}

/* ===========================================================
   PROFIT LOSS SUMMARY
=========================================================== */

export interface ProfitLossSummary {

    current_revenue: number;

    current_expenses: number;

    current_profit: number;

    previous_revenue: number;

    previous_expenses: number;

    previous_profit: number;

    revenue_growth: number;

    profit_growth: number;

}
