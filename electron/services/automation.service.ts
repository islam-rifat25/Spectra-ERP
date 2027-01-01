import {
    getDb,
    logAudit,
} from "../db/database";

/* ============================================================
   SPECTRA AUTOMATION ENGINE V1
============================================================ */

export type AutomationTriggerType =
    | "manual"
    | "schedule";

export type AutomationActionType =
    | "automation_event"
    | "audit_log";

export interface AutomationRule {
    id: number;
    name: string;
    description: string;
    trigger_type: AutomationTriggerType;
    schedule_minutes: number;
    action_type: AutomationActionType;
    action_payload: string;
    is_enabled: number;
    last_run_at: string | null;
    next_run_at: string | null;
    run_count: number;
    success_count: number;
    failure_count: number;
    created_at: string;
    updated_at: string;
}

export interface AutomationRuleInput {
    name?: unknown;
    description?: unknown;
    triggerType?: unknown;
    scheduleMinutes?: unknown;
    actionType?: unknown;
    actionMessage?: unknown;
    enabled?: unknown;
}

interface AutomationTemplate {
    id: string;
    name: string;
    description: string;
    category: string;
    triggerType: AutomationTriggerType;
    scheduleMinutes: number;
    actionType: AutomationActionType;
    actionMessage: string;
}

let schedulerTimer:
    NodeJS.Timeout | null = null;


const templates:
    AutomationTemplate[] = [
        {
            id: "daily-management-check",
            name: "Daily Management Check",
            description:
                "Create a daily Automation Center event reminding management to review important ERP activity.",
            category: "Management",
            triggerType: "schedule",
            scheduleMinutes: 1440,
            actionType: "automation_event",
            actionMessage:
                "Daily management review is due. Check approvals, collections, work orders and exceptions.",
        },
        {
            id: "hourly-queue-health",
            name: "Hourly Queue Health Check",
            description:
                "Record an hourly automation event so the execution engine and scheduler can be monitored.",
            category: "Monitoring",
            triggerType: "schedule",
            scheduleMinutes: 60,
            actionType: "automation_event",
            actionMessage:
                "Hourly Automation Center health checkpoint completed.",
        },
        {
            id: "finance-review-reminder",
            name: "Weekly Finance Review Reminder",
            description:
                "Create a recurring reminder event for finance review.",
            category: "Finance",
            triggerType: "schedule",
            scheduleMinutes: 10080,
            actionType: "automation_event",
            actionMessage:
                "Weekly finance review is due. Review receivables, payables, expenses and cash position.",
        },
        {
            id: "manual-approval-audit",
            name: "Manual Approval Audit Event",
            description:
                "A manually executed audit action for testing Automation Center execution and logging.",
            category: "Approvals",
            triggerType: "manual",
            scheduleMinutes: 0,
            actionType: "audit_log",
            actionMessage:
                "Manual Approval Automation test executed successfully.",
        },
    ];


function sqliteDate(
    value: Date = new Date()
): string {

    return value
        .toISOString()
        .slice(0, 19)
        .replace("T", " ");
}


function futureDate(
    minutes: number
): string {

    const date =
        new Date(
            Date.now()
            +
            minutes * 60 * 1000
        );

    return sqliteDate(date);
}


function text(
    value: unknown,
    maxLength: number = 500
): string {

    return String(
        value ?? ""
    )
        .trim()
        .slice(
            0,
            maxLength
        );
}


function positiveInteger(
    value: unknown,
    fallback: number
): number {

    const parsed =
        Math.floor(Number(value));

    if (
        !Number.isFinite(parsed)
        ||
        parsed <= 0
    ) {
        return fallback;
    }

    return parsed;
}


function triggerType(
    value: unknown,
    fallback:
        AutomationTriggerType = "manual"
): AutomationTriggerType {

    return value === "schedule"
        ? "schedule"
        : value === "manual"
            ? "manual"
            : fallback;
}


