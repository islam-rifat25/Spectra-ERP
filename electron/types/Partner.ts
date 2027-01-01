/* ===========================================================
   PARTNER
=========================================================== */

export interface Partner {

    id: number;

    partner_code: string;

    name: string;

    phone: string | null;

    email: string | null;

    nid: string | null;

    address: string | null;

    ownership_percent: number;

    initial_investment: number;

    current_capital: number;

    total_investment: number;

    total_drawing: number;

    total_profit_share: number;

    is_active: boolean;

    notes: string | null;

    created_by: number | null;

    updated_by: number | null;

    created_at: string;

    updated_at: string;

}

/* ===========================================================
   DTO
=========================================================== */

export type CreatePartnerDto = Omit<
    Partner,
    | "id"
    | "current_capital"
    | "total_investment"
    | "total_drawing"
    | "total_profit_share"
    | "created_at"
    | "updated_at"
>;

export type UpdatePartnerDto = Partial<CreatePartnerDto>;

/* ===========================================================
   PARTNER TRANSACTION
=========================================================== */

export interface PartnerTransaction {

    id: number;

    partner_id: number;

    type: "investment" | "drawing" | "profit_share";

    amount: number;

    transaction_date: string;

    note: string | null;

    created_by: number | null;

    created_at: string;

}

/* ===========================================================
   PARTNER STATEMENT
=========================================================== */

export interface PartnerStatement {

    partner: Partner;

    transactions: PartnerTransaction[];

    summary: {
        total_investment: number;
        total_drawing: number;
        total_profit_share: number;
        current_capital: number;
    };

}

/* ===========================================================
   PARTNER SEARCH FILTERS
=========================================================== */

export interface PartnerSearchFilters {

    keyword?: string;

    search?: string;

    is_active?: number;

}