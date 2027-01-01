import { app } from "electron";
import fs from "node:fs";
import path from "node:path";

import {
    PDFDocument,
    StandardFonts,
    rgb,
} from "pdf-lib";

import ReportStorageService
    from "./report-storage.service";


import ReportExportHistoryService
    from "./report-export-history.service";


type ReportColumn = {
    key: string;
    header: string;
};


export class ReportDocumentService {


    private static text(
        value: any
    ): string {

        if (
            value === null
            ||
            value === undefined
        ) {
            return "";
        }

        return String(value);
    }


    private static safeName(
        value: string
    ): string {

        return this.text(value)
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            || "report";
    }



    private static getLogoPath(): string {
        const roots = [
            app && typeof app.getAppPath === "function" ? app.getAppPath() : process.cwd(),
            process.cwd()
        ];
        const relatives = [
            ["dist", "logo", "spectra-logo-dark.png"],
            ["public", "logo", "spectra-logo-dark.png"],
            ["dist", "logo", "invoice-company-logo.png"],
            ["public", "logo", "invoice-company-logo.png"],
            ["src", "assets", "logo", "invoice-company-logo.png"]
        ];
        for (const root of roots) {
            for (const rel of relatives) {
                const candidate = path.join(root, ...rel);
                if (fs.existsSync(candidate)) {
                    return candidate;
                }
            }
        }
        return path.join(process.cwd(), "src", "assets", "logo", "invoice-company-logo.png");
    }



    private static truncate(
        value: string,
        length: number
    ): string {

        const text =
            this.text(value);

        if (
            text.length <= length
        ) {
            return text;
        }

        return `${text.slice(0, Math.max(0, length - 3))}...`;
    }


    private static normalizeColumns(
        input: any,
        rows: any[]
    ): ReportColumn[] {

        if (
            Array.isArray(input)
            &&
            input.length > 0
        ) {
            return input.map(
                (column: any) => {

                    if (
                        typeof column === "string"
                    ) {
                        return {
                            key: column,
                            header: column,
                        };
                    }

                    return {
                        key:
                            this.text(
                                column?.key
                            )
                            ||
                            this.text(
                                column?.header
                            ),

                        header:
                            this.text(
                                column?.header
                            )
                            ||
                            this.text(
                                column?.key
                            ),
                    };
                }
            )
            .filter(
                (column) =>
                    column.key
                    &&
                    column.header
            );
        }

        const firstRow =
            rows[0]
            ??
            {};

        const keys =
            Object.keys(
                firstRow
            );

        if (
            keys.length === 0
        ) {
            return [
                {
                    key: "message",
                    header: "Message",
                },
            ];
        }

        return keys.map(
            key => ({
                key,
                header: key,
            })
        );
    }


