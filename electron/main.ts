import { startWeeklyBackupScheduler } from "./services/weekly-backup.service";
import { startFullBackupScheduler } from "./services/full-backup-scheduler.service";
import {
    app,
    BrowserWindow,
    shell,
    dialog,
} from "electron";
import path from "path";
import fs from "fs";
import { SpectraLicenseService } from "./services/license.service";

import {
    closeDatabase,
} from "./db/database";

import {
    closeCompanyRegistry,
} from "./db/company-registry";

import {
    installIpcSecurityBoundary,
} from "./ipc/security";

import { getDb as getStartupDb } from "./db/database";
import JournalPostingService from "./services/journal-posting.service";
import AccountingCoreService from "./services/accounting-core.service";
import { registerDashboardIPC } from "./ipc/dashboard";
import { registerAuthIPC } from "./ipc/auth.ipc";
import { registerCompanyIPC } from "./ipc/company.ipc";
import {
    registerAutomationIPC,
    startAutomationScheduler,
} from "./ipc/automation.ipc";
import { registerSettingsIPC } from "./ipc/settings.ipc";
import { registerCustomerIPC } from "./ipc/customer.ipc";
/* SPECTRA SUPPLIER MANAGEMENT V1 */
import { registerSupplierIPC } from "./ipc/supplier.ipc";
import { registerEmployeeIpc } from "./ipc/employee.ipc";
import { registerAttendanceIPC } from "./ipc/attendance.ipc";
import { registerPrayerDutyIPC } from "./ipc/prayer-duty.ipc";
import { registerInvoiceIPC } from "./ipc/invoice.ipc";
import { registerWorkOrderIpc } from "./ipc/workorder.ipc";
import { registerAssetIpc } from "./ipc/asset.ipc";
import { registerPaymentIPC } from "./ipc/payment.ipc";
import { registerExpenseIPC } from "./ipc/expense.ipc";
import { registerFinanceIPC } from "./ipc/finance.ipc";
import { registerRbacIPC } from "./ipc/rbac.ipc";
/* SPECTRA PURCHASE MANAGEMENT UI V1 */
import { registerPurchaseManagementIPC } from "./ipc/purchase-management.ipc";
/* SPECTRA SUPPLIER CHEQUE CLEARING ACCOUNTING V1 */
import { registerSupplierChequeIPC } from "./ipc/supplier-cheque.ipc";
/* SPECTRA PURCHASE RETURN & SUPPLIER DEBIT NOTE ACCOUNTING V1 */
import { registerPurchaseReturnIPC } from "./ipc/purchase-return.ipc";
/* SPECTRA INVENTORY STOCK LEDGER & VALUATION REPORT V1 */
import { registerInventoryStockReportIPC } from "./ipc/inventory-stock-report.ipc";
/* SPECTRA PURCHASE ORDER + GRN ACCOUNTING V1 */
import { registerPurchaseOrderGrnIPC } from "./ipc/purchase-order-grn.ipc";
/* SPECTRA THREE-WAY MATCHING V1 */
import { registerThreeWayMatchingIPC } from "./ipc/three-way-matching.ipc";
/* SPECTRA SUPPLIER INVOICE AP SETTLEMENT V1 */
import { registerSupplierInvoiceApSettlementIPC } from "./ipc/supplier-invoice-ap-settlement.ipc";
/* SPECTRA SUPPLIER INVOICE AP AGING V1 */
import { registerSupplierInvoiceApAgingIPC } from "./ipc/supplier-invoice-ap-aging.ipc";
/* SPECTRA SUPPLIER PAYMENT RUN V1 */
import { registerSupplierPaymentRunIPC } from "./ipc/supplier-payment-run.ipc";
/* SPECTRA SUPPLIER PAYMENT MAKER-CHECKER V1 */
import { registerSupplierPaymentApprovalIPC } from "./ipc/supplier-payment-approval.ipc";
import { registerFinanceLedgerIPC } from "./ipc/finance-ledger.ipc";
import { registerPartnerIPC } from "./ipc/partner.ipc";

/* SPECTRA AI PHASE 1A */
import { registerSpectraAIIPC } from "./ipc/spectra-ai.ipc";
import { registerLiabilityIPC } from "./ipc/liability.ipc";
import { registerAuditLogsIPC } from "./ipc/auditlogs.ipc";
import { registerGovernanceIPC } from "./ipc/governance.ipc";
import { registerNovaNotificationIPC } from "./ipc/nova-notification.ipc";
import { registerFileIPC } from "./ipc/file.ipc";
import { startNovaComplaintAutoTrigger } from "./services/nova-complaint-auto-trigger.service";


import { 
    registerNovaComplaintIPC 
} from "./ipc/nova-complaint.ipc";



process.on("uncaughtException", console.error);
process.on("unhandledRejection", console.error);


let mainWindow: BrowserWindow | null = null;


function isAllowedExternalUrl(
    url: string
): boolean {

    try {
        const parsed = new URL(url);

        return (
            parsed.protocol === "https:"
            || parsed.protocol === "mailto:"
            || parsed.protocol === "tel:"
        );
    }
    catch {
        return false;
    }
}


