import { ReportStorageService } from "./report-storage.service";
import { DocumentStorageService } from "./document-storage.service";
import CustomerGreetingService from "./customer-greeting.service";
import {
    app,
    BrowserWindow,
} from "electron";

import * as fs from "fs";
import * as path from "path";

import {
    getDb,
} from "../db/database";


interface SaveInvoiceJpegInput {
    invoice_id: number;
    data_url: string;
}


interface InvoiceCommunicationRow {
    id: number;
    invoice_number: string;
    invoice_date: string | null;
    customer_id: number | null;
    created_by: number | null;
    customer_name: string | null;
    customer_mobile: string | null;
}


export class InvoiceCommunicationService {


    private static ensureEventSchema():
        void {

        const db =
            getDb();


        db.exec(`
            CREATE TABLE IF NOT EXISTS business_events
            (
                id INTEGER PRIMARY KEY AUTOINCREMENT,

                event_key TEXT NOT NULL UNIQUE,

                event_type TEXT NOT NULL,

                module TEXT NOT NULL,

                entity_type TEXT NOT NULL,

                entity_id INTEGER NOT NULL,

                customer_id INTEGER,

                payload_json TEXT NOT NULL,

                status TEXT NOT NULL
                    DEFAULT 'Pending'
                    CHECK (
                        status IN (
                            'Pending',
                            'Processing',
                            'Processed',
                            'Failed'
                        )
                    ),

                created_by INTEGER,

                created_at TEXT NOT NULL
                    DEFAULT CURRENT_TIMESTAMP,

                processed_at TEXT
            )
        `);


        db.exec(`
            CREATE INDEX IF NOT EXISTS
                idx_business_events_status

            ON business_events(
                status,
                created_at
            )
        `);
    }


    private static getDateFolder(
        invoiceDate:
            string | null
    ):
        string {

        const value =
            String(
                invoiceDate ?? ""
            ).trim();


        if (
            /^\d{4}-\d{2}-\d{2}$/.test(
                value
            )
        ) {
            return value;
        }


        return new Date()
            .toISOString()
            .slice(
                0,
                10
            );
    }


    private static writeImage(
        filePath:
            string,

        buffer:
            Buffer
    ):
        void {

        const tempPath =
            `${filePath}.tmp`;


        fs.writeFileSync(
            tempPath,
            buffer
        );


        if (
            fs.existsSync(
                filePath
            )
        ) {
            fs.unlinkSync(
                filePath
            );
        }


        fs.renameSync(
            tempPath,
            filePath
        );
    }



