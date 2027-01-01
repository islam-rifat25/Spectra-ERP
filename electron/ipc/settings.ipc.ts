import {
    ipcMain,
    shell,
} from "electron";

import {
    getAuthServiceInstance,
} from "./auth.ipc";

import {
    SettingsService,
    type SettingsGroup,
} from "../services/settings.service";

import { getDb } from "../db/database";
import { AuthRepository } from "../repositories/AuthRepository";
import { ActivityAuditService } from "../services/governance.service";

import {
    BackupManagerService,
} from "../services/backup-manager.service";
import {
    BusinessDocumentService,
} from "../services/business-document.service";
import {
    saveProfilePhoto,
} from "../utils/profile-photo";


function requireUser() {

    const user =
        getAuthServiceInstance()
            .currentUser();

    if (!user) {
        throw new Error("Authentication required.");
    }

    return user;
}


function requireSuperAdmin() {

    const user = requireUser();

    if (Number(user.role_id) !== 1) {
        throw new Error(
            "Super Admin access is required to change system settings."
        );
    }

    return user;
}


export function registerSettingsIPC(): void {

    const service = new SettingsService();
    const auth = getAuthServiceInstance();

    BusinessDocumentService.ensureSchema();

    ipcMain.handle(
        "settings:getAll",
        async () => {

            const user = requireUser();

            return {
                ...service.getAll(),
                profile: user,
                permissions: {
                    can_manage_system:
                        Number(user.role_id) === 1,
                },
            };
        }
    );

    ipcMain.handle(
        "settings:updateGroup",
        async (_event, payload) => {

            const user = requireSuperAdmin();

            return service.updateGroup(
                payload?.group as SettingsGroup,
                payload?.values ?? {},
                Number(user.id)
            );
        }
    );

    ipcMain.handle(
        "settings:updateProfile",
        async (_event, payload) => {

            const user = requireUser();

            const result = auth.updateProfile({
                full_name: payload?.full_name,
                email: payload?.email,
                phone: payload?.phone,
            });

            /* SPECTRA_PROFILE_DESIGNATION_SAVE_V1 */

            const designation =
                String(
                    payload?.designation
                    ??
                    ""
                )
                    .trim()
                    .slice(
                        0,
                        80
                    );

            getDb()
                .prepare(
                    `
                    UPDATE users
                    SET
                        designation = ?,
                        updated_at = datetime('now')
                    WHERE id = ?
                    `
                )
                .run(
                    designation || null,
                    Number(user.id)
                );

            const refreshedUser =
                auth.reloadCurrentUser();

            return {
                ...result,
                user: refreshedUser,
                message:
                    "Profile updated successfully.",
            };
        }
    );

    ipcMain.handle(
        "settings:uploadProfilePhoto",
        async (_event, payload) => {
            const user = requireUser();
            const target = saveProfilePhoto(
                "users",
                Number(user.id),
                String(payload?.fileName ?? "profile.jpg"),
                payload?.data as Uint8Array
            );

            getDb().prepare(`
                UPDATE users
                SET profile_photo = ?,
                    updated_at = datetime('now')
                WHERE id = ?
            `).run(target, Number(user.id));

            const refreshed = auth.reloadCurrentUser();

            return {
                success: true,
                user: refreshed,
            };
        }
    );

    ipcMain.handle(
        "settings:listBusinessDocuments",
        async () => {
            requireUser();
            return BusinessDocumentService.list();
        }
    );

    ipcMain.handle(
        "settings:uploadBusinessDocument",
        async (_event, payload) => {
            const user = requireSuperAdmin();

            return BusinessDocumentService.upload(
                String(payload?.key ?? ""),
                String(payload?.fileName ?? "document"),
                payload?.data as Uint8Array,
                {
                    document_number:
                        payload?.document_number,
                    issue_date:
                        payload?.issue_date,
                    expiry_date:
                        payload?.expiry_date,
                },
                Number(user.id)
            );
        }
    );

    ipcMain.handle(
        "settings:openBusinessDocument",
        async (_event, key) => {
            requireUser();

            const error = await shell.openPath(
                BusinessDocumentService.pathFor(
                    String(key ?? "")
                )
            );

            if (error) {
                throw new Error(error);
            }

            return true;
        }
    );

    ipcMain.handle(
        "settings:openWhatsApp",
        async (_event, payload) => {
            requireUser();

            let phone = String(payload?.phone ?? "")
                .replace(/\D/g, "");

            if (phone.startsWith("00")) {
                phone = phone.slice(2);
            }

            if (phone.startsWith("01")) {
                phone = `88${phone}`;
            }

            if (!/^\d{8,15}$/.test(phone)) {
                throw new Error(
                    "Enter a valid WhatsApp number with country code."
                );
            }

            const message = String(payload?.message ?? "")
                .trim()
                .slice(0, 4000);

            if (!message) {
                throw new Error("Write a WhatsApp message first.");
            }

            const url =
                `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

            await shell.openExternal(url);

            return {
                success: true,
                mode: "click-to-send",
            };
        }
    );

    /* STEP95: Super Admin-only username management. No password hashes exposed. */
    ipcMain.handle("settings:listUsersForUsernameEdit", async () => {
        requireSuperAdmin();
        return getDb().prepare(`
            SELECT u.id, u.username, u.full_name, r.name AS role_name
            FROM users u LEFT JOIN roles r ON r.id=u.role_id
            ORDER BY LOWER(u.username), u.id
        `).all();
    });

    ipcMain.handle("settings:adminChangeUsername", async (_event, payload) => {
        const actor = requireSuperAdmin();
        const targetId = Number(payload?.userId);
        const requestedName = String(payload?.newUsername ?? "").trim().toLowerCase();
        const password = String(payload?.currentPassword ?? "");
        if (!Number.isSafeInteger(targetId) || targetId <= 0) {
            throw new Error("Select a valid user.");
        }
        if (!/^[a-z0-9._-]{3,32}$/.test(requestedName)) {
            throw new Error("Username must be 3-32 characters: lowercase letters, digits, . _ - only.");
        }
        const repo = new AuthRepository();
        const actorRow = repo.findById(Number(actor.id));
        if (!actorRow || Number(actorRow.role_id) !== 1 || !repo.verifyPassword(actorRow, password)) {
            throw new Error("Super Admin password verification failed.");
        }
        const db = getDb();
        const changed = db.transaction(() => {
            const current = db.prepare("SELECT id,username FROM users WHERE id=?").get(targetId) as
                { id: number; username: string } | undefined;
            if (!current) throw new Error("Target user was not found.");
            if (current.username.toLowerCase() === requestedName) {
                return { before: current.username, changed: false };
            }
            const duplicate = db.prepare(
                "SELECT id FROM users WHERE LOWER(username)=? AND id<>? LIMIT 1"
            ).get(requestedName, targetId);
            if (duplicate) throw new Error("Username is already in use.");
            const result = db.prepare(
                "UPDATE users SET username=?, updated_at=datetime('now') WHERE id=?"
            ).run(requestedName, targetId);
            if (result.changes !== 1) throw new Error("Username update did not complete.");
            ActivityAuditService.record({
                user: actor, module: "AUTH", action: "CHANGE_USERNAME",
                entityType: "USER", entityId: targetId, outcome: "SUCCESS",
                details: `Super Admin changed username for user #${targetId}`,
                metadata: { oldUsername: current.username, newUsername: requestedName, targetUserId: targetId },
            });
            return { before: current.username, changed: true };
        })();
        if (targetId === Number(actor.id)) auth.reloadCurrentUser();
        return { success: true, changed: changed.changed, oldUsername: changed.before, newUsername: requestedName };
    });

    /* STEP95: RBAC endpoints use existing schema only; no database migrations. */
    const rolePermissionsSchema = () => {
        const db = getDb();
        const table = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?");
        if (!table.get("permissions") || !table.get("role_permissions")) {
            throw new Error("RBAC permissions schema is unavailable. No permissions were changed.");
        }
        const columns = (name: string) =>
            (db.prepare(`PRAGMA table_info(${name})`).all() as Array<{ name: string }>).map(x => x.name);
        if (!["id", "name"].every(x => columns("permissions").includes(x)) ||
            !["role_id", "permission_id"].every(x => columns("role_permissions").includes(x))) {
            throw new Error("RBAC schema differs from the expected format. No permissions were changed.");
        }
        return db;
    };

    ipcMain.handle("rbac:getRoles", async () => {
        requireSuperAdmin();
        return getDb().prepare("SELECT id,name FROM roles ORDER BY id").all();
    });
    ipcMain.handle("rbac:getPermissions", async () => {
        requireSuperAdmin();
        const db = rolePermissionsSchema();
        return db.prepare("SELECT id,name FROM permissions ORDER BY name,id").all();
    });
    ipcMain.handle("rbac:getRolePermissions", async (_event, roleId) => {
        requireSuperAdmin();
        const id = Number(roleId);
        if (!Number.isSafeInteger(id) || id <= 0) throw new Error("Invalid role.");
        const db = rolePermissionsSchema();
        return db.prepare("SELECT permission_id AS id FROM role_permissions WHERE role_id=? ORDER BY permission_id").all(id);
    });
    ipcMain.handle("rbac:updateRolePermissions", async (_event, payload) => {
        const actor = requireSuperAdmin();
        const id = Number(payload?.roleId);
        const ids = payload?.permissionIds;
        if (!Number.isSafeInteger(id) || id <= 0 || !Array.isArray(ids) || ids.length > 500 ||
            ids.some((x: unknown) => !Number.isSafeInteger(x) || Number(x) <= 0)) {
            throw new Error("Invalid role or permission selection.");
        }
        const selected = [...new Set(ids.map(Number))];
        const db = rolePermissionsSchema();
        const columns = (db.prepare("PRAGMA table_info(role_permissions)").all() as
            Array<{name:string; notnull:number; dflt_value:unknown; pk:number}>);
        if (columns.some(c => c.notnull === 1 && !c.pk && !c.dflt_value &&
            !["role_id","permission_id"].includes(c.name))) {
            throw new Error("RBAC schema has additional required fields. Update blocked.");
        }
        db.transaction(() => {
            if (!db.prepare("SELECT id FROM roles WHERE id=?").get(id)) throw new Error("Role not found.");
            for (const pid of selected) {
                if (!db.prepare("SELECT id FROM permissions WHERE id=?").get(pid)) throw new Error("Permission not found.");
            }
            db.prepare("DELETE FROM role_permissions WHERE role_id=?").run(id);
            const insert = db.prepare("INSERT INTO role_permissions(role_id,permission_id) VALUES (?,?)");
            for (const pid of selected) insert.run(id,pid);
            ActivityAuditService.record({user:actor,module:"RBAC",action:"UPDATE_ROLE_PERMISSIONS",
                entityType:"ROLE",entityId:id,outcome:"SUCCESS",
                details:`Role permissions updated for role #${id}`,
                metadata:{roleId:id,permissionCount:selected.length}});
        })();
        return {success:true};
    });

    ipcMain.handle(
        "settings:changeUsername",
        async (_event, payload) => {

            const user =
                requireUser();

            const result =
                auth.changeUsername(
                    Number(user.id),
                    String(payload?.currentPassword ?? ""),
                    String(payload?.newUsername ?? "")
                );

            if (result.success) {
                auth.reloadCurrentUser();
            }

            return result;
        }
    );



    ipcMain.handle(
        "settings:changePassword",
        async (_event, payload) => {

            const user = requireUser();

            return auth.changePassword({
                userId: Number(user.id),
                currentPassword:
                    String(payload?.currentPassword ?? ""),
                newPassword:
                    String(payload?.newPassword ?? ""),
            });
        }
    );

    ipcMain.handle(
        "settings:createBackup",
        async () => {

            const user = requireSuperAdmin();

            return service.createBackup(
                Number(user.id),
                "Manual Settings Center backup"
            );
        }
    );


    ipcMain.handle(
        "settings:createFullBackup",
        async () => {

            const user =
                requireSuperAdmin();

            return BackupManagerService
                .createFullBackup(
                    Number(user.id)
                );
        }
    );


    ipcMain.handle(
        "settings:listFullBackups",
        async () => {

            requireSuperAdmin();

            return BackupManagerService
                .listBackups();
        }
    );


    ipcMain.handle(
        "settings:restoreFullBackup",
        async (
            _event,
            backupPath: string
        ) => {

            const user =
                requireSuperAdmin();

            return BackupManagerService
                .restoreFullBackup(
                    backupPath,
                    Number(user.id)
                );
        }
    );

    ipcMain.handle(
        "settings:openBackupFolder",
        async () => {

            requireSuperAdmin();

            const directory =
                service.backupStatus().directory;

            const error = await shell.openPath(directory);

            if (error) {
                throw new Error(error);
            }

            return {
                success: true,
                directory,
            };
        }
    );

    void service
        .runStartupBackupIfDue()
        .catch(error => {
            console.error(
                "SETTINGS STARTUP BACKUP FAILED",
                error
            );
        });
}


