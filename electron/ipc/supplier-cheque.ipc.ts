import { ipcMain } from "electron";
import SupplierChequeService from "../services/supplier-cheque.service";
import { getAuthServiceInstance } from "./auth.ipc";

/* SPECTRA SUPPLIER CHEQUE CLEARING ACCOUNTING V1 - IPC */

function actorId(): number | null {
    const user = getAuthServiceInstance().currentUser() as any;
    const id = Number(user?.id ?? 0);
    return Number.isInteger(id) && id > 0 ? id : null;
}

export function registerSupplierChequeIPC() {
    ipcMain.handle("supplier-cheque:list", (_event, input: any) => SupplierChequeService.list(input ?? {}));
    ipcMain.handle("supplier-cheque:issue", (_event, input: any) => SupplierChequeService.issue(input ?? {}, actorId()));
    ipcMain.handle("supplier-cheque:clear", (_event, id: any, input: any) => SupplierChequeService.clear(id, input ?? {}, actorId()));
    ipcMain.handle("supplier-cheque:bounce", (_event, id: any, input: any) => SupplierChequeService.bounce(id, input ?? {}, actorId()));
    ipcMain.handle("supplier-cheque:cancel", (_event, id: any, input: any) => SupplierChequeService.cancel(id, input ?? {}, actorId()));
}

export default registerSupplierChequeIPC;
