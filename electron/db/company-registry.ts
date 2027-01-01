import Database from "better-sqlite3";
import { app } from "electron";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";

/* SPECTRA MULTI COMPANY DATABASE ISOLATION V1 */

export interface CompanyRecord {
    id: string;
    name: string;
    slug: string;
    database_path: string;
    is_active: number;
    created_at: string;
    updated_at: string;
}

/* SPECTRA NEW COMPANY PROFILE V2 */
export interface NewCompanyProfile {
    address?: string;
    phone?: string;
    email?: string;
    website?: string;
    trade_license?: string;
    tin?: string;
    vat_no?: string;
}

let registry: Database.Database | null = null;

function companiesRoot(): string {
    const directory = path.join(
        app.getPath("userData"),
        "companies"
    );

    fs.mkdirSync(directory, { recursive: true });
    return directory;
}

export function registryPath(): string {
    return path.join(
        companiesRoot(),
        "company-registry.db"
    );
}

function legacyDatabasePath(): string {
    return path.join(
        app.getPath("userData"),
        "database",
        "spectra.db"
    );
}

function comparablePath(
    value: string
): string {
    const resolved =
        path.resolve(value);

    return process.platform === "win32"
        ? resolved.toLowerCase()
        : resolved;
}


function samePath(
    left: string,
    right: string
): boolean {
    return comparablePath(left) ===
        comparablePath(right);
}


function pathIsInside(
    root: string,
    candidate: string
): boolean {
    const normalizedRoot =
        comparablePath(root);

    const normalizedCandidate =
        comparablePath(candidate);

    return normalizedCandidate.startsWith(
        normalizedRoot + path.sep
    );
}


/*
 * SPECTRA COMPANY DATABASE PATH CONFINEMENT V1
 *
 * Allowed:
 *   userData/companies/...
 *   userData/database/spectra.db
 *
 * Rejected:
 *   arbitrary external database paths
 *   traversal outside managed roots
 *   company-registry.db as company data
 *   existing symlink/junction escapes
 */
export function assertManagedCompanyDatabasePath(
    databasePath: string
): string {
    const raw =
        String(databasePath || "").trim();

    if (!raw) {
        throw new Error(
            "Company database path is required."
        );
    }

    const userDataRoot =
        path.resolve(
            app.getPath("userData")
        );

    const managedRoot =
        path.resolve(
            companiesRoot()
        );

    const legacyPath =
        path.resolve(
            legacyDatabasePath()
        );

    const registryDatabasePath =
        path.resolve(
            registryPath()
        );

    const candidate =
        path.resolve(raw);

    if (
        samePath(
            candidate,
            registryDatabasePath
        )
    ) {
        throw new Error(
            "Company registry database cannot be used as a company database."
        );
    }

    const isLegacy =
        samePath(
            candidate,
            legacyPath
        );

    const isManaged =
        pathIsInside(
            managedRoot,
            candidate
        );

    if (!isLegacy && !isManaged) {
        throw new Error(
            `Company database path is outside the managed Spectra data area: ${databasePath}`
        );
    }

    if (!fs.existsSync(candidate)) {
        return candidate;
    }

    const realUserDataRoot =
        fs.realpathSync(userDataRoot);

    const realCandidate =
        fs.realpathSync(candidate);

    if (
        !pathIsInside(
            realUserDataRoot,
            realCandidate
        )
    ) {
        throw new Error(
            `Company database path escaped userData through a link or junction: ${databasePath}`
        );
    }

    if (isLegacy) {
        const expectedLegacy =
            path.join(
                realUserDataRoot,
                "database",
                "spectra.db"
            );

        if (
            !samePath(
                realCandidate,
                expectedLegacy
            )
        ) {
            throw new Error(
                `Legacy company database path escaped its managed location: ${databasePath}`
            );
        }

        return candidate;
    }

    const realManagedRoot =
        path.join(
            realUserDataRoot,
            "companies"
        );

    if (
        !pathIsInside(
            realManagedRoot,
            realCandidate
        )
    ) {
        throw new Error(
            `Company database path escaped the managed companies directory: ${databasePath}`
        );
    }

    if (fs.existsSync(registryDatabasePath)) {
        const realRegistryPath =
            fs.realpathSync(
                registryDatabasePath
            );

        if (
            samePath(
                realCandidate,
                realRegistryPath
            )
        ) {
            throw new Error(
                "Company registry database cannot be used as a company database."
            );
        }
    }

    return candidate;
}

