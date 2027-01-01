/* ===========================================================
   AUDIT LOG
=========================================================== */

export interface AuditLog {

    id: number;

    user_id: number | null;

    username: string | null;

    entity_type: string;

    entity_id: number | null;

    action: string;

    details: string | null;

    ip_address: string | null;

    user_agent: string | null;

    created_at: string;

}

/* ===========================================================
   DTO
=========================================================== */

export type CreateAuditLogDto = Omit<
    AuditLog,
    | "id"
    | "created_at"
>;

/* ===========================================================
   AUDIT SUMMARY
=========================================================== */

export interface AuditSummary {

    total_actions: number;

    by_user: Record<string, number>;

    by_action: Record<string, number>;

    by_entity: Record<string, number>;

}
