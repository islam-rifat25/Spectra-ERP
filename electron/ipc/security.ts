import {
    ipcMain,
    type IpcMainInvokeEvent,
} from "electron";

import {
    getDb,
} from "../db/database";

import {
    getAuthServiceInstance,
} from "./auth.ipc";

import {
    ActivityAuditService,
} from "../services/governance.service";


type InvokeListener = (
    event: IpcMainInvokeEvent,
    ...args: any[]
) => any;


const PUBLIC_CHANNELS = new Set([
    "auth:login",
    "auth:signup",
    "auth:logout",
    "auth:currentUser",
    /* SPECTRA_LOGIN_QURAN_SECURITY_V1 */
    "auth:quranMedia",
    "auth:verifySession",
]);


const permissionCache =
    new Map<number, Set<string>>();


const AUDITABLE_ACTION_HINTS = [
    "create",
    "add",
    "update",
    "edit",
    "delete",
    "deactivate",
    "reactivate",
    "dispose",
    "close",
    "save",
    "upload",
    "finalize",
    "approve",
    "reject",
    "assign",
    "repay",
    "clockin",
    "clockout",
    "confirm",
    "change",
    "set",
    "sync",
    "checkin",
    "checkout",
    "mark",
    "recalculate",
    "clear",
    "deposit",
    "withdraw",
    "bounce",
    "transfer",
];


let installed = false;


function readPermissions(
    roleId: number
): Set<string> {

    const cached =
        permissionCache.get(roleId);

    if (cached) {
        return cached;
    }


    const rows = getDb()
        .prepare(`
            SELECT p.name
            FROM role_permissions rp
            INNER JOIN permissions p
                ON p.id = rp.permission_id
            WHERE rp.role_id = ?
        `)
        .all(roleId) as Array<{
            name: string;
        }>;


    const permissions =
        new Set(
            rows.map(
                (row) =>
                    String(row.name)
                        .trim()
                        .toLowerCase()
            )
        );


    permissionCache.set(
        roleId,
        permissions
    );


    return permissions;
}


function actionPermission(
    channel: string,
    prefix: string,
    permissions: {
        create: string;
        edit: string;
        delete: string;
        view: string;
    }
): string {

    const action =
        channel.slice(prefix.length)
            .toLowerCase();


    if (
        action.startsWith("delete")
        || action.startsWith("deactivate")
        || action.startsWith("dispose")
        || action.startsWith("close")
    ) {
        return permissions.delete;
    }


    if (
        action.startsWith("create")
        || action.startsWith("add")
        || action.startsWith("next")
        || action.startsWith("upload")
    ) {
        return permissions.create;
    }


    if (
        action.startsWith("update")
        || action.startsWith("edit")
        || action.startsWith("set")
        || action.startsWith("sync")
        || action.startsWith("save")
        || action.startsWith("reactivate")
    ) {
        return permissions.edit;
    }


    return permissions.view;
}


