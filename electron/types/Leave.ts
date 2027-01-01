/* ===========================================================
   LEAVE
=========================================================== */

export interface Leave {

    id: number;

    employee_id: number;

    leave_type:
        | "Annual"
        | "Sick"
        | "Maternity"
        | "Paternity"
        | "Unpaid"
        | "Other";

    start_date: string;

    end_date: string;

    total_days: number;

    reason: string;

    status:
        | "Pending"
        | "Approved"
        | "Rejected"
        | "Cancelled";

    approved_by: number | null;

    approved_date: string | null;

    rejection_reason: string | null;

    notes: string | null;

    created_by: number | null;

    created_at: string;

    updated_at: string;

}

/* ===========================================================
   DTO
=========================================================== */

export type CreateLeaveDto = Omit<
    Leave,
    | "id"
    | "total_days"
    | "approved_by"
    | "approved_date"
    | "rejection_reason"
    | "created_at"
    | "updated_at"
>;

export type UpdateLeaveDto = Partial<CreateLeaveDto>;

/* ===========================================================
   LEAVE SUMMARY
=========================================================== */

export interface LeaveSummary {

    total_leaves: number;

    pending: number;

    approved: number;

    rejected: number;

    by_type: Record<string, number>;

}
