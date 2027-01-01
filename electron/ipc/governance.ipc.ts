import {
    ipcMain,
} from "electron";

import {
    getAuthServiceInstance,
} from "./auth.ipc";

import {
    ActivityAuditService,
    BusinessApprovalService,
} from "../services/governance.service";


function superAdmin() {
    const user = getAuthServiceInstance()
        .currentUser();

    if (!user || Number(user.role_id) !== 1) {
        throw new Error("Super Admin access required.");
    }

    return user;
}


export function registerGovernanceIPC(): void {
    ipcMain.handle(
        "governance:auditList",
        async (_event, filter) => {
            superAdmin();
            return ActivityAuditService.list(filter || {});
        }
    );

    ipcMain.handle(
        "governance:getAuditUsers",
        async () => {

            superAdmin();

            return ActivityAuditService
                .getAuditUsers();

        }
    );



    ipcMain.handle(
        "governance:auditSummary",
        async () => {
            superAdmin();
            return ActivityAuditService.summary();
        }
    );

    ipcMain.handle(
        "governance:pendingActions",
        async () => {
            superAdmin();
            return {
                success: true,
                requests: BusinessApprovalService.list("Pending"),
            };
        }
    );

    ipcMain.handle(
        "governance:actionHistory",
        async (_event, status) => {
            superAdmin();
            return {
                success: true,
                requests: BusinessApprovalService.list(
                    String(status || "All")
                ),
            };
        }
    );

    ipcMain.handle(
        "governance:actionCount",
        async () => {
            superAdmin();
            return {
                success: true,
                count: BusinessApprovalService.pendingCount(),
            };
        }
    );

    ipcMain.handle(
        "governance:approveAction",
        async (_event, payload) => {
            const user = superAdmin();
            return BusinessApprovalService.approve(
                user,
                Number(payload?.requestId),
                String(payload?.note || "")
            );
        }
    );

    ipcMain.handle(
        "governance:rejectAction",
        async (_event, payload) => {
            const user = superAdmin();
            return BusinessApprovalService.reject(
                user,
                Number(payload?.requestId),
                String(payload?.reason || "")
            );
        }
    );
}
