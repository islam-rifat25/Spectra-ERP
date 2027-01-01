import RemainingReportsService from "../services/remaining-reports.service";
import SupplierLedgerReportService from "../services/supplier-ledger-report.service";
import { ReportingService } from "../services/reporting.service";
import ReportExportService from "../services/report-export.service";
import ReportExportHistoryService from "../services/report-export-history.service";
import {
    ipcMain,
    shell,
} from "electron";

import FinanceService
    from "../services/finance.service";


export function registerFinanceIPC():
    void {

    FinanceService
        .ensureSchema();


    ipcMain.handle(
        "finance:summary",
        () =>
            FinanceService
                .summary()
    );


    ipcMain.handle(
        "finance:accounts",
        () =>
            FinanceService
                .accounts()
    );



    ipcMain.handle(
        "finance:createBankAccount",
        (
            _event,
            data:
                any
        ) =>
            FinanceService
                .createBankAccount(
                    data
                )
    );


    ipcMain.handle(
        "finance:createMobileBankingAccount",
        (
            _event,
            data:
                any
        ) =>
            FinanceService
                .createMobileBankingAccount(
                    data
                )
    );


    ipcMain.handle(
        "finance:updateBankAccount",
        (
            _event,
            input
        ) =>
            FinanceService
                .updateBankAccount(
                    input
                )
    );


    ipcMain.handle(
        "finance:updateMobileBankingAccount",
        (
            _event,
            input
        ) =>
            FinanceService
                .updateMobileBankingAccount(
                    input
                )
    );


    ipcMain.handle(
        "finance:deactivateBankAccount",
        (
            _event,
            input
        ) =>
            FinanceService
                .deactivateBankAccount(
                    input
                )
    );


    ipcMain.handle(
        "finance:deactivateMobileBankingAccount",
        (
            _event,
            input
        ) =>
            FinanceService
                .deactivateMobileBankingAccount(
                    input
                )
    );


    ipcMain.handle(
        "finance:transactions",
        (
            _event,
            limit?:
                number
        ) =>
            FinanceService
                .transactions(
                    limit
                    ??
                    500
                )
    );


    ipcMain.handle(
        "finance:transfer",
        (
            _event,
            data:
                any
        ) =>
            FinanceService
                .transfer(
                    data
                )
    );


    ipcMain.handle(
        "finance:withdraw",
        (
            _event,
            data:
                any
        ) =>
            FinanceService
                .withdraw(
                    data
                )
    );


    ipcMain.handle(
        "finance:cheques",
        () =>
            FinanceService
                .cheques()
    );


    ipcMain.handle(
        "finance:chequeDeposit",
        (
            _event,
            data:
                any
        ) =>
            FinanceService
                .depositCheque(
                    data
                )
    );


    ipcMain.handle(
        "finance:chequeClear",
        (
            _event,
            data:
                any
        ) =>
            FinanceService
                .clearCheque(
                    data
                )
    );


    ipcMain.handle(
        "finance:chequeBounce",
        (
            _event,
            data:
                any
        ) =>
            FinanceService
                .bounceCheque(
                    data
                )
    );

    /* ==========================================================
       REPORTING FOUNDATION
    ========================================================== */

    ipcMain.handle(
        "reports:catalog",
        () => {
            return ReportingService.catalog();
        }
    );


    ipcMain.handle(
        "reports:statementAccounts",
        () => {
            return ReportingService.statementAccounts();
        }
    );


    /* ==========================================================
       SPECTRA CUSTOMER LEDGER REPORT V1_1
    ========================================================== */

    ipcMain.handle(
        "reports:customerLedgerCustomers",
        () => {

            return ReportingService
                .customerLedgerCustomers();
        }
    );


    /* ==========================================================
       SPECTRA CUSTOMER OUTSTANDING REPORT V1
    ========================================================== */

    ipcMain.handle(
        "reports:customerOutstanding",
        () => {

            return ReportingService
                .customerOutstanding();
        }
    );

    ipcMain.handle(
        "reports:customerLedger",
        (
            _event,
            input:
                any
        ) => {

            return ReportingService
                .customerLedger(
                    input
                    ??
                    {}
                );
        }
    );

    /* ==========================================================
       SPECTRA SUPPLIER LEDGER IPC V1
    ========================================================== */

    ipcMain.handle(
        "reports:supplierLedgerSuppliers",
        () => {

            return SupplierLedgerReportService
                .suppliers();
        }
    );


    ipcMain.handle(
        "reports:supplierLedger",
        (
            _event,
            input:
                any
        ) => {

            return SupplierLedgerReportService
                .ledger(
                    input
                    ??
                    {}
                );
        }
    );


    ipcMain.handle(
        "reports:saveSupplierLedger",
        (
            _event,
            input:
                any
        ) => {

            return SupplierLedgerReportService
                .saveLedger(
                    input
                    ??
                    {}
                );
        }
    );


    /* ==========================================================
       SPECTRA REMAINING 11 REPORTS IPC V1
    ========================================================== */

    ipcMain.handle(
        "reports:remainingReportMeta",
        (
            _event,
            reportKey:
                any
        ) => {
            return RemainingReportsService.meta(
                reportKey
            );
        }
    );

    ipcMain.handle(
        "reports:remainingReport",
        (
            _event,
            reportKey:
                any,
            input:
                any
        ) => {
            return RemainingReportsService.run(
                reportKey,
                input
                ??
                {}
            );
        }
    );


    ipcMain.handle(
        "reports:accountStatement",
        (
            _event,
            input:
                any
        ) => {

            return ReportingService.accountStatement(
                input
            );
        }
    );




    ipcMain.handle(
        "reports:exportPdf",
        (
            _event,
            input:
                any
        ) => {

            return ReportExportService
                .saveGenericReportPdf(
                    input
                    ??
                    {}
                );

        }
    );





    ipcMain.handle(
        "reports:getExportHistory",
        (
            _event,
            limit:
                number
                =
                100
        ) => {

            return ReportExportHistoryService
                .listHistory(
                    limit
                );

        }
    );



    ipcMain.handle(
        "reports:openFolder",
        (
            _event,
            folderPath:
                string
        ) => {

            return shell.openPath(
                folderPath
            );

        }
    );



    ipcMain.handle(
        "reports:exportCsv",
        (
            _event,
            input:
                any
        ) => {

            return ReportExportService
                .saveGenericReportCsv(
                    input
                    ??
                    {}
                );

        }
    );



    ipcMain.handle(
        "reports:saveAccountStatement",
        (
            _event,
            input:
                any
        ) => {

            return ReportExportService
                .saveAccountStatement(
                    input
                    ??
                    {}
                );
        }
    );


}


export default registerFinanceIPC;
