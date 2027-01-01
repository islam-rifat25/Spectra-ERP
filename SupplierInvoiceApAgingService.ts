/* SPECTRA SUPPLIER INVOICE AP AGING & PAYMENT DUE REPORT V1 - FRONTEND */


function api():
    any {

    const value =
        (window as any)
            .api
            ?.supplierInvoiceApAging;

    if (!value) {
        throw new Error(
            "Supplier Invoice AP Aging API is not loaded. Fully restart Electron."
        );
    }

    return value;
}


export const SupplierInvoiceApAgingService = {

    lookups:
        () =>
            api()
                .lookups(),

    report:
        (
            input:
                any =
                    {}
        ) =>
            api()
                .report(
                    input
                ),
};


export default SupplierInvoiceApAgingService;