    private static csvCell(value: any): string {
        const raw = this.text(value);

        const unsafe =
            /^[\u0000-\u0020\uFEFF]*[=+\-@]/u.test(raw) ||
            /^[\u0000-\u001F\u007F]/u.test(raw);

        const number =
            raw === raw.trim() &&
            /^-?(?:\d+(?:\.\d+)?|\.\d+)$/u.test(raw);

        const safe =
            unsafe && !number ? "'" + raw : raw;

        return '"' + safe.replace(/"/g, '""') + '"';
    }


    static saveCsv(
        input: any = {}
    ): any {

        const reportName =
            this.text(
                input?.report_name
            )
            ||
            "Report";

        const rows =
            Array.isArray(
                input?.rows
            )
                ? input.rows
                : [];

        const columns =
            this.normalizeColumns(
                input?.columns,
                rows
            );

        const pdfFolder =
            ReportStorageService.getReportPath(
                reportName,
                "PDF"
            );

        const reportFolder =
            path.dirname(
                pdfFolder
            );

        const csvFolder =
            path.join(
                reportFolder,
                "CSV"
            );

        fs.mkdirSync(
            csvFolder,
            {
                recursive: true,
            }
        );

        const fileName =
            `${this.safeName(reportName)}-${Date.now()}.csv`;

        const filePath =
            path.join(
                csvFolder,
                fileName
            );

        const headerLine =
            columns
                .map(
                    column =>
                        this.csvCell(
                            column.header
                        )
                )
                .join(",");

        const dataLines =
            rows.map(
                (row:any) =>
                    columns
                        .map(
                            column =>
                                this.csvCell(
                                    row?.[
                                        column.key
                                    ]
                                )
                        )
                        .join(",")
            );

        const content = "\uFEFF" + [headerLine, ...dataLines].join("\n");

        fs.writeFileSync(
            filePath,
            content,
            "utf-8"
        );

        ReportExportHistoryService
            .logExport(
                {
                    report_name:
                        reportName,

                    format:
                        "CSV",

                    file_path:
                        filePath,

                    row_count:
                        rows.length,
                }
            );


        return {
            success: true,
            file_path: filePath,
            file_type: "csv",
            row_count: rows.length,
        };
    }


    static async savePdf(
        input: any = {}
    ): Promise<any> {

        const reportName =
            this.text(
                input?.report_name
            )
            ||
            "Report";

        const title =
            this.text(
                input?.title
            )
            ||
            reportName;

        const companyName =
            this.text(
                input?.company_name
            );

        const generatedBy =
            this.text(
                input?.generated_by
            );

        const rows =
            Array.isArray(
                input?.rows
            )
                ? input.rows
                : [];

        const columns =
            this.normalizeColumns(
                input?.columns,
                rows
            );

        const pdfDoc =
            await PDFDocument.create();

        const regularFont =
            await pdfDoc.embedFont(
                StandardFonts.Helvetica
            );

        const boldFont =
            await pdfDoc.embedFont(
                StandardFonts.HelveticaBold
            );

        const pageWidth = 842;
        const pageHeight = 595;
        const margin = 24;
        const rowHeight = 18;
        const topStart = pageHeight - 36;
        const tableTop = pageHeight - 110;
        const tableWidth =
            pageWidth - (margin * 2);

        const colWidth =
            tableWidth
            /
            Math.max(
                columns.length,
                1
            );

        let page =
            pdfDoc.addPage(
                [
                    pageWidth,
                    pageHeight,
                ]
            );

        let y =
            tableTop;


        let pageNumber =
            1;




        const drawFooter =
            (
                targetPage:any,
                pageNumber:number
            ) => {

                targetPage.drawText(
                    "Computer Generated Report",
                    {
                        x: margin,
                        y: 20,
                        size: 8,
                        font: regularFont,
                        color: rgb(
                            0.45,
                            0.45,
                            0.45
                        ),
                    }
                );


                targetPage.drawText(
                    `Page ${pageNumber}`,
                    {
                        x:
                            pageWidth
                            -
                            margin
                            -
                            60,

                        y:20,

                        size:8,

                        font:regularFont,

                        color:rgb(
                            0.45,
                            0.45,
                            0.45
                        ),
                    }
                );

            };



        const drawHeader =
            async () => {

                const logoPath =
                    this.getLogoPath();


                if (
                    fs.existsSync(
                        logoPath
                    )
                ){

                    try{

                        const logo =
                            await pdfDoc.embedPng(
                                fs.readFileSync(
                                    logoPath
                                )
                            );


                        page.drawImage(
                            logo,
                            {
                                x: margin,
                                y: topStart + 20,
                                width:45,
                                height:45,
                            }
                        );


                    }
                    catch(error){

                        // continue without logo

                    }

                }



                page.drawText(
                    "SPECTRA ERP",
                    {
                        x: margin,
                        y: topStart + 18,
                        size: 14,
                        font: boldFont,
                        color: rgb(
                            0.1,
                            0.1,
                            0.1
                        ),
                    }
                );



                page.drawText(
                    title,
                    {
                        x: margin,
                        y: topStart,
                        size: 16,
                        font: boldFont,
                        color: rgb(
                            0.1,
                            0.1,
                            0.1
                        ),
                    }
                );



                if(
                    companyName
                ){

                    page.drawText(
                        companyName,
                        {
                            x: margin,
                            y: topStart - 18,
                            size: 10,
                            font: regularFont,
                            color: rgb(
                                0.35,
                                0.35,
                                0.35
                            ),
                        }
                    );

                }



                page.drawText(
                    `Generated: ${new Date().toLocaleString("en-BD")}`,
                    {
                        x: margin,
                        y: topStart - 34,
                        size: 9,
                        font: regularFont,
                        color: rgb(
                            0.4,
                            0.4,
                            0.4
                        ),
                    }
                );



                if(
                    generatedBy
                ){

                    page.drawText(
                        `Generated By: ${generatedBy}`,
                        {
                            x: margin + 220,
                            y: topStart - 34,
                            size: 9,
                            font: regularFont,
                            color: rgb(
                                0.4,
                                0.4,
                                0.4
                            ),
                        }
                    );

                }



                page.drawRectangle(
                    {
                        x: margin,
                        y:y,
                        width:tableWidth,
                        height:rowHeight,
                        color:rgb(
                            0.95,
                            0.95,
                            0.95
                        ),
                    }
                );


                page.drawRectangle(
                    {
                        x: margin,
                        y: y,
                        width: tableWidth,
                        height: rowHeight,
                        color: rgb(
                            0.95,
                            0.95,
                            0.95
                        ),
                    }
                );

                columns.forEach(
                    (
                        column,
                        index
                    ) => {

                        const x =
                            margin
                            +
                            (index * colWidth);

                        const maxChars =
                            Math.max(
                                8,
                                Math.floor(
                                    colWidth / 6
                                )
                            );

                        page.drawText(
                            this.truncate(
                                column.header,
                                maxChars
                            ),
                            {
                                x: x + 4,
                                y: y + 5,
                                size: 8,
                                font: boldFont,
                                color: rgb(
                                    0.1,
                                    0.1,
                                    0.1
                                ),
                            }
                        );
                    }
                );

                y -= rowHeight;
            };


        drawHeader();

        drawFooter(
            page,
            pageNumber
        );

        if (
            rows.length === 0
        ) {

            page.drawText(
                "No report data found",
                {
                    x: margin,
                    y: y - 10,
                    size: 10,
                    font: regularFont,
                    color: rgb(
                        0.45,
                        0.45,
                        0.45
                    ),
                }
            );

        } else {

            for (
                const row
                of rows
            ) {

                if (
                    y < 40
                ) {
                    page =
                        pdfDoc.addPage(
                            [
                                pageWidth,
                                pageHeight,
                            ]
                        );


                    pageNumber++;


                    y =
                        tableTop;


                    drawHeader();


                    drawFooter(
                        page,
                        pageNumber
                    );
                }

                columns.forEach(
                    (
                        column,
                        index
                    ) => {

                        const x =
                            margin
                            +
                            (index * colWidth);

                        const cellText =
                            this.text(
                                row?.[
                                    column.key
                                ]
                            );

                        const maxChars =
                            Math.max(
                                8,
                                Math.floor(
                                    colWidth / 6
                                )
                            );

                        page.drawText(
                            this.truncate(
                                cellText,
                                maxChars
                            ),
                            {
                                x: x + 4,
                                y: y + 5,
                                size: 8,
                                font: regularFont,
                                color: rgb(
                                    0.15,
                                    0.15,
                                    0.15
                                ),
                            }
                        );
                    }
                );

                y -= rowHeight;
            }
        }

        const pdfBytes =
            await pdfDoc.save();

        const pdfFolder =
            ReportStorageService.getReportPath(
                reportName,
                "PDF"
            );

        const fileName =
            `${this.safeName(reportName)}-${Date.now()}.pdf`;

        const filePath =
            path.join(
                pdfFolder,
                fileName
            );

        fs.writeFileSync(
            filePath,
            Buffer.from(
                pdfBytes
            )
        );

        ReportExportHistoryService
            .logExport(
                {
                    report_name:
                        reportName,

                    format:
                        "PDF",

                    file_path:
                        filePath,

                    row_count:
                        rows.length,
                }
            );


        return {
            success: true,
            file_path: filePath,
            file_type: "pdf",
            row_count: rows.length,
        };
    }


}


export default ReportDocumentService;
