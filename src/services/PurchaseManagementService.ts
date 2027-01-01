/* SPECTRA PURCHASE MANAGEMENT UI V1 - FRONTEND SERVICE */
function api(): any {
    const value = (window as any).api?.purchaseManagement;
    if (!value) throw new Error("Purchase Management API is not loaded. Fully restart Electron.");
    return value;
}

export const PurchaseManagementService = {
    dashboard: () => api().dashboard(),
    lookups: () => api().lookups(),
    listPurchases: (input:any={}) => api().listPurchases(input),
    getPurchase: (id:number) => api().getPurchase(id),
    savePurchase: (input:any) => api().savePurchase(input),
    postPurchase: (id:number) => api().postPurchase(id),
    cancelPurchase: (id:number) => api().cancelPurchase(id),
    listMaterials: (input:any={}) => api().listMaterials(input),
    createMaterial: (input:any) => api().createMaterial(input),
    listSupplierPayments: (input:any={}) => api().listSupplierPayments(input),
    createSupplierPayment: (input:any) => api().createSupplierPayment(input),
    cancelSupplierPayment: (id:number) => api().cancelSupplierPayment(id),
    listMaterialIssues: (input:any={}) => api().listMaterialIssues(input),
    createMaterialIssue: (input:any) => api().createMaterialIssue(input),
    cancelMaterialIssue: (id:number) => api().cancelMaterialIssue(id),
};
export default PurchaseManagementService;