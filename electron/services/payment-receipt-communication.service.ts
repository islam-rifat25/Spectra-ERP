import { ReportStorageService } from "./report-storage.service";
import { DocumentStorageService } from "./document-storage.service";
import CustomerGreetingService from "./customer-greeting.service";
import {
    app,
    BrowserWindow,
} from "electron";

import * as fs
    from "fs";

import * as path
    from "path";

import {
    getDb,
} from "../db/database";


export class PaymentReceiptCommunicationService {

    private static db() {

        return getDb();
    }


    static ensureSchema():
        void {

        const db =
            this.db();


        const columns =
            db.prepare(
                "PRAGMA table_info(invoice_payments)"
            ).all() as Array<{
                name:
                    string;
            }>;


        const names =
            new Set(
                columns.map(
                    (
                        row
                    ) =>
                        row.name
                )
            );


        const addColumn =
            (
                name:
                    string,

                sql:
                    string
            ) => {

                if (
                    !names.has(
                        name
                    )
                ) {

                    db.exec(
                        sql
                    );

                    names.add(
                        name
                    );
                }
            };


        addColumn(
            "receipt_number",
            `
                ALTER TABLE invoice_payments
                ADD COLUMN receipt_number TEXT
            `
        );


        addColumn(
            "receipt_path",
            `
                ALTER TABLE invoice_payments
                ADD COLUMN receipt_path TEXT
            `
        );


        addColumn(
            "receipt_archive_path",
            `
                ALTER TABLE invoice_payments
                ADD COLUMN receipt_archive_path TEXT
            `
        );


        addColumn(
            "receipt_generated_at",
            `
                ALTER TABLE invoice_payments
                ADD COLUMN receipt_generated_at TEXT
            `
        );


        db.exec(`
            CREATE UNIQUE INDEX IF NOT EXISTS
                idx_invoice_payments_receipt_number

            ON invoice_payments(
                receipt_number
            )

            WHERE receipt_number
                IS NOT NULL
        `);
    }


    private static receiptNumber(
        paymentId:
            number
    ):
        string {

        return (
            `MR-${String(
                paymentId
            ).padStart(
                5,
                "0"
            )}`
        );
    }


    private static dateFolder(
        value:
            string | null | undefined
    ):
        string {

        const raw =
            String(
                value ||
                ""
            ).trim();


        const match =
            raw.match(
                /^(\d{4}-\d{2}-\d{2})/
            );


        if (match) {

            return match[1];
        }


        const now =
            new Date();


        return [
            now.getFullYear(),

            String(
                now.getMonth() + 1
            ).padStart(
                2,
                "0"
            ),

            String(
                now.getDate()
            ).padStart(
                2,
                "0"
            ),
        ].join(
            "-"
        );
    }



