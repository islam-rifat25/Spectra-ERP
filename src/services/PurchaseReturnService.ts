/* SPECTRA PURCHASE RETURN & SUPPLIER DEBIT NOTE ACCOUNTING V1 - FRONTEND */

function api(): any {
    const value = (window as any).api?.purchaseReturn;
    if (!value) {
        throw new Error("Purchase Return API is not loaded. Fully restart Electron.");
    }
    return value;
}

export const PurchaseReturnService = {
    returnablePurchase: (purchaseId: number) => api().returnablePurchase(purchaseId),
    list: (input: any = {}) => api().list(input),
    create: (input: any) => api().create(input),
    cancel: (id: number) => api().cancel(id),
};

export default PurchaseReturnService;