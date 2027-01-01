/* SPECTRA_STEP88_EXTENDED_REPORTS_V1
 * Read-only reporting over current-company getDb(); no schema creation or
 * write-on-read reconciliation. Totals are made exclusively from stored
 * business rows or current, posted journal rows. All queries are parameterized.
 */
import { getDb } from "../db/database";
import ExpenseService from "./expense.service";
import PurchaseCogsService from "./purchase-cogs.service";

type Column = { key: string; label: string };
type Result = {
    available: boolean; report: string; rows: any[]; columns: Column[];
    summary: Record<string, any>;
};

const LABELS: Record<string, string> = {
    cashBook: "Cash Book", bankBook: "Bank Book",
    incomeExpenseSummary: "Income & Expense Summary",
    profitLoss: "Profit & Loss", cashFlow: "Cash Flow",
    receivablePayable: "Receivable vs Payable",
    expenseRegister: "Expense Register", expenseByCategory: "Expense by Category",
    workOrderStatus: "Work Order Status Report",
    workOrderProfitability: "Work Order Cost & Profitability",
    employeeSalary: "Employee Payment / Salary Report",
    businessSummary: "Business Summary / Management Report",
    userActivityAudit: "User Activity / Audit Report",
    supplierStatement: "Supplier Statement",
    purchaseRegister: "Purchase Register",
    stockSummary: "Stock Summary Report",
    lowStockReorder: "Low Stock / Reorder Report",
    slowDeadStock: "Slow-Moving / Dead Stock Report",
};

const COLS: Record<string, Column[]> = {
    cashBook: ["date:Date", "reference:Reference", "particulars:Particulars", "inflow:Cash In", "outflow:Cash Out", "balance:Balance"].map(col),
    bankBook: ["date:Date", "account:Bank Ledger", "reference:Reference", "inflow:Bank In", "outflow:Bank Out", "balance:Movement Balance"].map(col),
    incomeExpenseSummary: ["section:Section", "account:Ledger Account", "amount:Amount"].map(col),
    profitLoss: ["section:Section", "account:Ledger Account", "amount:Amount"].map(col),
    cashFlow: ["date:Date", "account:Cash/Bank Account", "reference:Reference", "inflow:Cash In", "outflow:Cash Out"].map(col),
    receivablePayable: ["account:Ledger Account", "category:Type", "balance:Balance"].map(col),
    expenseRegister: ["date:Date", "number:Expense #", "category:Category", "payee:Payee", "method:Method", "amount:Amount"].map(col),
    expenseByCategory: ["category:Category", "records:Entries", "amount:Expense Amount"].map(col),
    workOrderStatus: ["number:Work Order", "date:Order Date", "customer:Customer", "description:Design", "status:Status", "quantity:Quantity"].map(col),
    workOrderProfitability: ["number:Work Order", "date:Order Date", "status:Status", "selling:Recorded Selling Price", "cost:Recorded Cost", "profit:Recorded Profit"].map(col),
    employeeSalary: ["date:Date", "employee:Employee Name", "type:Type", "method:Payment Method", "amount:Amount", "note:Note"].map(col),
    businessSummary: ["section:Section", "details:Metric / Description", "value:Value"].map(col),
    userActivityAudit: ["timestamp:Date & Time", "user:User", "role:Role", "module:Module", "action:Action", "outcome:Outcome", "details:Details"].map(col),
    supplierStatement: ["date:Date", "supplier:Supplier", "entry_type:Entry Type", "reference:Reference", "description:Particulars", "debit:Debit (Paid / Return)", "credit:Credit (Billed)", "balance:Running Balance"].map(col),
    purchaseRegister: ["date:Date", "number:Purchase #", "supplier:Supplier", "purchase_type:Type", "invoice_number:Supplier Inv #", "status:Status", "subtotal:Subtotal", "discount:Discount", "tax:Tax", "shipping:Shipping", "total_amount:Total"].map(col),
    stockSummary: ["material_code:Code", "material_name:Material", "unit:Unit", "opening_qty:Opening Qty", "qty_in:Stock In", "qty_out:Stock Out", "closing_qty:Closing Qty", "reorder_level:Reorder Level", "stock_value:Est. Stock Value"].map(col),
    lowStockReorder: ["material_code:Code", "material_name:Material", "unit:Unit", "closing_qty:Available Qty", "reorder_level:Reorder Level", "shortfall:Reorder Shortfall", "status:Alert Status"].map(col),
    slowDeadStock: ["material_code:Code", "material_name:Material", "unit:Unit", "closing_qty:On Hand Qty", "outflow_qty:Period Issue Qty", "last_movement_date:Last Movement", "idle_days:Idle Days", "classification:Movement Status"].map(col),
};
function col(definition: string): Column {
    const at = definition.indexOf(":");
    return { key: definition.slice(0, at), label: definition.slice(at + 1) };
}

export default class PhaseExtendedReportsService {
    static supports(key: string): boolean {
        return Object.prototype.hasOwnProperty.call(LABELS, key);
    }

