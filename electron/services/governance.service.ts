import {
    randomUUID,
} from "crypto";

import {
    app,
} from "electron";

import {
    getDb,
} from "../db/database";


export interface GovernanceUser {
    id: number;
    username?: string | null;
    role_id?: number | null;
    role_name?: string | null;
}


export interface AuditEventInput {
    user?: GovernanceUser | null;
    userId?: number | null;
    sessionId?: number | null;
    username?: string | null;
    roleName?: string | null;
    module: string;
    action: string;
    entityType?: string | null;
    entityId?: string | number | null;
    outcome?: "SUCCESS" | "FAILED" | "DENIED" | "PENDING";
    details?: string | null;
    metadata?: Record<string, unknown> | null;
}


export interface AuditListFilter {
    search?: string;
    module?: string;
    outcome?: string;
    userId?: number;
    dateFrom?: string;
    dateTo?: string;
    limit?: number;
    offset?: number;
}


export interface ApprovalSubmission {
    executorKey: string;
    module: string;
    action: string;
    entityType?: string | null;
    entityId?: string | number | null;
    payload: unknown;
    summary: string;
    idempotencyKey?: string | null;
}


export interface ApprovalRequestRow {
    id: number;
    request_no: string;
    executor_key: string;
    module: string;
    action: string;
    entity_type: string | null;
    entity_id: string | null;
    payload_json: string;
    summary: string;
    status: string;
    requested_by: number;
    requested_at: string;
    reviewed_by: number | null;
    reviewed_at: string | null;
    review_note: string | null;
    execution_result_json: string | null;
    requester_name?: string | null;
    requester_username?: string | null;
    reviewer_name?: string | null;
}


type ApprovalExecutor = (
    payload: unknown,
    request: ApprovalRequestRow,
    reviewer: GovernanceUser
) => unknown | Promise<unknown>;


const BLOCKED_METADATA_KEYS = new Set([
    "password",
    "password_hash",
    "currentPassword",
    "newPassword",
    "token",
    "session_token",
    "authorization",
    "secret",
]);


function cleanText(
    value: unknown,
    maximum = 500
): string {
    return String(value ?? "")
        .replace(/[\u0000-\u001f\u007f]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, maximum);
}


function safeMetadata(
    metadata?: Record<string, unknown> | null
): string | null {
    if (!metadata) {
        return null;
    }

    const safe: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(metadata)) {
        if (BLOCKED_METADATA_KEYS.has(key)) {
            safe[key] = "[REDACTED]";
            continue;
        }

        if (
            value === null
            || typeof value === "boolean"
            || typeof value === "number"
        ) {
            safe[key] = value;
            continue;
        }

        safe[key] = cleanText(value, 240);
    }

    return JSON.stringify(safe).slice(0, 4000);
}


function serializeResult(
    value: unknown
): string | null {
    if (value === undefined) {
        return null;
    }

    try {
        return JSON.stringify(value).slice(0, 8000);
    }
    catch {
        return JSON.stringify({
            message: cleanText(value, 500),
        });
    }
}


export class ActivityAuditService {


    static getAuditUsers(){

        const db =
            getDb();


        return db
            .prepare(`
                SELECT
                    u.id,
                    u.username,
                    u.full_name,
                    r.name AS role_name

                FROM users u

                LEFT JOIN roles r
                    ON r.id = u.role_id

                ORDER BY
                    u.username
            `)
            .all();

    }



    public static record(
        input: AuditEventInput
    ): number {
        const userId = Number(
            input.user?.id
            ?? input.userId
            ?? 0
        ) || null;

        const username = cleanText(
            input.user?.username
            ?? input.username,
            80
        ) || null;

        const roleName = cleanText(
            input.user?.role_name
            ?? input.roleName,
            80
        ) || null;

        const result = getDb().prepare(`
            INSERT INTO activity_audit_v2
            (
                event_uuid,
                user_id,
                session_id,
                username,
                role_name,
                module,
                action,
                entity_type,
                entity_id,
                outcome,
                details,
                metadata_json,
                device,
                platform,
                occurred_at
            )
            VALUES
            (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `).run(
            randomUUID(),
            userId,
            Number(input.sessionId || 0) || null,
            username,
            roleName,
            cleanText(input.module, 80) || "SYSTEM",
            cleanText(input.action, 120) || "UNKNOWN",
            cleanText(input.entityType, 80) || null,
            cleanText(input.entityId, 120) || null,
            input.outcome || "SUCCESS",
            cleanText(input.details, 1000) || null,
            safeMetadata(input.metadata),
            "Electron Desktop",
            process.platform
        );

        return Number(result.lastInsertRowid);
    }


