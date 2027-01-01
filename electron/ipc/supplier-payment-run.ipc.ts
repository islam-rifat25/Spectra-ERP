import {ipcMain} from "electron";
import SupplierPaymentRunService from "../services/supplier-payment-run.service";
/* SPECTRA SUPPLIER PAYMENT MAKER-CHECKER V1 */
import SupplierPaymentApprovalService from "../services/supplier-payment-approval.service";
import {getAuthServiceInstance} from "./auth.ipc";
/* SPECTRA SUPPLIER PAYMENT RUN & CASH REQUIREMENT PLANNING V1 - IPC */
const actor=()=>{const n=Number(getAuthServiceInstance().currentUser()?.id);return Number.isInteger(n)&&n>0?n:null;};
export function registerSupplierPaymentRunIPC(){
 ipcMain.handle("supplier-payment-run:lookups",()=>SupplierPaymentRunService.lookups());
 ipcMain.handle("supplier-payment-run:forecast",(_e,x:any)=>SupplierPaymentRunService.forecast(x??{}));
 ipcMain.handle("supplier-payment-run:list",(_e,x:any)=>SupplierPaymentRunService.listRuns(x??{}));
 ipcMain.handle("supplier-payment-run:get",(_e,id:any)=>SupplierPaymentRunService.getRun(id));
 ipcMain.handle("supplier-payment-run:create",(_e,x:any)=>SupplierPaymentRunService.createRun(x??{},actor()));
 ipcMain.handle("supplier-payment-run:approve",(_e,id:any)=>SupplierPaymentApprovalService.submit(id,actor()));
 ipcMain.handle("supplier-payment-run:execute",(_e,id:any)=>SupplierPaymentRunService.executeRun(id,actor()));
 ipcMain.handle("supplier-payment-run:cancel",(_e,id:any)=>SupplierPaymentRunService.cancelRun(id,actor()));
}
export default registerSupplierPaymentRunIPC;