    /* SPECTRA MONEY RECEIPT PDF ARCHIVE V1 */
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
            const html =
                `<!doctype html>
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

    /*
     * SPECTRA_PAYMENTS_MONEY_RECEIPT_RENDER_CLEANUP_V1
     *
     * Remove generated receipt files after a Payment has been
     * successfully deleted from the canonical ledger.
     */
    static deleteGeneratedArtifacts(
        data: {
            receipt_number?:
                string | null;

            receipt_path?:
                string | null;

            receipt_archive_path?:
                string | null;

            payment_date?:
                string | null;
        }
    ):
        void {

        const targets =
            new Set<string>();


        const addTarget =
            (
                value:
                    unknown
            ) => {

                const target =
                    String(
                        value
                        ||
                        ""
                    )
                        .trim();


                if (target) {

                    targets.add(
                        target
                    );
                }
            };


        addTarget(
            data?.receipt_path
        );

        addTarget(
            data?.receipt_archive_path
        );


        const receiptNumber =
            String(
                data?.receipt_number
                ||
                ""
            )
                .trim();


        if (receiptNumber) {

            const dateFolder =
                this.dateFolder(
                    data?.payment_date
                );


            addTarget(
                path.join(
                    ReportStorageService.root(),

                    "Money Receipt",

                    dateFolder,

                    "PDF",

                    `${receiptNumber}.pdf`
                )
            );
        }


        for (
            const target
            of targets
        ) {

            try {

                if (
                    fs.existsSync(
                        target
                    )
                ) {

                    fs.unlinkSync(
                        target
                    );
                }
            }
            catch (
                error
            ) {

                console.error(
                    "MONEY RECEIPT ARTIFACT CLEANUP FAILED",
                    target,
                    error
                );
            }
        }
    }


    /* SPECTRA_AUTO_ADVANCE_RECEIPT_IMAGE_V1 */
    private static async saveAdvanceOnlyReceipt(id:number, dataUrl:string) {
        const db = this.db();
        const advance = db.prepare(`
          SELECT id, payment_date, receipt_number FROM customer_advance_receipts
          WHERE id = ? LIMIT 1
        `).get(id) as any;
        if (!advance || !advance.receipt_number) throw new Error('Advance receipt not found.');
        const match = String(dataUrl || '').match(/^data:image\/(?:jpeg|jpg);base64,(.+)$/s);
        if (!match) throw new Error('Valid Money Receipt JPEG data is required.');
        const img = Buffer.from(match[1], 'base64');
        if (!img.length) throw new Error('Empty money receipt image.');
        const dateFolder = this.dateFolder(String(advance.payment_date));
        const name = String(advance.receipt_number) + '.jpg';
        const managedDir = path.join(DocumentStorageService.getRoot(), 'Money Receipt', dateFolder, 'JPEG');
        const archiveDir = DocumentStorageService.getReceiptPath('JPEG');
        fs.mkdirSync(managedDir,{recursive:true});
        fs.mkdirSync(archiveDir,{recursive:true});
        const managedPath = path.join(managedDir,name);
        const archivePath = path.join(archiveDir,name);
        fs.writeFileSync(managedPath,img);
        fs.writeFileSync(archivePath,img);
        const pdfDir = path.join(ReportStorageService.root(),'Money Receipt',dateFolder,'PDF');
        fs.mkdirSync(pdfDir,{recursive:true});
        try { await this.writeArchivePdf(path.join(pdfDir,String(advance.receipt_number)+'.pdf'),dataUrl); }
        catch (error) { console.error('Advance receipt PDF archive failed',error); }
        db.prepare(`UPDATE customer_advance_receipts SET
          receipt_path=?,receipt_archive_path=?,receipt_generated_at=CURRENT_TIMESTAMP
          WHERE id = ?`).run(managedPath,archivePath,id);
        return {receipt_number:String(advance.receipt_number),
          managed_path:managedPath,archive_path:archivePath};
    }

    static async saveJpegAndQueue(
        data: {
            payment_id:
                number;

            data_url:
                string;
        }
    ) {

        this.ensureSchema();


        const paymentId =
            Number(
                data?.payment_id
            );


        if (Number.isSafeInteger(paymentId) && paymentId < 0) {
            return this.saveAdvanceOnlyReceipt(-paymentId, data.data_url);
        }

        if (
            !Number.isInteger(
                paymentId
            )
            ||
            paymentId <= 0
        ) {

            throw new Error(
                "Valid Payment ID is required."
            );
        }


        const rawDataUrl =
            String(
                data?.data_url ||
                ""
            ).trim();


        const match =
            rawDataUrl.match(
                /^data:image\/(?:jpeg|jpg);base64,(.+)$/s
            );


        if (!match) {

            throw new Error(
                "Valid Money Receipt JPEG data is required."
            );
        }


        const db =
            this.db();


        const payment =
            db.prepare(`
                SELECT
                    p.id,
                    p.invoice_id,
                    p.receipt_number,
                    p.payment_date,
                    p.amount,
                    p.payment_method,
                    p.reference,
                    p.notes,
                    p.created_by,

                    i.invoice_number,
                    i.customer_id,

                    c.name
                        AS customer_name,

                    c.company_name
                        AS customer_company,

                    c.mobile
                        AS customer_mobile

                FROM invoice_payments p

                INNER JOIN invoices i
                    ON i.id =
                        p.invoice_id

                INNER JOIN customers c
                    ON c.id =
                        i.customer_id

                WHERE p.id = ?

                LIMIT 1
            `).get(
                paymentId
            ) as
                Record<string, any>
                |
                undefined;


        if (!payment) {

            throw new Error(
                "Payment record was not found."
            );
        }


        // Never replace an existing official receipt identity.
        // The fallback supports legacy payments without a reserved ID.
        const receiptNumber =
            String(payment.receipt_number || "").trim()
            || this.receiptNumber(paymentId);


        const dateFolder =
            this.dateFolder(
                payment.payment_date
            );


        const fileName =
            `${receiptNumber}.jpg`;


        /*
         * Application-managed copy.
         */
        const managedDirectory =
            path.join(
                DocumentStorageService.getRoot(),
                "Money Receipt",
                dateFolder,
                "JPEG"
            );


        /*
         * Human-readable archive copy,
         * separate from Invoice folder.
         */
        const archiveDirectory = DocumentStorageService.getReceiptPath("JPEG");


        fs.mkdirSync(
            managedDirectory,
            {
                recursive:
                    true,
            }
        );


        fs.mkdirSync(
            archiveDirectory,
            {
                recursive:
                    true,
            }
        );


        const managedPath =
            path.join(
                managedDirectory,
                fileName
            );


        const archivePath =
            path.join(
                archiveDirectory,
                fileName
            );


        const imageBuffer =
            Buffer.from(
                match[1],
                "base64"
            );


        if (
            imageBuffer.length <=
            0
        ) {

            throw new Error(
                "Money Receipt JPEG is empty."
            );
        }


        fs.writeFileSync(
            managedPath,
            imageBuffer
        );


        fs.writeFileSync(
            archivePath,
            imageBuffer
        );

        const pdfDirectory =
            path.join(
                ReportStorageService.root(),
                "Money Receipt",
                dateFolder,
                "PDF"
            );

        fs.mkdirSync(
            pdfDirectory,
            {
                recursive: true,
            }
        );

        const pdfArchivePath =
            path.join(
                pdfDirectory,
                `${receiptNumber}.pdf`
            );

        try {
            await this.writeArchivePdf(
                pdfArchivePath,
                data.data_url
            );
        }
        catch (pdfError) {
            console.error(
                "MONEY RECEIPT PDF ARCHIVE FAILED",
                pdfError
            );
        }


        db.prepare(`
            UPDATE invoice_payments

