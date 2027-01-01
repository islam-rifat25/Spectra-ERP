import {
    ipcMain,
} from "electron";

import {
    WorkOrderCoreService,
} from "../services/workorder-core.service";


import {
    WorkOrderItemProductionService,
} from "../services/workorder-item-production.service";

import {
    WorkOrderService,
} from "../services/workorder.service";

import {
    logAudit,
} from "../db/database";

import {
    getAuthServiceInstance,
} from "./auth.ipc";


export function registerWorkOrderIpc():
    void {

    console.log(
        "WORKORDER IPC REGISTERED"
    );


    WorkOrderCoreService
        .ensureSequence();


    WorkOrderItemProductionService
        .ensureSchema();


    const actor =
        () =>
            getAuthServiceInstance()
                .currentUser();


    const userId =
        () => {

            const user =
                actor();

            return user?.id
                ? Number(user.id)
                : null;
        };


    /* ========================================================
       CREATE FROM EXISTING INVOICE
    ======================================================== */

    ipcMain.handle(
        "workorders:createFromInvoice",
        async (
            _event,
            payload
        ) => {

            const result =
                WorkOrderCoreService
                    .createProductWorkOrdersFromInvoice(
                        payload,
                        userId()
                    );


            if (
                !result?.success
            ) {

                return result;
            }


            const workOrderId =
                Number(
                    result.id
                );


            if (
                !Number.isInteger(
                    workOrderId
                )
                ||
                workOrderId <= 0
            ) {

                return {
                    success: false,
                    message:
                        "Work Order was created without a valid ID.",
                };
            }


            const productSync =
                WorkOrderItemProductionService
                    .syncFromInvoice(
                        workOrderId
                    );


            logAudit(
                userId(),
                "CREATE",
                "WorkOrders",
                `Work Order created from Invoice ${result.invoice_number}`
            );


            return {
                ...result,

                product_sync:
                    productSync,
            };
        }
    );


    /* ========================================================
       CORE
    ======================================================== */

    ipcMain.handle(
        "workorders:nextNumber",
        async () => {

            return WorkOrderCoreService
                .nextNumber();
        }
    );


    ipcMain.handle(
        "workorders:nextInvoiceNumber",
        async () => {

            return WorkOrderCoreService
                .nextInvoiceNumber();
        }
    );


    ipcMain.handle(
        "workorders:create",
        async (
            _event,
            payload
        ) => {

            const result =
                WorkOrderCoreService
                    .create(
                        payload,
                        userId()
                    );


            if (
                result?.success &&
                "job_number" in result
            ) {

                logAudit(
                    userId(),
                    "CREATE",
                    "WorkOrders",
                    `Work Order created: ${result.job_number}`
                );
            }


            return result;
        }
    );


    ipcMain.handle(
        "workorders:list",
        async (
            _event,
            filters
        ) => {

            /*
             * Automatic legacy normalization runs before
             * returning the Work Order list.
             *
             * Once old multi-product Jobs are repaired,
             * future calls perform no migration writes.
             */
            try {

                const migration =
                    WorkOrderCoreService
                        .normalizeLegacyProductWorkOrders(
                            userId()
                        );

                if (
                    Number(
                        migration
                            ?.created_job_count
                        ||
                        0
                    ) > 0
                ) {

                    console.log(
                        "WORK ORDER LEGACY MIGRATION",
                        migration
                    );
                }

            } catch (
                migrationError
            ) {

                /*
                 * Do not make the whole Work Orders page
                 * unavailable if an old record cannot migrate.
                 */
                console.error(
                    "WORK ORDER LEGACY MIGRATION ERROR",
                    migrationError
                );
            }


            return WorkOrderCoreService
                .list(
                    filters
                );
        }
    );


    ipcMain.handle(
        "workorders:getById",
        async (
            _event,
            id:
                number
        ) => {

            return WorkOrderCoreService
                .getById(
                    id
                );
        }
    );


    ipcMain.handle(
        "workorders:update",
        async (
            _event,
            {
                id,
                ...payload
            }
        ) => {

            const result =
                WorkOrderCoreService
                    .update(
                        Number(id),
                        payload,
                        userId()
                    );


            if (
                result?.success
            ) {

                logAudit(
                    userId(),
                    "UPDATE",
                    "WorkOrders",
                    `Work Order updated: #${id}`
                );
            }


            return result;
        }
    );


    ipcMain.handle(
        "workorders:updateStatus",
        async (
            _event,
            payload: {
                id: number;
                status: string;
            }
        ) => {

            const result =
                WorkOrderCoreService
                    .updateStatus(
                        Number(
                            payload.id
                        ),
                        payload.status
                    );


            if (
                result?.success
            ) {

                logAudit(
                    userId(),
                    "STATUS_UPDATE",
                    "WorkOrders",
                    `Work Order #${payload.id} -> ${payload.status}`
                );
            }


            return result;
        }
    );


    ipcMain.handle(
        "workorders:delete",
        async (
            _event,
            id:
                number
        ) => {

            const result =
                WorkOrderCoreService
                    .delete(
                        Number(id)
                    );


            if (
                result?.success
            ) {

                logAudit(
                    userId(),
                    "DELETE",
                    "WorkOrders",
                    `Work Order deleted: #${id}`
                );
            }


            return result;
        }
    );


    ipcMain.handle(
        "workorders:getSummary",
        async () => {

            return WorkOrderCoreService
                .getSummary();
        }
    );


    ipcMain.handle(
        "workorders:findByCustomer",
        async (
            _event,
            customerId:
                number
        ) => {

            return WorkOrderCoreService
                .findByCustomer(
                    customerId
                );
        }
    );


    ipcMain.handle(
        "workorders:findByStatus",
        async (
            _event,
            status:
                string
        ) => {

            return WorkOrderCoreService
                .findByStatus(
                    status
                );
        }
    );


    ipcMain.handle(
        "workorders:search",
        async (
            _event,
            keyword:
                string
        ) => {

            return WorkOrderCoreService
                .search(
                    keyword
                );
        }
    );


    ipcMain.handle(
        "workorders:getByIdWithItems",
        async (
            _event,
            id:
                number
        ) => {

            return WorkOrderService
                .getByIdWithItems(
                    id
                );
        }
    );


    ipcMain.handle(
        "workorders:findByAssignedTo",
        async (
            _event,
            employeeId:
                number
        ) => {

            return WorkOrderService
                .findByAssignedTo(
                    employeeId
                );
        }
    );


    /* ========================================================
       PRODUCT PRODUCTION TRACKING
    ======================================================== */

    ipcMain.handle(
        "workorders:syncInvoiceItems",
        async (
            _event,
            jobId: number
        ) => {

            return WorkOrderItemProductionService
                .syncFromInvoice(
                    Number(jobId)
                );
        }
    );


    ipcMain.handle(
        "workorders:listProductionItems",
        async (
            _event,
            jobId: number
        ) => {

            return WorkOrderItemProductionService
                .listByWorkOrder(
                    Number(jobId)
                );
        }
    );


    ipcMain.handle(
        "workorders:updateProductionItemStatus",
        async (
            _event,
            payload: {
                itemId: number;
                status: string;
            }
        ) => {

            const result =
                WorkOrderItemProductionService
                    .updateStatus(
                        Number(
                            payload.itemId
                        ),
                        payload.status,
                        userId()
                    );


            if (
                result?.success &&
                result?.changed
            ) {

                logAudit(
                    userId(),
                    "STATUS_UPDATE",
                    "WorkOrderItems",
                    `Product #${payload.itemId} -> ${payload.status}`
                );
            }


            return result;
        }
    );


    /* ========================================================
       JOB ITEMS
       Keep old + preload-friendly aliases.
    ======================================================== */

    const addJobItem =
        (
            item:
                any
        ) => {

            const id =
                WorkOrderService
                    .addJobItem(
                        item
                    );


            logAudit(
                userId(),
                "CREATE",
                "WorkOrderItems",
                `Work Order Item created: #${id}`
            );


            return id;
        };


    ipcMain.handle(
        "workorders:addJobItem",
        async (
            _event,
            item
        ) => {

            return addJobItem(
                item
            );
        }
    );


    ipcMain.handle(
        "workorders:createJobItem",
        async (
            _event,
            item
        ) => {

            return addJobItem(
                item
            );
        }
    );


    ipcMain.handle(
        "workorders:getJobItems",
        async (
            _event,
            jobId:
                number
        ) => {

            return WorkOrderService
                .getJobItems(
                    jobId
                );
        }
    );


    ipcMain.handle(
        "workorders:updateJobItem",
        async () => {

            return {
                success: false,
                message:
                    "Job Item editing is reserved for Work Order Phase 02.",
            };
        }
    );


    ipcMain.handle(
        "workorders:deleteJobItem",
        async (
            _event,
            id:
                number
        ) => {

            const success =
                WorkOrderService
                    .deleteJobItem(
                        id
                    );


            if (success) {

                logAudit(
                    userId(),
                    "DELETE",
                    "WorkOrderItems",
                    `Work Order Item deleted: #${id}`
                );
            }


            return {
                success,
            };
        }
    );


    /* ========================================================
       ASSIGNMENTS
    ======================================================== */

    const addAssignment =
        (
            data:
                any
        ) => {

            const id =
                WorkOrderService
                    .addJobAssignment(
                        data
                    );


            logAudit(
                userId(),
                "CREATE",
                "JobAssignments",
                `Job Assignment created: #${id}`
            );


            return id;
        };


    ipcMain.handle(
        "workorders:addJobAssignment",
        async (
            _event,
            data
        ) =>
            addAssignment(
                data
            )
    );


    ipcMain.handle(
        "workorders:createJobAssignment",
        async (
            _event,
            data
        ) =>
            addAssignment(
                data
            )
    );


    ipcMain.handle(
        "workorders:getJobAssignments",
        async (
            _event,
            jobId:
                number
        ) =>
            WorkOrderService
                .getJobAssignments(
                    jobId
                )
    );


    ipcMain.handle(
        "workorders:updateJobAssignment",
        async (
            _event,
            {
                id,
                ...data
            }
        ) => {

            const success =
                WorkOrderService
                    .updateJobAssignment(
                        id,
                        data
                    );


            return {
                success,
            };
        }
    );


    ipcMain.handle(
        "workorders:deleteJobAssignment",
        async (
            _event,
            id:
                number
        ) => {

            return {
                success:
                    WorkOrderService
                        .deleteJobAssignment(
                            id
                        ),
            };
        }
    );


    /* ========================================================
       MATERIALS
    ======================================================== */

    const addMaterial =
        (
            data:
                any
        ) => {

            return WorkOrderService
                .addJobMaterial(
                    data
                );
        };


    ipcMain.handle(
        "workorders:addJobMaterial",
        async (
            _event,
            data
        ) =>
            addMaterial(
                data
            )
    );


    ipcMain.handle(
        "workorders:createJobMaterial",
        async (
            _event,
            data
        ) =>
            addMaterial(
                data
            )
    );


    ipcMain.handle(
        "workorders:getJobMaterials",
        async (
            _event,
            jobId:
                number
        ) =>
            WorkOrderService
                .getJobMaterials(
                    jobId
                )
    );


    ipcMain.handle(
        "workorders:updateJobMaterial",
        async (
            _event,
            {
                id,
                ...data
            }
        ) => {

            return {
                success:
                    WorkOrderService
                        .updateJobMaterial(
                            id,
                            data
                        ),
            };
        }
    );


    ipcMain.handle(
        "workorders:deleteJobMaterial",
        async (
            _event,
            id:
                number
        ) => {

            return {
                success:
                    WorkOrderService
                        .deleteJobMaterial(
                            id
                        ),
            };
        }
    );


    /* ========================================================
       ATTACHMENTS
    ======================================================== */

    const addAttachment =
        (
            data:
                any
        ) => {

            return WorkOrderService
                .addJobAttachment(
                    data
                );
        };


    ipcMain.handle(
        "workorders:addJobAttachment",
        async (
            _event,
            data
        ) =>
            addAttachment(
                data
            )
    );


    ipcMain.handle(
        "workorders:createJobAttachment",
        async (
            _event,
            data
        ) =>
            addAttachment(
                data
            )
    );


    ipcMain.handle(
        "workorders:getJobAttachments",
        async (
            _event,
            jobId:
                number
        ) =>
            WorkOrderService
                .getJobAttachments(
                    jobId
                )
    );


    ipcMain.handle(
        "workorders:deleteJobAttachment",
        async (
            _event,
            id:
                number
        ) => {

            return {
                success:
                    WorkOrderService
                        .deleteJobAttachment(
                            id
                        ),
            };
        }
    );


    /* ========================================================
       PROGRESS
    ======================================================== */

    const addProgress =
        (
            data:
                any
        ) => {

            return WorkOrderService
                .addJobProgress(
                    data
                );
        };


    ipcMain.handle(
        "workorders:addJobProgress",
        async (
            _event,
            data
        ) =>
            addProgress(
                data
            )
    );


    ipcMain.handle(
        "workorders:createJobProgress",
        async (
            _event,
            data
        ) =>
            addProgress(
                data
            )
    );


    ipcMain.handle(
        "workorders:getJobProgress",
        async (
            _event,
            jobId:
                number
        ) =>
            WorkOrderService
                .getJobProgress(
                    jobId
                )
    );


    ipcMain.handle(
        "workorders:updateJobProgress",
        async (
            _event,
            {
                id,
                ...data
            }
        ) => {

            return {
                success:
                    WorkOrderService
                        .updateJobProgress(
                            id,
                            data
                        ),
            };
        }
    );


    ipcMain.handle(
        "workorders:deleteJobProgress",
        async (
            _event,
            id:
                number
        ) => {

            return {
                success:
                    WorkOrderService
                        .deleteJobProgress(
                            id
                        ),
            };
        }
    );
}