    public static loginFailed(
        username: string,
        reason: string,
        userId?: number | null
    ): void {
        this.record({
            userId,
            username: cleanText(username, 80) || "unknown",
            module: "AUTH",
            action: "LOGIN_FAILED",
            outcome: "FAILED",
            details: "Sign-in attempt was rejected.",
            metadata: {
                reason: cleanText(reason, 120),
            },
        });
    }


    public static closeOrphanedSessions(): void {
        const database = getDb();

        database.prepare(`
            UPDATE auth_sessions_v2
            SET
                is_active = 0,
                logout_time = COALESCE(logout_time, datetime('now')),
                logout_reason = COALESCE(logout_reason, 'APP_RESTART')
            WHERE is_active = 1
        `).run();

        database.prepare(`
            UPDATE business_action_requests
            SET
                status = 'Failed',
                reviewed_at = COALESCE(reviewed_at, datetime('now')),
                execution_result_json = COALESCE(
                    execution_result_json,
                    '{"error":"Approval execution was interrupted by an application restart."}'
                )
            WHERE status = 'Processing'
        `).run();
    }


    public static startSession(
        user: GovernanceUser
    ): {
        id: number;
        token: string;
    } {
        const token = randomUUID();
        const result = getDb().prepare(`
            INSERT INTO auth_sessions_v2
            (
                session_token,
                user_id,
                username,
                role_name,
                login_time,
                last_activity,
                device,
                platform,
                app_version,
                is_active
            )
            VALUES
            (?, ?, ?, ?, datetime('now'), datetime('now'), ?, ?, ?, 1)
        `).run(
            token,
            Number(user.id),
            cleanText(user.username, 80) || `user-${user.id}`,
            cleanText(user.role_name, 80) || null,
            "Electron Desktop",
            process.platform,
            app.getVersion()
        );

        const id = Number(result.lastInsertRowid);

        this.record({
            user,
            sessionId: id,
            module: "AUTH",
            action: "LOGIN_SUCCESS",
            outcome: "SUCCESS",
            details: "User signed in successfully.",
        });

        return { id, token };
    }


    public static touchSession(
        sessionId?: number | null
    ): void {
        const id = Number(sessionId || 0);
        if (!id) {
            return;
        }

        getDb().prepare(`
            UPDATE auth_sessions_v2
            SET last_activity = datetime('now')
            WHERE id = ? AND is_active = 1
        `).run(id);
    }


    public static endSession(
        sessionId: number | null,
        user: GovernanceUser | null,
        reason = "USER_LOGOUT"
    ): void {
        const id = Number(sessionId || 0);

        if (id) {
            getDb().prepare(`
                UPDATE auth_sessions_v2
                SET
                    is_active = 0,
                    logout_time = datetime('now'),
                    last_activity = datetime('now'),
                    logout_reason = ?
                WHERE id = ? AND is_active = 1
            `).run(cleanText(reason, 80), id);
        }

        if (user) {
            this.record({
                user,
                sessionId: id || null,
                module: "AUTH",
                action: "LOGOUT",
                outcome: "SUCCESS",
                details: "User signed out.",
                metadata: { reason },
            });
        }
    }


