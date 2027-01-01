import { ipcMain } from "electron";
import SupplierInvoiceApSettlementService from "../services/supplier-invoice-ap-settlement.service";
import { getAuthServiceInstance } from "./auth.ipc";
/* SPECTRA SUPPLIER INVOICE PAYMENT AUTHORIZATION & AP SETTLEMENT V1 - IPC */
const actor=()=>{const n=Number(getAuthServiceInstance().currentUser()?.id);return Number.isInteger(n)&&n>0?n:null;};
export function registerSupplierInvoiceApSettlementIPC(){
 ipcMain.handle("supplier-invoice-ap:dashboard",()=>SupplierInvoiceApSettlementService.dashboard());
 ipcMain.handle("supplier-invoice-ap:lookups",()=>SupplierInvoiceApSettlementService.lookups());
 ipcMain.handle("supplier-invoice-ap:list",(_e,x:any)=>SupplierInvoiceApSettlementService.list(x??{}));
 ipcMain.handle("supplier-invoice-ap:details",(_e,id:any)=>SupplierInvoiceApSettlementService.details(id));
 ipcMain.handle("supplier-invoice-ap:authorize",(_e,id:any,x:any)=>SupplierInvoiceApSettlementService.authorize(id,x??{},actor()));
 ipcMain.handle("supplier-invoice-ap:revoke",(_e,id:any,x:any)=>SupplierInvoiceApSettlementService.revoke(id,x??{},actor()));
 ipcMain.handle("supplier-invoice-ap:settle",(_e,id:any,x:any)=>SupplierInvoiceApSettlementService.settle(id,x??{},actor()));
}
export default registerSupplierInvoiceApSettlementIPC;