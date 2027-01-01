/* ===========================================================
   NOTIFICATION
=========================================================== */

export interface Notification {

    id: number;

    user_id: number;

    title: string;

    message: string;

    type:
        | "Info"
        | "Success"
        | "Warning"
        | "Error";

    entity_type: string | null;

    entity_id: number | null;

    is_read: boolean;

    read_at: string | null;

    created_at: string;

}

/* ===========================================================
   DTO
=========================================================== */

export type CreateNotificationDto = Omit<
    Notification,
    | "id"
    | "is_read"
    | "read_at"
    | "created_at"
>;

export type UpdateNotificationDto = Partial<CreateNotificationDto>;

/* ===========================================================
   NOTIFICATION SUMMARY
=========================================================== */

export interface NotificationSummary {

    total_notifications: number;

    unread_count: number;

    by_type: Record<string, number>;

}
