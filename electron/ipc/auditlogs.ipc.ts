import { ipcMain } from "electron";
import { getDb } from "../db/database";


export function registerAuditLogsIPC() {

    const db = getDb();

    console.log("AUDIT LOGS IPC LOADED");


    ipcMain.handle(
        "auditlogs:getAll",
        (_event, filter) => {

            let sql = `
                SELECT
                    id,
                    user_id,
                    module,
                    action,
                    details,
                    ip_address,
                    device,
                    browser,
                    logged_at
                FROM audit_logs
                ORDER BY logged_at DESC
            `;


            return db
                .prepare(sql)
                .all();

        }
    );


    ipcMain.handle(
        "auditlogs:getById",
        (_event, id:number) => {

            return db
                .prepare(`
                    SELECT *
                    FROM audit_logs
                    WHERE id = ?
                `)
                .get(id);

        }
    );

}