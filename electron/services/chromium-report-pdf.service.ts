/* SPECTRA_V12_9_3_1_LARGE_HEADER */
/* SPECTRA_V12_9_1_LAYOUT_REPAIR */
/* SPECTRA_V12_9_DETAILED_REPEATING_HEADER */
/* SPECTRA_V12_8_PRINT_STYLE */
/* SPECTRA_V12_6_INVOICE_BRANDED_PDF */
import fs from "node:fs";
import path from "node:path";
import { app, BrowserWindow } from "electron";
import { getDb } from "../db/database";
import ReportStorageService from "./report-storage.service";
import ReportExportHistoryService from "./report-export-history.service";

type Column = { key: string; header: string };

export class ChromiumReportPdfService {
    private static text(value: any): string {
        return value == null ? "" : String(value);
    }

    private static html(value: any): string {
        return this.text(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    /* SPECTRA_CUSTOMER_LEDGER_BRANDED_PDF_V1 */
    private static amountInWords(value: number): string {
        if (!Number.isFinite(value) ||
            !Number.isSafeInteger(Math.round(Math.abs(value) * 100))) {
            throw new Error("Closing balance cannot be converted to words.");
        }

        const units = [
            "Zero", "One", "Two", "Three", "Four", "Five", "Six",
            "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
            "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen",
            "Eighteen", "Nineteen"
        ];
        const tens = [
            "", "", "Twenty", "Thirty", "Forty", "Fifty",
            "Sixty", "Seventy", "Eighty", "Ninety"
        ];

        const belowThousand = (n: number): string => {
            const parts: string[] = [];
            if (n >= 100) {
                parts.push(units[Math.floor(n / 100)] + " Hundred");
                n %= 100;
            }
            if (n >= 20) {
                parts.push(tens[Math.floor(n / 10)]);
                n %= 10;
            }
            if (n > 0) parts.push(units[n]);
            return parts.join(" ");
        };

        const numberWords = (n: number): string => {
            if (n === 0) return "Zero";
            const pieces: string[] = [];
            for (const [divider, label] of [
                [1000000000000, "Trillion"],
                [1000000000, "Billion"],
                [1000000, "Million"],
                [1000, "Thousand"]
            ] as Array<[number, string]>) {
                const part = Math.floor(n / divider);
                if (part) {
                    pieces.push(belowThousand(part) + " " + label);
                    n %= divider;
                }
            }
            if (n) pieces.push(belowThousand(n));
            return pieces.join(" ");
        };

        const poishaTotal = Math.round(Math.abs(value) * 100);
        const taka = Math.floor(poishaTotal / 100);
        const poisha = poishaTotal % 100;

        return numberWords(taka) + " Taka" +
            (poisha ? " and " + numberWords(poisha) + " Poisha" : "") +
            " Only";
    }

    private static companyBranding() {
        const result: Record<string, string> = {};

        const rows = getDb().prepare(
            "SELECT key, value FROM settings WHERE key LIKE 'company.%'"
        ).all() as Array<{
            key: string;
            value: string | null;
        }>;

        for (const row of rows) {
            if (typeof row.key === "string") {
                result[row.key] = String(row.value ?? "").trim();
            }
        }

        return {
            name:
                result["company.name"] ||
                "Spectra Design & Woodworks",
            address: result["company.address"] || "",
            phone: result["company.phone"] || "",
            email: result["company.email"] || "",
            website: result["company.website"] || "",
            tradeLicense: result["company.trade_license"] || "",
            tin: result["company.tin"] || "",
            vat: result["company.vat_no"] || "",
            director: result["company.director"] || "",
            proprietor: result["company.proprietor"] || ""
        };
    }

    private static invoiceLogoData(): string {
        const roots = [
            app.getAppPath(),
            process.cwd()
        ];

        const relativePaths = [
            ["dist", "logo", "spectra-logo-dark.png"],
            ["public", "logo", "spectra-logo-dark.png"]
        ];

        for (const root of roots) {
            for (const segments of relativePaths) {
                const candidate = path.join(root, ...segments);

                if (!fs.existsSync(candidate)) {
                    continue;
                }

                const bytes = fs.readFileSync(candidate);

                if (
                    bytes.length > 8 &&
                    bytes.length < 5000000 &&
                    bytes.subarray(0, 8).equals(
                        Buffer.from([
                            137, 80, 78, 71, 13, 10, 26, 10
                        ])
                    )
                ) {
                    return (
                        "data:image/png;base64," +
                        bytes.toString("base64")
                    );
                }
            }
        }

        throw new Error(
            "Invoice company logo could not be found in the application assets."
        );
    }
    private static columns(input: any, rows: any[]): Column[] {
        if (Array.isArray(input) && input.length) {
            const columns = input.map((item: any) => {
                const key = typeof item === "string"
                    ? item : this.text(item?.key ?? item?.header);
                const header = typeof item === "string"
                    ? item : this.text(item?.header ?? item?.label ?? item?.key);
                return { key, header };
            }).filter((item: Column) => item.key && item.header);

            if (columns.length) return columns;
        }

        const first = rows[0] ?? {};
        const keys = first && typeof first === "object"
            ? Object.keys(first) : [];

        return keys.length
            ? keys.map(key => ({ key, header: key }))
            : [{ key: "message", header: "Message" }];
    }

    private static directoryName(value: string): string {
        const cleaned = value
            .replace(/[\\/:*?"<>|\u0000-\u001F]/g, "-")
            .replace(/\.{2,}/g, "-")
            .replace(/[. ]+$/g, "")
            .trim()
            .slice(0, 80);

        return cleaned || "Report";
    }

    static async savePdf(input: any = {}): Promise<any> {
        const reportName =
            this.text(input?.report_name).trim() || "Report";

        const title =
            this.text(input?.title).trim() || reportName;

        const branding = this.companyBranding();
        const company = branding.name;
        const logoData = this.invoiceLogoData();

        const contactLines = [
            branding.address,
            branding.phone,
            branding.email,
            branding.website
        ]
            .filter(Boolean)
            .map(value =>
                `<div class="contact-line">${this.html(value)}</div>`
            )
            .join("");

        const legalLines = [
            branding.tin ? `TIN: ${branding.tin}` : "",
            branding.vat ? `VAT: ${branding.vat}` : "",
            branding.director ? `Director: ${branding.director}` : "",
            branding.proprietor ? `Proprietor: ${branding.proprietor}` : ""
        ]
            .filter(Boolean)
            .map(value => this.html(value))
            .join(" | ");

        const generatedBy =
            this.text(input?.generated_by).trim();

        const rows: any[] =
            Array.isArray(input?.rows) ? input.rows : [];

        const columns =
            this.columns(input?.columns, rows);

        const isDetailedAging =
            input?.report_key === "customerAging" ||
            /customer aging|receivable aging/i.test(reportName);
        const isCustomerLedger =
            input?.report_key === "customerLedger";

        const moneyText = (value: any): string => {
            const amount = Number(value);
            if (!Number.isFinite(amount)) {
                throw new Error("Invalid financial amount in report.");
            }
            return "\u09F3" + amount.toLocaleString("en-BD", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
        };

        let printColumns = columns;
        let printRows = rows;
        let agingSummaryHtml = "";
        let ledgerDetailsHtml = "";
        let ledgerTotalsHtml = "";
        let ledgerPdfRepeatHtml = "";

        if (isCustomerLedger) {
            /* SPECTRA_CUSTOMER_LEDGER_PDF_RECEIPT_COLORS_V2 */
            printColumns = columns.map(column =>
                column.key === "invoice_number"
                    ? { ...column, header: "Invoice / Money Receipt" }
                    : column
            );
            // Read from the current company's database, not browser-supplied
            // names or addresses. Only a customer selected for this report.
            const customerId = Number(input?.report_filters?.customer_id);
            if (!Number.isSafeInteger(customerId) || customerId <= 0) {
                throw new Error("Select a customer before exporting the ledger.");
            }
            const summary = input?.summary ?? {};
            if (Number(summary.customer_id) !== customerId) {
                throw new Error("Ledger customer changed. Generate the report again.");
            }
            const customer = getDb().prepare(`
                SELECT customer_code, name, company_name, contact_person,
                       mobile, alternate_mobile, email, address,
                       billing_address, delivery_address, area, district,
                       postal_code, customer_type, trade_license, tin_no,
                       vat_no
                FROM customers WHERE id = ?
            `).get(customerId) as Record<string, any> | undefined;
            if (!customer) throw new Error("Ledger customer not found.");

            const finiteBalance = (value: any, field: string): number => {
                if (value == null || value === "") {
                    throw new Error("Missing ledger " + field + ". Regenerate report.");
                }
                const result = Number(value);
                if (!Number.isFinite(result)) {
                    throw new Error("Invalid ledger " + field + ".");
                }
                return result;
            };
            const opening = finiteBalance(summary.opening_balance, "opening balance");
            const debit = finiteBalance(summary.total_debit, "total debit");
            const credit = finiteBalance(summary.total_credit, "total credit");
            const closing = finiteBalance(summary.closing_balance, "closing balance");

            if (
                !rows.length ||
                Math.abs(opening + debit - credit - closing) > 0.03 ||
                Math.abs(finiteBalance(rows[rows.length - 1]?.balance,
                    "last row balance") - closing) > 0.03
            ) {
                throw new Error("Ledger totals do not reconcile. Regenerate report.");
            }

            const infoRows = (fields: Array<[string, any]>): string =>
                fields.filter(([, value]) => this.text(value).trim())
                    .map(([label, value]) => `
                        <div class="ledger-info-line">
                            <span>${this.html(label)}</span>
                            <strong>${this.html(value)}</strong>
                        </div>`).join("");

            const companyFields: Array<[string, any]> = [
                ["Company", branding.name],
                ["Address", branding.address],
                ["Phone", branding.phone],
                ["Email", branding.email],
                ["Website", branding.website],
                ["Trade License", branding.tradeLicense],
                ["TIN", branding.tin],
                ["BIN / VAT", branding.vat],
                ["Director", branding.director],
                ["Proprietor", branding.proprietor]
            ];
            const customerFields: Array<[string, any]> = [
                ["Customer", customer.name],
                ["Company / Shop", customer.company_name],
                ["Customer Code", customer.customer_code],
                ["Contact Person", customer.contact_person],
                ["Mobile", customer.mobile],
                ["Alternate Mobile", customer.alternate_mobile],
                ["Email", customer.email],
                ["Address", customer.address],
                ["Billing Address", customer.billing_address],
                ["Delivery Address", customer.delivery_address],
                ["Area", customer.area],
                ["District", customer.district],
                ["Postal Code", customer.postal_code],
                ["Customer Type", customer.customer_type],
                ["Trade License", customer.trade_license],
                ["TIN", customer.tin_no],
                ["BIN / VAT", customer.vat_no]
            ];

            const from = this.text(input?.report_filters?.from_date).trim();
            const to = this.text(input?.report_filters?.to_date).trim();
            const period = from && to ? from + " to " + to :
                from ? "From " + from : to ? "Until " + to : "All dates";
            const generated = new Date().toLocaleString("en-GB", {
                year: "numeric", month: "short", day: "2-digit",
                hour: "2-digit", minute: "2-digit", hour12: true
            });
            ledgerDetailsHtml = `
                <div class="ledger-heading">
                    <strong>Customer Ledger Statement</strong>
                    <div>Period: ${this.html(period)} | Generated: ${this.html(generated)}</div>
                </div>
                <div class="ledger-info-grid">
                    <section class="ledger-info-card">
                        <h3>COMPANY DETAILS</h3>
                        ${infoRows(companyFields)}
                    </section>
                    <section class="ledger-info-card">
                        <h3>CUSTOMER DETAILS</h3>
                        ${infoRows(customerFields)}
                    </section>
                </div>`;

            // SPECTRA_LEDGER_HEADER_REPEAT_V2: compact on every PDF page.
            const pdfHeaderRows = (fields: Array<[string, any]>) =>
                fields.filter(([, v]) => this.text(v).trim())
                    .map(([label, value]) => `<div style="display:flex;gap:5px;margin-bottom:2px;align-items:flex-start;line-height:1.12;">
                        <span style="flex:0 0 76px;color:#637083;font-size:7px;">${this.html(label)}</span>
                        <strong style="min-width:0;flex:1;overflow-wrap:anywhere;font-size:7.5px;font-weight:600;color:#233145;">${this.html(value)}</strong>
                    </div>`).join("");
            ledgerPdfRepeatHtml = `<div style="width:100%;padding:0;font-family:Arial,'Nirmala UI',sans-serif;box-sizing:border-box;">
                <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid #FF6A00;padding:3px 0 4px;gap:8px;">
                    <strong style="font-size:11px;color:#172033;">Customer Ledger Statement</strong>
                    <span style="font-size:7.5px;color:#64748B;">Period: ${this.html(period)} | Generated: ${this.html(generated)}</span>
                </div>
                <div style="display:flex;gap:8px;margin-top:5px;align-items:stretch;">
                    <section style="box-sizing:border-box;width:50%;border:1px solid #D9E1E9;border-radius:4px;padding:5px;">
                        <div style="font-size:8px;font-weight:700;color:#DE5A08;margin-bottom:4px;">COMPANY DETAILS</div>
                        ${pdfHeaderRows(companyFields)}
                    </section>
                    <section style="box-sizing:border-box;width:50%;border:1px solid #D9E1E9;border-radius:4px;padding:5px;">
                        <div style="font-size:8px;font-weight:700;color:#DE5A08;margin-bottom:4px;">CUSTOMER DETAILS</div>
                        ${pdfHeaderRows(customerFields)}
                    </section>
                </div>
            </div>`;
            const creditBalance = closing < -0.005;
            const balanceLabel = creditBalance
                ? "Customer Credit Balance" : "Customer Due Balance";
            ledgerTotalsHtml = `
                <section class="ledger-summary">
                    <h3>STATEMENT SUMMARY</h3>
                    <div class="ledger-summary-grid">
                        <div><span>Opening Balance</span><strong>${this.html(moneyText(opening))}</strong></div>
                        <div><span>Total Debit</span><strong>${this.html(moneyText(debit))}</strong></div>
                        <div><span>Total Credit</span><strong>${this.html(moneyText(credit))}</strong></div>
                        <div><span>Closing Balance</span><strong>${this.html(moneyText(closing))}</strong></div>
                    </div>
                    <div class="ledger-words">
                        <strong>Amounts In Words (${this.html(balanceLabel)}):</strong>
                        <span>${this.html(this.amountInWords(closing))}</span>
                    </div>
                </section>`;
        }

        if (isDetailedAging) {
            const required = [
                "customer_name",
                "invoice_number",
                "invoice_date",
                "due_date",
                "bucket",
                "age_days",
                "total_amount",
                "paid_amount",
                "due_amount"
            ];

            if (rows.some(row =>
                !row || required.some(key =>
                    !Object.prototype.hasOwnProperty.call(row, key)
                )
            )) {
                throw new Error(
                    "Detailed Aging requires V11 invoice fields. Regenerate the report."
                );
            }

            const agingBuckets = [
                "Not Due",
                "1-30",
                "31-60",
                "61-90",
                "90+",
                "No Due Date"
            ];

            const dueFor = (bucket: string) =>
                rows.filter(row => row.bucket === bucket)
                    .reduce(
                        (total, row) => total + Number(row.due_amount),
                        0
                    );

            const outstanding = rows.reduce(
                (total, row) => total + Number(row.due_amount),
                0
            );

            const expectedDue = Number(input?.summary?.due_amount);

            if (
                input?.summary?.due_amount != null &&
                (!Number.isFinite(expectedDue) ||
                    Math.abs(expectedDue - outstanding) > 0.03)
            ) {
                throw new Error(
                    "Aging total differs from the generated report summary."
                );
            }

            const distinctNames = new Set(
                rows.map(row => String(row.customer_name ?? "").trim())
            ).size;

            printColumns = [
                { key: "identity", header: "Customer / Invoice" },
                { key: "dates", header: "Invoice / Due Date" },
                { key: "aging", header: "Aging / Days" },
                { key: "amount_total", header: "Invoice Total" },
                { key: "amount_paid", header: "Paid As-Of" },
                { key: "amount_due", header: "Outstanding" }
            ];

            printRows = rows.map(row => ({
                identity:
                    String(row.customer_name ?? "") +
                    "\nInvoice: " + String(row.invoice_number ?? ""),
                dates:
                    "Invoice: " + String(row.invoice_date ?? "") +
                    "\nDue: " + String(row.due_date || "No Due Date"),
                aging:
                    String(row.bucket ?? "") +
                    "\nOverdue Days: " + String(row.age_days ?? "N/A"),
                amount_total: moneyText(row.total_amount),
                amount_paid: moneyText(row.paid_amount),
                amount_due: moneyText(row.due_amount)
            }));

            const cards = [
                ["Outstanding", moneyText(outstanding)],
                ["Invoices", String(rows.length)],
                ["Customer Names", String(distinctNames)],
                ["Not Due", moneyText(dueFor("Not Due"))],
                ["1-30 Days", moneyText(dueFor("1-30"))],
                ["31-60 Days", moneyText(dueFor("31-60"))],
                ["61-90 Days", moneyText(dueFor("61-90"))],
                ["90+ Days", moneyText(dueFor("90+"))],
                ["No Due Date", moneyText(dueFor("No Due Date"))]
            ];

            const asOf =
                String(input?.report_filters?.as_of_date || "").trim() ||
                String(input?.summary?.as_of_date || "Not specified");

            agingSummaryHtml = `
                <div class="aging-asof">
                    As-Of Date: ${this.html(asOf)}
                    | Outstanding invoices only
                </div>
                <div class="aging-cards">
                    ${cards.map(([label, value]) => `
                        <div class="aging-card">
                            <span>${this.html(label)}</span>
                            <strong>${this.html(value)}</strong>
                        </div>
                    `).join("")}
                </div>
                <div class="aging-limitation">
                    Missing due dates are not classified as overdue.
                    Historical balances use recorded dated payments and
                    currently stored invoice totals/status.
                </div>
            `;
        }

        const genericPeriod = !isDetailedAging && !isCustomerLedger
            ? [
                input?.report_filters?.from_date
                    ? `From: ${this.html(input.report_filters.from_date)}` : "",
                input?.report_filters?.to_date
                    ? `To: ${this.html(input.report_filters.to_date)}` : ""
            ].filter(Boolean).join(" | ")
            : "";
        const folder = ReportStorageService.getReportPath(
            this.directoryName(reportName),
            "PDF"
        );

        const fileBase = reportName.toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "") || "report";

        const filename =
            `${fileBase}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.pdf`;

        const pdfPath = path.join(folder, filename);

        const renderDir = fs.mkdtempSync(
            path.join(folder, ".spectra-render-")
        );

        let window: BrowserWindow | null = null;

        try {
            const headers = printColumns.map(column =>
                `<th>${this.html(column.header)}</th>`
            ).join("");

            const dataRows = printRows.map(row => {
                // Only Customer Ledger uses transaction-specific styling.
                const transactionType = isCustomerLedger
                    ? String(row?.transaction_type ?? "")
                    : "";

                if (isCustomerLedger && ![
                    "opening", "invoice", "payment"
                ].includes(transactionType)) {
                    throw new Error(
                        "Customer Ledger rows are outdated. Generate the report again."
                    );
                }

                const cells = printColumns.map(column => {
                    const value = row && typeof row === "object"
                        ? row[column.key]
                        : undefined;

                    const numeric =
                        (typeof value === "number" &&
                            Number.isFinite(value)) ||
                        /^amount_/.test(column.key);

                    const classes: string[] = [];
                    if (numeric) classes.push("num");
                    if (isCustomerLedger) {
                        if (column.key === "balance") {
                            classes.push("ledger-balance-value");
                        }
                        if (transactionType === "invoice" &&
                            (column.key === "invoice_number" || column.key === "debit")) {
                            classes.push("ledger-invoice-value");
                        }
                        if (transactionType === "payment" &&
                            (column.key === "invoice_number" || column.key === "credit")) {
                            classes.push("ledger-payment-value");
                        }
                    }
                    // SPECTRA_STEP75_ALL_REPORT_FINANCIAL_COLORS_V1
                    if (!isCustomerLedger) {
                        const key = String(column.key).toLowerCase();
                        const kind = String(row?.type ?? row?.transaction_type ?? "").toLowerCase();
                        if (/^(debit|sales|sales_amount|total_sales|invoice_amount)$/.test(key) ||
                            (key === "reference" && /invoice|sale/.test(kind))) {
                            classes.push("ledger-invoice-value");
                        }
                        if (/^(credit|paid|paid_amount|payment_amount|total_paid)$/.test(key) ||
                            (key === "reference" && /payment|receipt/.test(kind))) {
                            classes.push("ledger-payment-value");
                        }
                        if (/^(balance|due|due_amount|total_due|closing_balance)$/.test(key)) {
                            classes.push("ledger-balance-value");
                        }
                    }
                    const cssClass = classes.length
                        ? ` class="${classes.join(" ")}"` : "";
                    return `<td${cssClass}>${this.html(value)}</td>`;
                }).join("");

                return `<tr>${cells}</tr>`;
            }).join("\n");

            const emptyRow = printRows.length
                ? ""
                : `<tr><td colspan="${printColumns.length}">No report data found</td></tr>`;

            const fontSize =
                printColumns.length > 10 ? "8px"
                : printColumns.length > 7 ? "9px"
                : "11px";

            // SPECTRA_STEP75_ALL_REPORT_SUMMARY_V1: do not invent financial totals.
            let universalReportSummaryHtml = "";
            if (!isCustomerLedger) {
                const key = String(input?.report_key ?? "").toLowerCase();
                const summary = input?.summary && typeof input.summary === "object"
                    ? input.summary : {};
                const metrics: Array<[string, string]> = [];
                const add = (label: string, value: any, currency: boolean): void => {
                    if (value === null || value === undefined || value === "") return;
                    const n = Number(value);
                    if (!Number.isFinite(n)) return;
                    const number = n.toLocaleString("en-BD", {
                        minimumFractionDigits: currency ? 2 : 0,
                        maximumFractionDigits: currency ? 2 : (label === "Total Quantity" ? 3 : 0)
                    });
                    metrics.push([label, currency ? "\u09F3" + number : number]);
                };
                if (key === "customerstatement" && rows.length && rows.every(
                    row => row && row.debit != null && row.credit != null &&
                    Number.isFinite(Number(row.debit)) && Number.isFinite(Number(row.credit))
                )) {
                    add("Total Debit", rows.reduce((v, row) => v + Number(row.debit), 0), true);
                    add("Total Credit", rows.reduce((v, row) => v + Number(row.credit), 0), true);
                    const finalBalance = rows[rows.length - 1]?.balance;
                    if (finalBalance !== null && finalBalance !== undefined) {
                        add("Closing Balance", finalBalance, true);
                    }
                } else {
                    // SPECTRA_STEP88_REPORT_SPECIFIC_VERIFIED_PDF_TOTALS
                    // Calculate only from visible, finite values; never turn
                    // an absent field into a fabricated zero.
                    const sumField = (field: string): number => {
                        if (!rows.every(row => row && Object.prototype.hasOwnProperty.call(row, field) &&
                            row[field] !== null && row[field] !== "" && Number.isFinite(Number(row[field])))) {
                            throw new Error(`Incomplete ${field} values for report summary.`);
                        }
                        const precision = field === "quantity" ? 1000 : 100;
                        return Math.round(rows.reduce((total, row) => total + Number(row[field]), 0) * precision) / precision;
                    };
                    if (key === "paymentcollection") {
                        add("Receipts", rows.length, false);
                        const collected = sumField("amount");
                        if (summary.total_amount != null && Math.abs(Number(summary.total_amount) - collected) > 0.03)
                            throw new Error("Payment collection total differs from source summary.");
                        add("Total Collected", collected, true);
                    } else if (key === "customeroutstanding") {
                        add("Invoices", rows.length, false);
                        add("Total Outstanding", sumField("due_amount"), true);
                    } else if (key === "salesbyproduct") {
                        add("Items", rows.length, false);
                        add("Total Quantity", sumField("quantity"), false);
                        add("Gross Item Value", sumField("total_amount"), true);
                    } else if (["invoiceregister", "invoicestatus", "salessummary", "salesbycustomer"].includes(key)) {
                        add("Records", rows.length, false);
                        add("Total Sales", sumField("total_amount"), true);
                        add("Total Paid", sumField("paid_amount"), true);
                        add("Total Due", sumField("due_amount"), true);
                    } else {
                        const perReport: Record<string, Array<[string, string, boolean]>> = {
                            cashbook: [["opening_balance","Opening Balance",true],["total_inflow","Cash In",true],["total_outflow","Cash Out",true],["closing_balance","Closing Balance",true]],
                            bankbook: [["opening_balance","Opening Balance",true],["total_inflow","Bank In",true],["total_outflow","Bank Out",true],["closing_balance","Closing Balance",true]],
                            incomeexpensesummary: [["total_revenue","Revenue",true],["total_cogs","COGS",true],["total_expenses","Expenses",true],["net_profit","Net",true]],
                            profitloss: [["total_revenue","Revenue",true],["total_cogs","COGS",true],["total_expenses","Expenses",true],["net_profit","Net Profit",true]],
                            cashflow: [["total_inflow","Cash/Bank In",true],["total_outflow","Cash/Bank Out",true],["net_cash_flow","Net Movement",true]],
                            receivablepayable: [["receivables","Receivables",true],["payables","Payables",true],["net_position","Net",true]],
                            expenseregister: [["count","Records",false],["total_expenses","Total Expense",true]],
                            expensebycategory: [["count","Categories",false],["total_expenses","Total Expense",true]],
                            workorderstatus: [["count","Work Orders",false]],
                            workorderprofitability: [["total_sales","Recorded Selling",true],["total_cost","Recorded Cost",true],["net_profit","Recorded Profit",true]]
                        };
                        const selected = perReport[key] || [];
                        for (const [field, label, currency] of selected) {
                            if (Object.prototype.hasOwnProperty.call(summary, field)) add(label, summary[field], currency);
                        }
                    }
                    const known: Array<[string, string, boolean]> = [
                        ["total_sales", "Total Sales", true],
                        ["total_paid", "Total Paid", true],
                        ["total_due", "Total Due", true],
                        ["total_debit", "Total Debit", true],
                        ["total_credit", "Total Credit", true],
                        ["closing_balance", "Closing Balance", true],
                        ["due_amount", "Outstanding", true],
                        ["invoice_count", "Invoices", false]
                    ];
                    if (!metrics.length) {
                        for (const [field, label, currency] of known) {
                            if (Object.prototype.hasOwnProperty.call(summary, field) && metrics.length < 4) {
                                add(label, summary[field], currency);
                            }
                        }
                    }
                }
                if (!metrics.length) add("Records", rows.length, false);
                universalReportSummaryHtml = `<section class="ledger-summary"
                    style="page-break-inside:avoid;break-inside:avoid;">
                    <h3>REPORT SUMMARY</h3>
                    <div class="ledger-summary-grid"
                        style="grid-template-columns:repeat(${Math.min(4, metrics.length)},minmax(0,1fr));">
                        ${metrics.slice(0, 4).map(([label, value]) => `<div>
                            <span>${this.html(label)}</span><strong>${this.html(value)}</strong>
                        </div>`).join("")}
                    </div>
                    ${typeof summary.coverage === "string" && summary.coverage.trim()
                        ? `<p style="font-size:8px;color:#6b4c19;margin:7px 0 0;line-height:1.35;overflow-wrap:anywhere;">Coverage: ${this.html(summary.coverage.slice(0, 750))}</p>`
                        : ""}
                </section>`;
            }

            const html = `<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy"
      content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
<style>
@page { size: A4 portrait; margin: 70mm 12mm 18mm; }

* {
    box-sizing: border-box;
}

html, body {
    margin: 0;
    padding: 0;
}

body {
    font-family: "Nirmala UI", "Kalpurush", "Siyam Rupali", sans-serif;
    background: #FFFFFF;
    color: #11161D;
    font-size: 11px;
    line-height: 1.48;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
}

.header {
    padding: 15px 14px 17px;
    margin-bottom: 14px;
    background: #FFFFFF;
    color: #111827;
    border-top: 5px solid #FF6A00;
    border-bottom: 1px solid #DDE3EC;
}

.brand-row {
    display: flex;
    align-items: flex-start;
    gap: 20px;
}

.brand-logo {
    width: 150px;
    min-height: 76px;
    flex: 0 0 150px;
    padding: 4px 0;
    background: #FFFFFF;
    display: flex;
    align-items: flex-start;
    justify-content: flex-start;
}

.brand-logo img {
    display: block;
    width: 100%;
    max-height: 90px;
    object-fit: contain;
    object-position: left top;
}

.brand-info {
    flex: 1;
    min-width: 0;
    padding-top: 2px;
}

.company {
    color: #172033;
    font-size: 17px;
    font-weight: 800;
    line-height: 1.3;
    margin-bottom: 6px;
    overflow-wrap: anywhere;
}

.contact-line {
    color: #586677;
    font-size: 9px;
    line-height: 1.48;
    overflow-wrap: anywhere;
}

.legal-line {
    color: #CC580A;
    font-size: 9px;
    font-weight: 650;
    line-height: 1.45;
    margin-top: 5px;
    overflow-wrap: anywhere;
}

.report-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 11px 13px;
    margin-bottom: 8px;
    border-left: 4px solid #FF6A00;
    border-radius: 3px;
    background: #F4F6F9;
}

.title {
    color: #172033;
    font-size: 16px;
    font-weight: 800;
    line-height: 1.45;
    overflow-wrap: anywhere;
}

.record-count {
    color: #E4660A;
    font-size: 10px;
    font-weight: 800;
    white-space: nowrap;
}

.meta {
    padding: 0 2px;
    margin: 0 0 14px;
    color: #778395;
    font-size: 9px;
}

table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    font-size: 10px;
    border-top: 2px solid #FF6A00;
}

thead {
    display: table-header-group;
}

tr {
    break-inside: avoid;
    page-break-inside: avoid;
}

th, td {
    border: 1px solid #D6DFE9;
    padding: 7px 7px;
    vertical-align: top;
    overflow-wrap: anywhere;
    word-break: normal;
    white-space: pre-wrap;
}

th {
    color: #536173;
    background: #F0F3F7;
    font-weight: 800;
    text-align: left;
    border-bottom-color: #C7D0DC;
}

tbody tr:nth-child(even) {
    background: #FAFBFD;
}

td.num {
    text-align: right;
    font-variant-numeric: tabular-nums;
}

.tail {
    margin-top: 12px;
    color: #8692A0;
    font-size: 9px;
}


thead tr.repeat-brand-row th.repeat-brand-cell {
    padding: 0 0 9px;
    border: 0;
    color: #11161D;
    text-align: left;
    font-weight: 400;
    background: #FFFFFF;
}

.repeat-brand-cell .header {
    margin-bottom: 7px;
}

.repeat-brand-cell .report-strip {
    margin-bottom: 5px;
}

.repeat-brand-cell .meta {
    margin-bottom: 5px;
}

.ledger-repeat-cell {
    padding-bottom: 10px !important;
}

.ledger-repeat-cell .ledger-heading {
    margin-top: 0;
    padding-top: 0;
}

.ledger-repeat-cell .ledger-info-grid {
    margin-bottom: 0;
}

.aging-asof, .report-period {
    color: #B95209;
    font-size: 9px;
    font-weight: 700;
    padding: 3px 2px;
}

.aging-cards {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
    margin: 6px 0;
}

.aging-card {
    border: 1px solid #E0E5ED;
    background: #F7F9FC;
    border-left: 2px solid #FF6A00;
    padding: 4px 6px;
    overflow-wrap: anywhere;
}

.aging-card span {
    display: block;
    font-size: 8px;
    color: #637083;
}

.aging-card strong {
    display: block;
    font-size: 10px;
    color: #18212C;
}

.aging-limitation {
    font-size: 8px;
    font-weight: 400;
    color: #657286;
    padding: 4px 1px;
}


/* SPECTRA_CUSTOMER_LEDGER_BRANDED_PDF_V1 */
.ledger-heading {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
    margin: 0 0 8px;
    padding: 8px 0;
    border-bottom: 2px solid #FF6A00;
    font-size: 10px;
    color: #26364A;
}
.ledger-heading strong { font-size: 14px; color: #172033; }
.ledger-heading div { color: #64748B; text-align: right; }
.ledger-info-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin-bottom: 12px;
    break-inside: avoid;
    page-break-inside: avoid;
}
.ledger-info-card {
    min-width: 0;
    padding: 10px;
    border: 1px solid #D9E1E9;
    border-radius: 5px;
    background: #FBFCFD;
}
.ledger-info-card h3, .ledger-summary h3 {
    color: #DE5A08;
    font-size: 10px;
    font-weight: 800;
    margin: 0 0 6px;
    letter-spacing: 0.4px;
}
.ledger-info-line {
    display: flex;
    gap: 8px;
    margin-bottom: 3px;
    line-height: 1.35;
    font-size: 9px;
}
.ledger-info-line span {
    flex: 0 0 84px;
    color: #66758A;
}
.ledger-info-line strong {
    min-width: 0;
    overflow-wrap: anywhere;
    color: #233145;
    font-weight: 600;
}
.ledger-summary {
    border: 1px solid #DCE4EE;
    background: #FAFBFE;
    border-radius: 5px;
    margin-top: 15px;
    padding: 10px;
    break-inside: avoid;
    page-break-inside: avoid;
}
.ledger-summary-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
}
.ledger-summary-grid > div { display: flex; flex-direction: column; gap: 3px; }
.ledger-summary-grid span { color: #65758A; font-size: 9px; }
.ledger-summary-grid strong { color: #1D2B3E; font-size: 12px; }
.ledger-summary-grid > div:last-child strong { color: #F97316; }
.ledger-words {
    border-top: 1px solid #E0E7F0;
    margin-top: 9px;
    padding-top: 9px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 10px;
    overflow-wrap: anywhere;
}
.ledger-words strong { color: #000000; }
.ledger-words span { color: #F97316; font-weight: 800; }
/* Customer Ledger PDF: invoice green, payment red, running balance orange. */
tbody td.ledger-invoice-value { color: #15803D; font-weight: 800; }
tbody td.ledger-payment-value { color: #C62828; font-weight: 800; }
tbody td.ledger-balance-value { color: #F97316; font-weight: 800; }

/* SPECTRA_V12_9_1_COMPACT_PRINT */
.aging-asof {
    margin: 0 0 4px;
    padding: 0;
    font-size: 9px;
    line-height: 1.25;
}

.aging-cards {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 3px;
    margin: 4px 0 6px;
}

.aging-card {
    min-height: 0;
    padding: 3px 6px;
    border: 1px solid #DFE5ED;
    border-left: 2px solid #FF6A00;
    background: #F7F9FC;
    break-inside: avoid;
}

.aging-card span {
    display: block;
    font-size: 8px;
    line-height: 1.2;
    color: #637083;
}

.aging-card strong {
    display: block;
    font-size: 10px;
    line-height: 1.25;
    color: #172033;
}

.aging-limitation {
    margin: 4px 0 9px;
    padding: 0;
    font-size: 8px;
    line-height: 1.3;
    color: #64748B;
}

.report-period {
    margin: 0 0 5px;
    padding: 0;
    font-size: 9px;
}

table {
    margin-top: 4px;
}

thead tr.column-header-row {
    break-inside: avoid;
}
</style>
</head>
<body>
${agingSummaryHtml}
${genericPeriod ? `<div class="report-period">${genericPeriod}</div>` : ""}

<table>
<thead>

<tr class="column-header-row">${headers}</tr>
</thead>
<tbody>${dataRows}${emptyRow}</tbody>
</table>
${ledgerTotalsHtml}${!isCustomerLedger ? universalReportSummaryHtml : ""}
<div class="tail">Computer Generated Report</div>
</body></html>`;

            const htmlPath = path.join(renderDir, "report.html");

            fs.writeFileSync(htmlPath, html, "utf8");

            window = new BrowserWindow({
                width: 1050,
                height: 900,
                show: false,
                webPreferences: {
                    nodeIntegration: false,
                    contextIsolation: true,
                    sandbox: true,
                    webSecurity: true
                }
            });

            window.webContents.setWindowOpenHandler(
                () => ({ action: "deny" })
            );

            await window.loadFile(htmlPath);

            await window.webContents.executeJavaScript(
                "document.fonts.ready.then(() => true)"
            );

            const headerContact = isCustomerLedger
                ? [branding.address, branding.phone, branding.email,
                    branding.website].filter(Boolean).join(" | ")
                : [branding.address, branding.phone, branding.email,
                    branding.website].filter(Boolean).join(" | ");
            const headerLegal = isCustomerLedger
                ? [
                    branding.tradeLicense ? "Trade License: " + branding.tradeLicense : "",
                    branding.tin ? "TIN: " + branding.tin : "",
                    branding.vat ? "BIN/VAT: " + branding.vat : "",
                    branding.director ? "Director: " + branding.director : "",
                    branding.proprietor ? "Proprietor: " + branding.proprietor : ""
                ].filter(Boolean).join(" | ")
                : [
                    branding.tin ? "TIN: " + branding.tin : "",
                    branding.vat ? "VAT: " + branding.vat : ""
                ].filter(Boolean).join(" | ");

            // SPECTRA_LEDGER_HEADER_LAYOUT_V3_1: single full-width Chromium header root.
            let printHeaderTemplate = `
<div style="width:calc(100% - 24mm);margin:0 12mm;box-sizing:border-box;display:block;font-family:Arial,sans-serif;">
<div style="
    width:100%;
    margin:0;
    padding-top:6px;
    border-top:2px solid #FF6A00;
    display:flex;
    align-items:center;
    font-family:'Nirmala UI',Arial,sans-serif;
    font-size:10px;
    color:#334155;
">
    <img src="${logoData}" style="
        width:138px;
        max-height:70px;
        object-fit:contain;
        margin-right:16px;
    ">
    <div style="flex:1;min-width:0;padding-top:2px;">
        
        <div style="font-size:9px;color:#CC580A;margin-top:4px;">
            ${this.html(headerLegal)}
        </div>
    </div>
    <div style="
        max-width:135px;
        text-align:right;
        font-size:11px;
        font-weight:700;
        color:#E4660A;
    ">${this.html(title)}</div>
</div>
${isCustomerLedger ? ledgerPdfRepeatHtml : ""}
</div>
`;
            // SPECTRA_STEP75_ALL_REPORT_REPEATING_HEADER_V1
            if (!isCustomerLedger) {
                const reportFilters = input?.report_filters && typeof input.report_filters === "object"
                    ? input.report_filters : {};
                const asText = (value: any) => this.text(value).trim();
                const from = asText(reportFilters.from_date);
                const to = asText(reportFilters.to_date);
                const period = from && to ? `${from} to ${to}`
                    : from ? `From ${from}` : to ? `Until ${to}` : "All dates";
                const generated = new Date().toLocaleString("en-GB", {
                    year: "numeric", month: "short", day: "2-digit",
                    hour: "2-digit", minute: "2-digit", hour12: true
                });
                const headerRows = (fields: Array<[string, any]>): string => fields
                    .filter(([, value]) => asText(value))
                    .map(([label, value]) => `<div style="display:flex;gap:5px;margin:0 0 2px;align-items:flex-start;line-height:1.12;">
                        <span style="flex:0 0 76px;color:#637083;font-size:7px;">${this.html(label)}</span>
                        <strong style="flex:1;min-width:0;overflow-wrap:anywhere;font-size:7.5px;font-weight:600;color:#233145;">${this.html(value)}</strong>
                    </div>`).join("");
                const companyHeaderFields: Array<[string, any]> = [
                    ["Company", branding.name], ["Address", branding.address],
                    ["Phone", branding.phone], ["Email", branding.email],
                    ["Website", branding.website], ["TIN", branding.tin],
                    ["BIN / VAT", branding.vat]
                ];
                const customerId = Number(reportFilters.customer_id ?? 0);
                const isCustomerReport = /customer/i.test(asText(input?.report_key) + " " + reportName);
                let contextLabel = "REPORT DETAILS";
                let contextFields: Array<[string, any]> = [
                    ["Report", title], ["Period", period], ["Records", String(rows.length)],
                    ["As of", reportFilters.as_of_date], ["Status", reportFilters.status],
                    ["Payment Method", reportFilters.payment_method],
                    ["Period Type", reportFilters.period_mode]
                ];
                if (isCustomerReport && Number.isSafeInteger(customerId) && customerId > 0) {
                    // Read-only lookup against this ISOLATED company's database.
                    // Do not use browser-provided names in legal report headers.
                    const customer = getDb().prepare(`
                        SELECT customer_code, name, company_name, contact_person,
                               mobile, email, address, billing_address,
                               delivery_address, customer_type
                        FROM customers WHERE id = ?
                    `).get(customerId) as Record<string, any> | undefined;
                    if (!customer) {
                        throw new Error("Selected customer not found. Regenerate the report.");
                    }
                    contextLabel = "CUSTOMER DETAILS";
                    contextFields = [
                        ["Customer", customer.name],
                        ["Company / Shop", customer.company_name],
                        ["Customer Code", customer.customer_code],
                        ["Contact Person", customer.contact_person],
                        ["Mobile", customer.mobile], ["Email", customer.email],
                        ["Address", customer.address],
                        ["Billing Address", customer.billing_address],
                        ["Delivery Address", customer.delivery_address],
                        ["Customer Type", customer.customer_type]
                    ];
                }
                const reportDetailCards = `<div style="font-family:Arial,'Nirmala UI',sans-serif;box-sizing:border-box;width:100%;">
                    <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;border-bottom:2px solid #FF6A00;padding:3px 0 4px;">
                        <strong style="font-size:11px;color:#172033;">${this.html(title)}</strong>
                        <span style="font-size:7.5px;color:#64748B;">Period: ${this.html(period)} | Generated: ${this.html(generated)}</span>
                    </div>
                    <div style="display:flex;gap:8px;margin-top:5px;align-items:stretch;">
                        <section style="box-sizing:border-box;width:50%;border:1px solid #D9E1E9;border-radius:4px;padding:5px;">
                            <div style="font-size:8px;font-weight:700;color:#DE5A08;margin-bottom:4px;">COMPANY DETAILS</div>
                            ${headerRows(companyHeaderFields)}
                        </section>
                        <section style="box-sizing:border-box;width:50%;border:1px solid #D9E1E9;border-radius:4px;padding:5px;">
                            <div style="font-size:8px;font-weight:700;color:#DE5A08;margin-bottom:4px;">${this.html(contextLabel)}</div>
                            ${headerRows(contextFields)}
                        </section>
                    </div>
                </div>`;
                printHeaderTemplate = `<div style="width:calc(100% - 24mm);margin:0 12mm;box-sizing:border-box;display:block;font-family:Arial,'Nirmala UI',sans-serif;">
                    <div style="width:100%;padding-top:6px;border-top:2px solid #FF6A00;display:flex;align-items:center;color:#334155;gap:12px;">
                        <img src="${logoData}" style="width:138px;max-height:70px;object-fit:contain;">
                        <div style="flex:1;min-width:0;font-size:8px;line-height:1.3;overflow-wrap:anywhere;">
                            <div style="color:#CC580A;margin-top:3px;">${this.html(headerLegal)}</div>
                        </div>
                        <div style="max-width:136px;text-align:right;font-size:11px;font-weight:700;color:#E4660A;">${this.html(title)}</div>
                    </div>
                    ${reportDetailCards}
                </div>`;
            }

            const footer = `<div style="
                width:100%;
                padding:0 12mm;
                display:flex;
                justify-content:space-between;
                font-family:Arial,sans-serif;
                font-size:8px;
                color:#697686;
            ">
                <span>${this.html(company)} | SPECTRA ERP</span>
                <span>
                    Page <span class="pageNumber"></span>
                    of <span class="totalPages"></span>
                </span>
            </div>`;

            const bytes = await window.webContents.printToPDF({
                pageSize: "A4",
                landscape: false,
                printBackground: true,
                preferCSSPageSize: true,
                displayHeaderFooter: true,
                headerTemplate: printHeaderTemplate,
                footerTemplate: footer
            });

            if (
                !bytes ||
                bytes.subarray(0, 5).toString("ascii") !== "%PDF-"
            ) {
                throw new Error(
                    "Chromium did not return a valid PDF document."
                );
            }

            fs.writeFileSync(pdfPath, bytes);

            ReportExportHistoryService.logExport({
                report_name: reportName,
                format: "PDF",
                file_path: pdfPath,
                row_count: rows.length
            });

            return {
                success: true,
                file_path: pdfPath,
                file_type: "pdf",
                row_count: rows.length
            };
        } finally {
            if (window && !window.isDestroyed()) {
                window.destroy();
            }

            fs.rmSync(renderDir, {
                recursive: true,
                force: true
            });
        }
    }
}

export default ChromiumReportPdfService;
