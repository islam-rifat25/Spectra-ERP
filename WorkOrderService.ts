export type WorkOrderStatus =
    | "Draft"
    | "Pending"
    | "Approved"
    | "Running"
    | "Completed"
    | "Delivered"
    | "Cancelled";


export type WorkOrderPriority =
    | "Low"
    | "Medium"
    | "High"
    | "Urgent";


export type WorkOrderUnit =
    | "Set"
    | "Pcs";


export interface WorkOrderRow {

    id: number;

    job_number: string;

    invoice_number:
        string | null;

    customer_id:
        number | null;

    customer_code?:
        string | null;

    customer_name?:
        string | null;

    customer_company?:
        string | null;

    customer_mobile?:
        string | null;

    order_unit?:
        WorkOrderUnit | null;

    description:
        string | null;

    order_date:
        string | null;

    priority:
        WorkOrderPriority | null;

    delivery_date:
        string | null;

    status:
        WorkOrderStatus;

    remarks:
        string | null;

    created_by:
        number | null;

    created_by_name?:
        string | null;

    updated_by?:
        number | null;

    updated_by_name?:
        string | null;

    created_at:
        string;

    updated_at:
        string;
}


export interface WorkOrderSummary {

    total_orders: number;

    draft: number;

    pending: number;

    approved: number;

    running: number;

    completed: number;

    delivered: number;

    cancelled: number;
}


export interface WorkOrderInput {

    customer_id:
        number | null;

    order_date:
        string;

    priority:
        WorkOrderPriority;

    delivery_date:
        string;

    description:
        string;

    remarks:
        string;
}


export interface WorkOrderCreateFromInvoiceInput {

    invoice_number:
        string;

    order_date:
        string;

    delivery_date?:
        string | null;

    priority:
        WorkOrderPriority;

    description?:
        string | null;

    remarks?:
        string | null;
}


export const WorkOrderService = {

    nextNumber:
        async (): Promise<string> => {

            return window.api
                .workorders
                .nextNumber();
        },


    nextInvoiceNumber:
        async (): Promise<string> => {

            return window.api
                .workorders
                .nextInvoiceNumber();
        },


    list:
        async (
            filters?: {
                search?: string;
                status?: string;
                priority?: string;
                from?: string;
                to?: string;
            }
        ): Promise<WorkOrderRow[]> => {

            return window.api
                .workorders
                .list(
                    filters
                );
        },


    summary:
        async (): Promise<WorkOrderSummary> => {

            return window.api
                .workorders
                .getSummary();
        },


    create:
        async (
            input:
                WorkOrderInput
        ) => {

            return window.api
                .workorders
                .create(
                    input
                );
        },


    createFromInvoice:
        async (
            input:
                WorkOrderCreateFromInvoiceInput
        ) => {

            return window.api
                .workorders
                .createFromInvoice(
                    input
                );
        },


    getById:
        async (
            id:
                number
        ): Promise<WorkOrderRow | null> => {

            return window.api
                .workorders
                .getById(
                    id
                );
        },


    update:
        async (
            id:
                number,
            input:
                Partial<WorkOrderInput>
        ) => {

            return window.api
                .workorders
                .update({
                    id,
                    ...input,
                });
        },


    delete:
        async (
            id:
                number
        ) => {

            return window.api
                .workorders
                .delete(
                    id
                );
        },

    updateStatus:
        async (
            id:
                number,
            status:
                WorkOrderStatus
        ) => {

            return window.api
                .workorders
                .updateStatus({
                    id,
                    status,
                });
        },

};
