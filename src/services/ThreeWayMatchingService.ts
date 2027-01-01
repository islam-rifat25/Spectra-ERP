/* SPECTRA PO / GRN / SUPPLIER INVOICE THREE-WAY MATCHING V1 - FRONTEND */
function api():any{
    const x=(window as any).api?.threeWayMatching;
    if(!x)throw new Error("Three-Way Matching API is not loaded. Fully restart Electron.");
    return x;
}
export const ThreeWayMatchingService={
    dashboard:()=>api().dashboard(),
    lookups:()=>api().lookups(),
    list:(input:any={})=>api().list(input),
    get:(id:number)=>api().get(id),
    grnContext:(grnId:number,excludeId:number=0)=>api().grnContext(grnId,excludeId),
    save:(input:any)=>api().save(input),
    submit:(id:number)=>api().submit(id),
    approveException:(id:number,note:string)=>api().approveException(id,note),
    cancel:(id:number)=>api().cancel(id)
};
export default ThreeWayMatchingService;