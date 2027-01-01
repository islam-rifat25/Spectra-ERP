/*
 * SPECTRA ERP - REPORTS CORE REGISTRY
 * PHASE 2A V3
 *
 * Permanent 33-report catalog.
 * No fake financial report output is generated here.
 */

export const REPORT_CATEGORIES = [
    "Customer",
    "Sales",
    "Payments",
    "Supplier",
    "Purchase",
    "Inventory",
    "Finance",
    "Expense",
    "Work Order",
    "Employee",
    "Management",
    "Audit",
] as const;


export type ReportCategory =
    typeof REPORT_CATEGORIES[number];


export type EmbeddedReportKey =
    | "customerLedger"
    | "customerOutstanding"
    | "supplierLedger"
    | "accountStatement";


export type ReportCatalogKey =
    | "customerLedger"
    | "customerOutstanding"
    | "customerAging"
    | "customerStatement"
    | "invoiceRegister"
    | "salesSummary"
    | "salesByCustomer"
    | "salesByProduct"
    | "invoiceStatus"
    | "paymentCollection"
    | "supplierLedger"
    | "supplierAging"
    | "supplierStatement"
    | "purchaseRegister"
    | "stockSummary"
    | "inventoryStockLedger"
    | "stockValuation"
    | "lowStockReorder"
    | "slowDeadStock"
    | "accountStatement"
    | "cashBook"
    | "bankBook"
    | "incomeExpenseSummary"
    | "profitLoss"
    | "cashFlow"
    | "receivablePayable"
    | "expenseRegister"
    | "expenseByCategory"
    | "workOrderStatus"
    | "workOrderProfitability"
    | "employeeSalary"
    | "businessSummary"
    | "userActivityAudit";


export type ReportExecution =
    | "embedded"
    | "route"
    | "remaining"
    | "planned";


export type ReportStatus =
    | "ready"
    | "partial"
    | "new";


export type ReportFilterKey =
    | "customer"
    | "supplier"
    | "account"
    | "dateRange"
    | "asOfDate"
    | "status"
    | "product"
    | "paymentMethod"
    | "category"
    | "stockItem"
    | "workOrder"
    | "employee"
    | "user";


export interface ReportDefinition {

    key:
        ReportCatalogKey;

    label:
        string;

    category:
        ReportCategory;

    phase:
        "Phase 2A"
        | "Phase 2B"
        | "Phase 2C"
        | "Phase 2D"
        | "Phase 2E"
        | "Phase 2F";

    status:
        ReportStatus;

    execution:
        ReportExecution;

    filters:
        readonly ReportFilterKey[];

    embeddedKey?:
        EmbeddedReportKey;

    route?:
        string;
}


