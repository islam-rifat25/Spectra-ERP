import {
    ipcMain,
} from "electron";

import InventoryStockReportService
    from "../services/inventory-stock-report.service";


export function registerInventoryStockReportIPC(): void {


    ipcMain.handle(
        "inventory-stock-report:lookups",
        () =>
            InventoryStockReportService
                .lookups()
    );


    ipcMain.handle(
        "inventory-stock-report:report",
        (
            _event,
            input:any
        ) =>
            InventoryStockReportService
                .report(
                    input
                )
    );


}


export default registerInventoryStockReportIPC;
