import { app } from "electron";
import fs from "node:fs";
import path from "node:path";


export class DocumentStorageService {

    private static get ROOT(): string {
        return path.join(app.getPath("userData"), "documents");
    }


    static getRoot(): string {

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


    static getDateFolder(): string {

        const now =
            new Date();


        const year =
            now.getFullYear()
                .toString();


        const month =
            String(
                now.getMonth()+1
            )
            .padStart(
                2,
                "0"
            );


        const day =
            String(
                now.getDate()
            )
            .padStart(
                2,
                "0"
            );


        return path.join(
            year,
            month,
            day
        );

    }



    static getDocumentPath(
        module:string,
        format:
            "JPEG" |
            "PDF" |
            "XLS"
    ):string {


        const folder =
            path.join(
                this.ROOT,
                module,
                this.getDateFolder(),
                format
            );


        this.ensureDirectory(
            folder
        );


        return folder;

    }



    static getInvoicePath(
        format:
            "JPEG" |
            "PDF" |
            "XLS"
    ){

        return this.getDocumentPath(
            "Invoice",
            format
        );

    }



    static getReceiptPath(
        format:
            "JPEG" |
            "PDF" |
            "XLS"
    ){

        return this.getDocumentPath(
            "Money Receipt",
            format
        );

    }



    static getJournalPath(
        format:
            "JPEG" |
            "PDF" |
            "XLS"
    ){

        return this.getDocumentPath(
            "Journal",
            format
        );

    }



    static getReportPath(
        format:
            "JPEG" |
            "PDF" |
            "XLS"
    ){

        return this.getDocumentPath(
            "Reports",
            format
        );

    }

}