    /* SPECTRA INVOICE PDF ARCHIVE V1 */
    private static async writeArchivePdf(
        pdfPath: string,
        dataUrl: string
    ): Promise<void> {
        const win = new BrowserWindow({
            show: false,
            webPreferences: {
                contextIsolation: true,
                nodeIntegration: false,
                sandbox: true,
                webSecurity: true,
                allowRunningInsecureContent: false,
            },
        });

        try {
            const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
@page { size: A4; margin: 0; }
html, body {
    width: 210mm;
    height: 297mm;
    margin: 0;
    padding: 0;
}
body {
    display: flex;
    align-items: center;
    justify-content: center;
    background: #ffffff;
}
img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
}
</style>
</head>
<body><img src="${dataUrl}"></body>
</html>`;

            await win.loadURL(
                "data:text/html;charset=utf-8,"
                + encodeURIComponent(html)
            );

            const pdfBuffer =
                await win.webContents.printToPDF({
                    printBackground: true,
                    pageSize: "A4",
                });

            fs.writeFileSync(
                pdfPath,
                pdfBuffer
            );
        }
        finally {
            if (!win.isDestroyed()) {
                win.destroy();
            }
        }
    }

    static async saveJpegAndQueue(
        input:
            SaveInvoiceJpegInput
    ) {

        this.ensureEventSchema();


        const invoiceId =
            Number(
                input?.invoice_id
            );


        if (
            !Number.isInteger(
                invoiceId
            )
            ||
            invoiceId <= 0
        ) {
            throw new Error(
                "Invalid Invoice ID."
            );
        }


        const dataUrl =
            String(
                input?.data_url ?? ""
            );


        const prefix =
            "data:image/jpeg;base64,";


        if (
            !dataUrl.startsWith(
                prefix
            )
        ) {
            throw new Error(
                "Invalid Invoice JPEG data."
            );
        }


        const db =
            getDb();


        const invoice =
            db.prepare(`
                SELECT
                    i.id,
                    i.invoice_number,
                    i.invoice_date,
                    i.customer_id,
                    i.created_by,

                    c.name AS customer_name,
                    c.mobile AS customer_mobile

                FROM invoices i

                LEFT JOIN customers c
                    ON c.id = i.customer_id

                WHERE i.id = ?

                LIMIT 1
            `).get(
                invoiceId
            ) as
                InvoiceCommunicationRow
                |
                undefined;


        if (!invoice) {
            throw new Error(
                "Invoice was not found."
            );
        }


        const imageBuffer =
            Buffer.from(
                dataUrl.slice(
                    prefix.length
                ),
                "base64"
            );


        if (
            imageBuffer.length < 500
        ) {
            throw new Error(
                "Generated Invoice JPG is empty."
            );
        }


        const safeNumber =
            String(
                invoice.invoice_number
            ).replace(
                /[^A-Za-z0-9._-]/g,
                "_"
            );


        const dateFolder =
            this.getDateFolder(
                invoice.invoice_date
            );


        const fileName =
            `${safeNumber}.jpg`;


        // ====================================================
        // MANAGED COPY
        // ====================================================

        const managedFolder =
            path.join(
                DocumentStorageService.getRoot(),
                "Invoice",
                dateFolder,
                "JPEG"
            );


        fs.mkdirSync(
            managedFolder,
            {
                recursive: true,
            }
        );


        const managedPath =
            path.join(
                managedFolder,
                fileName
            );


        this.writeImage(
            managedPath,
            imageBuffer
        );


        // ====================================================
        // DATE-WISE EXTERNAL ARCHIVE
        // G:\spectra-erp\Invoice\YYYY-MM-DD\INV-xxxxx.jpg
        // ====================================================

        const archiveFolder = DocumentStorageService.getInvoicePath("JPEG");


        fs.mkdirSync(
            archiveFolder,
            {
                recursive: true,
            }
        );


        const archivePath =
            path.join(
                archiveFolder,
                fileName
            );


        this.writeImage(
            archivePath,
            imageBuffer
        );

        const pdfFolder =
            path.join(
                ReportStorageService.root(),
                "Invoice",
                dateFolder,
                "PDF"
            );

        fs.mkdirSync(
            pdfFolder,
            {
                recursive: true,
            }
        );

        const pdfArchivePath =
            path.join(
                pdfFolder,
                `${safeNumber}.pdf`
            );

        try {
            await this.writeArchivePdf(
                pdfArchivePath,
                input.data_url
            );
        }
        catch (pdfError) {
            console.error(
                "INVOICE PDF ARCHIVE FAILED",
                pdfError
            );
        }


        const mobile =
            String(
                invoice.customer_mobile ?? ""
            ).trim();


        
        

        /*
         * INVOICE_OPEN_FILE_SKIP_QUEUE_V6
         *
         * Open File regeneration must save the document only.
         * It must NOT create another WhatsApp/message queue item.
         */
        if (
            Boolean(
                (input as any)
                    ?.skip_queue
            )
        ) {

            return {
                invoice_id:
                    invoice.id,

                invoice_number:
                    invoice.invoice_number,

                attachment_path:
                    managedPath,

                archive_path:
                    archivePath,

                pdf_path:
                    pdfArchivePath,

                customer_mobile:
                    mobile,

                queue_status:
                    "skipped",
            };
        }


/*
         * SPECTRA BENGALI INVOICE GREETING V2
         */
        const invoiceGreetingCustomer =
            db.prepare(
                "SELECT name FROM customers WHERE id = ? LIMIT 1"
            ).get(
                invoice.customer_id
            ) as
                {
                    name:
                        string | null;
                }
                |
                undefined;


        const invoiceGreetingMessage =
            CustomerGreetingService
                .invoiceCreated(
                    invoiceGreetingCustomer
                        ?.name,

                    invoice.invoice_number
                );


const payload =
            JSON.stringify(
                {
                    invoice_id:
                        invoice.id,

                    invoice_number:
                        invoice.invoice_number,

                    invoice_date:
                        invoice.invoice_date,

                    customer_id:
                        invoice.customer_id,

                    customer_name:
                        invoice.customer_name,

                    customer_mobile:
                        mobile || null,


                    message_language:
                        "bn",

                    greeting_message:
                        invoiceGreetingMessage,

                    message_text:
                        invoiceGreetingMessage,

                    channel:
                        "WhatsApp",

                    attachment_type:
                        "image/jpeg",

                    attachment_path:
                        managedPath,

                    archive_path:
                        archivePath,

                    archive_date_folder:
                        dateFolder,

                    auto_send:
                        true,

                    communication_status:
                        "Pending",
                }
            );


        const eventKey =
            `INVOICE_CREATED:invoice:${invoice.id}`;


        const existing =
            db.prepare(`
                SELECT
                    id,
                    status

                FROM business_events

                WHERE event_key = ?

                LIMIT 1
            `).get(
                eventKey
            ) as
                {
                    id: number;
                    status: string;
                }
                |
                undefined;


        let eventId:
            number;

        let eventCreated =
            false;


        if (existing) {

            eventId =
                Number(
                    existing.id
                );


            if (
                existing.status !==
                "Processed"
            ) {

                db.prepare(`
                    UPDATE business_events

                    SET
                        customer_id = ?,
                        payload_json = ?,
                        status = 'Pending',
                        processed_at = NULL

                    WHERE id = ?
                `).run(
                    invoice.customer_id,
                    payload,
                    eventId
                );
            }

        }
        else {

            const result =
                db.prepare(`
                    INSERT INTO business_events
                    (
                        event_key,
                        event_type,
                        module,
                        entity_type,
                        entity_id,
                        customer_id,
                        payload_json,
                        status,
                        created_by,
                        created_at
                    )

                    VALUES
                    (
                        ?,
                        'INVOICE_CREATED',
                        'Invoices',
                        'invoice',
                        ?,
                        ?,
                        ?,
                        'Pending',
                        ?,
                        datetime('now')
                    )
                `).run(
                    eventKey,
                    invoice.id,
                    invoice.customer_id,
                    payload,
                    invoice.created_by
                );


            eventId =
                Number(
                    result.lastInsertRowid
                );


            eventCreated =
                true;
        }


        return {
            success:
                true,

            invoice_id:
                invoice.id,

            invoice_number:
                invoice.invoice_number,

            invoice_date:
                invoice.invoice_date,

            customer_mobile:
                mobile || null,

            attachment_path:
                managedPath,

            archive_path:
                archivePath,

            archive_date_folder:
                dateFolder,

            event_id:
                eventId,

            event_created:
                eventCreated,

            queue_status:
                existing?.status === "Processed"
                    ? "Processed"
                    : "Pending",
        };
    }
}
