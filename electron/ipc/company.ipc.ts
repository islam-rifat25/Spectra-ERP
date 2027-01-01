import {
    app,
    ipcMain,
} from "electron";

import {
    closeDatabase,
    getDb,
} from "../db/database";

import {
    closeCompanyRegistry,
    createCompanyFromActiveDatabase,
    getActiveCompany,
    listCompanies,
    setActiveCompany,
} from "../db/company-registry";

import {
    getAuthServiceInstance,
} from "./auth.ipc";

/* SPECTRA MULTI COMPANY IPC V1 */

function requireSuperAdmin() {
    const user = getAuthServiceInstance().currentUser();

    if (!user || Number(user.role_id) !== 1) {
        throw new Error(
            "Super Admin access is required to manage companies."
        );
    }

    return user;
}

function publicCompany(company: ReturnType<typeof getActiveCompany>) {
    return {
        id: company.id,
        name: company.name,
        slug: company.slug,
        is_active: company.is_active,
        created_at: company.created_at,
        updated_at: company.updated_at,
    };
}

export function registerCompanyIPC(): void {
    ipcMain.handle(
        "companies:list",
        async () => {
            requireSuperAdmin();
            return listCompanies().map(publicCompany);
        }
    );

    ipcMain.handle(
        "companies:active",
        async () => publicCompany(getActiveCompany())
    );

    ipcMain.handle(
        "companies:create",
        async (_event, payload) => {
            requireSuperAdmin();

            /* SPECTRA NEW COMPANY PROFILE IPC V2 */
            const company = createCompanyFromActiveDatabase(
                String(payload?.name || ""),
                getDb(),
                {
                    address: String(payload?.address || ""),
                    phone: String(payload?.phone || ""),
                    email: String(payload?.email || ""),
                    website: String(payload?.website || ""),
                    trade_license: String(
                        payload?.tradeLicense
                        || payload?.trade_license
                        || ""
                    ),
                    tin: String(payload?.tin || ""),
                    vat_no: String(
                        payload?.vatNo
                        || payload?.vat_no
                        || ""
                    ),
                }
            );

            return {
                success: true,
                company: publicCompany(company),
            };
        }
    );

    ipcMain.handle(
        "companies:switch",
        async (_event, payload) => {
            requireSuperAdmin();

            const current = getActiveCompany();
            const companyId = String(payload?.companyId || "");

            if (current.id === companyId) {
                return {
                    success: true,
                    already_active: true,
                    company: publicCompany(current),
                };
            }

            const company = setActiveCompany(companyId);

            setTimeout(() => {
                try {
                    getAuthServiceInstance().logout();
                }
                finally {
                    closeDatabase();
                    closeCompanyRegistry();
                    app.relaunch();
                    app.exit(0);
                }
            }, 250);

            return {
                success: true,
                restarting: true,
                company: publicCompany(company),
            };
        }
    );
}
