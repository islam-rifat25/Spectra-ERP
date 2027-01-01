import Database from "better-sqlite3";
import {
    app,
} from "electron";
import fs from "fs";
import path from "path";
import {
    assertManagedCompanyDatabasePath,
} from "../db/company-registry";


const CHECK_INTERVAL_MS =
    30 * 60 * 1000;

const DEFAULT_FRIDAY_HOUR =
    23;

const DEFAULT_RETENTION_SETS =
    8;


let weeklyTimer:
    ReturnType<typeof setInterval>
    |
    null =
        null;


interface BackupCompany {
    id:
        string;

    name:
        string;

    slug:
        string;

    database_path:
        string;
}


function pad2(
    value:
        number
):
    string {

    return String(
        value
    ).padStart(
        2,
        "0"
    );
}


function localDateId(
    date:
        Date
):
    string {

    return [
        date.getFullYear(),
        pad2(
            date.getMonth()
            +
            1
        ),
        pad2(
            date.getDate()
        ),
    ].join(
        "-"
    );
}


function mostRecentFridayDue(
    now:
        Date
):
    Date {

    const configuredHour =
        Number(
            process.env.SPECTRA_WEEKLY_BACKUP_HOUR
            ??
            DEFAULT_FRIDAY_HOUR
        );

    const hour =
        Number.isInteger(
            configuredHour
        )
        &&
        configuredHour >= 0
        &&
        configuredHour <= 23
            ?
                configuredHour
            :
                DEFAULT_FRIDAY_HOUR;

    const due =
        new Date(
            now
        );

    due.setHours(
        hour,
        0,
        0,
        0
    );

    const day =
        due.getDay();

    let daysBack =
        (
            day
            -
            5
            +
            7
        )
        %
        7;

    if (
        daysBack === 0
        &&
        now.getTime()
            <
        due.getTime()
    ) {

        daysBack =
            7;
    }

    due.setDate(
        due.getDate()
        -
        daysBack
    );

    return due;
}


function weeklyRoot():
    string {

    const root =
        path.join(
            app.getPath(
                "userData"
            ),
            "backups",
            "weekly"
        );

    fs.mkdirSync(
        root,
        {
            recursive:
                true,
        }
    );

    return root;
}


function registryPath():
    string {

    return path.join(
        app.getPath(
            "userData"
        ),
        "companies",
        "company-registry.db"
    );
}


function legacyDatabasePath():
    string {

    return path.join(
        app.getPath(
            "userData"
        ),
        "database",
        "spectra.db"
    );
}


function safeName(
    value:
        string
):
    string {

    const normalized =
        String(
            value
            ??
            ""
        )
            .trim()
            .replace(
                /[^a-zA-Z0-9._-]+/g,
                "-"
            )
            .replace(
                /^-+|-+$/g,
                ""
            )
            .slice(
                0,
                80
            );

    return (
        normalized
        ||
        "company"
    );
}


function readCompaniesReadOnly():
    BackupCompany[] {

    const registry =
        registryPath();

    if (
        !fs.existsSync(
            registry
        )
    ) {

        const legacy =
            legacyDatabasePath();

        return (
            fs.existsSync(
                legacy
            )
                ?
                    [
                        {
                            id:
                                "legacy",

                            name:
                                "Legacy Company",

                            slug:
                                "legacy",

                            database_path:
                                legacy,
                        },
                    ]
                :
                    []
        );
    }

    const db =
        new Database(
            registry,
            {
                readonly:
                    true,

                fileMustExist:
                    true,
            }
        );

    try {

        const hasCompanies =
            db.prepare(`
                SELECT 1 AS found
                FROM sqlite_master
                WHERE type = 'table'
                  AND name = 'companies'
                LIMIT 1
            `).get() as
                {
                    found?:
                        number;
                }
                |
                undefined;

        if (
            !hasCompanies?.found
        ) {

            const legacy =
                legacyDatabasePath();

            return (
                fs.existsSync(
                    legacy
                )
                    ?
                        [
                            {
                                id:
                                    "legacy",

                                name:
                                    "Legacy Company",

                                slug:
                                    "legacy",

                                database_path:
                                    legacy,
                            },
                        ]
                    :
                        []
            );
        }

        return db.prepare(`
            SELECT
                id,
                name,
                slug,
                database_path
            FROM companies
            ORDER BY created_at, id
        `).all() as
            BackupCompany[];
    }
    finally {

        db.close();
    }
}