function actionType(
    value: unknown,
    fallback:
        AutomationActionType = "automation_event"
): AutomationActionType {

    return value === "audit_log"
        ? "audit_log"
        : value === "automation_event"
            ? "automation_event"
            : fallback;
}


function parsePayload(
    value: unknown
): {
    message?: string;
} {

    try {

        const parsed =
            JSON.parse(
                String(value || "{}")
            );

        return (
            parsed
            &&
            typeof parsed === "object"
        )
            ? parsed
            : {};
    }
    catch {
        return {};
    }
}


export function ensureAutomationSchema(): void {

    const db =
        getDb();

    db.exec(`
        CREATE TABLE IF NOT EXISTS automation_rules
        (
            id INTEGER PRIMARY KEY AUTOINCREMENT,

            name TEXT NOT NULL,
            description TEXT NOT NULL DEFAULT '',

            trigger_type TEXT NOT NULL
                DEFAULT 'manual'
                CHECK (
                    trigger_type IN (
                        'manual',
                        'schedule'
                    )
                ),

            schedule_minutes INTEGER NOT NULL
                DEFAULT 0
                CHECK (schedule_minutes >= 0),

            action_type TEXT NOT NULL
                DEFAULT 'automation_event'
                CHECK (
                    action_type IN (
                        'automation_event',
                        'audit_log'
                    )
                ),

            action_payload TEXT NOT NULL
                DEFAULT '{}',

            is_enabled INTEGER NOT NULL
                DEFAULT 1
                CHECK (
                    is_enabled IN (0,1)
                ),

            last_run_at TEXT,
            next_run_at TEXT,

            run_count INTEGER NOT NULL
                DEFAULT 0,

            success_count INTEGER NOT NULL
                DEFAULT 0,

            failure_count INTEGER NOT NULL
                DEFAULT 0,

            created_at TEXT NOT NULL
                DEFAULT (datetime('now')),

            updated_at TEXT NOT NULL
                DEFAULT (datetime('now'))
        );


        CREATE TABLE IF NOT EXISTS automation_queue
        (
            id INTEGER PRIMARY KEY AUTOINCREMENT,

            rule_id INTEGER NOT NULL,

            trigger_source TEXT NOT NULL
                DEFAULT 'manual',

            status TEXT NOT NULL
                DEFAULT 'pending'
                CHECK (
                    status IN (
                        'pending',
                        'running',
                        'success',
                        'failed'
                    )
                ),

            scheduled_for TEXT NOT NULL
                DEFAULT (datetime('now')),

            created_by INTEGER,

            error_message TEXT,

            created_at TEXT NOT NULL
                DEFAULT (datetime('now')),

            started_at TEXT,
            finished_at TEXT,

            FOREIGN KEY (rule_id)
                REFERENCES automation_rules(id)
                ON DELETE CASCADE
        );


        CREATE TABLE IF NOT EXISTS automation_executions
        (
            id INTEGER PRIMARY KEY AUTOINCREMENT,

            rule_id INTEGER,
            queue_id INTEGER,

            rule_name TEXT NOT NULL,
            trigger_source TEXT NOT NULL,

            status TEXT NOT NULL
                CHECK (
                    status IN (
                        'success',
                        'failed'
                    )
                ),

            message TEXT,
            duration_ms INTEGER NOT NULL
                DEFAULT 0,

            started_at TEXT NOT NULL,
            finished_at TEXT NOT NULL,

            FOREIGN KEY (rule_id)
                REFERENCES automation_rules(id)
                ON DELETE SET NULL,

            FOREIGN KEY (queue_id)
                REFERENCES automation_queue(id)
                ON DELETE SET NULL
        );


        CREATE TABLE IF NOT EXISTS automation_events
        (
            id INTEGER PRIMARY KEY AUTOINCREMENT,

            rule_id INTEGER,

            title TEXT NOT NULL,
            message TEXT NOT NULL,

            is_read INTEGER NOT NULL
                DEFAULT 0
                CHECK (
                    is_read IN (0,1)
                ),

            created_at TEXT NOT NULL
                DEFAULT (datetime('now')),

            FOREIGN KEY (rule_id)
                REFERENCES automation_rules(id)
                ON DELETE SET NULL
        );


        CREATE INDEX IF NOT EXISTS
            idx_automation_rules_enabled
        ON automation_rules(
            is_enabled,
            trigger_type,
            next_run_at
        );


        CREATE INDEX IF NOT EXISTS
            idx_automation_queue_status
        ON automation_queue(
            status,
            scheduled_for,
            id
        );


        CREATE INDEX IF NOT EXISTS
            idx_automation_execution_time
        ON automation_executions(
            finished_at DESC,
            id DESC
        );


        CREATE INDEX IF NOT EXISTS
            idx_automation_events_time
        ON automation_events(
            created_at DESC,
            id DESC
        );
    `);
}


