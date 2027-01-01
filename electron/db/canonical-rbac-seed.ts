import Database from "better-sqlite3";

const CANONICAL_ROLES = [
    [1, "Super Admin"],
    [2, "Admin"],
    [3, "Manager"],
    [4, "Designer"],
    [5, "Operator"],
    [6, "Accounts"],
] as const;

const CANONICAL_PERMISSIONS = [
    [1, "dashboard.view", "View Dashboard"],
    [2, "customer.create", "Create Customer"],
    [3, "customer.edit", "Edit Customer"],
    [4, "customer.delete", "Delete Customer"],
    [5, "customer.view", "View Customer"],
    [6, "job.create", "Create Job"],
    [7, "job.edit", "Edit Job"],
    [8, "job.delete", "Delete Job"],
    [9, "job.view", "View Job"],
    [10, "quotation.create", "Create Quotation"],
    [11, "quotation.edit", "Edit Quotation"],
    [12, "quotation.delete", "Delete Quotation"],
    [13, "quotation.view", "View Quotation"],
    [14, "invoice.create", "Create Invoice"],
    [15, "invoice.edit", "Edit Invoice"],
    [16, "invoice.delete", "Delete Invoice"],
    [17, "invoice.view", "View Invoice"],
    [18, "payment.create", "Receive Payment"],
    [19, "payment.view", "View Payments"],
    [20, "expense.create", "Create Expense"],
    [21, "expense.edit", "Edit Expense"],
    [22, "expense.delete", "Delete Expense"],
    [23, "expense.view", "View Expenses"],
    [24, "employee.create", "Create Employee"],
    [25, "employee.edit", "Edit Employee"],
    [26, "employee.delete", "Delete Employee"],
    [27, "employee.view", "View Employee"],
    [28, "attendance.manage", "Manage Attendance"],
    [29, "partner.manage", "Manage Partners"],
    [30, "reports.view", "View Reports"],
    [31, "settings.manage", "Manage Settings"],
    [32, "user.manage", "Manage Users"],
    [33, "bank.manage", "Manage Bank Accounts"],
    [34, "cashbook.view", "View Cashbook"],
    [35, "audit.view", "View Audit Logs"],
    [36, "reports.export.pdf", "Export PDF Reports"],
    [37, "reports.export.csv", "Export CSV Reports"],
    [38, "reports.history.view", "View Report Export History"],
    [39, "asset.view", "View Assets"],
    [40, "liability.view", "View Liabilities"],
    [41, "purchase.view", "View Purchases"],
    [42, "purchase.create", "Create Purchase"],
    [43, "purchase.edit", "Edit Purchase"],
    [44, "purchase.delete", "Delete Purchase"],
    [45, "inventory.view", "View Inventory"],
    [46, "inventory.adjust", "Adjust Inventory"],
    [47, "supplier.view", "View Suppliers"],
    [48, "supplier.payment.view", "View Supplier Payments"],
    [49, "supplier.payment.manage", "Manage Supplier Payments"],
    [50, "matching.view", "View Three Way Matching"],
] as const;

const ROLE_PERMISSION_IDS: Record<number, readonly number[]> = {
    1: [
        1,2,3,4,5,6,7,8,9,10,
        11,12,13,14,15,16,17,18,19,20,
        21,22,23,24,25,26,27,28,29,30,
        31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50
    ],

    2: [
        1,2,3,4,5,6,7,8,9,10,
        11,12,13,14,15,16,17,18,19,20,
        21,22,23,24,25,26,27,28,29,30,
        32,33,34,36,37,38
    ],

    3: [
        1,2,3,5,6,7,9,10,11,13,
        14,15,17,18,19,20,23,27,28,30,34,36,37,38
    ],

    4: [
        1,5,6,7,9,10,13
    ],

    5: [
        1,9,28
    ],

    6: [
        1,5,14,15,17,18,19,
        20,21,23,30,33,34,36,37,38
    ],
};

function tableCount(
    database: Database.Database,
    table: string
): number {

    const row = database
        .prepare(
            `SELECT COUNT(*) AS total FROM "${table}"`
        )
        .get() as { total: number };

    return Number(row.total);
}

function assertSuperAdminInvariant(
    database: Database.Database
): void {

    const role = database
        .prepare(`
            SELECT id, name
            FROM roles
            WHERE id = 1
            LIMIT 1
        `)
        .get() as {
            id: number;
            name: string;
        } | undefined;

    if(!role){
        throw new Error(
            "RBAC invariant failed: role_id=1 must exist."
        );
    }

    if(String(role.name).trim() !== "Super Admin"){
        throw new Error(
            "RBAC invariant failed: role_id=1 must be Super Admin."
        );
    }
}

