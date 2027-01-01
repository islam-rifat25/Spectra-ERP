import { app } from "electron";
import fs from "fs";
import path from "path";

import {
    getDatabasePath,
    getDb,
    logAudit,
} from "../db/database";

import {
    updateActiveCompanyName,
} from "../db/company-registry";


export type SettingsGroup =
    | "company"
    | "regional"
    | "finance"
    | "documents"
    | "backup";


type SettingDefinition = {
    group: SettingsGroup | "system";
    defaultValue: string;
};


const DEFINITIONS: Record<string, SettingDefinition> = {
    "app.name": {
        group: "system",
        defaultValue: "Spectra ERP",
    },
    "app.version": {
        group: "system",
        defaultValue: "1.0.0",
    },
    "company.name": {
        group: "company",
        defaultValue: "Spectra",
    },
    "company.address": {
        group: "company",
        defaultValue: "",
    },
    "company.phone": {
        group: "company",
        defaultValue: "",
    },
    "company.email": {
        group: "company",
        defaultValue: "",
    },
    "company.website": {
        group: "company",
        defaultValue: "",
    },
    "company.tin": {
        group: "company",
        defaultValue: "",
    },
    "company.vat_no": {
        group: "company",
        defaultValue: "",
    },
    "currency.code": {
        group: "regional",
        defaultValue: "BDT",
    },
    "currency.symbol": {
        group: "regional",
        defaultValue: "৳",
    },
    "currency.decimals": {
        group: "regional",
        defaultValue: "2",
    },
    "locale.language": {
        group: "regional",
        defaultValue: "bn-BD",
    },
    "locale.timezone": {
        group: "regional",
        defaultValue: "Asia/Dhaka",
    },
    "locale.date_format": {
        group: "regional",
        defaultValue: "DD-MMM-YYYY",
    },
    "default.vat_percent": {
        group: "finance",
        defaultValue: "0",
    },
    "default.service_charge": {
        group: "finance",
        defaultValue: "0",
    },
    "fiscal.year_start_month": {
        group: "finance",
        defaultValue: "7",
    },
    "low.stock.warning": {
        group: "finance",
        defaultValue: "5",
    },
    "invoice.prefix": {
        group: "documents",
        defaultValue: "INV",
    },
    "quotation.prefix": {
        group: "documents",
        defaultValue: "QUO",
    },
    "job.prefix": {
        group: "documents",
        defaultValue: "JOB",
    },
    "backup.enabled": {
        group: "backup",
        defaultValue: "1",
    },
    "backup.frequency_days": {
        group: "backup",
        defaultValue: "1",
    },
    "backup.retention_count": {
        group: "backup",
        defaultValue: "10",
    },
    "backup.last_success_at": {
        group: "system",
        defaultValue: "",
    },
};


export class SettingsService {

    constructor() {
        this.ensureSchema();
    }


    private ensureSchema(): void {

        const db = getDb();

        const migrate = db.transaction(() => {

            db.exec(`
                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT NOT NULL,
                    value TEXT NOT NULL DEFAULT '',
                    group_name TEXT
                );
            `);

            const columns =
                db.prepare(
                    "PRAGMA table_info(settings)"
                ).all() as Array<{ name: string }>;

            const names =
                new Set(columns.map(column => column.name));

            if (!names.has("group_name")) {
                db.exec(
                    "ALTER TABLE settings ADD COLUMN group_name TEXT"
                );
            }

            const find = db.prepare(
                "SELECT 1 AS found FROM settings WHERE key = ? LIMIT 1"
            );

            const insert = db.prepare(`
                INSERT INTO settings
                (key, value, group_name)
                VALUES (?, ?, ?)
            `);

            const updateGroup = db.prepare(`
                UPDATE settings
                SET group_name = COALESCE(NULLIF(group_name, ''), ?)
                WHERE key = ?
            `);

            for (const [key, definition] of Object.entries(DEFINITIONS)) {

                if (!(find.get(key) as any)?.found) {
                    insert.run(
                        key,
                        definition.defaultValue,
                        definition.group
                    );
                }
                else {
                    updateGroup.run(definition.group, key);
                }
            }

            db.exec(`
                CREATE INDEX IF NOT EXISTS
                    idx_settings_key
                ON settings(key);

                CREATE INDEX IF NOT EXISTS
                    idx_settings_group
                ON settings(group_name);
            `);
        });

        migrate();
    }


    private text(
        value: unknown,
        maximum = 500
    ): string {
        return String(value ?? "")
            .trim()
            .slice(0, maximum);
    }


    private number(
        value: unknown,
        minimum: number,
        maximum: number,
        integer = false
    ): string {

        const parsed = Number(value);

        if (
            !Number.isFinite(parsed)
            ||
            parsed < minimum
            ||
            parsed > maximum
        ) {
            throw new Error(
                `Value must be between ${minimum} and ${maximum}.`
            );
        }

        return String(
            integer
                ? Math.round(parsed)
                : Math.round(parsed * 100) / 100
        );
    }


