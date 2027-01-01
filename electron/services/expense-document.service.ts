import {
    BrowserWindow,
} from "electron";
import fs from "fs";
import path from "path";
import { DocumentStorageService } from "./document-storage.service";

import {
    getDb,
} from "../db/database";
import {
    ReportStorageService,
} from "./report-storage.service";


interface ExpenseDocumentRow {
    id:
        number;

    expense_number:
        string;

    expense_date:
        string;

    category:
        string | null;

    amount:
        number;

    payee_name:
        string | null;

    payee_company_name:
        string | null;

    payee_mobile:
        string | null;

    payee_address:
        string | null;

    payment_method:
        string | null;

    reference:
        string | null;

    cheque_bank_name:
        string | null;

    cheque_number:
        string | null;

    cheque_date:
        string | null;

    notes:
        string | null;
}


export class ExpenseDocumentService {

    private static escapeHtml(
        value:
            unknown
    ):
        string {

        return String(
            value
            ??
            ""
        )
            .replace(
                /&/g,
                "&amp;"
            )
            .replace(
                /</g,
                "&lt;"
            )
            .replace(
                />/g,
                "&gt;"
            )
            .replace(
                /"/g,
                "&quot;"
            )
            .replace(
                /'/g,
                "&#039;"
            );
    }


    private static money(
        value:
            unknown
    ):
        string {

        const amount =
            Number(
                value
                ??
                0
            );

        return new Intl.NumberFormat(
            "en-BD",
            {
                minimumFractionDigits:
                    2,

                maximumFractionDigits:
                    2,
            }
        ).format(
            Number.isFinite(
                amount
            )
                ?
                    amount
                :
                    0
        );
    }


    private static row(
        expenseId:
            number
    ):
        ExpenseDocumentRow {

        const row =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        expense_number,
                        expense_date,
                        category,
                        amount,
                        payee_name,
                        payee_company_name,
                        payee_mobile,
                        payee_address,
                        payment_method,
                        reference,
                        cheque_bank_name,
                        cheque_number,
                        cheque_date,
                        notes

                    FROM expenses

                    WHERE id = ?
                      AND COALESCE(
                            is_active,
                            1
                          ) = 1

                    LIMIT 1
                `)
                .get(
                    expenseId
                ) as
                    ExpenseDocumentRow
                    |
                    undefined;

        if (
            !row
        ) {

            throw new Error(
                "Expense was not found for document generation."
            );
        }

        return row;
    }


    private static html(
        row:
            ExpenseDocumentRow
    ):
        string {

        const cheque =
            [
                row.cheque_bank_name,
                row.cheque_number,
                row.cheque_date,
            ]
                .filter(
                    Boolean
                )
                .join(
                    " / "
                );

        const payee =
            row.payee_company_name
            ||
            row.payee_name
            ||
            "-";

        const rows =
            [
                [
                    "Expense Number",
                    row.expense_number,
                ],
                [
                    "Expense Date",
                    row.expense_date,
                ],
                [
                    "Category",
                    row.category
                    ||
                    "-",
                ],
                [
                    "Amount (BDT)",
                    this.money(
                        row.amount
                    ),
                ],
                [
                    "Payee",
                    payee,
                ],
                [
                    "Mobile",
                    row.payee_mobile
                    ||
                    "-",
                ],
                [
                    "Address",
                    row.payee_address
                    ||
                    "-",
                ],
                [
                    "Payment Method",
                    row.payment_method
                    ||
                    "-",
                ],
                [
                    "Reference",
                    row.reference
                    ||
                    "-",
                ],
                [
                    "Cheque",
                    cheque
                    ||
                    "-",
                ],
                [
                    "Notes",
                    row.notes
                    ||
                    "-",
                ],
            ];

        const body =
            rows
                .map(
                    (
                        item
                    ) => `
                        <tr>
                            <th>${this.escapeHtml(item[0])}</th>
                            <td>${this.escapeHtml(item[1])}</td>
                        </tr>
                    `
                )
                .join(
                    ""
                );

        return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>Expense Voucher ${this.escapeHtml(row.expense_number)}</title>
<style>
    @page {
        size: A4;
        margin: 12mm;
    }

    * {
        box-sizing: border-box;
    }

    html,
    body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        color: #111827;
        font-family: Arial, Helvetica, sans-serif;
    }

    body {
        padding: 18px;
    }

    .sheet {
        width: 100%;
        max-width: 820px;
        margin: 0 auto;
        border: 1px solid #d1d5db;
        border-radius: 10px;
        padding: 28px;
        background: #ffffff;
    }

    h1 {
        margin: 0 0 6px 0;
        font-size: 26px;
        text-align: center;
    }

    .subtitle {
        margin: 0 0 24px 0;
        text-align: center;
        color: #4b5563;
        font-size: 13px;
    }

    table {
        width: 100%;
        border-collapse: collapse;
        table-layout: fixed;
    }

    th,
    td {
        border: 1px solid #d1d5db;
        padding: 11px 12px;
        text-align: left;
        vertical-align: top;
        overflow-wrap: anywhere;
    }

    th {
        width: 34%;
        background: #f3f4f6;
        font-weight: 700;
    }

    .footer {
        margin-top: 26px;
        display: flex;
        justify-content: space-between;
        gap: 28px;
        font-size: 12px;
        color: #4b5563;
    }

    .sign {
        width: 42%;
        padding-top: 30px;
        border-top: 1px solid #9ca3af;
        text-align: center;
    }
</style>
</head>
<body>
    <div class="sheet">
        <h1>Expense Voucher</h1>
        <div class="subtitle">Spectra ERP</div>

        <table>
            <tbody>
                ${body}
            </tbody>
        </table>

        <div class="footer">
            <div class="sign">Prepared By</div>
            <div class="sign">Approved By</div>
        </div>
    </div>
</body>
</html>`;
    }