function getRuleRaw(
    id: number
): AutomationRule | undefined {

    ensureAutomationSchema();

    return getDb()
        .prepare(`
            SELECT *
            FROM automation_rules
            WHERE id = ?
            LIMIT 1
        `)
        .get(id) as
            AutomationRule
            | undefined;
}


export function listAutomationRules():
    AutomationRule[] {

    ensureAutomationSchema();

    return getDb()
        .prepare(`
            SELECT *
            FROM automation_rules
            ORDER BY
                is_enabled DESC,
                updated_at DESC,
                id DESC
        `)
        .all() as AutomationRule[];
}


export function createAutomationRule(
    input:
        AutomationRuleInput
): AutomationRule {

    ensureAutomationSchema();

    const name =
        text(
            input.name,
            160
        );

    if (name.length < 2) {

        throw new Error(
            "Automation name must contain at least two characters."
        );
    }

    const description =
        text(
            input.description,
            1000
        );

    const selectedTrigger =
        triggerType(
            input.triggerType
        );

    const interval =
        selectedTrigger === "schedule"
            ? positiveInteger(
                input.scheduleMinutes,
                60
            )
            : 0;

    const selectedAction =
        actionType(
            input.actionType
        );

    const message =
        text(
            input.actionMessage,
            1200
        )
        ||
        description
        ||
        name;

    const enabled =
        input.enabled === false
            ? 0
            : 1;

    const nextRun =
        enabled
        &&
        selectedTrigger === "schedule"
            ? futureDate(interval)
            : null;

    const db =
        getDb();

    const result =
        db.prepare(`
            INSERT INTO automation_rules
            (
                name,
                description,
                trigger_type,
                schedule_minutes,
                action_type,
                action_payload,
                is_enabled,
                next_run_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
            name,
            description,
            selectedTrigger,
            interval,
            selectedAction,
            JSON.stringify({
                message,
            }),
            enabled,
            nextRun
        );

    const id =
        Number(
            result.lastInsertRowid
        );

    logAudit(
        null,
        "automation.create",
        "automation",
        `Automation created: ${name}`
    );

    const created =
        getRuleRaw(id);

    if (!created) {
        throw new Error(
            "Automation was created but could not be reloaded."
        );
    }

    return created;
}


export function updateAutomationRule(
    id: number,
    input:
        AutomationRuleInput
): AutomationRule {

    ensureAutomationSchema();

    const existing =
        getRuleRaw(id);

    if (!existing) {
        throw new Error(
            "Automation rule was not found."
        );
    }

    const oldPayload =
        parsePayload(
            existing.action_payload
        );

    const name =
        input.name === undefined
            ? existing.name
            : text(
                input.name,
                160
            );

    if (name.length < 2) {
        throw new Error(
            "Automation name must contain at least two characters."
        );
    }

    const description =
        input.description === undefined
            ? existing.description
            : text(
                input.description,
                1000
            );

    const selectedTrigger =
        input.triggerType === undefined
            ? existing.trigger_type
            : triggerType(
                input.triggerType,
                existing.trigger_type
            );

    const interval =
        selectedTrigger === "schedule"
            ? positiveInteger(
                input.scheduleMinutes === undefined
                    ? existing.schedule_minutes
                    : input.scheduleMinutes,
                existing.schedule_minutes > 0
                    ? existing.schedule_minutes
                    : 60
            )
            : 0;

    const selectedAction =
        input.actionType === undefined
            ? existing.action_type
            : actionType(
                input.actionType,
                existing.action_type
            );

    const message =
        input.actionMessage === undefined
            ? text(
                oldPayload.message,
                1200
            )
            : text(
                input.actionMessage,
                1200
            );

    const enabled =
        input.enabled === undefined
            ? existing.is_enabled
            : input.enabled
                ? 1
                : 0;

    let nextRun:
        string | null =
            existing.next_run_at;

    if (
        !enabled
        ||
        selectedTrigger !== "schedule"
    ) {

        nextRun = null;
    }
    else if (
        existing.trigger_type !== selectedTrigger
        ||
        existing.schedule_minutes !== interval
        ||
        !existing.next_run_at
    ) {

        nextRun =
            futureDate(interval);
    }

    getDb()
        .prepare(`
            UPDATE automation_rules
            SET
                name = ?,
                description = ?,
                trigger_type = ?,
                schedule_minutes = ?,
                action_type = ?,
                action_payload = ?,
                is_enabled = ?,
                next_run_at = ?,
                updated_at = datetime('now')
            WHERE id = ?
        `)
        .run(
            name,
            description,
            selectedTrigger,
            interval,
            selectedAction,
            JSON.stringify({
                message:
                    message
                    ||
                    description
                    ||
                    name,
            }),
            enabled,
            nextRun,
            id
        );

    logAudit(
        null,
        "automation.update",
        "automation",
        `Automation updated: ${name}`
    );

    return getRuleRaw(id)!;
}


export function toggleAutomationRule(
    id: number,
    enabled: boolean
): AutomationRule {

    ensureAutomationSchema();

    const rule =
        getRuleRaw(id);

    if (!rule) {
        throw new Error(
            "Automation rule was not found."
        );
    }

    const nextRun =
        enabled
        &&
        rule.trigger_type === "schedule"
            ? futureDate(
                rule.schedule_minutes > 0
                    ? rule.schedule_minutes
                    : 60
            )
            : null;

    getDb()
        .prepare(`
            UPDATE automation_rules
            SET
                is_enabled = ?,
                next_run_at = ?,
                updated_at = datetime('now')
            WHERE id = ?
        `)
        .run(
            enabled ? 1 : 0,
            nextRun,
            id
        );

    logAudit(
        null,
        enabled
            ? "automation.enable"
            : "automation.disable",
        "automation",
        `${enabled ? "Enabled" : "Disabled"} automation: ${rule.name}`
    );

    return getRuleRaw(id)!;
}


export function deleteAutomationRule(
    id: number
): void {

    ensureAutomationSchema();

    const rule =
        getRuleRaw(id);

    if (!rule) {
        throw new Error(
            "Automation rule was not found."
        );
    }

    const db =
        getDb();

    const remove =
        db.transaction(() => {

            db.prepare(`
                DELETE FROM automation_queue
                WHERE rule_id = ?
            `).run(id);

            db.prepare(`
                DELETE FROM automation_rules
                WHERE id = ?
            `).run(id);
        });

    remove();

    logAudit(
        null,
        "automation.delete",
        "automation",
        `Automation deleted: ${rule.name}`
    );
}


export function enqueueAutomationRule(
    ruleId: number,
    triggerSource: string,
    userId:
        number | null = null
): number {

    ensureAutomationSchema();

    const rule =
        getRuleRaw(ruleId);

    if (!rule) {
        throw new Error(
            "Automation rule was not found."
        );
    }

    const result =
        getDb()
        .prepare(`
            INSERT INTO automation_queue
            (
                rule_id,
                trigger_source,
                status,
                scheduled_for,
                created_by
            )
            VALUES (?, ?, 'pending', datetime('now'), ?)
        `)
        .run(
            ruleId,
            text(
                triggerSource,
                80
            ) || "manual",
            userId
        );

    return Number(
        result.lastInsertRowid
    );
}


function executeQueueItem(
    queueId: number
): void {

    const db =
        getDb();

    const item =
        db.prepare(`
            SELECT
                q.id AS queue_id,
                q.rule_id,
                q.trigger_source,
                q.created_by,

                r.name,
                r.description,
                r.action_type,
                r.action_payload
            FROM automation_queue q
            INNER JOIN automation_rules r
                ON r.id = q.rule_id
            WHERE q.id = ?
              AND q.status = 'pending'
            LIMIT 1
        `)
        .get(queueId) as
            {
                queue_id: number;
                rule_id: number;
                trigger_source: string;
                created_by: number | null;
                name: string;
                description: string;
                action_type: AutomationActionType;
                action_payload: string;
            }
            | undefined;

    if (!item) {
        return;
    }

    const startedMs =
        Date.now();

    const startedAt =
        sqliteDate();

    db.prepare(`
        UPDATE automation_queue
        SET
            status = 'running',
            started_at = ?
        WHERE id = ?
    `)
    .run(
        startedAt,
        queueId
    );

    const payload =
        parsePayload(
            item.action_payload
        );

    const message =
        text(
            payload.message,
            1200
        )
        ||
        item.description
        ||
        item.name;

    try {

        if (
            item.action_type ===
            "automation_event"
        ) {

            db.prepare(`
                INSERT INTO automation_events
                (
                    rule_id,
                    title,
                    message
                )
                VALUES (?, ?, ?)
            `)
            .run(
                item.rule_id,
                item.name,
                message
            );

            logAudit(
                item.created_by,
                "automation.event",
                "automation",
                `${item.name}: ${message}`
            );
        }
        else if (
            item.action_type ===
            "audit_log"
        ) {

            logAudit(
                item.created_by,
                "automation.execute",
                "automation",
                `${item.name}: ${message}`
            );
        }
        else {

            throw new Error(
                `Unsupported automation action: ${String(item.action_type)}`
            );
        }

        const finishedAt =
            sqliteDate();

        const duration =
            Math.max(
                0,
                Date.now() - startedMs
            );

        db.prepare(`
            INSERT INTO automation_executions
            (
                rule_id,
                queue_id,
                rule_name,
                trigger_source,
                status,
                message,
                duration_ms,
                started_at,
                finished_at
            )
            VALUES (?, ?, ?, ?, 'success', ?, ?, ?, ?)
        `)
        .run(
            item.rule_id,
            queueId,
            item.name,
            item.trigger_source,
            message,
            duration,
            startedAt,
            finishedAt
        );

        db.prepare(`
            UPDATE automation_queue
            SET
                status = 'success',
                finished_at = ?,
                error_message = NULL
            WHERE id = ?
        `)
        .run(
            finishedAt,
            queueId
        );

        db.prepare(`
            UPDATE automation_rules
            SET
                last_run_at = ?,
                run_count = run_count + 1,
                success_count = success_count + 1,
                updated_at = datetime('now')
            WHERE id = ?
        `)
        .run(
            finishedAt,
            item.rule_id
        );
    }
    catch (error) {

        const finishedAt =
            sqliteDate();

        const duration =
            Math.max(
                0,
                Date.now() - startedMs
            );

        const errorMessage =
            error instanceof Error
                ? error.message
                : String(error);

        db.prepare(`
            INSERT INTO automation_executions
            (
                rule_id,
                queue_id,
                rule_name,
                trigger_source,
                status,
                message,
                duration_ms,
                started_at,
                finished_at
            )
            VALUES (?, ?, ?, ?, 'failed', ?, ?, ?, ?)
        `)
        .run(
            item.rule_id,
            queueId,
            item.name,
            item.trigger_source,
            errorMessage,
            duration,
            startedAt,
            finishedAt
        );

        db.prepare(`
            UPDATE automation_queue
            SET
                status = 'failed',
                error_message = ?,
                finished_at = ?
            WHERE id = ?
        `)
        .run(
            errorMessage,
            finishedAt,
            queueId
        );

        db.prepare(`
            UPDATE automation_rules
            SET
                last_run_at = ?,
                run_count = run_count + 1,
                failure_count = failure_count + 1,
                updated_at = datetime('now')
            WHERE id = ?
        `)
        .run(
            finishedAt,
            item.rule_id
        );
    }
}


export function processAutomationQueue(
    limit: number = 20
): void {

    ensureAutomationSchema();

    const safeLimit =
        Math.max(
            1,
            Math.min(
                100,
                Math.floor(limit)
            )
        );

    const rows =
        getDb()
        .prepare(`
            SELECT id
            FROM automation_queue
            WHERE status = 'pending'
              AND datetime(scheduled_for)
                    <= datetime('now')
            ORDER BY id ASC
            LIMIT ?
        `)
        .all(safeLimit) as
            Array<{
                id: number;
            }>;

    for (const row of rows) {

        executeQueueItem(
            Number(row.id)
        );
    }
}


export function runAutomationRuleNow(
    ruleId: number,
    userId:
        number | null = null
) {

    const queueId =
        enqueueAutomationRule(
            ruleId,
            "manual",
            userId
        );

    processAutomationQueue(25);

    return getDb()
        .prepare(`
            SELECT *
            FROM automation_queue
            WHERE id = ?
        `)
        .get(queueId);
}


function scheduleDueRules(): void {

    ensureAutomationSchema();

    const db =
        getDb();

    const dueRules =
        db.prepare(`
            SELECT
                id,
                schedule_minutes
            FROM automation_rules
            WHERE is_enabled = 1
              AND trigger_type = 'schedule'
              AND schedule_minutes > 0
              AND next_run_at IS NOT NULL
              AND datetime(next_run_at)
                    <= datetime('now')
            ORDER BY next_run_at ASC
            LIMIT 50
        `)
        .all() as
            Array<{
                id: number;
                schedule_minutes: number;
            }>;

    for (const rule of dueRules) {

        const existing =
            db.prepare(`
                SELECT id
                FROM automation_queue
                WHERE rule_id = ?
                  AND status IN (
                    'pending',
                    'running'
                  )
                LIMIT 1
            `)
            .get(rule.id);

        if (!existing) {

            enqueueAutomationRule(
                rule.id,
                "scheduler",
                null
            );
        }

        db.prepare(`
            UPDATE automation_rules
            SET
                next_run_at = ?,
                updated_at = datetime('now')
            WHERE id = ?
        `)
        .run(
            futureDate(
                positiveInteger(
                    rule.schedule_minutes,
                    60
                )
            ),
            rule.id
        );
    }

    processAutomationQueue(50);
}


export function startAutomationScheduler(): void {

    if (schedulerTimer) {
        return;
    }

    try {
        ensureAutomationSchema();
    }
    catch (error) {

        console.error(
            "AUTOMATION SCHEMA INIT FAILED:",
            error
        );
    }

    setTimeout(
        () => {

            try {
                scheduleDueRules();
            }
            catch (error) {

                console.error(
                    "AUTOMATION INITIAL SCHEDULER ERROR:",
                    error
                );
            }
        },
        5000
    );

    schedulerTimer =
        setInterval(
            () => {

                try {
                    scheduleDueRules();
                }
                catch (error) {

                    console.error(
                        "AUTOMATION SCHEDULER ERROR:",
                        error
                    );
                }
            },
            30000
        );

    console.log(
        "AUTOMATION SCHEDULER STARTED"
    );
}


export function getAutomationSummary() {

    ensureAutomationSchema();

    const db =
        getDb();

    const ruleStats =
        db.prepare(`
            SELECT
                COUNT(*) AS total_rules,

                SUM(
                    CASE
                        WHEN is_enabled = 1
                        THEN 1
                        ELSE 0
                    END
                ) AS active_rules,

                SUM(
                    CASE
                        WHEN is_enabled = 1
                         AND trigger_type = 'schedule'
                        THEN 1
                        ELSE 0
                    END
                ) AS scheduled_rules
            FROM automation_rules
        `)
        .get() as any;

    const executionStats =
        db.prepare(`
            SELECT
                COUNT(*) AS total,

                SUM(
                    CASE
                        WHEN status = 'success'
                        THEN 1
                        ELSE 0
                    END
                ) AS successful,

                AVG(duration_ms)
                    AS average_duration
            FROM automation_executions
            WHERE datetime(finished_at)
                >= datetime('now', '-7 days')
        `)
        .get() as any;

    const queueStats =
        db.prepare(`
            SELECT
                SUM(
                    CASE
                        WHEN status = 'pending'
                        THEN 1
                        ELSE 0
                    END
                ) AS pending,

                SUM(
                    CASE
                        WHEN status = 'running'
                        THEN 1
                        ELSE 0
                    END
                ) AS running,

                SUM(
                    CASE
                        WHEN status = 'failed'
                        THEN 1
                        ELSE 0
                    END
                ) AS failed
            FROM automation_queue
        `)
        .get() as any;

    const totalExecutions =
        Number(
            executionStats?.total || 0
        );

    const successful =
        Number(
            executionStats?.successful || 0
        );

    return {
        totalRules:
            Number(
                ruleStats?.total_rules || 0
            ),

        activeAutomations:
            Number(
                ruleStats?.active_rules || 0
            ),

        scheduledJobs:
            Number(
                ruleStats?.scheduled_rules || 0
            ),

        successRate:
            totalExecutions > 0
                ? Number(
                    (
                        successful
                        /
                        totalExecutions
                        *
                        100
                    )
                    .toFixed(1)
                )
                : 0,

        averageDurationMs:
            Math.round(
                Number(
                    executionStats
                        ?.average_duration
                    || 0
                )
            ),

        executions7d:
            totalExecutions,

        queuePending:
            Number(
                queueStats?.pending || 0
            ),

        queueRunning:
            Number(
                queueStats?.running || 0
            ),

        queueFailed:
            Number(
                queueStats?.failed || 0
            ),
    };
}


export function listAutomationExecutions(
    limit: number = 50
) {

    ensureAutomationSchema();

    const safeLimit =
        Math.max(
            1,
            Math.min(
                200,
                Math.floor(limit)
            )
        );

    return getDb()
        .prepare(`
            SELECT *
            FROM automation_executions
            ORDER BY
                id DESC
            LIMIT ?
        `)
        .all(safeLimit);
}


export function listAutomationQueue(
    limit: number = 50
) {

    ensureAutomationSchema();

    const safeLimit =
        Math.max(
            1,
            Math.min(
                200,
                Math.floor(limit)
            )
        );

    return getDb()
        .prepare(`
            SELECT
                q.*,
                r.name AS rule_name
            FROM automation_queue q
            LEFT JOIN automation_rules r
                ON r.id = q.rule_id
            ORDER BY
                q.id DESC
            LIMIT ?
        `)
        .all(safeLimit);
}


export function listAutomationEvents(
    limit: number = 50
) {

    ensureAutomationSchema();

    const safeLimit =
        Math.max(
            1,
            Math.min(
                200,
                Math.floor(limit)
            )
        );

    return getDb()
        .prepare(`
            SELECT *
            FROM automation_events
            ORDER BY id DESC
            LIMIT ?
        `)
        .all(safeLimit);
}


export function listAutomationTemplates():
    AutomationTemplate[] {

    return templates.map(
        (item) => ({
            ...item,
        })
    );
}


export function useAutomationTemplate(
    templateId: string
): AutomationRule {

    const template =
        templates.find(
            (item) =>
                item.id === templateId
        );

    if (!template) {

        throw new Error(
            "Automation template was not found."
        );
    }

    return createAutomationRule({
        name:
            template.name,

        description:
            template.description,

        triggerType:
            template.triggerType,

        scheduleMinutes:
            template.scheduleMinutes,

        actionType:
            template.actionType,

        actionMessage:
            template.actionMessage,

        enabled:
            true,
    });
}