            SET
                receipt_number = ?,

                receipt_path = ?,

                receipt_archive_path = ?,

                receipt_generated_at =
                    CURRENT_TIMESTAMP

            WHERE id = ?
        `).run(
            receiptNumber,
            managedPath,
            archivePath,
            paymentId
        );


        const customerMobile =
            String(
                payment.customer_mobile ||
                ""
            ).trim();


        
        /*
         * SPECTRA BENGALI PAYMENT GREETING V2
         */
        const paymentGreetingInvoice =
            db.prepare(
                "SELECT due_amount FROM invoices WHERE id = ? LIMIT 1"
            ).get(
                payment.invoice_id
            ) as
                {
                    due_amount:
                        number | null;
                }
                |
                undefined;


        const paymentGreetingMessage =
            CustomerGreetingService
                .paymentReceived(
                    payment.customer_name,

                    payment.invoice_number,

                    receiptNumber,

                    Number(
                        payment.amount ||
                        0
                    ),

                    Number(
                        paymentGreetingInvoice
                            ?.due_amount
                        ||
                        0
                    )
                );


const payloadObject = {

            payment_id:
                paymentId,

            receipt_number:
                receiptNumber,

            invoice_id:
                Number(
                    payment.invoice_id
                ),

            invoice_number:
                payment.invoice_number,

            customer_id:
                Number(
                    payment.customer_id
                ),

            customer_name:
                payment.customer_name,

            customer_company:
                payment.customer_company ||
                null,

            customer_mobile:
                customerMobile ||
                null,

            payment_date:
                payment.payment_date,

            amount:
                Number(
                    payment.amount ||
                    0
                ),

            payment_method:
                payment.payment_method,

            reference:
                payment.reference ||
                null,

            notes:
                payment.notes ||
                null,


            message_language:
                "bn",

            greeting_message:
                paymentGreetingMessage,

            message_text:
                paymentGreetingMessage,

            channel:
                "WhatsApp",

            template_key:
                "PAYMENT_RECEIPT",

            attachment_type:
                "image/jpeg",

            attachment_path:
                managedPath,

            archive_path:
                archivePath,

            auto_send:
                Boolean(
                    customerMobile
                ),

            communication_status:
                "Pending",
        };


        const payloadJson =
            JSON.stringify(
                payloadObject
            );


        const eventKey =
            `PAYMENT_RECEIVED:invoice-payment:${paymentId}`;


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
                    id:
                        number;

                    status:
                        string;
                }
                |
                undefined;


        let eventId:
            number;


        if (existing) {

            eventId =
                Number(
                    existing.id
                );


            /*
             * Never silently re-queue something
             * already confirmed Processed.
             */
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
                    payment.customer_id,
                    payloadJson,
                    eventId
                );
            }

        }
        else {

            const eventResult =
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
                        'PAYMENT_RECEIVED',
                        'Payments',
                        'invoice_payment',
                        ?,
                        ?,
                        ?,
                        'Pending',
                        ?,
                        CURRENT_TIMESTAMP
                    )
                `).run(
                    eventKey,
                    paymentId,
                    payment.customer_id,
                    payloadJson,
                    payment.created_by ??
                        null
                );


            eventId =
                Number(
                    eventResult.lastInsertRowid
                );
        }


        return {

            success:
                true,

            payment_id:
                paymentId,

            receipt_number:
                receiptNumber,

            customer_mobile:
                customerMobile ||
                null,

            managed_path:
                managedPath,

            archive_path:
                archivePath,

            event_id:
                eventId,

            event_key:
                eventKey,

            queue_status:
                existing?.status ===
                    "Processed"
                    ? "Processed"
                    : "Pending",

            whatsapp_auto_send:
                Boolean(
                    customerMobile
                ),
        };
    }
}


export default PaymentReceiptCommunicationService;
