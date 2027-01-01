/* SPECTRA SUPPLIER PAYMENT APPROVAL MATRIX & MAKER-CHECKER V1 - FRONTEND */
function api():any{const x=(window as any).api?.supplierPaymentApproval;if(!x)throw new Error("Supplier Payment Approval API is not loaded. Fully restart Electron.");return x;}
export const SupplierPaymentApprovalService={
 lookups:()=>api().lookups(),matrix:()=>api().matrix(),saveMatrixRule:(x:any)=>api().matrixSave(x),deleteMatrixRule:(id:number)=>api().matrixDelete(id),
 queue:()=>api().queue(),mine:()=>api().mine(),history:()=>api().history(),details:(id:number)=>api().details(id),
 approve:(id:number,x:any)=>api().approve(id,x),reject:(id:number,x:any)=>api().reject(id,x),withdraw:(id:number,x:any)=>api().withdraw(id,x)
};
export default SupplierPaymentApprovalService;