    private normalize(
        key: string,
        value: unknown
    ): string {

        switch (key) {
            case "company.name": {
                const name = this.text(value, 160);

                if (!name) {
                    throw new Error("Company name is required.");
                }

                return name;
            }

            case "company.email": {
                const email = this.text(value, 180).toLowerCase();

                if (
                    email
                    &&
                    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
                ) {
                    throw new Error("Enter a valid company email address.");
                }

                return email;
            }

            case "company.address":
                return this.text(value, 800);

            case "company.phone":
            case "company.website":
            case "company.tin":
            case "company.vat_no":
                return this.text(value, 180);

            case "currency.code": {
                const code = this.text(value, 3).toUpperCase();

                if (!/^[A-Z]{3}$/.test(code)) {
                    throw new Error("Currency code must contain three letters.");
                }

                return code;
            }

            case "currency.symbol": {
                const symbol = this.text(value, 5);

                if (!symbol) {
                    throw new Error("Currency symbol is required.");
                }

                return symbol;
            }

            case "currency.decimals":
                return this.number(value, 0, 4, true);

            case "locale.language": {
                const language = this.text(value, 10);

                if (!["bn-BD", "en-US"].includes(language)) {
                    throw new Error("Unsupported application language.");
                }

                return language;
            }

            case "locale.timezone": {
                const timezone = this.text(value, 60);

                if (
                    ![
                        "Asia/Dhaka",
                        "Asia/Kolkata",
                        "Asia/Dubai",
                        "Europe/London",
                        "America/New_York",
                    ].includes(timezone)
                ) {
                    throw new Error("Unsupported timezone.");
                }

                return timezone;
            }

            case "locale.date_format": {
                const format = this.text(value, 20);

                if (
                    ![
                        "DD-MMM-YYYY",
                        "DD-MM-YYYY",
                        "YYYY-MM-DD",
                        "MM-DD-YYYY",
                    ].includes(format)
                ) {
                    throw new Error("Unsupported date format.");
                }

                return format;
            }

            case "default.vat_percent":
            case "default.service_charge":
                return this.number(value, 0, 100);

            case "fiscal.year_start_month":
                return this.number(value, 1, 12, true);

            case "low.stock.warning":
                return this.number(value, 0, 1_000_000, true);

            case "invoice.prefix":
            case "quotation.prefix":
            case "job.prefix": {
                const prefix = this.text(value, 12).toUpperCase();

                if (!/^[A-Z0-9-]{1,12}$/.test(prefix)) {
                    throw new Error(
                        "Document prefixes may contain letters, numbers and hyphens only."
                    );
                }

                return prefix;
            }

            case "backup.enabled":
                return value === true
                    || String(value) === "1"
                    || String(value).toLowerCase() === "true"
                    ? "1"
                    : "0";

            case "backup.frequency_days":
                return this.number(value, 1, 30, true);

            case "backup.retention_count":
                return this.number(value, 1, 50, true);

            default:
                throw new Error(`Unsupported setting: ${key}`);
        }
    }


    private readSettings(): Record<string, string> {

        const rows =
            getDb()
                .prepare(`
                    SELECT key, value
                    FROM settings
                    ORDER BY key
                `)
                .all() as Array<{
                    key: string;
                    value: string | null;
                }>;

        const result: Record<string, string> = {};

        for (const row of rows) {
            result[row.key] = String(row.value ?? "");
        }

        return result;
    }


    private backupDirectory(): string {

        const directory =
            path.join(app.getPath("userData"), "backups");

        fs.mkdirSync(directory, { recursive: true });

        return directory;
    }


    private databasePath(): string {
        return getDatabasePath();
    }


    private backupFiles() {

        const directory = this.backupDirectory();

        return fs.readdirSync(
            directory,
            { withFileTypes: true }
        )
            .filter(entry =>
                entry.isFile()
                &&
                /^spectra-settings-backup-.*\.db$/i.test(entry.name)
            )
            .map(entry => {
                const fullPath = path.join(directory, entry.name);
                const stat = fs.statSync(fullPath);

                return {
                    name: entry.name,
                    path: fullPath,
                    size_bytes: stat.size,
                    created_at: stat.mtime.toISOString(),
                    modified: stat.mtimeMs,
                };
            })
            .sort((a, b) => b.modified - a.modified);
    }


    backupStatus() {

        const databasePath = this.databasePath();
        const files = this.backupFiles();

        return {
            directory: this.backupDirectory(),
            database_path: databasePath,
            database_size_bytes:
                fs.existsSync(databasePath)
                    ? fs.statSync(databasePath).size
                    : 0,
            backup_count: files.length,
            last_backup: files[0] ?? null,
        };
    }


    getAll() {

        return {
            success: true,
            settings: this.readSettings(),
            backup: this.backupStatus(),
            system: {
                application_version: app.getVersion(),
                electron_version: process.versions.electron,
                chrome_version: process.versions.chrome,
                node_version: process.versions.node,
                platform: `${process.platform} ${process.arch}`,
                user_data_path: app.getPath("userData"),
                database_path: this.databasePath(),
            },
        };
    }


