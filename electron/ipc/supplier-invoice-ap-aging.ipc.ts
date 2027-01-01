import {
    ipcMain,
} from "electron";

import SupplierInvoiceApAgingService
    from "../services/supplier-invoice-ap-aging.service";


/* SPECTRA SUPPLIER INVOICE AP AGING & PAYMENT DUE REPORT V1 - IPC */


export function registerSupplierInvoiceApAgingIPC() {

    ipcMain.handle(
        "supplier-invoice-ap-aging:lookups",
        () =>
            SupplierInvoiceApAgingService
                .lookups()
    );

    ipcMain.handle(
        "supplier-invoice-ap-aging:report",
        (
            _event,
            input:
                any
        ) =>
            SupplierInvoiceApAgingService
                .report(
                    input
                    ??
                    {}
                )
    );
}


export default registerSupplierInvoiceApAgingIPC;