    public static list(
        filter: AuditListFilter = {}
    ) {
        const where: string[] = [];
        const values: unknown[] = [];

        const search = cleanText(filter.search, 120);
        if (search) {
            where.push(`(
                a.username LIKE ?
                OR a.module LIKE ?
                OR a.action LIKE ?
                OR a.details LIKE ?
                OR a.entity_id LIKE ?
            )`);
            const term = `%${search}%`;
            values.push(term, term, term, term, term);
        }

        const moduleName = cleanText(filter.module, 80);
        if (moduleName && moduleName !== "All") {
            where.push("a.module = ?");
            values.push(moduleName);
        }

        const outcome = cleanText(filter.outcome, 20);
        if (outcome && outcome !== "All") {
            where.push("a.outcome = ?");
            values.push(outcome);
        }

        const userId = Number(filter.userId || 0);
        if (userId) {
            where.push("a.user_id = ?");
            values.push(userId);
        }

        if (filter.dateFrom) {
            where.push("date(a.occurred_at) >= date(?)");
            values.push(cleanText(filter.dateFrom, 20));
        }

        if (filter.dateTo) {
            where.push("date(a.occurred_at) <= date(?)");
            values.push(cleanText(filter.dateTo, 20));
        }

        const limit = Math.min(
            500,
            Math.max(1, Number(filter.limit || 100))
        );
        const offset = Math.max(0, Number(filter.offset || 0));
        const clause = where.length
            ? `WHERE ${where.join(" AND ")}`
            : "";

        const rows = getDb().prepare(`
            SELECT
                a.id,
                a.event_uuid,
                a.user_id,
                a.session_id,
                a.username,
                a.role_name,
                a.module,
                a.action,
                a.entity_type,
                a.entity_id,
                a.outcome,
                a.details,
                a.metadata_json,
                a.device,
                a.platform,
                a.occurred_at,
                s.login_time,
                s.logout_time,
                s.logout_reason,
                s.is_active AS session_active
            FROM activity_audit_v2 a
            LEFT JOIN auth_sessions_v2 s
                ON s.id = a.session_id
            ${clause}
            ORDER BY a.occurred_at DESC, a.id DESC
            LIMIT ? OFFSET ?
        `).all(...values, limit, offset);

        const countRow = getDb().prepare(`
            SELECT COUNT(*) AS total
            FROM activity_audit_v2 a
            ${clause}
        `).get(...values) as { total: number };

        return {
            rows,
            total: Number(countRow?.total || 0),
            limit,
            offset,
        };
    }


    public static summary() {
        const database = getDb();

        const totals = database.prepare(`
            SELECT
                COUNT(*) AS total_events,
                SUM(CASE WHEN outcome = 'FAILED' THEN 1 ELSE 0 END) AS failed_events,
                SUM(CASE WHEN outcome = 'DENIED' THEN 1 ELSE 0 END) AS denied_events,
                SUM(CASE WHEN date(occurred_at) = date('now') THEN 1 ELSE 0 END) AS today_events
            FROM activity_audit_v2
        `).get() as Record<string, number>;

        const sessions = database.prepare(`
            SELECT
                COUNT(*) AS total_sessions,
                SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS active_sessions,
                SUM(CASE WHEN date(login_time) = date('now') THEN 1 ELSE 0 END) AS today_logins
            FROM auth_sessions_v2
        `).get() as Record<string, number>;



        const rbacChanges = database.prepare(`
            SELECT
                COUNT(*) AS total
            FROM activity_audit_v2
            WHERE module = 'RBAC'
            AND action = 'UPDATE_ROLE_PERMISSION'
        `).get() as Record<string, number>;



        const usernameChanges = database.prepare(`
            SELECT
                COUNT(*) AS total
            FROM activity_audit_v2
            WHERE module = 'AUTH'
            AND action = 'CHANGE_USERNAME'
        `).get() as Record<string, number>;



        const topUsers = database.prepare(`
            SELECT
                username,
                role_name AS role,
                COUNT(*) AS events

            FROM activity_audit_v2

            WHERE username IS NOT NULL

            GROUP BY user_id, username, role_name

            ORDER BY events DESC

            LIMIT 5
        `).all();



        return {
            totalEvents: Number(totals?.total_events || 0),
            todayEvents: Number(totals?.today_events || 0),
            failedEvents: Number(totals?.failed_events || 0),
            deniedEvents: Number(totals?.denied_events || 0),
            totalSessions: Number(sessions?.total_sessions || 0),
            activeSessions: Number(sessions?.active_sessions || 0),
            todayLogins: Number(sessions?.today_logins || 0),

            rbacChanges:
                Number(rbacChanges?.total || 0),

            usernameChanges:
                Number(usernameChanges?.total || 0),

            topUsers,
        };
    }
}