    updateGroup(
        group: SettingsGroup,
        values: Record<string, unknown>,
        userId: number
    ) {

        if (
            ![
                "company",
                "regional",
                "finance",
                "documents",
                "backup",
            ].includes(group)
        ) {
            throw new Error("Unsupported settings group.");
        }

        const normalized: Record<string, string> = {};

        for (const [key, value] of Object.entries(values ?? {})) {
            const definition = DEFINITIONS[key];

            if (!definition || definition.group !== group) {
                continue;
            }

            normalized[key] = this.normalize(key, value);
        }

        if (!Object.keys(normalized).length) {
            throw new Error("No supported settings were supplied.");
        }

        const db = getDb();

        const update = db.prepare(`
            UPDATE settings
            SET value = ?, group_name = ?
            WHERE key = ?
        `);

        const insert = db.prepare(`
            INSERT INTO settings
            (key, value, group_name)
            VALUES (?, ?, ?)
        `);

        const save = db.transaction(() => {
            for (const [key, value] of Object.entries(normalized)) {
                const result = update.run(value, group, key);

                if (result.changes === 0) {
                    insert.run(key, value, group);
                }
            }
        });

        save();

        if (
            group === "company"
            && normalized["company.name"]
        ) {
            updateActiveCompanyName(
                normalized["company.name"]
            );
        }

        logAudit(
            userId,
            "SETTINGS_UPDATED",
            "SETTINGS",
            `Updated settings group: ${group}`
        );

        return this.getAll();
    }


    async createBackup(
        userId: number | null,
        reason = "Manual settings backup"
    ) {

        const stamp =
            new Date()
                .toISOString()
                .replace(/[-:]/g, "")
                .replace(/\.\d{3}Z$/, "Z");

        const destination =
            path.join(
                this.backupDirectory(),
                `spectra-settings-backup-${stamp}.db`
            );

        await getDb().backup(destination);

        const settings = this.readSettings();
        const retention = Math.max(
            1,
            Math.min(
                50,
                Number(settings["backup.retention_count"] || 10)
            )
        );

        const files = this.backupFiles();

        for (const oldFile of files.slice(retention)) {
            fs.unlinkSync(oldFile.path);
        }

        const completedAt = new Date().toISOString();
        const update = getDb().prepare(`
            UPDATE settings
            SET value = ?, group_name = 'system'
            WHERE key = 'backup.last_success_at'
        `).run(completedAt);

        if (update.changes === 0) {
            getDb().prepare(`
                INSERT INTO settings
                (key, value, group_name)
                VALUES ('backup.last_success_at', ?, 'system')
            `).run(completedAt);
        }

        logAudit(
            userId,
            "DATABASE_BACKUP_CREATED",
            "SETTINGS",
            `${reason}: ${path.basename(destination)}`
        );

        return {
            success: true,
            backup: this.backupStatus(),
            created_file: {
                name: path.basename(destination),
                path: destination,
                size_bytes: fs.statSync(destination).size,
                created_at: completedAt,
            },
        };
    }



    listBackups() {

        return this.backupFiles();
    }


    async restoreBackup(
        backupPath: string,
        userId: number | null
    ) {

        if (!backupPath) {
            throw new Error(
                "Backup file is required."
            );
        }


        if (!fs.existsSync(backupPath)) {
            throw new Error(
                "Backup file not found."
            );
        }


        const restoreDirectory =
            path.join(
                this.backupDirectory(),
                "restore-points"
            );


        fs.mkdirSync(
            restoreDirectory,
            { recursive: true }
        );


        const stamp =
            new Date()
                .toISOString()
                .replace(/[-:]/g,"")
                .replace(/\.\d{3}Z$/,"Z");


        const safetyBackup =
            path.join(
                restoreDirectory,
                `before-restore-${stamp}.db`
            );


        await getDb().backup(
            safetyBackup
        );


        await fs.promises.copyFile(
            backupPath,
            this.databasePath()
        );


        logAudit(
            userId,
            "DATABASE_RESTORED",
            "SETTINGS",
            path.basename(backupPath)
        );


        return {
            success: true,
            restored_file:
                path.basename(backupPath),
            safety_backup:
                safetyBackup,
            restart_required: true,
        };
    }

    async runStartupBackupIfDue(): Promise<void> {

        const settings = this.readSettings();

        if (settings["backup.enabled"] !== "1") {
            return;
        }

        const frequencyDays = Math.max(
            1,
            Number(settings["backup.frequency_days"] || 1)
        );

        const latest = this.backupFiles()[0];

        if (
            latest
            &&
            Date.now() - latest.modified
                < frequencyDays * 86_400_000
        ) {
            return;
        }

        await this.createBackup(
            null,
            "Automatic startup backup"
        );
    }
}