function createWindow() {

    mainWindow = new BrowserWindow({
        width: 1440,
        height: 900,
        minWidth: 1100,
        minHeight: 700,
        backgroundColor: "#1A1D1F",
        autoHideMenuBar: true,
        webPreferences: {
            preload: path.join(
                __dirname,
                "preload.js"
            ),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            webSecurity: true,
            allowRunningInsecureContent: false,
        },
    });


    mainWindow.webContents
        .setWindowOpenHandler(
            ({ url }) => {

                if (isAllowedExternalUrl(url)) {
                    void shell.openExternal(url);
                }


                return {
                    action: "deny",
                };
            }
        );


    mainWindow.webContents.on(
        "will-navigate",
        (event) => {
            event.preventDefault();
        }
    );


    mainWindow.webContents.on(
        "will-attach-webview",
        (event) => {
            event.preventDefault();
        }
    );


    if (process.env.NODE_ENV === "development") {
        void mainWindow.loadURL(
            "http://localhost:5173"
        );
    }
    else {
        void mainWindow.loadFile(
            path.join(
                __dirname,
                "../dist/index.html"
            )
        );
    }

}



/* Portable pre-import bootstrap MUST set both paths before main loads.
 * No fixed G: or default C: fallback is permitted here.
 */
const requiredUserData = process.env.SPECTRA_STORAGE_USERDATA;
const requiredSessionData = process.env.SPECTRA_STORAGE_SESSIONDATA;
const comparable = (value: string) => path.win32.normalize(value).toLowerCase();
if (!requiredUserData || !requiredSessionData ||
    comparable(app.getPath("userData")) !== comparable(requiredUserData) ||
    comparable(app.getPath("sessionData")) !== comparable(requiredSessionData)) {
    throw new Error("Portable SPECTRA pre-import storage binding missing");
}
/* END SPECTRA PORTABLE STORAGE BINDING */

app.whenReady()
.then(()=>{

    console.log("ELECTRON READY");
    console.log(
        "USER DATA:",
        app.getPath("userData")
    );

    /*
     * Production local mode:
     * Product Key enforcement disabled.
     * Application startup continues without license activation.
     */

    const licenseState =
        SpectraLicenseService
            .validateInstalledLicense();

    console.log(
        "LICENSE STATUS:",
        licenseState.valid
            ? "VALID"
            : "LOCAL MODE"
    );

    installIpcSecurityBoundary();

    /* SPECTRA ACCOUNTING CORE STARTUP */
    AccountingCoreService.ensureSchema();

    /* SPECTRA JOURNAL STARTUP BOUNDARY V6D4E */
    JournalPostingService.ensureSchema(
        getStartupDb()
    );


    registerDashboardIPC();
    registerAuthIPC();
    registerCompanyIPC();
    registerAutomationIPC();
    startAutomationScheduler();
    startWeeklyBackupScheduler();
    startFullBackupScheduler();
    registerSettingsIPC();
    registerCustomerIPC();
    /* SPECTRA SUPPLIER MANAGEMENT V1 */
    registerSupplierIPC();
    registerEmployeeIpc();
    registerAttendanceIPC();
    registerPrayerDutyIPC();
    registerInvoiceIPC();
    registerWorkOrderIpc();
    registerAssetIpc();
    registerPaymentIPC();
    registerExpenseIPC();
    registerFinanceIPC();
    registerRbacIPC();
    /* SPECTRA PURCHASE MANAGEMENT UI V1 */
    registerPurchaseManagementIPC();
    /* SPECTRA SUPPLIER CHEQUE CLEARING ACCOUNTING V1 */
    registerSupplierChequeIPC();
    /* SPECTRA PURCHASE RETURN & SUPPLIER DEBIT NOTE ACCOUNTING V1 */
    registerPurchaseReturnIPC();
    /* SPECTRA INVENTORY STOCK LEDGER & VALUATION REPORT V1 */
    registerInventoryStockReportIPC();
    /* SPECTRA PURCHASE ORDER + GRN ACCOUNTING V1 */
    registerPurchaseOrderGrnIPC();
    /* SPECTRA THREE-WAY MATCHING V1 */
    registerThreeWayMatchingIPC();
    /* SPECTRA SUPPLIER INVOICE AP SETTLEMENT V1 */
    registerSupplierInvoiceApSettlementIPC();
    /* SPECTRA SUPPLIER INVOICE AP AGING V1 */
    registerSupplierInvoiceApAgingIPC();
    /* SPECTRA SUPPLIER PAYMENT RUN V1 */
    registerSupplierPaymentRunIPC();
    /* SPECTRA SUPPLIER PAYMENT MAKER-CHECKER V1 */
    registerSupplierPaymentApprovalIPC();
    registerFinanceLedgerIPC();
    registerPartnerIPC();

/* SPECTRA AI PHASE 1A */
    registerSpectraAIIPC();
    registerLiabilityIPC();
    registerAuditLogsIPC();
    registerGovernanceIPC();


    registerNovaComplaintIPC();
    registerNovaNotificationIPC();
    registerFileIPC();
    startNovaComplaintAutoTrigger();



    console.log("ALL IPC REGISTERED");


    createWindow();

});


app.on(
    "window-all-closed",
    ()=>{
        if(process.platform!=="darwin")
            app.quit();
    }
);


app.on(
    "before-quit",
    () => {
        closeDatabase();
        closeCompanyRegistry();
    }
);