function quoteIdentifier(value: string): string {
    return `"${value.replace(/"/g, '""')}"`;
}

function sqlString(value: string): string {
    return `'${value.replace(/'/g, "''")}'`;
}

function slugify(value: string): string {
    const normalized = value
        .normalize("NFKD")
        .replace(/[^a-zA-Z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .toLowerCase();

    return normalized || "company";
}

function readCompanyName(databasePath: string): string {
    if (!fs.existsSync(databasePath)) {
        return "Spectra";
    }

    let database: Database.Database | null = null;

    try {
        database = new Database(databasePath, {
            readonly: true,
            fileMustExist: true,
        });

        const hasSettings = database.prepare(`
            SELECT 1 AS found
            FROM sqlite_master
            WHERE type = 'table'
              AND name = 'settings'
            LIMIT 1
        `).get() as { found?: number } | undefined;

        if (!hasSettings?.found) {
            return "Spectra";
        }

        const row = database.prepare(`
            SELECT value
            FROM settings
            WHERE key = 'company.name'
            LIMIT 1
        `).get() as { value?: string } | undefined;

        return String(row?.value || "Spectra").trim() || "Spectra";
    }
    finally {
        database?.close();
    }
}

export function getRegistry(): Database.Database {
    if (registry) {
        return registry;
    }

    registry = new Database(registryPath());
    registry.pragma("journal_mode = WAL");
    registry.pragma("synchronous = FULL");
    registry.pragma("busy_timeout = 5000");

    registry.exec(`
        CREATE TABLE IF NOT EXISTS companies (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            slug TEXT NOT NULL,
            database_path TEXT NOT NULL UNIQUE,
            is_active INTEGER NOT NULL DEFAULT 0
                CHECK (is_active IN (0, 1)),
            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE INDEX IF NOT EXISTS idx_companies_active
        ON companies(is_active, created_at);

        CREATE INDEX IF NOT EXISTS idx_companies_name
        ON companies(name COLLATE NOCASE);
    `);

    const count = Number(
        (
            registry.prepare(
                "SELECT COUNT(*) AS total FROM companies"
            ).get() as { total?: number }
        )?.total || 0
    );

    if (count === 0) {
        const databasePath = legacyDatabasePath();
        const name = readCompanyName(databasePath);

        registry.prepare(`
            INSERT INTO companies
            (id, name, slug, database_path, is_active)
            VALUES (?, ?, ?, ?, 1)
        `).run(
            randomUUID(),
            name,
            slugify(name),
            databasePath
        );
    }

    const activeRows = registry.prepare(`
        SELECT id
        FROM companies
        WHERE is_active = 1
        ORDER BY created_at, id
    `).all() as Array<{ id: string }>;

    if (activeRows.length !== 1) {
        const selected = activeRows[0] || (
            registry.prepare(`
                SELECT id
                FROM companies
                ORDER BY created_at, id
                LIMIT 1
            `).get() as { id: string }
        );

        const normalize = registry.transaction(() => {
            registry!.prepare(
                "UPDATE companies SET is_active = 0"
            ).run();
            registry!.prepare(`
                UPDATE companies
                SET is_active = 1,
                    updated_at = datetime('now')
                WHERE id = ?
            `).run(selected.id);
        });

        normalize();
    }

    return registry;
}

export function listCompanies(): CompanyRecord[] {
    return getRegistry().prepare(`
        SELECT
            id,
            name,
            slug,
            database_path,
            is_active,
            created_at,
            updated_at
        FROM companies
        ORDER BY is_active DESC, name COLLATE NOCASE, created_at
    `).all() as CompanyRecord[];
}

export function getActiveCompany(): CompanyRecord {
    const company = getRegistry().prepare(`
        SELECT
            id,
            name,
            slug,
            database_path,
            is_active,
            created_at,
            updated_at
        FROM companies
        WHERE is_active = 1
        LIMIT 1
    `).get() as CompanyRecord | undefined;

    if (!company) {
        throw new Error("No active company is configured.");
    }

    return company;
}

export function getActiveCompanyDatabasePath(): string {
    const company = getActiveCompany();

    const databasePath =
        assertManagedCompanyDatabasePath(
            company.database_path
        );

    if (!fs.existsSync(databasePath)) {
        const isLegacyPath =
            samePath(
                databasePath,
                legacyDatabasePath()
            );

        if (!isLegacyPath) {
            throw new Error(
                `Active company database is missing: ${databasePath}`
            );
        }
    }

    return databasePath;
}

export function updateActiveCompanyName(name: string): void {
    const normalized = String(name || "").trim().slice(0, 160);

    if (!normalized) {
        throw new Error("Company name is required.");
    }

    getRegistry().prepare(`
        UPDATE companies
        SET name = ?,
            slug = ?,
            updated_at = datetime('now')
        WHERE is_active = 1
    `).run(normalized, slugify(normalized));
}

function sanitizeClonedDatabase(
    databasePath: string,
    companyName: string,
    profile: NewCompanyProfile
): void {
    const clone = new Database(databasePath);
    clone.pragma("busy_timeout = 5000");

    try {

    const preservedTables = new Set([
        "roles",
        "permissions",
        "role_permissions",
        "settings",
        "asset_categories",
        "expense_categories",
        "monthly_expense_templates",
        "payment_methods",
        "prayer_settings",
        "attendance_calendar",
        "users",
    ]);

    const triggers = clone.prepare(`
        SELECT name, sql
        FROM sqlite_master
        WHERE type = 'trigger'
          AND sql IS NOT NULL
        ORDER BY name
    `).all() as Array<{
        name: string;
        sql: string;
    }>;

    clone.pragma("foreign_keys = OFF");

    try {
        clone.exec("BEGIN IMMEDIATE");

        for (const trigger of triggers) {
            clone.exec(
                `DROP TRIGGER IF EXISTS ${quoteIdentifier(trigger.name)}`
            );
        }

        const tables = clone.prepare(`
            SELECT name
            FROM sqlite_master
            WHERE type = 'table'
              AND name NOT LIKE 'sqlite_%'
            ORDER BY name
        `).all() as Array<{ name: string }>;

        for (const table of tables) {
            const quoted = quoteIdentifier(table.name);

            if (table.name === "users") {
                clone.exec(
                    `DELETE FROM ${quoted} WHERE COALESCE(role_id, 0) <> 1`
                );
                continue;
            }

            if (!preservedTables.has(table.name)) {
                clone.exec(`DELETE FROM ${quoted}`);
            }
        }

        const superAdminCount = Number(
            (
                clone.prepare(`
                    SELECT COUNT(*) AS total
                    FROM users
                    WHERE role_id = 1
                      AND is_active = 1
                `).get() as { total?: number }
            )?.total || 0
        );

        if (superAdminCount === 0) {
            throw new Error(
                "A new company requires at least one active Super Admin account."
            );
        }

        const updateSetting = clone.prepare(`
            UPDATE settings
            SET value = ?
            WHERE key = ?
        `);

        const insertSetting = clone.prepare(`
            INSERT INTO settings (key, value, group_name)
            VALUES (?, ?, ?)
        `);

        const setSetting = (
            key: string,
            value: string,
            groupName: string
        ) => {
            const result = updateSetting.run(value, key);

            if (result.changes === 0) {
                insertSetting.run(key, value, groupName);
            }
        };

        setSetting(
            "company.name",
            companyName,
            "company"
        );

        setSetting(
            "company.address",
            String(profile.address || "").trim().slice(0, 500),
            "company"
        );

        setSetting(
            "company.phone",
            String(profile.phone || "").trim().slice(0, 80),
            "company"
        );

        setSetting(
            "company.email",
            String(profile.email || "").trim().slice(0, 160),
            "company"
        );

        setSetting(
            "company.website",
            String(profile.website || "").trim().slice(0, 220),
            "company"
        );

        setSetting(
            "company.trade_license",
            String(profile.trade_license || "").trim().slice(0, 160),
            "company"
        );

        setSetting(
            "company.tin",
            String(profile.tin || "").trim().slice(0, 120),
            "company"
        );

        setSetting(
            "company.vat_no",
            String(profile.vat_no || "").trim().slice(0, 120),
            "company"
        );

        const sequenceTables = Array.from(preservedTables)
            .map(sqlString)
            .join(", ");

        clone.exec(`
            DELETE FROM sqlite_sequence
            WHERE name NOT IN (${sequenceTables})
        `);

        for (const trigger of triggers) {
            clone.exec(trigger.sql);
        }

        clone.exec("COMMIT");
    }
    catch (error) {
        try {
            clone.exec("ROLLBACK");
        }
        catch {
            // The transaction may already be closed.
        }

        throw error;
    }
    finally {
        clone.pragma("foreign_keys = ON");
    }

    const integrity = clone.pragma("integrity_check", {
        simple: true,
    });

    const foreignKeyViolations = clone.pragma("foreign_key_check") as any[];

    if (String(integrity).toLowerCase() !== "ok") {
        throw new Error(
            `New company database integrity check failed: ${String(integrity)}`
        );
    }

    if (foreignKeyViolations.length > 0) {
        throw new Error(
            `New company database has ${foreignKeyViolations.length} foreign-key violation(s).`
        );
    }

    clone.exec("VACUUM");
    }
    finally {
        clone.close();
    }
}

export function createCompanyFromActiveDatabase(
    name: string,
    sourceDatabase: Database.Database,
    profile: NewCompanyProfile = {}
): CompanyRecord {
    const normalized = String(name || "").trim().slice(0, 160);

    if (normalized.length < 2) {
        throw new Error("Company name must contain at least two characters.");
    }

    const id = randomUUID();
    const directory = path.join(companiesRoot(), id);
    const databasePath = path.join(directory, "spectra.db");

    fs.mkdirSync(directory, { recursive: false });

    try {
        sourceDatabase.pragma("wal_checkpoint(FULL)");
        sourceDatabase.exec(
            `VACUUM INTO ${sqlString(databasePath)}`
        );

        sanitizeClonedDatabase(databasePath, normalized, profile);

        getRegistry().prepare(`
            INSERT INTO companies
            (id, name, slug, database_path, is_active)
            VALUES (?, ?, ?, ?, 0)
        `).run(
            id,
            normalized,
            slugify(normalized),
            databasePath
        );

        return getRegistry().prepare(`
            SELECT
                id,
                name,
                slug,
                database_path,
                is_active,
                created_at,
                updated_at
            FROM companies
            WHERE id = ?
        `).get(id) as CompanyRecord;
    }
    catch (error) {
        fs.rmSync(directory, {
            recursive: true,
            force: true,
        });
        throw error;
    }
}

export function setActiveCompany(id: string): CompanyRecord {
    const database = getRegistry();
    const company = database.prepare(`
        SELECT *
        FROM companies
        WHERE id = ?
        LIMIT 1
    `).get(String(id || "")) as CompanyRecord | undefined;

    if (!company) {
        throw new Error("Company was not found.");
    }

    const companyDatabasePath =
        assertManagedCompanyDatabasePath(
            company.database_path
        );

    if (!fs.existsSync(companyDatabasePath)) {
        throw new Error(
            `Company database is missing: ${companyDatabasePath}`
        );
    }

    const activate = database.transaction(() => {
        database.prepare(
            "UPDATE companies SET is_active = 0"
        ).run();
        database.prepare(`
            UPDATE companies
            SET is_active = 1,
                updated_at = datetime('now')
            WHERE id = ?
        `).run(company.id);
    });

    activate();
    return getActiveCompany();
}

export function closeCompanyRegistry(): void {
    if (registry) {
        registry.close();
        registry = null;
    }
}
