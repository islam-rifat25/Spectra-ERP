import { ipcMain } from "electron";
import ThreeWayMatchingService from "../services/three-way-matching.service";
import { getAuthServiceInstance } from "./auth.ipc";

/* SPECTRA PO / GRN / SUPPLIER INVOICE THREE-WAY MATCHING V1 - IPC */

const actor=()=>{
    const n=Number(getAuthServiceInstance().currentUser()?.id);
    return Number.isInteger(n)&&n>0?n:null;
};

export function registerThreeWayMatchingIPC(){
    ipcMain.handle("three-way-match:dashboard",()=>ThreeWayMatchingService.dashboard());
    ipcMain.handle("three-way-match:lookups",()=>ThreeWayMatchingService.lookups());
    ipcMain.handle("three-way-match:list",(_e,input:any)=>ThreeWayMatchingService.listInvoices(input??{}));
    ipcMain.handle("three-way-match:get",(_e,id:any)=>ThreeWayMatchingService.getInvoice(id));
    ipcMain.handle("three-way-match:grn-context",(_e,grnId:any,excludeId:any)=>ThreeWayMatchingService.grnContext(grnId,excludeId??0));
    ipcMain.handle("three-way-match:save",(_e,input:any)=>ThreeWayMatchingService.saveInvoice(input??{},actor()));
    ipcMain.handle("three-way-match:submit",(_e,id:any)=>ThreeWayMatchingService.submitAndMatch(id,actor()));
    ipcMain.handle("three-way-match:approve-exception",(_e,id:any,note:any)=>ThreeWayMatchingService.approveException(id,note,actor()));
    ipcMain.handle("three-way-match:cancel",(_e,id:any)=>ThreeWayMatchingService.cancelInvoice(id,actor()));
}

export default registerThreeWayMatchingIPC;