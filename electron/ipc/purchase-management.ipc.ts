import { ipcMain } from "electron";
import PurchaseManagementService from "../services/purchase-management.service";
import {
    TransactionBackupService,
} from "../services/transaction-backup.service";
import { getAuthServiceInstance } from "./auth.ipc";

/* SPECTRA PURCHASE MANAGEMENT UI V1 - IPC */

function actorId(): number | null {
    const user = getAuthServiceInstance().currentUser() as any;
    const id = Number(user?.id ?? 0);
    return Number.isInteger(id) && id > 0 ? id : null;
}

export function registerPurchaseManagementIPC() {
    ipcMain.handle("purchase-management:dashboard", () => PurchaseManagementService.dashboard());
    ipcMain.handle("purchase-management:lookups", () => PurchaseManagementService.lookups());
    ipcMain.handle("purchase-management:purchases:list", (_e, input:any) => PurchaseManagementService.listPurchases(input ?? {}));
    ipcMain.handle("purchase-management:purchases:get", (_e, id:any) => PurchaseManagementService.getPurchase(id));
    ipcMain.handle("purchase-management:purchases:save", async (_e, input:any) => {
    const result =
        await PurchaseManagementService.savePurchase(input ?? {}, actorId());

    TransactionBackupService.enqueue(
        "PURCHASE_CREATED"
    );

    return result;
});
    ipcMain.handle("purchase-management:purchases:post", (_e, id:any) => PurchaseManagementService.postPurchase(id));
    ipcMain.handle("purchase-management:purchases:cancel", (_e, id:any) => PurchaseManagementService.cancelPurchase(id));
    ipcMain.handle("purchase-management:materials:list", (_e, input:any) => PurchaseManagementService.listMaterials(input ?? {}));
    ipcMain.handle("purchase-management:materials:create", (_e, input:any) => PurchaseManagementService.createMaterial(input ?? {}, actorId()));
    ipcMain.handle("purchase-management:supplier-payments:list", (_e, input:any) => PurchaseManagementService.listSupplierPayments(input ?? {}));
    ipcMain.handle("purchase-management:supplier-payments:create", (_e, input:any) => PurchaseManagementService.createSupplierPayment(input ?? {}, actorId()));
    ipcMain.handle("purchase-management:supplier-payments:cancel", (_e, id:any) => PurchaseManagementService.cancelSupplierPayment(id));
    ipcMain.handle("purchase-management:material-issues:list", (_e, input:any) => PurchaseManagementService.listMaterialIssues(input ?? {}));
    ipcMain.handle("purchase-management:material-issues:create", (_e, input:any) => PurchaseManagementService.createMaterialIssue(input ?? {}, actorId()));
    ipcMain.handle("purchase-management:material-issues:cancel", (_e, id:any) => PurchaseManagementService.cancelMaterialIssue(id));
}

export default registerPurchaseManagementIPC;