export const REPORT_REGISTRY:
    readonly ReportDefinition[] = [

    /* CUSTOMER */

    {
        key:"customerLedger",
        label:"Customer Ledger",
        category:"Customer",
        phase:"Phase 2A",
        status:"ready",
        execution:"embedded",
        embeddedKey:"customerLedger",
        filters:["customer","dateRange"],
    },

    {
        key:"customerOutstanding",
        label:"Customer Outstanding",
        category:"Customer",
        phase:"Phase 2A",
        status:"ready",
        execution:"embedded",
        embeddedKey:"customerOutstanding",
        filters:["dateRange","status"],
    },

    {
        key:"customerAging",
        label:"Customer Aging / Receivable Aging",
        category:"Customer",
        phase:"Phase 2B",
        status:"ready",
        execution:"remaining",
        filters:["asOfDate","customer"],
    },

    {
        key:"customerStatement",
        label:"Customer Statement",
        category:"Customer",
        phase:"Phase 2B",
        status:"ready",
        execution:"remaining",
        filters:["customer","dateRange"],
    },


    /* SALES */

    {
        key:"invoiceRegister",
        label:"Invoice Register",
        category:"Sales",
        phase:"Phase 2B",
        status:"ready",
        execution:"remaining",
        filters:["dateRange","customer","status"],
    },

    {
        key:"salesSummary",
        label:"Daily / Monthly Sales Summary",
        category:"Sales",
        phase:"Phase 2B",
        status:"ready",
        execution:"remaining",
        filters:["dateRange"],
    },

    {
        key:"salesByCustomer",
        label:"Sales by Customer",
        category:"Sales",
        phase:"Phase 2B",
        status:"ready",
        execution:"remaining",
        filters:["dateRange","customer"],
    },

    {
        key:"salesByProduct",
        label:"Sales by Product / Item",
        category:"Sales",
        phase:"Phase 2B",
        status:"ready",
        execution:"remaining",
        filters:["dateRange","product"],
    },

    {
        key:"invoiceStatus",
        label:"Paid / Unpaid / Partial Invoice Report",
        category:"Sales",
        phase:"Phase 2B",
        status:"ready",
        execution:"remaining",
        filters:["dateRange","customer","status"],
    },


    /* PAYMENTS */

    {
        key:"paymentCollection",
        label:"Customer Payment Collection Report",
        category:"Payments",
        phase:"Phase 2B",
        status:"ready",
        execution:"remaining",
        filters:["dateRange","customer","paymentMethod"],
    },


    /* SUPPLIER */

    {
        key:"supplierLedger",
        label:"Supplier Ledger",
        category:"Supplier",
        phase:"Phase 2A",
        status:"ready",
        execution:"embedded",
        embeddedKey:"supplierLedger",
        filters:["supplier","dateRange"],
    },

    {
        key:"supplierAging",
        label:"Supplier Payable / AP Aging",
        category:"Supplier",
        phase:"Phase 2A",
        status:"ready",
        execution:"route",
        route:"/ap-aging",
        filters:["supplier","asOfDate","status"],
    },

    {
        key:"supplierStatement",
        label:"Supplier Statement",
        category:"Supplier",
        phase:"Phase 2C",
        status:"ready",
        execution:"remaining",
        filters:["supplier","dateRange"],
    },


    /* PURCHASE */

    {
        key:"purchaseRegister",
        label:"Purchase / Supplier Invoice Register",
        category:"Purchase",
        phase:"Phase 2C",
        status:"ready",
        execution:"remaining",
        filters:["supplier","dateRange","status"],
    },


    /* INVENTORY */

    {
        key:"stockSummary",
        label:"Stock Summary",
        category:"Inventory",
        phase:"Phase 2D",
        status:"ready",
        execution:"remaining",
        filters:["stockItem","category"],
    },

    {
        key:"inventoryStockLedger",
        label:"Inventory Stock Ledger",
        category:"Inventory",
        phase:"Phase 2A",
        status:"ready",
        execution:"route",
        route:"/inventory-stock-ledger",
        filters:["stockItem","dateRange"],
    },

    {
        key:"stockValuation",
        label:"Stock Valuation",
        category:"Inventory",
        phase:"Phase 2A",
        status:"ready",
        execution:"route",
        route:"/inventory-stock-ledger",
        filters:["stockItem","category"],
    },

    {
        key:"lowStockReorder",
        label:"Low Stock / Reorder Report",
        category:"Inventory",
        phase:"Phase 2D",
        status:"ready",
        execution:"remaining",
        filters:["stockItem","category"],
    },

    {
        key:"slowDeadStock",
        label:"Slow / Dead Stock",
        category:"Inventory",
        phase:"Phase 2D",
        status:"ready",
        execution:"remaining",
        filters:["stockItem","dateRange","category"],
    },


    /* FINANCE */

    {
        key:"accountStatement",
        label:"Account Statement",
        category:"Finance",
        phase:"Phase 2A",
        status:"ready",
        execution:"embedded",
        embeddedKey:"accountStatement",
        filters:["account","dateRange"],
    },

    {
        key:"cashBook",
        label:"Cash Book",
        category:"Finance",
        phase:"Phase 2E",
        status:"partial",
        execution:"remaining",
        filters:["dateRange"],
    },

    {
        key:"bankBook",
        label:"Bank Book",
        category:"Finance",
        phase:"Phase 2E",
        status:"new",
        execution:"remaining",
        filters:["account","dateRange"],
    },

    {
        key:"incomeExpenseSummary",
        label:"Income & Expense Summary",
        category:"Finance",
        phase:"Phase 2E",
        status:"partial",
        execution:"remaining",
        filters:["dateRange"],
    },

    {
        key:"profitLoss",
        label:"Profit & Loss",
        category:"Finance",
        phase:"Phase 2E",
        status:"partial",
        execution:"remaining",
        filters:["dateRange"],
    },

    {
        key:"cashFlow",
        label:"Cash Flow",
        category:"Finance",
        phase:"Phase 2E",
        status:"new",
        execution:"remaining",
        filters:["dateRange","account"],
    },

    {
        key:"receivablePayable",
        label:"Receivable vs Payable",
        category:"Finance",
        phase:"Phase 2E",
        status:"partial",
        execution:"remaining",
        filters:["asOfDate"],
    },


    /* EXPENSE */

    {
        key:"expenseRegister",
        label:"Expense Register",
        category:"Expense",
        phase:"Phase 2E",
        status:"partial",
        execution:"remaining",
        filters:["dateRange","category"],
    },

    {
        key:"expenseByCategory",
        label:"Expense by Category",
        category:"Expense",
        phase:"Phase 2E",
        status:"partial",
        execution:"remaining",
        filters:["dateRange","category"],
    },


    /* WORK ORDER */

    {
        key:"workOrderStatus",
        label:"Work Order Status Report",
        category:"Work Order",
        phase:"Phase 2F",
        status:"partial",
        execution:"remaining",
        filters:["dateRange","status","workOrder"],
    },

    {
        key:"workOrderProfitability",
        label:"Work Order Cost & Profitability",
        category:"Work Order",
        phase:"Phase 2F",
        status:"partial",
        execution:"remaining",
        filters:["dateRange","workOrder"],
    },


    /* EMPLOYEE */

    {
        key:"employeeSalary",
        label:"Employee Payment / Salary Report",
        category:"Employee",
        phase:"Phase 2F",
        status:"ready",
        execution:"remaining",
        filters:["employee","dateRange"],
    },


    /* MANAGEMENT */

    {
        key:"businessSummary",
        label:"Business Summary / Management Report",
        category:"Management",
        phase:"Phase 2F",
        status:"ready",
        execution:"remaining",
        filters:["dateRange"],
    },


    /* AUDIT */

    {
        key:"userActivityAudit",
        label:"User Activity / Audit Report",
        category:"Audit",
        phase:"Phase 2F",
        status:"ready",
        execution:"remaining",
        filters:["dateRange","user"],
    },
];


export function getReportDefinition(
    value:
        string
): ReportDefinition {

    const found =
        REPORT_REGISTRY.find(
            report =>
                report.key === value
        );

    return (
        found
        ??
        REPORT_REGISTRY[0]
    );
}


export function getReportsByCategory(
    category:
        ReportCategory
): readonly ReportDefinition[] {

    return REPORT_REGISTRY.filter(
        report =>
            report.category === category
    );
}


/* Runtime integrity guards */

const reportKeys =
    new Set(
        REPORT_REGISTRY.map(
            report =>
                report.key
        )
    );


if (REPORT_REGISTRY.length !== 33) {

    throw new Error(
        `Reports registry must contain exactly 33 reports. Found ${REPORT_REGISTRY.length}.`
    );
}


if (reportKeys.size !== 33) {

    throw new Error(
        "Reports registry contains duplicate keys."
    );
}


if (REPORT_CATEGORIES.length !== 12) {

    throw new Error(
        `Reports registry must contain exactly 12 categories. Found ${REPORT_CATEGORIES.length}.`
    );
}
