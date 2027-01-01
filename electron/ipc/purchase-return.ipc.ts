import { ipcMain } from "electron";
import PurchaseReturnService from "../services/purchase-return.service";
import { getAuthServiceInstance } from "./auth.ipc";

/* SPECTRA PURCHASE RETURN & SUPPLIER DEBIT NOTE ACCOUNTING V1 - IPC */

function actorId(): number | null {
    const user = getAuthServiceInstance().currentUser() as any;
    const id = Number(user?.id ?? 0);
    return Number.isInteger(id) && id > 0 ? id : null;
}

export function registerPurchaseReturnIPC() {
    ipcMain.handle(
        "purchase-return:returnable-purchase",
        (_event, purchaseId: any) => PurchaseReturnService.returnablePurchase(purchaseId)
    );

    ipcMain.handle(
        "purchase-return:list",
        (_event, input: any) => PurchaseReturnService.list(input ?? {})
    );

    ipcMain.handle(
        "purchase-return:create",
        (_event, input: any) => PurchaseReturnService.create(input ?? {}, actorId())
    );

    ipcMain.handle(
        "purchase-return:cancel",
        (_event, id: any) => PurchaseReturnService.cancel(id)
    );
}

export default registerPurchaseReturnIPC;