function requiredPermissions(
    channel: string
): string[] {

    if (channel.startsWith("dashboard:")) {
        return ["dashboard.view"];
    }


    if (channel.startsWith("customers:")) {

        if (
            channel === "customers:pendingChanges"
            || channel === "customers:approvalCount"
            || channel === "customers:approveChange"
            || channel === "customers:rejectChange"
        ) {
            return ["user.manage"];
        }


        return [
            actionPermission(
                channel,
                "customers:",
                {
                    create: "customer.create",
                    edit: "customer.edit",
                    delete: "customer.delete",
                    view: "customer.view",
                }
            ),
        ];
    }


    if (channel.startsWith("suppliers:")) {
        return [
            actionPermission(
                channel,
                "suppliers:",
                {
                    create: "customer.create",
                    edit: "customer.edit",
                    delete: "customer.delete",
                    view: "customer.view",
                }
            ),
        ];
    }


    if (channel.startsWith("workorders:")) {
        return [
            actionPermission(
                channel,
                "workorders:",
                {
                    create: "job.create",
                    edit: "job.edit",
                    delete: "job.delete",
                    view: "job.view",
                }
            ),
        ];
    }


    if (channel.startsWith("invoices:")) {

        if (channel === "invoices:addPayment") {
            return ["payment.create"];
        }


        if (channel === "invoices:getPayments") {
            return ["payment.view"];
        }


        return [
            actionPermission(
                channel,
                "invoices:",
                {
                    create: "invoice.create",
                    edit: "invoice.edit",
                    delete: "invoice.delete",
                    view: "invoice.view",
                }
            ),
        ];
    }


    if (channel === "payments:saveReceiptAndQueue") {
        return ["payment.create"];
    }


    if (channel.startsWith("payment-accounts:")) {
        return [
            "payment.create",
            "bank.manage",
        ];
    }


    if (channel.startsWith("payment-method:")) {

        if (
            channel.endsWith(":getById")
            || channel.endsWith(":getAll")
            || channel.endsWith(":getActive")
        ) {
            return ["payment.view"];
        }


        return ["bank.manage"];
    }


    if (
        channel.startsWith("payment:")
        || channel.startsWith("payment-ledger:")
    ) {

        if (
            channel.includes(":create")
            || channel.includes(":update")
            || channel.includes(":delete")
        ) {
            return ["payment.create"];
        }


        return ["payment.view"];
    }


    if (channel.startsWith("expenses:")) {
        return [
            actionPermission(
                channel,
                "expenses:",
                {
                    create: "expense.create",
                    edit: "expense.edit",
                    delete: "expense.delete",
                    view: "expense.view",
                }
            ),
        ];
    }


    if (channel.startsWith("employees:")) {

        if (
            channel === "employees:uploadDocument"
            || channel === "employees:uploadPhoto"
            || channel === "employees:payrollFinalize"
            || channel === "employees:payrollBulkFinalize"
            || channel === "employees:yearlyBonusInstallment"
        ) {
            return ["employee.edit"];
        }

        if (channel === "employees:readPhoto") {
            return ["employee.view"];
        }


        return [
            actionPermission(
                channel,
                "employees:",
                {
                    create: "employee.create",
                    edit: "employee.edit",
                    delete: "employee.delete",
                    view: "employee.view",
                }
            ),
        ];
    }


    if (channel.startsWith("attendance:")) {
        return ["attendance.manage"];
    }


    if (channel.startsWith("prayer-duty:")) {
        return [];
    }


    if (channel.startsWith("partners:")) {
        return ["partner.manage"];
    }


    if (channel.startsWith("reports:")) {


        if (
            channel === "reports:exportPdf"
        ) {
            return [
                "reports.export.pdf"
            ];
        }



        if (
            channel === "reports:exportCsv"
        ) {
            return [
                "reports.export.csv"
            ];
        }



        if (
            channel === "reports:getExportHistory"
        ) {
            return [
                "reports.history.view"
            ];
        }



        return [
            "reports.view"
        ];

    }


    if (channel.startsWith("finance:")) {

        if (
            channel === "finance:summary"
            || channel === "finance:transactions"
            || channel === "finance:accounts"
            || channel === "finance:cheques"
        ) {
            return ["cashbook.view"];
        }


        return ["bank.manage"];
    }


    if (channel.startsWith("companies:")) {
        if (channel === "companies:active") {
            return [];
        }

        return ["user.manage"];
    }


    if (channel.startsWith("automation:")) {

        if (
            channel === "automation:summary"
            ||
            channel === "automation:rules:list"
            ||
            channel === "automation:queue:list"
            ||
            channel === "automation:executions:list"
            ||
            channel === "automation:events:list"
            ||
            channel === "automation:templates"
        ) {
            return [];
        }

        return ["user.manage"];
    }


    /* SPECTRA PURCHASE MANAGEMENT UI V1 */
    /* SPECTRA SUPPLIER CHEQUE CLEARING ACCOUNTING V1 */
    /* SPECTRA PURCHASE RETURN & SUPPLIER DEBIT NOTE ACCOUNTING V1 */
    /* SPECTRA INVENTORY STOCK LEDGER & VALUATION REPORT V1 */
    /* SPECTRA PURCHASE ORDER + GRN ACCOUNTING V1 */
    /* SPECTRA THREE-WAY MATCHING V1 */
    /* SPECTRA SUPPLIER INVOICE AP SETTLEMENT V1 */
    /* SPECTRA SUPPLIER INVOICE AP AGING V1 */
    /* SPECTRA SUPPLIER PAYMENT RUN V1 */
    /* SPECTRA SUPPLIER PAYMENT MAKER-CHECKER V1 */
    if (channel.startsWith("supplier-payment-approval:")) { return []; }

    if (channel.startsWith("supplier-payment-run:")) { return []; }

    if (channel.startsWith("supplier-invoice-ap-aging:")) {
        return [];
    }

    if (channel.startsWith("supplier-invoice-ap:")) { return []; }

    if (channel.startsWith("three-way-match:")) { return []; }

    if (channel.startsWith("purchase-order-grn:")) { return []; }

    if (channel.startsWith("inventory-stock-report:")) {
        return [];
    }

    if (channel.startsWith("purchase-return:")) {
        return [];
    }

    if (channel.startsWith("supplier-cheque:")) {
        return [];
    }

    if (channel.startsWith("purchase-management:")) {
        return [];
    }

    /* SPECTRA_QURAN_AUDIO_SECURITY_R2_START */

    if (
        channel ===
        "spectra-ai:quran-audio"
    ) {

        return [];
    }

    /* SPECTRA_QURAN_AUDIO_SECURITY_R2_END */

    if (channel.startsWith("settings:")) {

        if (
            channel === "settings:getAll"
            || channel === "settings:updateProfile"
            || channel === "settings:uploadProfilePhoto"
            || channel === "settings:changePassword" || channel === "settings:changeUsername"
            || channel === "settings:listBusinessDocuments"
            || channel === "settings:openBusinessDocument"
            || channel === "settings:openWhatsApp"
        ) {
            return [];
        }


        return ["settings.manage"];
    }


    if (channel.startsWith("auditlogs:")) {
        return ["audit.view"];
    }


    if (channel.startsWith("governance:")) {
        return ["user.manage"];
    }


    if (channel.startsWith("liabilities:")) {

        if (
            channel === "liabilities:summary"
            || channel === "liabilities:list"
            || channel === "liabilities:detail"
            || channel === "liabilities:ledger"
            || channel === "liabilities:financeAccounts"
        ) {
            return ["cashbook.view"];
        }


        return ["bank.manage"];
    }


    if (
        channel === "auth:pendingSignups"
        || channel === "auth:assignableRoles"
        || channel === "auth:approveSignup"
        || channel === "auth:rejectSignup"
    ) {
        return ["user.manage"];
    }


    if (channel === "auth:approvalCount") {
        return [];
    }


    /*
     * Modules without a seeded permission remain authenticated-only.
     * This currently applies to assets and Spectra AI.
     * Their permissions can be added later without weakening this
     * global authentication boundary.
     */
    return [];
}


