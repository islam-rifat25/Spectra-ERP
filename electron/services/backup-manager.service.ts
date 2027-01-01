import fs from "fs";
import path from "path";
import { app } from "electron";
import Database from "better-sqlite3";

import {
    closeDatabase,
    getDatabasePath,
    getDb,
    initDatabase,
} from "../db/database";

import {
    closeCompanyRegistry,
    getRegistry,
    registryPath,
} from "../db/company-registry";


export class BackupManagerService {


    private static backupRoot(): string {

        const directory =
            path.join(app.getPath("userData"), "backups");


        fs.mkdirSync(
            directory,
            {
                recursive: true
            }
        );


        return directory;
    }



    private static todayFolder(): string {

        const date =
            new Date()
                .toISOString()
                .slice(0,10);


        const folder =
            path.join(
                this.backupRoot(),
                date
            );


        fs.mkdirSync(
            folder,
            {
                recursive:true
            }
        );


        return folder;
    }



    private static timeName(): string {

        const now =
            new Date();


        const hh =
            String(now.getHours())
                .padStart(2,"0");

        const mm =
            String(now.getMinutes())
                .padStart(2,"0");

        const ss =
            String(now.getSeconds())
                .padStart(2,"0");


        return `spectra${hh}-${mm}-${ss}`;
    }



    static async createFullBackup(userId:number|null = null) {


        const folder =
            this.todayFolder();


        const name =
            this.timeName();


        const databaseFile =
            path.join(
                folder,
                `${name}.db`
            );


        const registryFile =
            path.join(
                folder,
                "company-registry.db"
            );


        const database =
            getRegistry();


        await database.backup(
            registryFile
        );


        await getDb().backup(
            databaseFile
        );



        const manifest = {

            created_at:
                new Date()
                    .toISOString(),

            main_database:
                path.basename(databaseFile),

            registry_database:
                path.basename(registryFile),

            version:
                app.getVersion()

        };


        fs.writeFileSync(
            path.join(
                folder,
                "manifest.json"
            ),
            JSON.stringify(
                manifest,
                null,
                2
            ),
            "utf8"
        );



        return {

            success:true,

            folder,

            database:
                databaseFile,

            registry:
                registryFile,

            manifest

        };
    }



    static listBackups() {
        const root = this.backupRoot();
        if (!fs.existsSync(root)) return [];
        const valid = fs.readdirSync(root, { withFileTypes: true })
            .filter(entry => entry.isDirectory())
            .flatMap(entry => {
                const folder = path.join(root, entry.name);
                const manifestPath = path.join(folder, "manifest.json");
                try {
                    if (!fs.existsSync(manifestPath)) return [];
                    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
                    const stamp = Date.parse(String(manifest?.created_at ?? ""));
                    if (!Number.isFinite(stamp)) return [];
                    for (const filename of [manifest?.main_database, manifest?.registry_database]) {
                        if (typeof filename !== "string" || filename !== path.basename(filename) ||
                            !fs.existsSync(path.join(folder, filename))) return [];
                    }
                    return [{ folder, name: entry.name, manifest, stamp }];
                } catch { return []; }
            });
        valid.sort((a,b) => b.stamp - a.stamp);
        // Display the latest *successful* full backup only. Older backup files are retained.
        return valid.slice(0,1).map(({ folder, name, manifest }) => ({ folder, name, manifest }));
    }

    static async restoreFullBackup(
        folderPath:string,
        userId:number|null
    ) {

        if (
            !folderPath
            ||
            !fs.existsSync(folderPath)
        ) {
            throw new Error(
                "Backup folder not found."
            );
        }


        const resolvedFolder =
            path.resolve(
                folderPath
            );

        const manifest =
            JSON.parse(
                fs.readFileSync(
                    path.join(
                        resolvedFolder,
                        "manifest.json"
                    ),
                    "utf8"
                )
            );


        const backupDatabase =
            path.resolve(
                resolvedFolder,
                String(manifest?.main_database ?? "")
            );


        const backupRegistry =
            path.resolve(
                resolvedFolder,
                String(manifest?.registry_database ?? "")
            );


        const insideFolder = (target: string) =>
            target.startsWith(`${resolvedFolder}${path.sep}`);

        if (
            !insideFolder(backupDatabase)
            ||
            !insideFolder(backupRegistry)
            ||
            !fs.existsSync(backupDatabase)
            ||
            !fs.existsSync(backupRegistry)
        ) {
            throw new Error(
                "Backup files missing."
            );
        }


        const restorePoint =
            path.join(
                this.backupRoot(),
                "restore-points"
            );


        fs.mkdirSync(
            restorePoint,
            {
                recursive:true
            }
        );


        const stamp =
            new Date()
                .toISOString()
                .replace(/[-:]/g,"")
                .replace(/\.\d{3}Z$/,"Z");


        const targetDbPath =
            getDatabasePath();

        const targetRegistryPath =
            registryPath();


        await getDb().backup(
            path.join(
                restorePoint,
                `before-restore-${stamp}.db`
            )
        );


        closeDatabase();
        closeCompanyRegistry();


        try {
            for (const target of [targetDbPath, targetRegistryPath]) {
                for (const suffix of ["-wal", "-shm", "-journal"]) {
                    const sidecar = `${target}${suffix}`;
                    if (fs.existsSync(sidecar)) {
                        fs.unlinkSync(sidecar);
                    }
                }
            }

            await fs.promises.copyFile(
                backupDatabase,
                targetDbPath
            );


            await fs.promises.copyFile(
                backupRegistry,
                targetRegistryPath
            );
        }
        finally {
            initDatabase();
        }


        return {
            success:true,
            restored:folderPath,
            restart_required:true
        };
    }

}