async function backupDatabase(
    source:
        string,
    destination:
        string
):
    Promise<void> {

    if (
        !fs.existsSync(
            source
        )
    ) {

        throw new Error(
            `SQLite source is missing: ${source}`
        );
    }

    fs.mkdirSync(
        path.dirname(
            destination
        ),
        {
            recursive:
                true,
        }
    );

    const db =
        new Database(
            source,
            {
                readonly:
                    true,

                fileMustExist:
                    true,
            }
        );

    try {

        await db.backup(
            destination
        );
    }
    finally {

        db.close();
    }
}


function pruneOldSets():
    void {

    const root =
        weeklyRoot();

    const configuredRetention =
        Number(
            process.env.SPECTRA_WEEKLY_BACKUP_RETENTION
            ??
            DEFAULT_RETENTION_SETS
        );

    const retention =
        Number.isInteger(
            configuredRetention
        )
        &&
        configuredRetention >= 2
        &&
        configuredRetention <= 52
            ?
                configuredRetention
            :
                DEFAULT_RETENTION_SETS;

    const sets =
        fs.readdirSync(
            root,
            {
                withFileTypes:
                    true,
            }
        )
            .filter(
                (
                    entry
                ) =>
                    entry.isDirectory()
                    &&
                    /^\d{4}-\d{2}-\d{2}$/.test(
                        entry.name
                    )
            )
            .map(
                (
                    entry
                ) =>
                    entry.name
            )
            .sort()
            .reverse();

    for (
        const oldSet
        of
        sets.slice(
            retention
        )
    ) {

        fs.rmSync(
            path.join(
                root,
                oldSet
            ),
            {
                recursive:
                    true,

                force:
                    true,
            }
        );
    }
}


export class WeeklyBackupService {

    private static running =
        false;


