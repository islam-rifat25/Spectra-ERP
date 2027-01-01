import { ipcMain } from "electron";
import PurchaseOrderGrnService from "../services/purchase-order-grn.service";
import { getAuthServiceInstance } from "./auth.ipc";
/* SPECTRA PURCHASE ORDER + GRN ACCOUNTING V1 - IPC */
const actor=()=>{const n=Number(getAuthServiceInstance().currentUser()?.id);return Number.isInteger(n)&&n>0?n:null;};
export function registerPurchaseOrderGrnIPC(){
 ipcMain.handle("purchase-order-grn:dashboard",()=>PurchaseOrderGrnService.dashboard());
 ipcMain.handle("purchase-order-grn:lookups",()=>PurchaseOrderGrnService.lookups());
 ipcMain.handle("purchase-order-grn:po:list",(_e,x:any)=>PurchaseOrderGrnService.listPurchaseOrders(x??{}));
 ipcMain.handle("purchase-order-grn:po:get",(_e,id:any)=>PurchaseOrderGrnService.getPurchaseOrder(id));
 ipcMain.handle("purchase-order-grn:po:save",(_e,x:any)=>PurchaseOrderGrnService.savePurchaseOrder(x??{},actor()));
 ipcMain.handle("purchase-order-grn:po:approve",(_e,id:any)=>PurchaseOrderGrnService.approvePurchaseOrder(id,actor()));
 ipcMain.handle("purchase-order-grn:po:cancel",(_e,id:any)=>PurchaseOrderGrnService.cancelPurchaseOrder(id));
 ipcMain.handle("purchase-order-grn:grn:list",(_e,x:any)=>PurchaseOrderGrnService.listGoodsReceipts(x??{}));
 ipcMain.handle("purchase-order-grn:grn:get",(_e,id:any)=>PurchaseOrderGrnService.getGoodsReceipt(id));
 ipcMain.handle("purchase-order-grn:grn:save",(_e,x:any)=>PurchaseOrderGrnService.saveGoodsReceipt(x??{},actor()));
 ipcMain.handle("purchase-order-grn:grn:post",(_e,id:any)=>PurchaseOrderGrnService.postGoodsReceipt(id,actor()));
 ipcMain.handle("purchase-order-grn:grn:cancel",(_e,id:any)=>PurchaseOrderGrnService.cancelGoodsReceipt(id,actor()));
 ipcMain.handle("purchase-order-grn:grn:convert",(_e,id:any)=>PurchaseOrderGrnService.convertGoodsReceiptToPurchase(id,actor()));
}
export default registerPurchaseOrderGrnIPC;