import {
    ipcMain,
} from "electron";

import {
    CustomerService,
} from "../services/customer.service";

import {
    CustomerIntelligenceService,
} from "../services/customer-intelligence.service";


import {
    CustomerPerformanceService,
} from "../services/customer-performance.service";


import {
    CustomerReviewService,
} from "../services/customer-review.service";


import {
    CustomerComplaintService,
} from "../services/customer-complaint.service";


import {
    CustomerComplaintProductService,
} from "../services/customer-complaint-product.service";

import {
    CustomerApprovalService,
} from "../services/customer-approval.service";

import {
    getAuthServiceInstance,
} from "./auth.ipc";


export function registerCustomerIPC():
    void {


    ipcMain.handle(
        "customers:getHealth",
        async () => {

            return CustomerIntelligenceService
                .getCustomerHealth();

        }
    );



    ipcMain.handle(
        "customers:generateFollowups",
        async () => {

            return CustomerIntelligenceService
                .generateFollowups();

        }
    );



    ipcMain.handle(
        "customers:getRiskCustomers",
        async () => {

            return CustomerIntelligenceService
                .getCustomerHealth()
                .filter(
                    (
                        item:any
                    ) =>
                        item.riskLevel !== "LOW"
                );

        }
    );



    CustomerApprovalService
        .ensureSchema();




    ipcMain.handle(
        "customers:getComplaintProducts",
        async (
            _event,
            customerId:number
        ) => {


            return CustomerComplaintProductService
                .getProductsByCustomer(
                    Number(customerId)
                );


        }
    );



    ipcMain.handle(
        "customers:createComplaint",
        async (
            _event,
            payload
        ) => {

            return CustomerComplaintService
                .createComplaint(
                    payload
                );

        }
    );



    ipcMain.handle(
        "customers:getComplaints",
        async () => {

            return CustomerComplaintService
                .getComplaints();

        }
    );



    ipcMain.handle(
        "customers:getCustomerComplaints",
        async (
            _event,
            customerId:number
        ) => {

            return CustomerComplaintService
                .getCustomerComplaints(
                    Number(customerId)
                );

        }
    );



    ipcMain.handle(
        "customers:updateComplaintStatus",
        async (
            _event,
            payload
        ) => {

            return CustomerComplaintService
                .updateComplaintStatus(
                    Number(payload.id),
                    String(payload.status),
                    String(payload.solution || "")
                );

        }
    );



    ipcMain.handle(
        "customers:getOpenComplaints",
        async () => {

            return CustomerComplaintService
                .getOpenComplaints();

        }
    );



    ipcMain.handle(
        "customers:getComplaintSummary",
        async () => {

            return CustomerComplaintService
                .getComplaintSummary();

        }
    );




    ipcMain.handle(
        "customers:createReview",
        async (
            _event,
            payload
        ) => {


            return CustomerReviewService
                .createReview(
                    payload
                );


        }
    );



    ipcMain.handle(
        "customers:getReviews",
        async (
            _event,
            customerId:number
        ) => {


            return CustomerReviewService
                .getReviews(
                    Number(customerId)
                );


        }
    );



    ipcMain.handle(
        "customers:getReviewSummary",
        async (
            _event,
            customerId:number
        ) => {


            return CustomerReviewService
                .getReviewSummary(
                    Number(customerId)
                );


        }
    );



    ipcMain.handle(
        "customers:getLowRatingReviews",
        async () => {


            return CustomerReviewService
                .getLowRatingReviews();


        }
    );




    ipcMain.handle(
        "customers:getPerformance",
        async () => {

            return CustomerPerformanceService
                .getRanking();

        }
    );



    ipcMain.handle(
        "customers:calculatePerformance",
        async () => {

            return CustomerPerformanceService
                .calculateAllCustomers();

        }
    );



    ipcMain.handle(
        "customers:getCustomerScore",
        async (
            _event,
            customerId:number
        ) => {

            return CustomerPerformanceService
                .analyzeCustomer(
                    Number(customerId)
                );

        }
    );



    const actor =
        () =>
            getAuthServiceInstance()
                .currentUser();


    /* =======================================================
       ADD REQUEST
    ======================================================= */

    ipcMain.handle(
        "customers:create",
        async (
            _event,
            customer
        ) => {

            return CustomerApprovalService
                .requestAdd(
                    customer,
                    actor()
                );
        }
    );


    /* =======================================================
       EDIT REQUEST
    ======================================================= */

    ipcMain.handle(
        "customers:update",
        async (
            _event,
            id: number,
            customer
        ) => {

            return CustomerApprovalService
                .requestEdit(
                    Number(id),
                    customer,
                    actor()
                );
        }
    );


    /* =======================================================
       DELETE REQUEST
    ======================================================= */

    ipcMain.handle(
        "customers:delete",
        async (
            _event,
            id: number
        ) => {

            return CustomerApprovalService
                .requestDelete(
                    Number(id),
                    actor()
                );
        }
    );


    /* =======================================================
       DEACTIVATE
       Direct deactivation is blocked.
    ======================================================= */

    ipcMain.handle(
        "customers:deactivate",
        async () => {

            return {
                success: false,
                message:
                    "Direct deactivation is disabled. Customer changes require Super Admin approval.",
            };
        }
    );


    /* =======================================================
       APPROVAL CENTER
    ======================================================= */

    ipcMain.handle(
        "customers:pendingChanges",
        async () => {

            return CustomerApprovalService
                .pendingChanges(
                    actor()
                );
        }
    );


    ipcMain.handle(
        "customers:approvalCount",
        async () => {

            return CustomerApprovalService
                .approvalCount(
                    actor()
                );
        }
    );


    ipcMain.handle(
        "customers:approveChange",
        async (
            _event,
            requestId: number
        ) => {

            return CustomerApprovalService
                .approve(
                    Number(
                        requestId
                    ),
                    actor()
                );
        }
    );


    ipcMain.handle(
        "customers:rejectChange",
        async (
            _event,
            payload: {
                requestId: number;
                reason?: string;
            }
        ) => {

            return CustomerApprovalService
                .reject(
                    Number(
                        payload.requestId
                    ),
                    payload.reason,
                    actor()
                );
        }
    );


    /* =======================================================
       READ OPERATIONS
    ======================================================= */

    ipcMain.handle(
        "customers:getById",
        async (
            _event,
            id: number
        ) => {

            return CustomerService
                .getById(id);
        }
    );


    ipcMain.handle(
        "customers:getAll",
        async () => {

            return CustomerService
                .getAll();
        }
    );


    ipcMain.handle(
        "customers:search",
        async (
            _event,
            filters
        ) => {

            return CustomerService
                .search(filters);
        }
    );


    ipcMain.handle(
        "customers:ledger",
        async (
            _event,
            customerId: number
        ) => {

            return CustomerService
                .ledger(
                    customerId
                );
        }
    );
}