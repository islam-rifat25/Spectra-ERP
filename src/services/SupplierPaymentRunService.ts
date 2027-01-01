/* SPECTRA SUPPLIER PAYMENT RUN V1 - FRONTEND */
function api():any{const x=(window as any).api?.supplierPaymentRun;if(!x)throw new Error("Supplier Payment Run API is not loaded. Fully restart Electron.");return x;}
export const SupplierPaymentRunService={
 lookups:()=>api().lookups(),forecast:(x:any={})=>api().forecast(x),list:(x:any={})=>api().list(x),get:(id:number)=>api().get(id),
 create:(x:any)=>api().create(x),approve:(id:number)=>api().approve(id),execute:(id:number)=>api().execute(id),cancel:(id:number)=>api().cancel(id)
};
export default SupplierPaymentRunService;