function shouldAuditChannel(
    channel: string
): boolean {
    if (
        PUBLIC_CHANNELS.has(channel)
        || channel.startsWith("governance:audit")
        || channel === "governance:pendingActions"
        || channel === "governance:actionHistory"
        || channel === "governance:actionCount"
    ) {
        return false;
    }

    const action = String(
        channel.split(":").slice(1).join(":")
    ).toLowerCase();

    return AUDITABLE_ACTION_HINTS.some(
        (hint) => action.includes(hint)
    );
}


function auditChannel(
    channel: string,
    outcome: "SUCCESS" | "FAILED" | "DENIED",
    details?: string
): void {
    if (!shouldAuditChannel(channel)) {
        return;
    }

    const auth = getAuthServiceInstance();
    const user = auth.currentUser();

    ActivityAuditService.record({
        user,
        sessionId: auth.currentSessionIdValue(),
        module: String(channel.split(":")[0] || "SYSTEM").toUpperCase(),
        action: String(channel.split(":").slice(1).join(":") || channel).toUpperCase(),
        outcome,
        details: details || `IPC action: ${channel}`,
    });
}


function enforceSecurity(
    channel: string
): void {

    if (PUBLIC_CHANNELS.has(channel)) {
        return;
    }


    const user =
        getAuthServiceInstance()
            .currentUser();

    if (
        !user
        || !Number(user.id)
        || Number(user.is_active) !== 1
        || String(user.approval_status || "Approved") !== "Approved"
    ) {
        throw new Error(
            "Authentication required. Please sign in again."
        );
    }


    const required =
        requiredPermissions(channel);

    if (required.length === 0) {
        return;
    }


    if (Number(user.role_id) === 1) {
        return;
    }


    const permissions =
        readPermissions(
            Number(user.role_id)
        );


    if (
        required.some(
            (permission) =>
                permissions.has(permission)
        )
    ) {
        return;
    }


    console.warn(
        "IPC ACCESS DENIED",
        {
            channel,
            userId: Number(user.id),
            roleId: Number(user.role_id),
            required,
        }
    );


    throw new Error(
        `Permission denied. Required: ${required.join(" or ")}`
    );
}


export function installIpcSecurityBoundary(): void {

    if (installed) {
        return;
    }


    const originalHandle =
        ipcMain.handle.bind(ipcMain);


    ipcMain.handle = ((
        channel: string,
        listener: InvokeListener
    ) => {

        /* SPECTRA_LOGIN_QURAN_PRELOGIN_BYPASS_V2_START */

        /*
         * Quran audio must work before login.
         *
         * This bypass applies ONLY to the tightly-scoped
         * auth:quranMedia handler.
         *
         * The handler itself accepts no arbitrary URL,
         * filesystem path, command, or database operation.
         */
        if (
            channel ===
            "auth:quranMedia"
        ) {

            console.log(
                "[SECURITY] public Quran media channel registered"
            );

            return originalHandle(
                channel,
                listener
            );
        }

        /* SPECTRA_LOGIN_QURAN_PRELOGIN_BYPASS_V2_END */


        return originalHandle(
            channel,
            async (
                event: IpcMainInvokeEvent,
                ...args: any[]
            ) => {
                try {
                    enforceSecurity(channel);

                    const auth = getAuthServiceInstance();
                    ActivityAuditService.touchSession(
                        auth.currentSessionIdValue()
                    );

                    const result = await listener(
                        event,
                        ...args
                    );

                    auditChannel(channel, "SUCCESS");
                    return result;
                }
                catch (error: any) {
                    const message = String(
                        error?.message || "IPC action failed."
                    );

                    auditChannel(
                        channel,
                        message.toLowerCase().includes("permission denied")
                            ? "DENIED"
                            : "FAILED",
                        message
                    );

                    throw error;
                }
            }
        );
    }) as typeof ipcMain.handle;


    installed = true;

    console.log(
        "IPC SECURITY BOUNDARY INSTALLED"
    );
}


export function clearIpcPermissionCache(): void {
    permissionCache.clear();
}