export class BusinessApprovalService {
    private static executors = new Map<string, ApprovalExecutor>();


    public static registerExecutor(
        key: string,
        executor: ApprovalExecutor
    ): void {
        const cleanKey = cleanText(key, 100);
        if (!cleanKey) {
            throw new Error("Approval executor key is required.");
        }
        if (this.executors.has(cleanKey)) {
            throw new Error(`Approval executor already registered: ${cleanKey}`);
        }
        this.executors.set(cleanKey, executor);
    }


    public static submit(
        user: GovernanceUser,
        input: ApprovalSubmission
    ) {
        if (Number(user.role_id) === 1) {
            throw new Error(
                "Super Admin actions execute directly and must not be queued."
            );
        }

        const executorKey = cleanText(input.executorKey, 100);
        if (!this.executors.has(executorKey)) {
            throw new Error(
                `Approval adapter is not registered: ${executorKey}`
            );
        }

        const requestNo = `APR-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;
        const payloadJson = JSON.stringify(input.payload ?? null);
        const idempotencyKey = cleanText(input.idempotencyKey, 160) || null;

        try {
            const result = getDb().prepare(`
                INSERT INTO business_action_requests
                (
                    request_no,
                    executor_key,
                    module,
                    action,
                    entity_type,
                    entity_id,
                    payload_json,
                    summary,
                    status,
                    requested_by,
                    requested_at,
                    idempotency_key
                )
                VALUES
                (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, datetime('now'), ?)
            `).run(
                requestNo,
                executorKey,
                cleanText(input.module, 80),
                cleanText(input.action, 120),
                cleanText(input.entityType, 80) || null,
                cleanText(input.entityId, 120) || null,
                payloadJson,
                cleanText(input.summary, 500),
                Number(user.id),
                idempotencyKey
            );

            ActivityAuditService.record({
                user,
                module: cleanText(input.module, 80),
                action: cleanText(input.action, 120),
                entityType: input.entityType,
                entityId: input.entityId,
                outcome: "PENDING",
                details: `Approval requested: ${requestNo}`,
            });

            return {
                success: true,
                pendingApproval: true,
                requestId: Number(result.lastInsertRowid),
                requestNo,
                message: "Submitted for Super Admin approval.",
            };
        }
        catch (error: any) {
            if (idempotencyKey && String(error?.message || "").includes("UNIQUE")) {
                const existing = getDb().prepare(`
                    SELECT id, request_no, status
                    FROM business_action_requests
                    WHERE idempotency_key = ?
                    LIMIT 1
                `).get(idempotencyKey);

                return {
                    success: true,
                    pendingApproval: true,
                    existing,
                    message: "This action is already in the approval queue.",
                };
            }
            throw error;
        }
    }


    public static pendingCount(): number {
        const row = getDb().prepare(`
            SELECT COUNT(*) AS total
            FROM business_action_requests
            WHERE status = 'Pending'
        `).get() as { total: number };

        return Number(row?.total || 0);
    }


    public static list(
        status = "Pending",
        limit = 200
    ): ApprovalRequestRow[] {
        const cleanStatus = cleanText(status, 30) || "Pending";
        const safeLimit = Math.min(500, Math.max(1, Number(limit || 200)));

        return getDb().prepare(`
            SELECT
                r.*,
                requester.full_name AS requester_name,
                requester.username AS requester_username,
                reviewer.full_name AS reviewer_name
            FROM business_action_requests r
            INNER JOIN users requester
                ON requester.id = r.requested_by
            LEFT JOIN users reviewer
                ON reviewer.id = r.reviewed_by
            WHERE (? = 'All' OR r.status = ?)
            ORDER BY r.requested_at DESC, r.id DESC
            LIMIT ?
        `).all(cleanStatus, cleanStatus, safeLimit) as ApprovalRequestRow[];
    }


    public static async approve(
        reviewer: GovernanceUser,
        requestId: number,
        note?: string
    ) {
        if (Number(reviewer.role_id) !== 1) {
            throw new Error("Super Admin access required.");
        }

        const database = getDb();
        const request = database.prepare(`
            SELECT *
            FROM business_action_requests
            WHERE id = ? AND status = 'Pending'
            LIMIT 1
        `).get(Number(requestId)) as ApprovalRequestRow | undefined;

        if (!request) {
            throw new Error("Pending approval request was not found.");
        }

        const executor = this.executors.get(request.executor_key);
        if (!executor) {
            throw new Error(
                `Approval adapter is unavailable: ${request.executor_key}`
            );
        }

        const claimed = database.prepare(`
            UPDATE business_action_requests
            SET
                status = 'Processing',
                reviewed_by = ?,
                reviewed_at = datetime('now'),
                review_note = ?
            WHERE id = ? AND status = 'Pending'
        `).run(
            Number(reviewer.id),
            cleanText(note, 500) || null,
            Number(requestId)
        );

        if (claimed.changes !== 1) {
            throw new Error("This request is already being reviewed.");
        }

        try {
            const payload = JSON.parse(request.payload_json);
            const executionResult = await executor(payload, request, reviewer);

            database.prepare(`
                UPDATE business_action_requests
                SET
                    status = 'Approved',
                    execution_result_json = ?
                WHERE id = ? AND status = 'Processing'
            `).run(serializeResult(executionResult), Number(requestId));

            ActivityAuditService.record({
                user: reviewer,
                module: request.module,
                action: `${request.action}_APPROVED`,
                entityType: request.entity_type,
                entityId: request.entity_id,
                outcome: "SUCCESS",
                details: `Approved ${request.request_no}`,
            });

            return {
                success: true,
                message: "Request approved and executed successfully.",
                result: executionResult,
            };
        }
        catch (error: any) {
            database.prepare(`
                UPDATE business_action_requests
                SET
                    status = 'Failed',
                    execution_result_json = ?
                WHERE id = ? AND status = 'Processing'
            `).run(
                serializeResult({ error: cleanText(error?.message, 1000) }),
                Number(requestId)
            );

            ActivityAuditService.record({
                user: reviewer,
                module: request.module,
                action: `${request.action}_APPROVAL_FAILED`,
                entityType: request.entity_type,
                entityId: request.entity_id,
                outcome: "FAILED",
                details: cleanText(error?.message, 1000),
            });

            throw error;
        }
    }


    public static reject(
        reviewer: GovernanceUser,
        requestId: number,
        note: string
    ) {
        if (Number(reviewer.role_id) !== 1) {
            throw new Error("Super Admin access required.");
        }

        const reason = cleanText(note, 500);
        if (reason.length < 3) {
            throw new Error("Rejection reason is required.");
        }

        const request = getDb().prepare(`
            SELECT *
            FROM business_action_requests
            WHERE id = ? AND status = 'Pending'
            LIMIT 1
        `).get(Number(requestId)) as ApprovalRequestRow | undefined;

        if (!request) {
            throw new Error("Pending approval request was not found.");
        }

        getDb().prepare(`
            UPDATE business_action_requests
            SET
                status = 'Rejected',
                reviewed_by = ?,
                reviewed_at = datetime('now'),
                review_note = ?
            WHERE id = ? AND status = 'Pending'
        `).run(Number(reviewer.id), reason, Number(requestId));

        ActivityAuditService.record({
            user: reviewer,
            module: request.module,
            action: `${request.action}_REJECTED`,
            entityType: request.entity_type,
            entityId: request.entity_id,
            outcome: "SUCCESS",
            details: `${request.request_no}: ${reason}`,
        });

        return {
            success: true,
            message: "Request rejected.",
        };
    }
}
