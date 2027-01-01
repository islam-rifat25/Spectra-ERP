/* SPECTRA SUPPLIER CHEQUE CLEARING ACCOUNTING V1 - FRONTEND */

function api(): any {
    const value = (window as any).api?.supplierCheque;
    if (!value) {
        throw new Error("Supplier Cheque API is not loaded. Fully restart Electron.");
    }
    return value;
}

export const SupplierChequeService = {
    list: (input: any = {}) => api().list(input),
    issue: (input: any) => api().issue(input),
    clear: (id: number, input: any) => api().clear(id, input),
    bounce: (id: number, input: any) => api().bounce(id, input),
    cancel: (id: number, input: any) => api().cancel(id, input),
};

export default SupplierChequeService;
