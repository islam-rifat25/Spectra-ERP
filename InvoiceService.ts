export type InvoiceStatus =
    | "Unpaid"
    | "Partial"
    | "Paid"
    | "Cancelled";


export interface InvoiceRow {

    sold_by?: string | null;

    id: number;

    invoice_number:
        string;

    customer_id:
        number;

    job_id?:
        number | null;

    invoice_date:
        string;

    due_date?:
        string | null;

    status:
        InvoiceStatus;

    subtotal:
        number;

    discount:
        number;

    discount_type:
        "Fixed" | "Percentage";

    tax:
        number;

    tax_rate:
        number;

    shipping:
        number;

    total_amount:
        number;

    paid_amount:
        number;

    due_amount:
        number;

    notes?:
        string | null;

    terms?:
        string | null;
}


export interface InvoiceProductInput {

    product_name:
        string;

    description:
        string;

    material_type?:
        string | null;

    service_type?:
        string | null;

    design_image_path?:
        string | null;

    quantity:
        number;

    unit?:
        string | null;

    unit_price:
        number;

    discount:
        number;

    tax:
        number;

    remarks?:
        string | null;
}


export interface InvoiceCreateInput {

    sold_by?: string | null;

    invoice_number:
        string;

    customer_id:
        number;

    job_id?:
        number | null;

    invoice_date:
        string;

    due_date?:
        string | null;

    status:
        InvoiceStatus;

    subtotal:
        number;

    discount:
        number;

    discount_type:
        "Fixed" | "Percentage";

    tax:
        number;

    tax_rate:
        number;

    shipping:
        number;

    total_amount:
        number;

    notes?:
        string | null;

    terms?:
        string | null;
}


export const InvoiceService = {

    nextNumber:
        async (): Promise<string> => {

            return window.api
                .invoices
                .nextNumber();
        },


    list:
        async (
            filters?: {
                search?: string;
                status?: InvoiceStatus;
                customer_id?: number;
                from?: string;
                to?: string;
            }
        ): Promise<InvoiceRow[]> => {

            const result =
                await window.api
                    .invoices
                    .list(
                        filters
                    );


            return Array.isArray(
                result
            )
                ? result
                : [];
        },


    create:
        async (
            invoice:
                InvoiceCreateInput,
            items:
                InvoiceProductInput[]
        ): Promise<number> => {

            return window.api
                .invoices
                .create({
                    invoice,
                    items,
                });
        },


    /* SPECTRA INVOICE UPDATE API */

    update:
        async (
            id:
                number,
            invoice:
                any,
            items?:
                InvoiceProductInput[]
        ): Promise<boolean> => {

            const result =
                await window.api
                    .invoices
                    .update({
                        id,
                        invoice,
                        items,
                    });

            return Boolean(
                result
            );
        },


    /* SPECTRA INVOICE DELETE API */

    delete:
        async (
            id:
                number
        ): Promise<boolean> => {

            const result =
                await window.api
                    .invoices
                    .delete(
                        id
                    );

            return Boolean(
                result
            );
        },


    getByIdWithItems:
        async (
            id:
                number
        ) => {

            return window.api
                .invoices
                .getByIdWithItems(
                    id
                );
        },
};
