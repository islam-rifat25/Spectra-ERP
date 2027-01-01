/* ===========================================================
   SYSTEM
=========================================================== */

export interface System {

    id: number;

    setting_key: string;

    setting_value: string;

    setting_type: "string" | "number" | "boolean" | "json";

    category: string;

    description: string | null;

    is_public: boolean;

    updated_by: number | null;

    updated_at: string;

}

/* ===========================================================
   DTO
=========================================================== */

export type CreateSystemDto = Omit<
    System,
    | "id"
    | "updated_at"
>;

export type UpdateSystemDto = Partial<CreateSystemDto>;

/* ===========================================================
   SYSTEM HEALTH
=========================================================== */

export interface SystemHealth {

    database_status: "healthy" | "unhealthy" | "degraded";

    database_size: number;

    last_backup: string | null;

    app_version: string;

    uptime: number;

    memory_usage: number;

    disk_usage: number;

}