export function ensureCanonicalRbacSeed(
    database: Database.Database
): void {

    const roleCount = tableCount(
        database,
        "roles"
    );

    const permissionCount = tableCount(
        database,
        "permissions"
    );

    const mappingCount = tableCount(
        database,
        "role_permissions"
    );

    const completelyEmpty =
        roleCount === 0 &&
        permissionCount === 0 &&
        mappingCount === 0;

    if(!completelyEmpty){

        const partiallyInitialized =
            roleCount === 0 ||
            permissionCount === 0 ||
            mappingCount === 0;

        if(partiallyInitialized){
            throw new Error(
                "RBAC data is partially initialized. Automatic canonical seeding was stopped to protect existing security data."
            );
        }

        // Non-destructively add newly introduced canonical permissions to upgraded DBs
        // without altering existing permission grants customized by administrators.
        const syncMissing = database.transaction(() => {
            const findByName = database.prepare(
                `SELECT id FROM permissions WHERE name = ? LIMIT 1`
            );
            const findById = database.prepare(
                `SELECT id FROM permissions WHERE id = ? LIMIT 1`
            );
            const insertWithId = database.prepare(
                `INSERT INTO permissions (id, name, description) VALUES (?, ?, ?)`
            );
            const insertAuto = database.prepare(
                `INSERT INTO permissions (name, description) VALUES (?, ?)`
            );
            const roleExists = database.prepare(
                `SELECT 1 FROM roles WHERE id = ? LIMIT 1`
            );
            const insertRolePerm = database.prepare(
                `INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)`
            );

            for (const [canonicalId, name, description] of CANONICAL_PERMISSIONS) {
                const existing = findByName.get(name) as { id?: number } | undefined;
                if (existing?.id) {
                    continue;
                }

                let insertedId: number;
                const idTaken = findById.get(canonicalId) as { id?: number } | undefined;
                if (!idTaken) {
                    insertWithId.run(canonicalId, name, description);
                    insertedId = canonicalId;
                } else {
                    const info = insertAuto.run(name, description);
                    insertedId = Number(info.lastInsertRowid);
                }

                for (const [roleKey, permIds] of Object.entries(ROLE_PERMISSION_IDS)) {
                    const roleId = Number(roleKey);
                    if (permIds.includes(canonicalId) && roleExists.get(roleId)) {
                        insertRolePerm.run(roleId, insertedId);
                    }
                }
            }
        });

        syncMissing();
        assertSuperAdminInvariant(database);
        return;
    }

    const seed = database.transaction(() => {

        const insertRole = database.prepare(`
            INSERT INTO roles
            (
                id,
                name
            )
            VALUES
            (
                ?,
                ?
            )
        `);

        for(const [id, name] of CANONICAL_ROLES){
            insertRole.run(id, name);
        }

        const insertPermission = database.prepare(`
            INSERT INTO permissions
            (
                id,
                name,
                description
            )
            VALUES
            (
                ?,
                ?,
                ?
            )
        `);

        for(
            const [
                id,
                name,
                description
            ]
            of CANONICAL_PERMISSIONS
        ){
            insertPermission.run(
                id,
                name,
                description
            );
        }

        const insertMapping = database.prepare(`
            INSERT INTO role_permissions
            (
                role_id,
                permission_id
            )
            VALUES
            (
                ?,
                ?
            )
        `);

        for(const [roleId] of CANONICAL_ROLES){

            const permissionIds =
                ROLE_PERMISSION_IDS[roleId];

            for(const permissionId of permissionIds){
                insertMapping.run(
                    roleId,
                    permissionId
                );
            }
        }
    });

    seed();

    const finalRoles =
        tableCount(database, "roles");

    const finalPermissions =
        tableCount(database, "permissions");

    const finalMappings =
        tableCount(
            database,
            "role_permissions"
        );

    if(finalRoles !== 6){
        throw new Error(
            `Canonical RBAC roles verification failed: ${finalRoles}.`
        );
    }

    if(finalPermissions !== 50){
        throw new Error(
            `Canonical RBAC permissions verification failed: ${finalPermissions}.`
        );
    }

    if(finalMappings !== 136){
        throw new Error(
            `Canonical RBAC mappings verification failed: ${finalMappings}.`
        );
    }

    assertSuperAdminInvariant(database);
}
