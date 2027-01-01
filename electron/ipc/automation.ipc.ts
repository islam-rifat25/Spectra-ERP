import {
    ipcMain,
} from "electron";

import {
    createAutomationRule,
    deleteAutomationRule,
    getAutomationSummary,
    listAutomationEvents,
    listAutomationExecutions,
    listAutomationQueue,
    listAutomationRules,
    listAutomationTemplates,
    processAutomationQueue,
    runAutomationRuleNow,
    startAutomationScheduler,
    toggleAutomationRule,
    updateAutomationRule,
    useAutomationTemplate,
} from "../services/automation.service";

import {
    getAuthServiceInstance,
} from "./auth.ipc";

/* SPECTRA AUTOMATION IPC V1 */


function currentUserId():
    number | null {

    try {

        const user =
            getAuthServiceInstance()
            .currentUser();

        const id =
            Number(
                user?.id
            );

        return Number.isFinite(id)
            ? id
            : null;
    }
    catch {
        return null;
    }
}


function ruleId(
    payload: any
): number {

    const id =
        Number(
            payload?.id
        );

    if (
        !Number.isInteger(id)
        ||
        id <= 0
    ) {

        throw new Error(
            "A valid automation rule ID is required."
        );
    }

    return id;
}


export function registerAutomationIPC():
    void {

    ipcMain.handle(
        "automation:summary",
        async () =>
            getAutomationSummary()
    );


    ipcMain.handle(
        "automation:rules:list",
        async () =>
            listAutomationRules()
    );


    ipcMain.handle(
        "automation:rules:create",
        async (
            _event,
            payload
        ) =>
            createAutomationRule(
                payload || {}
            )
    );


    ipcMain.handle(
        "automation:rules:update",
        async (
            _event,
            payload
        ) =>
            updateAutomationRule(
                ruleId(payload),
                payload || {}
            )
    );


    ipcMain.handle(
        "automation:rules:toggle",
        async (
            _event,
            payload
        ) =>
            toggleAutomationRule(
                ruleId(payload),
                Boolean(
                    payload?.enabled
                )
            )
    );


    ipcMain.handle(
        "automation:rules:delete",
        async (
            _event,
            payload
        ) => {

            deleteAutomationRule(
                ruleId(payload)
            );

            return {
                success: true,
            };
        }
    );


    ipcMain.handle(
        "automation:rules:run",
        async (
            _event,
            payload
        ) =>
            runAutomationRuleNow(
                ruleId(payload),
                currentUserId()
            )
    );


    ipcMain.handle(
        "automation:queue:list",
        async (
            _event,
            payload
        ) =>
            listAutomationQueue(
                Number(
                    payload?.limit || 50
                )
            )
    );


    ipcMain.handle(
        "automation:queue:process",
        async () => {

            processAutomationQueue(100);

            return {
                success: true,
            };
        }
    );


    ipcMain.handle(
        "automation:executions:list",
        async (
            _event,
            payload
        ) =>
            listAutomationExecutions(
                Number(
                    payload?.limit || 50
                )
            )
    );


    ipcMain.handle(
        "automation:events:list",
        async (
            _event,
            payload
        ) =>
            listAutomationEvents(
                Number(
                    payload?.limit || 50
                )
            )
    );


    ipcMain.handle(
        "automation:templates",
        async () =>
            listAutomationTemplates()
    );


    ipcMain.handle(
        "automation:templates:use",
        async (
            _event,
            payload
        ) =>
            useAutomationTemplate(
                String(
                    payload?.templateId
                    || ""
                )
            )
    );
}


export {
    startAutomationScheduler,
};