import {ipcMain} from "electron";
import SupplierPaymentApprovalService from "../services/supplier-payment-approval.service";
import {getAuthServiceInstance} from "./auth.ipc";
/* SPECTRA SUPPLIER PAYMENT APPROVAL MATRIX & MAKER-CHECKER V1 - IPC */
function actorId(){const n=Number(getAuthServiceInstance().currentUser()?.id);if(!Number.isInteger(n)||n<=0)throw new Error("Authenticated user is required.");return n;}
export function registerSupplierPaymentApprovalIPC(){
 ipcMain.handle("supplier-payment-approval:lookups",()=>SupplierPaymentApprovalService.lookups(actorId()));
 ipcMain.handle("supplier-payment-approval:matrix",()=>SupplierPaymentApprovalService.matrix(actorId()));
 ipcMain.handle("supplier-payment-approval:matrix-save",(_e,x:any)=>SupplierPaymentApprovalService.saveMatrixRule(x??{},actorId()));
 ipcMain.handle("supplier-payment-approval:matrix-delete",(_e,id:any)=>SupplierPaymentApprovalService.deleteMatrixRule(id,actorId()));
 ipcMain.handle("supplier-payment-approval:queue",()=>SupplierPaymentApprovalService.queue(actorId()));
 ipcMain.handle("supplier-payment-approval:mine",()=>SupplierPaymentApprovalService.mySubmissions(actorId()));
 ipcMain.handle("supplier-payment-approval:history",()=>SupplierPaymentApprovalService.history(actorId()));
 ipcMain.handle("supplier-payment-approval:details",(_e,id:any)=>SupplierPaymentApprovalService.caseDetails(id,actorId()));
 ipcMain.handle("supplier-payment-approval:approve",(_e,id:any,x:any)=>SupplierPaymentApprovalService.approve(id,x??{},actorId()));
 ipcMain.handle("supplier-payment-approval:reject",(_e,id:any,x:any)=>SupplierPaymentApprovalService.reject(id,x??{},actorId()));
 ipcMain.handle("supplier-payment-approval:withdraw",(_e,id:any,x:any)=>SupplierPaymentApprovalService.withdraw(id,x??{},actorId()));
}
export default registerSupplierPaymentApprovalIPC;