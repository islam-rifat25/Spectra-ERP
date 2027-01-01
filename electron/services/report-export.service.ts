import ChromiumReportPdfService from "./chromium-report-pdf.service";
import fs from "node:fs";
import path from "node:path";

import ReportStorageService
    from "./report-storage.service";

import ReportDocumentService
    from "./report-document.service";


export class ReportExportService {


    static saveAccountStatement(
        input:
            any
    ): any {


        const folder =
            ReportStorageService.getReportPath(
                "Account Statement",
                "PDF"
            );


        const fileName =
            `account-statement-${Date.now()}.json`;


        const filePath =
            path.join(
                folder,
                fileName
            );


        fs.writeFileSync(
            filePath,
            JSON.stringify(
                input ??
                {},
                null,
                2
            ),
            "utf-8"
        );


        return {
            success:
                true,

            file_path:
                filePath,
        };

    }



    static saveLiabilityLedger(
        input:
            any
    ): any {


        const folder =
            ReportStorageService.getReportPath(
                "Liability Ledger",
                "PDF"
            );


        const filePath =
            path.join(
                folder,
                `liability-ledger-${Date.now()}.json`
            );


        fs.writeFileSync(
            filePath,
            JSON.stringify(
                input ??
                {},
                null,
                2
            ),
            "utf-8"
        );


        return {
            success:
                true,

            file_path:
                filePath,
        };

    }



    static saveGenericReportPdf(
        input:
            any
    ):
        Promise<any> {

        return ChromiumReportPdfService.savePdf(input);

    }



    static saveGenericReportCsv(
        input:
            any
    ):
        any {

        return ReportDocumentService
            .saveCsv(
                input
            );

    }




    static savePayrollPayslip(
        input:
            any
    ): any {


        const folder =
            ReportStorageService.getReportPath(
                "Payroll Payslip",
                "PDF"
            );


        const fileName =
            `payslip-${Date.now()}.json`;


        const filePath =
            path.join(
                folder,
                fileName
            );


        fs.writeFileSync(
            filePath,
            JSON.stringify(
                input ??
                {},
                null,
                2
            ),
            "utf-8"
        );


        return {
            success:
                true,

            file_path:
                filePath,
        };

    }


}


export default ReportExportService;