    static definitions(): Record<string, { label: string; columns: Column[] }> {
        const result: Record<string, { label: string; columns: Column[] }> = {};
        for (const key of Object.keys(LABELS)) {
            result[key] = { label: LABELS[key], columns: COLS[key] };
        }
        return result;
    }

    private static query(sql: string, args: any[] = []): any[] {
        return (getDb().prepare(sql) as any).all(...args);
    }
    private static one(sql: string, args: any[] = []): any {
        return (getDb().prepare(sql) as any).get(...args);
    }
    private static number(value: any): number {
        const n = Number(value);
        if (!Number.isFinite(n)) throw new Error("Report data contains an invalid financial amount.");
        return n;
    }
    private static rounded(value: number): number {
        return Math.round((value + Number.EPSILON) * 100) / 100;
    }
    private static sum(rows: any[], field: string): number {
        return this.rounded(rows.reduce((n, row) => n + this.number(row[field]), 0));
    }
    private static date(value: any): string {
        const s = String(value ?? "").trim();
        if (!s) return "";
        if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s + "T00:00:00Z")) || new Date(s + "T00:00:00Z").toISOString().slice(0,10) !== s) {
            throw new Error("Invalid report date. Expected YYYY-MM-DD.");
        }
        return s;
    }
    private static dates(input: any, expression: string): {sql: string; args: any[]} {
        const from = this.date(input?.from_date);
        const to = this.date(input?.to_date);
        if (from && to && from > to) throw new Error("From Date must not exceed To Date.");
        const clauses: string[] = [];
        const args: any[] = [];
        if (from) { clauses.push(`date(${expression}) >= date(?)`); args.push(from); }
        if (to) { clauses.push(`date(${expression}) <= date(?)`); args.push(to); }
        return { sql: clauses.length ? " AND " + clauses.join(" AND ") : "", args };
    }
    private static has(name: string): boolean {
        return Boolean(this.one("SELECT 1 AS x FROM sqlite_master WHERE type IN ('table','view') AND name=?", [name]));
    }
    private static require(...names: string[]): void {
        const absent = names.filter(name => !this.has(name));
        if (absent.length) throw new Error("Report requires missing database source: " + absent.join(", "));
    }
    private static cards(entries: Array<[string, number]>): Array<{label:string;value:string}> {
        return entries.map(([label, value]) => ({label, value: String(value)}));
    }
    private static output(key: string, rows: any[], summary: Record<string, any>): Result {
        return {available:true, report:LABELS[key], rows, columns:COLS[key], summary:{count:rows.length,...summary}};
    }

    private static journalLines(keys: string[], input: any, dated = true): any[] {
        this.require("journal_entries", "journal_entry_lines", "chart_of_accounts");
        const range = dated ? this.dates(input, "je.entry_date") : { sql:"", args:[] as any[] };
        const placeholders = keys.map(() => "?").join(",");
        return this.query(`SELECT je.entry_date AS date, je.entry_number AS reference,
               COALESCE(NULLIF(jel.description,''),je.memo,coa.account_name,'') AS particulars,
               coa.account_name AS account, coa.system_key AS account_key,
               coa.account_type AS account_type,
               ROUND(jel.debit,2) AS debit, ROUND(jel.credit,2) AS credit,
               je.id AS journal_id, jel.id AS line_id
            FROM journal_entry_lines jel
            JOIN journal_entries je ON je.id=jel.journal_entry_id
            JOIN chart_of_accounts coa ON coa.id=jel.account_id
            WHERE je.status='Posted' AND je.is_current=1
              AND coa.system_key IN (${placeholders})${range.sql}
            ORDER BY date(je.entry_date), je.id, jel.id`, [...keys, ...range.args]);
    }

    private static bankCash(key: "cashBook"|"bankBook", input: any): Result {
        const sourceKey = key === "cashBook" ? "CASH" : "BANK";
        this.require("journal_entries","journal_entry_lines","chart_of_accounts");
        const from = this.date(input?.from_date);
        const opening = from
            ? this.query(`SELECT ROUND(jel.debit,2) AS debit, ROUND(jel.credit,2) AS credit
                FROM journal_entry_lines jel
                JOIN journal_entries je ON je.id=jel.journal_entry_id
                JOIN chart_of_accounts coa ON coa.id=jel.account_id
                WHERE je.status='Posted' AND je.is_current=1 AND coa.system_key=?
                  AND date(je.entry_date) < date(?)`, [sourceKey, from])
            : [];
        const journal = this.journalLines([sourceKey], input);
        let balance = this.rounded(opening.reduce((s, r) => s + this.number(r.debit) - this.number(r.credit), 0));
        const rows = journal.map(row => {
            const inflow = this.number(row.debit), outflow = this.number(row.credit);
            balance = this.rounded(balance + inflow - outflow);
            return {date: row.date, account:row.account, reference:row.reference,
                particulars: row.particulars, inflow, outflow, balance};
        });
        const inflow = this.sum(rows,"inflow");
        const outflow = this.sum(rows,"outflow");
        const openingBalance = this.rounded(balance - inflow + outflow);
        return this.output(key, rows, {
            opening_balance: openingBalance, total_inflow: inflow, total_outflow:outflow,
            closing_balance: balance, cards:this.cards([["Opening",openingBalance],["In",inflow],["Out",outflow],["Closing",balance]]),
            coverage:"Posted, current General Ledger cash/bank account only; not an independent reconciliation of physical cash or bank statements."
        });
    }

    private static incomeAndProfit(key: "incomeExpenseSummary"|"profitLoss", input: any): Result {
        this.require("journal_entries","journal_entry_lines","chart_of_accounts");
        const range = this.dates(input,"je.entry_date");
        const rows = this.query(`SELECT coa.account_name AS account, coa.account_type AS section,
                ROUND(SUM(CASE WHEN coa.account_type='Revenue'
                      THEN jel.credit-jel.debit ELSE jel.debit-jel.credit END),2) AS amount
            FROM journal_entry_lines jel
            JOIN journal_entries je ON je.id=jel.journal_entry_id
            JOIN chart_of_accounts coa ON coa.id=jel.account_id
            WHERE je.status='Posted' AND je.is_current=1
              AND coa.account_type IN ('Revenue','Expense','COGS')${range.sql}
            GROUP BY coa.id,coa.account_name,coa.account_type
            ORDER BY CASE coa.account_type WHEN 'Revenue' THEN 1 WHEN 'COGS' THEN 2 ELSE 3 END,coa.account_code`,range.args);
        const revenue = this.rounded(rows.filter(x=>x.section==='Revenue').reduce((n,x)=>n+this.number(x.amount),0));
        const cogs = this.rounded(rows.filter(x=>x.section==='COGS').reduce((n,x)=>n+this.number(x.amount),0));
        const expenses = this.rounded(rows.filter(x=>x.section==='Expense').reduce((n,x)=>n+this.number(x.amount),0));
        const net = this.rounded(revenue-cogs-expenses);
        return this.output(key, rows, {
            total_revenue:revenue, total_cogs:cogs, total_expenses:expenses, net_profit:net,
            cards:this.cards([["Revenue",revenue],["COGS",cogs],["Expenses",expenses],["Net",net]]),
            coverage:"Posted current journal entries only. Any unposted purchases/COGS, payroll, depreciation or other missing integrations are EXCLUDED; this is not a certified full P&L."
        });
    }

    private static cashFlow(input: any): Result {
        const journal = this.journalLines(["CASH","BANK"], input);
        const rows = journal.map(row => ({date:row.date, account:row.account, reference:row.reference,
            inflow:this.number(row.debit), outflow:this.number(row.credit)}));
        const inflow=this.sum(rows,"inflow"), outflow=this.sum(rows,"outflow");
        return this.output("cashFlow", rows, {
            total_inflow:inflow,total_outflow:outflow,net_cash_flow:this.rounded(inflow-outflow),
            cards:this.cards([["Cash/Bank In",inflow],["Cash/Bank Out",outflow],["Net Movement",this.rounded(inflow-outflow)]]),
            coverage:"Posted cash/bank GL movements, not classified into operating/investing/financing cash flows. Internal transfers appear in both In and Out; net is not double-counted."
        });
    }

    private static receivablePayable(input: any): Result {
        this.require("journal_entries","journal_entry_lines","chart_of_accounts");
        const asOf = this.date(input?.as_of_date);
        const dateExpr = asOf ? " AND date(je.entry_date)<=date(?)" : "";
        const rows = this.query(`SELECT coa.account_name AS account,
               CASE WHEN coa.system_key='AR' THEN 'Receivable' ELSE 'Payable' END AS category,
               ROUND(SUM(CASE WHEN coa.system_key='AR' THEN jel.debit-jel.credit
                       ELSE jel.credit-jel.debit END),2) AS balance
           FROM journal_entry_lines jel
           JOIN journal_entries je ON je.id=jel.journal_entry_id
           JOIN chart_of_accounts coa ON coa.id=jel.account_id
           WHERE je.status='Posted' AND je.is_current=1
             AND coa.system_key IN ('AR','AP')${dateExpr}
           GROUP BY coa.id,coa.account_name,coa.system_key
           ORDER BY coa.system_key`,asOf?[asOf]:[]);
        const ar = this.rounded(rows.filter(x=>x.category==='Receivable').reduce((n,x)=>n+this.number(x.balance),0));
        const ap = this.rounded(rows.filter(x=>x.category==='Payable').reduce((n,x)=>n+this.number(x.balance),0));
        return this.output("receivablePayable",rows,{
            receivables:ar,payables:ap,net_position:this.rounded(ar-ap),
            cards:this.cards([["Receivable",ar],["Payable",ap],["Net",this.rounded(ar-ap)]]),
            coverage:"Posted AR/AP General Ledger balances only. Unposted supplier invoices/purchases are not included; run source reconciliation before relying on this for settlement."
        });
    }

    private static expenses(key:"expenseRegister"|"expenseByCategory",input:any):Result {
        ExpenseService.ensureSchema();
        this.require("expenses","expense_categories");
        const range=this.dates(input,"e.expense_date");
        const category=String(input?.category??"").trim();
        const where=category?" AND (e.category=? OR c.name=?)":"";
        const args=[...range.args,...(category?[category,category]:[])];
        const base=`FROM expenses e LEFT JOIN expense_categories c ON c.id=e.expense_category_id
              WHERE COALESCE(e.is_active,1)=1${range.sql}${where}`;
        if(key==='expenseRegister'){
            const rows=this.query(`SELECT e.expense_date AS date, COALESCE(e.expense_number,'') AS number,
                  COALESCE(NULLIF(c.name,''),e.category,'Uncategorized') AS category,
                  COALESCE(e.payee_name,e.payee_company_name,'') AS payee,
                  COALESCE(e.payment_method,'') AS method,ROUND(e.amount,2) AS amount
                ${base} ORDER BY date(e.expense_date),e.id`,args);
            const total=this.sum(rows,"amount");
            return this.output(key,rows,{total_expenses:total,cards:this.cards([["Expense Records",rows.length],["Total Expenses",total]])});
        }
        const rows=this.query(`SELECT COALESCE(NULLIF(c.name,''),e.category,'Uncategorized') AS category,
                 COUNT(*) AS records,ROUND(SUM(e.amount),2) AS amount
                 ${base} GROUP BY COALESCE(NULLIF(c.name,''),e.category,'Uncategorized')
                 ORDER BY amount DESC,category`,args);
        const total=this.sum(rows,"amount");
        return this.output(key,rows,{total_expenses:total,cards:this.cards([["Categories",rows.length],["Total Expenses",total]])});
    }

    private static jobs(key:"workOrderStatus"|"workOrderProfitability",input:any):Result{
        this.require("jobs","customers");
        const range=this.dates(input,"COALESCE(j.order_date,j.created_at)");
        const status=String(input?.status??"All").trim();
        const allowed=["Draft","Pending","Approved","Running","Completed","Delivered","Cancelled"];
        if(status && status!=="All" && !allowed.includes(status))throw new Error("Unknown Work Order status filter.");
        const id=Number(input?.work_order_id??0);
        if(id && (!Number.isSafeInteger(id)||id<0))throw new Error("Invalid Work Order ID.");
        const filters=[range.sql]; const args:any[]=[...range.args];
        if(status && status!=="All"){filters.push(" AND j.status=?");args.push(status);}
        if(id){filters.push(" AND j.id=?");args.push(id);}
        const where=filters.join("");
        if(key==='workOrderStatus'){
            const rows=this.query(`SELECT j.job_number AS number, COALESCE(j.order_date,j.created_at) AS date,
                 COALESCE(NULLIF(c.company_name,''),c.name,'') AS customer,
                 COALESCE(j.design_name,'') AS description,j.status AS status,j.quantity AS quantity
                 FROM jobs j LEFT JOIN customers c ON c.id=j.customer_id WHERE 1=1${where}
                 ORDER BY date(COALESCE(j.order_date,j.created_at)) DESC,j.id DESC`,args);
            return this.output(key,rows,{cards:this.cards([["Work Orders",rows.length],
               ["Completed/Delivered",rows.filter(x=>x.status==='Completed'||x.status==='Delivered').length]])});
        }
        const rows=this.query(`SELECT j.job_number AS number,COALESCE(j.order_date,j.created_at) AS date,
                j.status AS status,ROUND(j.selling_price,2) AS selling,
                ROUND(j.machine_cost+j.material_cost+j.labour_cost+j.other_cost,2) AS cost,
                ROUND(j.profit,2) AS profit
            FROM jobs j WHERE 1=1${where}
            ORDER BY date(COALESCE(j.order_date,j.created_at)) DESC,j.id DESC`,args);
        for(const r of rows){
            if(Math.abs(this.rounded(this.number(r.selling)-this.number(r.cost)-this.number(r.profit)))>0.02)
                throw new Error("Work Order cost/profit does not reconcile with stored job fields.");
        }
        const selling=this.sum(rows,"selling"),cost=this.sum(rows,"cost"),profit=this.sum(rows,"profit");
        return this.output(key,rows,{total_sales:selling,total_cost:cost,net_profit:profit,
             cards:this.cards([["Recorded Selling",selling],["Recorded Cost",cost],["Recorded Profit",profit]]),
             coverage:"Recorded Work Order selling/cost estimates, not realized invoice profit; unrecorded overhead or materials excluded."});
    }

    private static employeeSalary(input: any): Result {
        this.require("employees", "employee_salary_transactions");
        const range = this.dates(input, "est.transaction_date");
        const employeeId = Number(input?.employee_id ?? 0);
        const empFilter = Number.isInteger(employeeId) && employeeId > 0 ? " AND est.employee_id = ?" : "";
        const args = [...range.args, ...(empFilter ? [employeeId] : [])];
        const rows = this.query(
            `SELECT est.transaction_date AS date,
                    COALESCE(
                        NULLIF(TRIM(e.full_name), ''),
                        NULLIF(TRIM(TRIM(COALESCE(e.first_name, '')) || ' ' || TRIM(COALESCE(e.last_name, ''))), ''),
                        'Employee #' || est.employee_id
                    ) AS employee,
                    est.transaction_type AS type,
                    est.payment_method AS method,
                    ROUND(est.amount, 2) AS amount,
                    COALESCE(est.note, '') AS note
             FROM employee_salary_transactions est
             LEFT JOIN employees e ON e.id = est.employee_id
             WHERE 1=1${range.sql}${empFilter}
             ORDER BY date(est.transaction_date) DESC, est.id DESC`,
            args
        );
        const total = this.sum(rows, "amount");
        const advances = this.sum(rows.filter(r => String(r.type || "").toUpperCase() === "ADVANCE"), "amount");
        const salaries = this.sum(rows.filter(r => String(r.type || "").toUpperCase() === "SALARY"), "amount");
        return this.output("employeeSalary", rows, {
            total_amount: total,
            total_advances: advances,
            total_salaries: salaries,
            cards: this.cards([["Total Paid", total], ["Salary", salaries], ["Advance", advances]]),
            coverage: "Recorded employee salary and advance payout transactions."
        });
    }

    private static userActivityAudit(input: any): Result {
        this.require("activity_audit_v2");
        const range = this.dates(input, "occurred_at");
        const userId = Number(input?.user_id ?? 0);
        const usernameFilter = String(input?.username ?? "").trim();
        const clauses: string[] = [];
        const extraArgs: any[] = [];
        if (Number.isInteger(userId) && userId > 0) {
            clauses.push("user_id = ?");
            extraArgs.push(userId);
        }
        if (usernameFilter) {
            clauses.push("LOWER(COALESCE(username, '')) = LOWER(?)");
            extraArgs.push(usernameFilter);
        }
        const extraSql = clauses.length ? " AND " + clauses.join(" AND ") : "";
        const rows = this.query(
            `SELECT occurred_at AS timestamp,
                    COALESCE(username, 'System') AS user,
                    COALESCE(role_name, '') AS role,
                    module,
                    action,
                    outcome,
                    COALESCE(details, '') AS details
             FROM activity_audit_v2
             WHERE 1=1${range.sql}${extraSql}
             ORDER BY id DESC
             LIMIT 500`,
            [...range.args, ...extraArgs]
        );
        const successCount = rows.filter(r => r.outcome === "SUCCESS").length;
        const failedCount = rows.length - successCount;
        return this.output("userActivityAudit", rows, {
            total_events: rows.length,
            success_count: successCount,
            failed_count: failedCount,
            cards: [
                { label: "Total Logged Events", value: String(rows.length) },
                { label: "Success", value: String(successCount) },
                { label: "Failed / Denied", value: String(failedCount) }
            ],
            coverage: "Immutable activity and security audit trail."
        });
    }

    private static businessSummary(input: any): Result {
        ExpenseService.ensureSchema();
        this.require("invoices", "expenses");
        const invRange = this.dates(input, "COALESCE(invoice_date, created_at)");
        const payRange = this.dates(input, "ip.payment_date");
        const advRange = this.dates(input, "payment_date");
        const expRange = this.dates(input, "COALESCE(expense_date, created_at)");

        const salesRow = this.one(
            `SELECT ROUND(COALESCE(SUM(total_amount),0),2) AS total
             FROM invoices
             WHERE LOWER(COALESCE(status, '')) <> 'cancelled'${invRange.sql}`,
            invRange.args
        );
        const invoicePayRow = this.has("invoice_payments")
            ? this.one(
                `SELECT ROUND(COALESCE(SUM(ip.amount),0),2) AS total
                 FROM invoice_payments ip
                 JOIN invoices i ON i.id = ip.invoice_id
                 WHERE LOWER(COALESCE(i.status, '')) <> 'cancelled'${payRange.sql}`,
                payRange.args
            )
            : { total: 0 };
        const advancePayRow = this.has("customer_advance_receipts")
            ? this.one(
                `SELECT ROUND(COALESCE(SUM(amount),0),2) AS total
                 FROM customer_advance_receipts
                 WHERE 1=1${advRange.sql}`,
                advRange.args
            )
            : { total: 0 };
        const expenseRow = this.one(
            `SELECT ROUND(COALESCE(SUM(amount),0),2) AS total
             FROM expenses
             WHERE COALESCE(is_active,1)=1${expRange.sql}`,
            expRange.args
        );
        const customerRow = this.has("customers")
            ? this.one("SELECT COUNT(*) AS count FROM customers WHERE COALESCE(is_active,1) = 1")
            : { count: 0 };
        const workOrderRow = this.has("jobs")
            ? this.one("SELECT COUNT(*) AS count FROM jobs WHERE LOWER(COALESCE(status, 'pending')) NOT IN ('completed', 'delivered', 'cancelled')")
            : { count: 0 };

        const totalSales = Number(salesRow?.total ?? 0);
        const totalCollected = this.rounded(Number(invoicePayRow?.total ?? 0) + Number(advancePayRow?.total ?? 0));
        const totalExpenses = Number(expenseRow?.total ?? 0);
        const netCash = this.rounded(totalCollected - totalExpenses);
        const customerCount = Number(customerRow?.count ?? 0);
        const workOrders = Number(workOrderRow?.count ?? 0);

        const rows = [
            { section: "Sales Revenue", details: "Total Invoiced Revenue (Active Invoices)", value: totalSales },
            { section: "Collections", details: "Invoice Payments & Customer Advances", value: totalCollected },
            { section: "Expenses", details: "Total Operating Expenses", value: totalExpenses },
            { section: "Operating Margin", details: "Net Cash (Collections minus Expenses)", value: netCash },
            { section: "Active Customers", details: "Currently Active Customer Accounts", value: customerCount },
            { section: "Active Work Orders", details: "In-progress Production Jobs", value: workOrders }
        ];

        return this.output("businessSummary", rows, {
            total_sales: totalSales,
            total_collections: totalCollected,
            total_expenses: totalExpenses,
            net_cash: netCash,
            cards: this.cards([["Total Invoiced", totalSales], ["Collected", totalCollected], ["Expenses", totalExpenses]]),
            coverage: "Executive business performance and operational summary."
        });
    }

    private static supplierStatement(input: any): Result {
        PurchaseCogsService.ensureSchema();
        this.require("suppliers", "supplier_ledger_entries");
        const supplierId = Number(input?.supplier_id ?? 0);
        const from = this.date(input?.from_date);
        const to = this.date(input?.to_date);
        if (from && to && from > to) throw new Error("From Date must not exceed To Date.");

        const clauses: string[] = [];
        const args: any[] = [];
        if (Number.isInteger(supplierId) && supplierId > 0) {
            clauses.push("sle.supplier_id = ?");
            args.push(supplierId);
        }
        if (from) {
            clauses.push("date(sle.entry_date) >= date(?)");
            args.push(from);
        }
        if (to) {
            clauses.push("date(sle.entry_date) <= date(?)");
            args.push(to);
        }
        const whereSql = clauses.length ? " AND " + clauses.join(" AND ") : "";
        const rawRows = this.query(
            `SELECT sle.id,
                    sle.supplier_id,
                    sle.entry_date AS date,
                    COALESCE(NULLIF(TRIM(s.company_name), ''), s.name, 'Supplier #' || sle.supplier_id) AS supplier,
                    COALESCE(sle.entry_type, 'Entry') AS entry_type,
                    COALESCE(sle.reference, '') AS reference,
                    COALESCE(sle.description, '') AS description,
                    ROUND(COALESCE(sle.debit, 0), 2) AS debit,
                    ROUND(COALESCE(sle.credit, 0), 2) AS credit
             FROM supplier_ledger_entries sle
             JOIN suppliers s ON s.id = sle.supplier_id
             WHERE 1=1${whereSql}
             ORDER BY sle.supplier_id, date(sle.entry_date), sle.id`,
            args
        );

        let running = 0;
        const rows = rawRows.map((row) => {
            running = this.rounded(running + Number(row.credit ?? 0) - Number(row.debit ?? 0));
            return {
                date: row.date,
                supplier: row.supplier,
                entry_type: row.entry_type,
                reference: row.reference,
                description: row.description,
                debit: row.debit,
                credit: row.credit,
                balance: running,
            };
        });
        const totalDebit = this.sum(rows, "debit");
        const totalCredit = this.sum(rows, "credit");
        const netPayable = this.rounded(totalCredit - totalDebit);
        return this.output("supplierStatement", rows, {
            total_debit: totalDebit,
            total_credit: totalCredit,
            net_payable: netPayable,
            cards: this.cards([["Total Billed", totalCredit], ["Total Paid / Debit", totalDebit], ["Net Balance", netPayable]]),
            coverage: "Supplier ledger statement across posted purchases, GRNs, payments, and returns."
        });
    }

    private static purchaseRegister(input: any): Result {
        PurchaseCogsService.ensureSchema();
        this.require("purchases", "suppliers");
        const range = this.dates(input, "p.purchase_date");
        const supplierId = Number(input?.supplier_id ?? 0);
        const status = String(input?.status ?? "").trim();
        const clauses: string[] = [];
        const args: any[] = [...range.args];
        if (Number.isInteger(supplierId) && supplierId > 0) {
            clauses.push("p.supplier_id = ?");
            args.push(supplierId);
        }
        if (status && status.toLowerCase() !== "all") {
            clauses.push("LOWER(COALESCE(p.status, '')) = LOWER(?)");
            args.push(status);
        }
        const extraSql = clauses.length ? " AND " + clauses.join(" AND ") : "";
        const rows = this.query(
            `SELECT p.purchase_date AS date,
                    COALESCE(p.purchase_number, '') AS number,
                    COALESCE(NULLIF(TRIM(s.company_name), ''), s.name, 'Supplier #' || p.supplier_id) AS supplier,
                    COALESCE(p.purchase_type, 'Inventory') AS purchase_type,
                    COALESCE(p.supplier_invoice_number, p.reference, '') AS invoice_number,
                    COALESCE(p.status, 'Draft') AS status,
                    ROUND(COALESCE(p.subtotal, 0), 2) AS subtotal,
                    ROUND(COALESCE(p.discount, 0), 2) AS discount,
                    ROUND(COALESCE(p.tax, 0), 2) AS tax,
                    ROUND(COALESCE(p.shipping, 0), 2) AS shipping,
                    ROUND(COALESCE(p.total_amount, 0), 2) AS total_amount
             FROM purchases p
             JOIN suppliers s ON s.id = p.supplier_id
             WHERE 1=1${range.sql}${extraSql}
             ORDER BY date(p.purchase_date) DESC, p.id DESC`,
            args
        );
        const totalAmount = this.sum(rows, "total_amount");
        const postedTotal = this.sum(rows.filter(r => String(r.status || "").toLowerCase() === "posted"), "total_amount");
        return this.output("purchaseRegister", rows, {
            total_purchases: totalAmount,
            posted_purchases: postedTotal,
            cards: this.cards([["Purchase Bills", rows.length], ["Posted Total", postedTotal], ["Gross Total", totalAmount]]),
            coverage: "Complete purchase bill register with supplier, status, and cost breakdown."
        });
    }

    private static stockAggregateRows(input: any) {
        PurchaseCogsService.ensureSchema();
        this.require("inventory_materials", "inventory_movements");
        const materialId = Number(input?.material_id ?? 0);
        const categoryText = String(input?.category ?? input?.search ?? "").trim().toLowerCase();
        const clauses = ["COALESCE(m.is_active, 1) = 1"];
        const args: any[] = [];
        if (Number.isInteger(materialId) && materialId > 0) {
            clauses.push("m.id = ?");
            args.push(materialId);
        }
        if (categoryText) {
            clauses.push("(LOWER(COALESCE(m.material_code,'')) LIKE ? OR LOWER(COALESCE(m.material_name,'')) LIKE ? OR LOWER(COALESCE(m.notes,'')) LIKE ?)");
            args.push(`%${categoryText}%`, `%${categoryText}%`, `%${categoryText}%`);
        }
        return this.query(
            `SELECT m.id,
                    COALESCE(m.material_code, '') AS material_code,
                    m.material_name,
                    COALESCE(m.unit, 'pcs') AS unit,
                    ROUND(COALESCE(m.opening_qty, 0), 4) AS opening_qty,
                    ROUND(COALESCE(m.opening_unit_cost, 0), 4) AS opening_unit_cost,
                    ROUND(COALESCE(m.reorder_level, 0), 4) AS reorder_level,
                    ROUND(COALESCE(SUM(im.quantity_in), 0), 4) AS qty_in,
                    ROUND(COALESCE(SUM(im.quantity_out), 0), 4) AS qty_out,
                    MAX(im.movement_date) AS last_movement_date,
                    DATE(m.created_at) AS created_date,
                    ROUND(COALESCE((
                        SELECT im2.unit_cost
                        FROM inventory_movements im2
                        WHERE im2.material_id = m.id AND im2.unit_cost > 0
                        ORDER BY date(im2.movement_date) DESC, im2.id DESC
                        LIMIT 1
                    ), m.opening_unit_cost, 0), 4) AS latest_cost
             FROM inventory_materials m
             LEFT JOIN inventory_movements im ON im.material_id = m.id
             WHERE ${clauses.join(" AND ")}
             GROUP BY m.id
             ORDER BY m.material_name ASC, m.id ASC`,
            args
        );
    }

    private static stockSummary(input: any): Result {
        const raw = this.stockAggregateRows(input);
        const rows = raw.map((r) => {
            const closingQty = this.rounded(Number(r.opening_qty) + Number(r.qty_in) - Number(r.qty_out));
            const stockValue = this.rounded(Math.max(0, closingQty) * Number(r.latest_cost || 0));
            return {
                material_code: r.material_code,
                material_name: r.material_name,
                unit: r.unit,
                opening_qty: r.opening_qty,
                qty_in: r.qty_in,
                qty_out: r.qty_out,
                closing_qty: closingQty,
                reorder_level: r.reorder_level,
                stock_value: stockValue,
            };
        });
        const totalValue = this.sum(rows, "stock_value");
        const lowCount = rows.filter(r => Number(r.reorder_level) > 0 && Number(r.closing_qty) <= Number(r.reorder_level)).length;
        return this.output("stockSummary", rows, {
            total_value: totalValue,
            low_stock_count: lowCount,
            cards: this.cards([["Active Materials", rows.length], ["Estimated Value", totalValue], ["At/Below Reorder", lowCount]]),
            coverage: "Stock position summary by raw material including receipts, issues, and estimated valuation."
        });
    }

    private static lowStockReorder(input: any): Result {
        const raw = this.stockAggregateRows(input);
        const rows = raw
            .map((r) => {
                const closingQty = this.rounded(Number(r.opening_qty) + Number(r.qty_in) - Number(r.qty_out));
                const reorderLevel = Number(r.reorder_level ?? 0);
                const shortfall = this.rounded(Math.max(0, reorderLevel - closingQty));
                const needsReorder = closingQty <= 0 || (reorderLevel > 0 && closingQty <= reorderLevel);
                const status = closingQty <= 0 ? "Out of Stock" : "Low Stock";
                return {
                    needsReorder,
                    material_code: r.material_code,
                    material_name: r.material_name,
                    unit: r.unit,
                    closing_qty: closingQty,
                    reorder_level: reorderLevel,
                    shortfall,
                    status,
                };
            })
            .filter(r => r.needsReorder)
            .map(({ needsReorder: _drop, ...row }) => row);

        const outCount = rows.filter(r => r.status === "Out of Stock").length;
        return this.output("lowStockReorder", rows, {
            alert_items: rows.length,
            out_of_stock: outCount,
            cards: this.cards([["Items Needing Reorder", rows.length], ["Out of Stock", outCount]]),
            coverage: "Active inventory materials at or below configured reorder threshold or zero stock."
        });
    }

    private static slowDeadStock(input: any): Result {
        const raw = this.stockAggregateRows(input);
        const from = this.date(input?.from_date);
        const to = this.date(input?.to_date);
        if (from && to && from > to) throw new Error("From Date must not exceed To Date.");
        const refDate = to || new Date().toISOString().slice(0, 10);

        const rows = raw
            .map((r) => {
                const closingQty = this.rounded(Number(r.opening_qty) + Number(r.qty_in) - Number(r.qty_out));
                const outRow = this.one(
                    `SELECT ROUND(COALESCE(SUM(quantity_out), 0), 4) AS qty_out
                     FROM inventory_movements
                     WHERE material_id = ?${from ? " AND date(movement_date) >= date(?)" : ""}${to ? " AND date(movement_date) <= date(?)" : ""}`,
                    [r.id, ...(from ? [from] : []), ...(to ? [to] : [])]
                );
                const periodOut = Number(outRow?.qty_out ?? 0);
                const lastDate = String(r.last_movement_date || r.created_date || refDate);
                const diffRow = this.one("SELECT CAST(MAX(0, julianday(?) - julianday(?)) AS INTEGER) AS days", [refDate, lastDate]);
                const idleDays = Number(diffRow?.days ?? 0);
                const classification = idleDays >= 90 || (periodOut === 0 && idleDays >= 60)
                    ? "Dead Stock"
                    : (idleDays >= 30 || periodOut === 0 ? "Slow Moving" : "Active");
                return {
                    material_code: r.material_code,
                    material_name: r.material_name,
                    unit: r.unit,
                    closing_qty: closingQty,
                    outflow_qty: periodOut,
                    last_movement_date: r.last_movement_date || "Never Moved",
                    idle_days: idleDays,
                    classification,
                };
            })
            .filter(r => r.closing_qty > 0)
            .sort((a, b) => b.idle_days - a.idle_days);

        const deadCount = rows.filter(r => r.classification === "Dead Stock").length;
        const slowCount = rows.filter(r => r.classification === "Slow Moving").length;
        return this.output("slowDeadStock", rows, {
            dead_count: deadCount,
            slow_count: slowCount,
            cards: this.cards([["Stocked Items", rows.length], ["Dead Stock", deadCount], ["Slow Moving", slowCount]]),
            coverage: "Stocked inventory ranked by idle age and period consumption velocity."
        });
    }

    static run(key:string,input:any={}):Result {
        if(!this.supports(key))throw new Error("Unsupported extended report key.");
        switch(key){
            case "cashBook":case "bankBook":return this.bankCash(key,input);
            case "incomeExpenseSummary":case "profitLoss":return this.incomeAndProfit(key,input);
            case "cashFlow":return this.cashFlow(input);
            case "receivablePayable":return this.receivablePayable(input);
            case "expenseRegister":case "expenseByCategory":return this.expenses(key,input);
            case "workOrderStatus":case "workOrderProfitability":return this.jobs(key,input);
            case "employeeSalary":return this.employeeSalary(input);
            case "businessSummary":return this.businessSummary(input);
            case "userActivityAudit":return this.userActivityAudit(input);
            case "supplierStatement":return this.supplierStatement(input);
            case "purchaseRegister":return this.purchaseRegister(input);
            case "stockSummary":return this.stockSummary(input);
            case "lowStockReorder":return this.lowStockReorder(input);
            case "slowDeadStock":return this.slowDeadStock(input);
            default:throw new Error("Unknown report.");
        }
    }
}