    static async runIfDue():
        Promise<{
            created:
                boolean;

            due_id:
                string;

            path:
                string | null;
        }> {

        const due =
            mostRecentFridayDue(
                new Date()
            );

        const dueId =
            localDateId(
                due
            );

        const root =
            weeklyRoot();

        const finalDirectory =
            path.join(
                root,
                dueId
            );

        const finalManifest =
            path.join(
                finalDirectory,
                "manifest.json"
            );

        if (
            fs.existsSync(
                finalManifest
            )
        ) {

            return {
                created:
                    false,

                due_id:
                    dueId,

                path:
                    finalDirectory,
            };
        }

        if (
            this.running
        ) {

            return {
                created:
                    false,

                due_id:
                    dueId,

                path:
                    null,
            };
        }

        this.running =
            true;

        const temporaryDirectory =
            path.join(
                root,
                (
                    ".partial-"
                    +
                    dueId
                    +
                    "-"
                    +
                    process.pid
                    +
                    "-"
                    +
                    Date.now()
                )
            );

        try {

            fs.mkdirSync(
                temporaryDirectory,
                {
                    recursive:
                        true,
                }
            );

            const files:
                Array<{
                    kind:
                        string;

                    source:
                        string;

                    backup:
                        string;
                }> =
                    [];

            const registrySource =
                registryPath();

            const companies =
                readCompaniesReadOnly();

            if (
                fs.existsSync(
                    registrySource
                )
            ) {

                const registryBackup =
                    path.join(
                        temporaryDirectory,
                        "company-registry.db"
                    );

                await backupDatabase(
                    registrySource,
                    registryBackup
                );

                files.push({
                    kind:
                        "company-registry",

                    source:
                        registrySource,

                    backup:
                        "company-registry.db",
                });
            }

            if (
                companies.length === 0
            ) {

                throw new Error(
                    "No company database is available for the weekly backup."
                );
            }

            const companyDirectory =
                path.join(
                    temporaryDirectory,
                    "companies"
                );

            fs.mkdirSync(
                companyDirectory,
                {
                    recursive:
                        true,
                }
            );

            for (
                const company
                of
                companies
            ) {

                const source =
                    assertManagedCompanyDatabasePath(
                        company.database_path
                    );

                if (
                    !fs.existsSync(
                        source
                    )
                ) {

                    throw new Error(
                        (
                            "Company database is missing: "
                            +
                            company.name
                            +
                            " -> "
                            +
                            source
                        )
                    );
                }

                const fileName =
                    (
                        safeName(
                            company.slug
                            ||
                            company.name
                        )
                        +
                        "-"
                        +
                        safeName(
                            company.id
                        ).slice(
                            0,
                            12
                        )
                        +
                        ".db"
                    );

                const destination =
                    path.join(
                        companyDirectory,
                        fileName
                    );

                await backupDatabase(
                    source,
                    destination
                );

                files.push({
                    kind:
                        "company",

                    source,

                    backup:
                        path.join(
                            "companies",
                            fileName
                        ),
                });
            }

            const manifest =
                {
                    version:
                        3,

                    type:
                        "Spectra ERP Weekly Full Backup",

                    friday_due_local:
                        due.toString(),

                    due_id:
                        dueId,

                    created_at:
                        new Date()
                            .toISOString(),

                    company_count:
                        companies.length,

                    files,
                };

            fs.writeFileSync(
                path.join(
                    temporaryDirectory,
                    "manifest.json"
                ),
                JSON.stringify(
                    manifest,
                    null,
                    2
                ),
                "utf8"
            );

            if (
                fs.existsSync(
                    finalDirectory
                )
            ) {

                fs.rmSync(
                    finalDirectory,
                    {
                        recursive:
                            true,

                        force:
                            true,
                    }
                );
            }

            fs.renameSync(
                temporaryDirectory,
                finalDirectory
            );

            pruneOldSets();

            console.log(
                (
                    "WEEKLY FULL BACKUP CREATED: "
                    +
                    finalDirectory
                )
            );

            return {
                created:
                    true,

                due_id:
                    dueId,

                path:
                    finalDirectory,
            };
        }
        catch (
            error
        ) {

            try {

                fs.rmSync(
                    temporaryDirectory,
                    {
                        recursive:
                            true,

                        force:
                            true,
                    }
                );
            }
            catch {

                // Best effort cleanup only.
            }

            console.error(
                "WEEKLY FULL BACKUP FAILED",
                error
            );

            throw error;
        }
        finally {

            this.running =
                false;
        }
    }


    static start():
        void {

        if (
            weeklyTimer
        ) {

            return;
        }

        void this.runIfDue()
            .catch(
                (
                    error
                ) => {

                    console.error(
                        "WEEKLY BACKUP STARTUP CHECK FAILED",
                        error
                    );
                }
            );

        weeklyTimer =
            setInterval(
                () => {

                    void this.runIfDue()
                        .catch(
                            (
                                error
                            ) => {

                                console.error(
                                    "WEEKLY BACKUP SCHEDULE CHECK FAILED",
                                    error
                                );
                            }
                        );
                },
                CHECK_INTERVAL_MS
            );
    }


    static stop():
        void {

        if (
            weeklyTimer
        ) {

            clearInterval(
                weeklyTimer
            );

            weeklyTimer =
                null;
        }
    }
}


export function startWeeklyBackupScheduler():
    void {

    WeeklyBackupService.start();
}


export function stopWeeklyBackupScheduler():
    void {

    WeeklyBackupService.stop();
}


export default WeeklyBackupService;
