export {};

declare global {

    interface Window {

        api: {

            auth: {

                login(data: {
                    username: string;
                    password: string;
                }): Promise<any>;


                signup(data: {
                    full_name: string;
                    username: string;
                    email?: string;
                    phone?: string;
                    password: string;
                }): Promise<any>;


                logout():
                    Promise<any>;


                getCurrentUser():
                    Promise<any>;


                verifySession():
                    Promise<any>;


                pendingSignups():
                    Promise<any>;


                approvalCount():
                    Promise<any>;


                assignableRoles():
                    Promise<any>;


                approveSignup(data: {
                    userId: number;
                    roleId: number;
                    designation: string;
                }): Promise<any>;


                rejectSignup(data: {
                    userId: number;
                    reason?: string;
                }): Promise<any>;

            };


            rbac: {

                getRoles():
                    Promise<any>;


                getPermissions():
                    Promise<any>;


                getRolePermissions(
                    roleId:
                        number
                ):
                    Promise<any>;


                updateRolePermissions(
                    payload:{
                        roleId:
                            number;

                        permissionIds:
                            number[];
                    }
                ):
                    Promise<any>;

            };



            governance: {

                getAuditUsers():
                    Promise<any>;



                auditList(
                    filter?: Record<string, unknown>
                ): Promise<any>;

                auditSummary(): Promise<any>;

                pendingActions(): Promise<any>;

                actionHistory(
                    status?: string
                ): Promise<any>;

                actionCount(): Promise<any>;

                approveAction(data: {
                    requestId: number;
                    note?: string;
                }): Promise<any>;

                rejectAction(data: {
                    requestId: number;
                    reason: string;
                }): Promise<any>;
            };


            invoices: any;

            customer: any;




            customers: {



                list(
                    filters?:any
                ):
                    Promise<any>;



                createReview(
                    payload:any
                ):
                    Promise<any>;


                createComplaint(
                    payload:any
                ):
                    Promise<any>;


                getComplaintProducts(
                    customerId:number
                ):
                    Promise<any>;




                getComplaints():
                    Promise<any>;


                getCustomerComplaints(
                    customerId:number
                ):
                    Promise<any>;


                updateComplaintStatus(
                    payload:any
                ):
                    Promise<any>;


                getOpenComplaints():
                    Promise<any>;


                getComplaintSummary():
                    Promise<any>;




                getReviews(
                    customerId:number
                ):
                    Promise<any>;


                getReviewSummary(
                    customerId:number
                ):
                    Promise<any>;


                getLowRatingReviews():
                    Promise<any>;



                getPerformance():
                    Promise<any>;


                calculatePerformance():
                    Promise<any>;


                getCustomerScore(
                    customerId:
                        number
                ):
                    Promise<any>;

            };



            categories: any;

            assets: any;

            workorders: any;

            employees: any;

            partners: any;

            attendance: any;
            prayerDuty: any;


            payments: {

                getCustomerPosition(
                    customerId:number
                ): Promise<any>;

            };
            files: {

                open(
                    filePath:string
                ): Promise<any>;

            };



            settings: {

                getAll():
                    Promise<any>;

                updateProfile(data: {
                    full_name: string;
                    email?: string;
                    phone?: string;
                    designation?: string;
                }): Promise<any>;

                uploadProfilePhoto(
                    fileName: string,
                    data: Uint8Array
                ): Promise<any>;

                changePassword(data: {
                    currentPassword: string;
                    newPassword: string;
                }): Promise<any>;

                changeUsername(data: {
                    currentPassword: string;
                    newUsername: string;
                }): Promise<any>;

            };



            reports: {

                catalog():
                    Promise<any>;

                statementAccounts():
                    Promise<any>;

                customerLedgerCustomers():
                    Promise<any>;

                customerOutstanding():
                    Promise<any>;

                customerLedger(
                    input:
                        any
                ):
                    Promise<any>;

                supplierLedgerSuppliers():
                    Promise<any>;

                supplierLedger(
                    input:
                        any
                ):
                    Promise<any>;

                saveSupplierLedger(
                    input:
                        any
                ):
                    Promise<any>;

                remainingReportMeta(
                    key:
                        string
                ):
                    Promise<any>;

                remainingReport(
                    key:
                        string,

                    input:
                        any
                ):
                    Promise<any>;

                accountStatement(
                    input:
                        any
                ):
                    Promise<any>;

                saveAccountStatement(
                    input:
                        any
                ):
                    Promise<any>;



                exportPdf(
                    input:
                        any
                ):
                    Promise<any>;


                exportCsv(
                    input:
                        any
                ):
                    Promise<any>;



                openFolder(
                    folderPath:
                        string
                ):
                    Promise<any>;



                getExportHistory(
                    limit:
                        number
                ):
                    Promise<any>;




            };



            supplierInvoiceApAging: {

                lookups():
                    Promise<any>;

                report(
                    input:
                        any
                ):
                    Promise<any>;

            };



            inventoryStockReport: {

                lookups():
                    Promise<any>;

                report(
                    input:
                        any
                ):
                    Promise<any>;

            };



            dashboard: {

                getKPI(): Promise<{

                    todaySales: {
                        total: number;
                    };

                    weekSales: {
                        total: number;
                    };

                    monthSales: {
                        total: number;
                    };

                    yearSales: {
                        total: number;
                    };

                }>;


                getSalesInsights(
                    period:
                        | "day"
                        | "week"
                        | "month"
                        | "year"
                ): Promise<any>;

            };

        };

    };

};

