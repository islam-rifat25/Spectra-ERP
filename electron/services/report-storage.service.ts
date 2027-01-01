import { app } from "electron";
import fs from "node:fs";
import path from "node:path";


export class ReportStorageService {

    private static get ROOT(): string {
        return path.join(app.getPath("userData"), "reports");
    }


    static root(): string {

        if(
            !fs.existsSync(
                this.ROOT
            )
        ){

            fs.mkdirSync(
                this.ROOT,
                {
                    recursive:true
                }
            );

        }


        return this.ROOT;

    }


    static ensureDirectory(
        dir:string
    ): void {

        if(
            !fs.existsSync(dir)
        ){

            fs.mkdirSync(
                dir,
                {
                    recursive:true
                }
            );

        }

    }


    private static safeModuleFolder(
        moduleName: string
    ): string {

        const cleaned =
            String(moduleName ?? "Report")
                .replace(/[<>:"/\\|?*\x00-\x1F]+/g, " ")
                .replace(/\s+/g, " ")
                .trim()
                .replace(/^\.+|\.+$/g, "");

        return cleaned || "Report";
    }


    static getReportPath(
        module:string,
        format:
            | "JPEG"
            | "PDF"
            | "XLS"
    ): string {


        const folder =
            path.join(
                this.root(),
                "Report",
                this.safeModuleFolder(module),
                format
            );


        this.ensureDirectory(
            folder
        );


        return folder;

    }


}

export default ReportStorageService;