    private static safeFilePart(
        value:
            unknown
    ):
        string {

        const cleaned =
            String(
                value
                ??
                "Expense"
            )
                .trim()
                .replace(
                    /[<>:"/\\|?*\x00-\x1F]+/g,
                    "-"
                )
                .replace(
                    /\s+/g,
                    " "
                )
                .slice(
                    0,
                    120
                );

        return (
            cleaned
            ||
            "Expense"
        );
    }


    static async save(
        expenseId:
            number
    ):
        Promise<{
            success:
                true;

            pdf_path:
                string;

            jpeg_path:
                string;
        }> {

        if (
            !Number.isInteger(
                expenseId
            )
            ||
            expenseId <= 0
        ) {

            throw new Error(
                "Invalid Expense ID for document generation."
            );
        }

        const row =
            this.row(
                expenseId
            );

        const dateFolder =
            String(
                row.expense_date
            ).slice(
                0,
                10
            );

        const baseName =
            this.safeFilePart(
                row.expense_number
            );

        const pdfFolder =
            DocumentStorageService.getReportPath(
                "PDF"
            );

        const jpegFolder =
            DocumentStorageService.getReportPath(
                "JPEG"
            );

        const pdfPath =
            path.join(
                pdfFolder,
                `${baseName}.pdf`
            );

        const jpegPath =
            path.join(
                jpegFolder,
                `${baseName}.jpg`
            );

        const win =
            new BrowserWindow({
                width:
                    900,

                height:
                    1200,

                show:
                    false,

                autoHideMenuBar:
                    true,

                backgroundColor:
                    "#FFFFFF",

                webPreferences:
                    {
                        contextIsolation:
                            true,

                        nodeIntegration:
                            false,

                        sandbox:
                            true,

                        webSecurity:
                            true,

                        allowRunningInsecureContent:
                            false,
                    },
            });

        try {

            const html =
                this.html(
                    row
                );

            await win.loadURL(
                "data:text/html;charset=utf-8,"
                +
                encodeURIComponent(
                    html
                )
            );

            const pdf =
                await win
                    .webContents
                    .printToPDF({
                        printBackground:
                            true,

                        pageSize:
                            "A4",

                        margins:
                            {
                                top:
                                    0.35,

                                bottom:
                                    0.35,

                                left:
                                    0.35,

                                right:
                                    0.35,
                            },
                    });

            fs.writeFileSync(
                pdfPath,
                pdf
            );

            const originalSize =
                win.getContentSize();

            const dimensions =
                await win
                    .webContents
                    .executeJavaScript(`
                        (() => {
                            const d = document.documentElement;
                            const b = document.body;

                            return {
                                width: Math.ceil(
                                    Math.max(
                                        d.scrollWidth,
                                        d.clientWidth,
                                        b ? b.scrollWidth : 0,
                                        b ? b.clientWidth : 0
                                    )
                                ),
                                height: Math.ceil(
                                    Math.max(
                                        d.scrollHeight,
                                        d.clientHeight,
                                        b ? b.scrollHeight : 0,
                                        b ? b.clientHeight : 0
                                    )
                                )
                            };
                        })()
                    `);

            const width =
                Math.max(
                    700,
                    Math.min(
                        1800,
                        Number(
                            dimensions?.width
                            ??
                            900
                        )
                    )
                );

            const height =
                Math.max(
                    900,
                    Math.min(
                        30000,
                        Number(
                            dimensions?.height
                            ??
                            1200
                        )
                    )
                );

            win.setContentSize(
                width,
                height
            );

            await new Promise<void>(
                (
                    resolve
                ) => {

                    setTimeout(
                        resolve,
                        80
                    );
                }
            );

            const image =
                await win
                    .webContents
                    .capturePage();

            const jpeg =
                image.toJPEG(
                    92
                );

            if (
                jpeg.length <= 0
            ) {

                throw new Error(
                    "Generated Expense JPEG is empty."
                );
            }

            fs.writeFileSync(
                jpegPath,
                jpeg
            );

            win.setContentSize(
                originalSize[0],
                originalSize[1]
            );

            return {
                success:
                    true,

                pdf_path:
                    pdfPath,

                jpeg_path:
                    jpegPath,
            };
        }
        finally {

            if (
                !win.isDestroyed()
            ) {

                win.destroy();
            }
        }
    }
}


export default ExpenseDocumentService;
