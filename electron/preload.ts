import { contextBridge, ipcRenderer } from "electron";

const spectra = {

    liabilities: {

        summary: () =>
            ipcRenderer.invoke(
                "liabilities:summary"
            ),

        list: (
            filters?:
                any
        ) =>
            ipcRenderer.invoke(
                "liabilities:list",
                filters
                ??
                {}
            ),

        detail: (
            id:
                number
        ) =>
            ipcRenderer.invoke(
                "liabilities:detail",
                id
            ),

        ledger: (
            input?:
                any
        ) =>
            ipcRenderer.invoke(
                "liabilities:ledger",
                input
                ??
                {}
            ),

        saveLedger: (
            input?:
                any
        ) =>
            ipcRenderer.invoke(
                "liabilities:saveLedger",
                input
                ??
                {}
            ),

        financeAccounts: () =>
            ipcRenderer.invoke(
                "liabilities:financeAccounts"
            ),

        create: (
            data:
                any
        ) =>
            ipcRenderer.invoke(
                "liabilities:create",
                data
            ),

        add: (
            data:
                any
        ) =>
            ipcRenderer.invoke(
                "liabilities:add",
                data
            ),

        repay: (
            data:
                any
        ) =>
            ipcRenderer.invoke(
                "liabilities:repay",
                data
            ),

        update: (
            id:
                number,
            data:
                any
        ) =>
            ipcRenderer.invoke(
                "liabilities:update",
                id,
                data
            ),

        close: (
            id:
                number
        ) =>
            ipcRenderer.invoke(
                "liabilities:close",
                id
            ),

    },


    /* ==========================================================
       SPECTRA AI PHASE 1A
       READ-ONLY API
    ========================================================== */

    ai: {

        status: () =>
            ipcRenderer.invoke(
                "spectra-ai:status"
            ),

        ask: (
            input:
                any
        ) =>
            ipcRenderer.invoke(
                "spectra-ai:ask",
                input
            ),

        birthdays: () =>
            ipcRenderer.invoke(
                "spectra-ai:birthdays"
            ),

        /* SPECTRA_QURAN_AUDIO_PRELOAD_R2_START */

        quranAudio: (
            input: {
                globalAyahNumber: number;
            }
        ) =>
            ipcRenderer.invoke(
                "spectra-ai:quran-audio",
                input
            ),

        /* SPECTRA_QURAN_AUDIO_PRELOAD_R2_END */

        synthesizeBangla: (
            input:
                any
        ) =>
            ipcRenderer.invoke(
                "spectra-ai:synthesize-bangla",
                input
            ),
    },

    /* SPECTRA PURCHASE MANAGEMENT UI V1 - PRELOAD */
    /* SPECTRA SUPPLIER CHEQUE CLEARING ACCOUNTING V1 - PRELOAD */
    /* SPECTRA PURCHASE RETURN & SUPPLIER DEBIT NOTE ACCOUNTING V1 - PRELOAD */
    /* SPECTRA INVENTORY STOCK LEDGER & VALUATION REPORT V1 - PRELOAD */
    /* SPECTRA PURCHASE ORDER + GRN ACCOUNTING V1 - PRELOAD */
    /* SPECTRA THREE-WAY MATCHING V1 - PRELOAD */
    /* SPECTRA SUPPLIER INVOICE AP SETTLEMENT V1 - PRELOAD */
    /* SPECTRA SUPPLIER INVOICE AP AGING V1 - PRELOAD */
    /* SPECTRA SUPPLIER PAYMENT RUN V1 - PRELOAD */
    /* SPECTRA SUPPLIER PAYMENT MAKER-CHECKER V1 - PRELOAD */
    supplierPaymentApproval: {
        lookups: () => ipcRenderer.invoke("supplier-payment-approval:lookups"),
        matrix: () => ipcRenderer.invoke("supplier-payment-approval:matrix"),
        matrixSave: (input:any) => ipcRenderer.invoke("supplier-payment-approval:matrix-save", input),
        matrixDelete: (id:number) => ipcRenderer.invoke("supplier-payment-approval:matrix-delete", id),
        queue: () => ipcRenderer.invoke("supplier-payment-approval:queue"),
        mine: () => ipcRenderer.invoke("supplier-payment-approval:mine"),
        history: () => ipcRenderer.invoke("supplier-payment-approval:history"),
        details: (caseId:number) => ipcRenderer.invoke("supplier-payment-approval:details", caseId),
        approve: (caseId:number, input:any) => ipcRenderer.invoke("supplier-payment-approval:approve", caseId, input),
        reject: (caseId:number, input:any) => ipcRenderer.invoke("supplier-payment-approval:reject", caseId, input),
        withdraw: (caseId:number, input:any) => ipcRenderer.invoke("supplier-payment-approval:withdraw", caseId, input),
    },

    supplierPaymentRun: {
        lookups: () => ipcRenderer.invoke("supplier-payment-run:lookups"),
        forecast: (input:any) => ipcRenderer.invoke("supplier-payment-run:forecast", input),
        list: (input:any) => ipcRenderer.invoke("supplier-payment-run:list", input),
        get: (id:number) => ipcRenderer.invoke("supplier-payment-run:get", id),
        create: (input:any) => ipcRenderer.invoke("supplier-payment-run:create", input),
        approve: (id:number) => ipcRenderer.invoke("supplier-payment-run:approve", id),
        execute: (id:number) => ipcRenderer.invoke("supplier-payment-run:execute", id),
        cancel: (id:number) => ipcRenderer.invoke("supplier-payment-run:cancel", id),
    },

    supplierInvoiceApAging: {
        lookups: () =>
            ipcRenderer.invoke("supplier-invoice-ap-aging:lookups"),

        report: (input:any) =>
            ipcRenderer.invoke("supplier-invoice-ap-aging:report", input),
    },

    supplierInvoiceAp: {
        dashboard: () => ipcRenderer.invoke("supplier-invoice-ap:dashboard"),
        lookups: () => ipcRenderer.invoke("supplier-invoice-ap:lookups"),
        list: (input:any) => ipcRenderer.invoke("supplier-invoice-ap:list", input),
        details: (invoiceId:number) => ipcRenderer.invoke("supplier-invoice-ap:details", invoiceId),
        authorize: (invoiceId:number,input:any) => ipcRenderer.invoke("supplier-invoice-ap:authorize", invoiceId, input),
        revoke: (invoiceId:number,input:any) => ipcRenderer.invoke("supplier-invoice-ap:revoke", invoiceId, input),
        settle: (invoiceId:number,input:any) => ipcRenderer.invoke("supplier-invoice-ap:settle", invoiceId, input),
    },

    threeWayMatching: {
        dashboard: () => ipcRenderer.invoke("three-way-match:dashboard"),
        lookups: () => ipcRenderer.invoke("three-way-match:lookups"),
        list: (input:any) => ipcRenderer.invoke("three-way-match:list", input),
        get: (id:number) => ipcRenderer.invoke("three-way-match:get", id),
        grnContext: (grnId:number, excludeId:number=0) => ipcRenderer.invoke("three-way-match:grn-context", grnId, excludeId),
        save: (input:any) => ipcRenderer.invoke("three-way-match:save", input),
        submit: (id:number) => ipcRenderer.invoke("three-way-match:submit", id),
        approveException: (id:number, note:string) => ipcRenderer.invoke("three-way-match:approve-exception", id, note),
        cancel: (id:number) => ipcRenderer.invoke("three-way-match:cancel", id),
    },

    purchaseOrderGrn: {
        dashboard: () => ipcRenderer.invoke("purchase-order-grn:dashboard"),
        lookups: () => ipcRenderer.invoke("purchase-order-grn:lookups"),
        listPurchaseOrders: (input:any) => ipcRenderer.invoke("purchase-order-grn:po:list", input),
        getPurchaseOrder: (id:number) => ipcRenderer.invoke("purchase-order-grn:po:get", id),
        savePurchaseOrder: (input:any) => ipcRenderer.invoke("purchase-order-grn:po:save", input),
        approvePurchaseOrder: (id:number) => ipcRenderer.invoke("purchase-order-grn:po:approve", id),
        cancelPurchaseOrder: (id:number) => ipcRenderer.invoke("purchase-order-grn:po:cancel", id),
        listGoodsReceipts: (input:any) => ipcRenderer.invoke("purchase-order-grn:grn:list", input),
        getGoodsReceipt: (id:number) => ipcRenderer.invoke("purchase-order-grn:grn:get", id),
        saveGoodsReceipt: (input:any) => ipcRenderer.invoke("purchase-order-grn:grn:save", input),
        postGoodsReceipt: (id:number) => ipcRenderer.invoke("purchase-order-grn:grn:post", id),
        cancelGoodsReceipt: (id:number) => ipcRenderer.invoke("purchase-order-grn:grn:cancel", id),
        convertGoodsReceiptToPurchase: (id:number) => ipcRenderer.invoke("purchase-order-grn:grn:convert", id),
    },

    inventoryStockReport: {
        lookups: () => ipcRenderer.invoke("inventory-stock-report:lookups"),
        report: (input:any) => ipcRenderer.invoke("inventory-stock-report:report", input),
    },

    purchaseReturn: {
        returnablePurchase: (purchaseId:number) => ipcRenderer.invoke("purchase-return:returnable-purchase", purchaseId),
        list: (input:any) => ipcRenderer.invoke("purchase-return:list", input),
        create: (input:any) => ipcRenderer.invoke("purchase-return:create", input),
        cancel: (id:number) => ipcRenderer.invoke("purchase-return:cancel", id),
    },

    supplierCheque: {
        list: (input:any) => ipcRenderer.invoke("supplier-cheque:list", input),
        issue: (input:any) => ipcRenderer.invoke("supplier-cheque:issue", input),
        clear: (id:number,input:any) => ipcRenderer.invoke("supplier-cheque:clear", id, input),
        bounce: (id:number,input:any) => ipcRenderer.invoke("supplier-cheque:bounce", id, input),
        cancel: (id:number,input:any) => ipcRenderer.invoke("supplier-cheque:cancel", id, input),
    },

    purchaseManagement: {
        dashboard: () => ipcRenderer.invoke("purchase-management:dashboard"),
        lookups: () => ipcRenderer.invoke("purchase-management:lookups"),
        listPurchases: (input:any) => ipcRenderer.invoke("purchase-management:purchases:list", input),
        getPurchase: (id:number) => ipcRenderer.invoke("purchase-management:purchases:get", id),
        savePurchase: (input:any) => ipcRenderer.invoke("purchase-management:purchases:save", input),
        postPurchase: (id:number) => ipcRenderer.invoke("purchase-management:purchases:post", id),
        cancelPurchase: (id:number) => ipcRenderer.invoke("purchase-management:purchases:cancel", id),
        listMaterials: (input:any) => ipcRenderer.invoke("purchase-management:materials:list", input),
        createMaterial: (input:any) => ipcRenderer.invoke("purchase-management:materials:create", input),
        listSupplierPayments: (input:any) => ipcRenderer.invoke("purchase-management:supplier-payments:list", input),
        createSupplierPayment: (input:any) => ipcRenderer.invoke("purchase-management:supplier-payments:create", input),
        cancelSupplierPayment: (id:number) => ipcRenderer.invoke("purchase-management:supplier-payments:cancel", id),
        listMaterialIssues: (input:any) => ipcRenderer.invoke("purchase-management:material-issues:list", input),
        createMaterialIssue: (input:any) => ipcRenderer.invoke("purchase-management:material-issues:create", input),
        cancelMaterialIssue: (id:number) => ipcRenderer.invoke("purchase-management:material-issues:cancel", id),
    },

    reports: {

        catalog: () =>
            ipcRenderer.invoke(
                "reports:catalog"
            ),

        statementAccounts: () =>
            ipcRenderer.invoke(
                "reports:statementAccounts"
            ),

        /* SPECTRA CUSTOMER LEDGER REPORT V1_1 */

        customerLedgerCustomers: () =>
            ipcRenderer.invoke(
                "reports:customerLedgerCustomers"
            ),

        /* SPECTRA CUSTOMER OUTSTANDING REPORT V1 */

        customerOutstanding: () =>
            ipcRenderer.invoke(
                "reports:customerOutstanding"
            ),

        customerLedger: (
            input:
                any
        ) =>
            ipcRenderer.invoke(
                "reports:customerLedger",
                input
            ),

        /* SPECTRA SUPPLIER LEDGER PRELOAD V1 */

        supplierLedgerSuppliers: () =>
            ipcRenderer.invoke(
                "reports:supplierLedgerSuppliers"
            ),

        supplierLedger: (
            input:
                any
        ) =>
            ipcRenderer.invoke(
                "reports:supplierLedger",
                input
            ),

        saveSupplierLedger: (
            input:
                any
        ) =>
            ipcRenderer.invoke(
                "reports:saveSupplierLedger",
                input
            ),


        /* SPECTRA REMAINING 11 REPORTS PRELOAD V1 */

        remainingReportMeta: (
            reportKey:
                string
        ) =>
            ipcRenderer.invoke(
                "reports:remainingReportMeta",
                reportKey
            ),

        remainingReport: (
            reportKey:
                string,
            input:
                any
        ) =>
            ipcRenderer.invoke(
                "reports:remainingReport",
                reportKey,
                input
            ),


        accountStatement: (
            input:
                any
        ) =>
            ipcRenderer.invoke(
                "reports:accountStatement",
                input
            ),


        saveAccountStatement: (
            input:
                any
        ) =>
            ipcRenderer.invoke(
                "reports:saveAccountStatement",
                input
            ),


        exportPdf: (
            input:
                any
        ) =>
            ipcRenderer.invoke(
                "reports:exportPdf",
                input
            ),


        exportCsv: (
            input:
                any
        ) =>
            ipcRenderer.invoke(
                "reports:exportCsv",
                input
            ),


        openFolder: (
            folderPath:
                string
        ) =>
            ipcRenderer.invoke(
                "reports:openFolder",
                folderPath
            ),


        getExportHistory: (
            limit:
                number =
                100
        ) =>
            ipcRenderer.invoke(
                "reports:getExportHistory",
                limit
            ),






    },

    /* SPECTRA_LOGIN_QURAN_RUNTIME_BRIDGE_V3_START */

    loginQuranMedia: (
        input:
            any
    ) =>
        ipcRenderer.invoke(
            "auth:quranMedia",
            input
        ),

    /* SPECTRA_LOGIN_QURAN_RUNTIME_BRIDGE_V3_END */

    auth: {

        /* SPECTRA_LOGIN_QURAN_PRELOAD_V1_START */

        quranMedia: (
            input: any
        ) =>
            ipcRenderer.invoke(
                "auth:quranMedia",
                input
            ),

        /* SPECTRA_LOGIN_QURAN_PRELOAD_V1_END */

        login: (
            data: {
                username: string;
                password: string;
            }
        ) =>
            ipcRenderer.invoke(
                "auth:login",
                data
            ),

        signup: (
            data: {
                full_name: string;
                username: string;
                email?: string;
                phone?: string;
                password: string;
            }
        ) =>
            ipcRenderer.invoke(
                "auth:signup",
                data
            ),

        logout: () =>
            ipcRenderer.invoke(
                "auth:logout"
            ),

        getCurrentUser: () =>
            ipcRenderer.invoke(
                "auth:currentUser"
            ),

        verifySession: () =>
            ipcRenderer.invoke(
                "auth:verifySession"
            ),

        pendingSignups: () =>
            ipcRenderer.invoke(
                "auth:pendingSignups"
            ),

        approvalCount: () =>
            ipcRenderer.invoke(
                "auth:approvalCount"
            ),

        assignableRoles: () =>
            ipcRenderer.invoke(
                "auth:assignableRoles"
            ),

        approveSignup: (
            data: {
                userId: number;
                roleId: number;
                designation: string;
            }
        ) =>
            ipcRenderer.invoke(
                "auth:approveSignup",
                data
            ),

        rejectSignup: (
            data: {
                userId: number;
                reason?: string;
            }
        ) =>
            ipcRenderer.invoke(
                "auth:rejectSignup",
                data
            ),

    },

    governance: {
        getAuditUsers: () =>
            ipcRenderer.invoke("governance:getAuditUsers"),

        auditList: (
            filter?: Record<string, unknown>
        ) =>
            ipcRenderer.invoke(
                "governance:auditList",
                filter ?? {}
            ),

        auditSummary: () =>
            ipcRenderer.invoke(
                "governance:auditSummary"
            ),

        pendingActions: () =>
            ipcRenderer.invoke(
                "governance:pendingActions"
            ),

        actionHistory: (
            status?: string
        ) =>
            ipcRenderer.invoke(
                "governance:actionHistory",
                status ?? "All"
            ),

        actionCount: () =>
            ipcRenderer.invoke(
                "governance:actionCount"
            ),

        approveAction: (
            data: {
                requestId: number;
                note?: string;
            }
        ) =>
            ipcRenderer.invoke(
                "governance:approveAction",
                data
            ),

        rejectAction: (
            data: {
                requestId: number;
                reason: string;
            }
        ) =>
            ipcRenderer.invoke(
                "governance:rejectAction",
                data
            ),
    },

    companies: {

        list: () =>
            ipcRenderer.invoke(
                "companies:list"
            ),

        active: () =>
            ipcRenderer.invoke(
                "companies:active"
            ),

        create: (
            data: {
                name: string;
            }
        ) =>
            ipcRenderer.invoke(
                "companies:create",
                data
            ),

        switchCompany: async (
            data: {
                companyId: string;
            }
        ) => {

            let companyName =
                "Selected company";

            try {

                const listResult: any =
                    await ipcRenderer.invoke(
                        "companies:list"
                    );

                const companyRows: any[] =
                    Array.isArray(listResult)
                        ? listResult
                        : Array.isArray(
                            listResult?.companies
                        )
                            ? listResult.companies
                            : Array.isArray(
                                listResult?.data
                            )
                                ? listResult.data
                                : Array.isArray(
                                    listResult
                                        ?.data
                                        ?.companies
                                )
                                    ? listResult
                                        .data
                                        .companies
                                    : [];

                const selectedCompany =
                    companyRows.find(
                        (item: any) =>
                            String(
                                item?.id ??
                                item?.companyId ??
                                item?.company_id ??
                                ""
                            ) ===
                            String(data.companyId)
                    );

                if (
                    selectedCompany?.name
                ) {
                    companyName =
                        String(
                            selectedCompany.name
                        ).trim() ||
                        "Selected company";
                }
            }
            catch {
                // The confirmation can still be shown
                // even if the company-name lookup fails.
            }

            const confirmed =
                await showSpectraCompanySwitchConfirm(
                    companyName
                );

            if (!confirmed) {
                return {
                    success: false,
                    cancelled: true,
                };
            }

            return ipcRenderer.invoke(
                "companies:switch",
                data
            );
        },

    },

    automation: {

        summary: () =>
            ipcRenderer.invoke(
                "automation:summary"
            ),

        listRules: () =>
            ipcRenderer.invoke(
                "automation:rules:list"
            ),

        createRule: (
            data: Record<string, unknown>
        ) =>
            ipcRenderer.invoke(
                "automation:rules:create",
                data
            ),

        updateRule: (
            data: Record<string, unknown>
        ) =>
            ipcRenderer.invoke(
                "automation:rules:update",
                data
            ),

        toggleRule: (
            data: {
                id: number;
                enabled: boolean;
            }
        ) =>
            ipcRenderer.invoke(
                "automation:rules:toggle",
                data
            ),

        deleteRule: (
            data: {
                id: number;
            }
        ) =>
            ipcRenderer.invoke(
                "automation:rules:delete",
                data
            ),

        runRule: (
            data: {
                id: number;
            }
        ) =>
            ipcRenderer.invoke(
                "automation:rules:run",
                data
            ),

        listQueue: (
            data: {
                limit?: number;
            } = {}
        ) =>
            ipcRenderer.invoke(
                "automation:queue:list",
                data
            ),

        processQueue: () =>
            ipcRenderer.invoke(
                "automation:queue:process"
            ),

        listExecutions: (
            data: {
                limit?: number;
            } = {}
        ) =>
            ipcRenderer.invoke(
                "automation:executions:list",
                data
            ),

        listEvents: (
            data: {
                limit?: number;
            } = {}
        ) =>
            ipcRenderer.invoke(
                "automation:events:list",
                data
            ),

        templates: () =>
            ipcRenderer.invoke(
                "automation:templates"
            ),

        useTemplate: (
            data: {
                templateId: string;
            }
        ) =>
            ipcRenderer.invoke(
                "automation:templates:use",
                data
            ),

    },

    rbac: {
        getRoles: () => ipcRenderer.invoke("rbac:getRoles"),
        getPermissions: () => ipcRenderer.invoke("rbac:getPermissions"),
        getRolePermissions: (roleId: number) =>
            ipcRenderer.invoke("rbac:getRolePermissions", roleId),
        updateRolePermissions: (payload: { roleId: number; permissionIds: number[] }) =>
            ipcRenderer.invoke("rbac:updateRolePermissions", payload),
    },

    settings: {
        listUsersForUsernameEdit: () =>
            ipcRenderer.invoke("settings:listUsersForUsernameEdit"),
        adminChangeUsername: (data: { userId: number; newUsername: string; currentPassword: string }) =>
            ipcRenderer.invoke("settings:adminChangeUsername", data),

        getAll: () =>
            ipcRenderer.invoke(
                "settings:getAll"
            ),

        updateGroup: (
            group: string,
            values: Record<string, unknown>
        ) =>
            ipcRenderer.invoke(
                "settings:updateGroup",
                { group, values }
            ),

        updateProfile: (
            data: {
                full_name: string;
                email?: string;
                phone?: string;
                designation?: string;
            }
        ) =>
            ipcRenderer.invoke(
                "settings:updateProfile",
                data
            ),

        uploadProfilePhoto: (
            fileName: string,
            data: Uint8Array
        ) =>
            ipcRenderer.invoke(
                "settings:uploadProfilePhoto",
                { fileName, data }
            ),

        listBusinessDocuments: () =>
            ipcRenderer.invoke(
                "settings:listBusinessDocuments"
            ),

        uploadBusinessDocument: (
            payload: any
        ) =>
            ipcRenderer.invoke(
                "settings:uploadBusinessDocument",
                payload
            ),

        openBusinessDocument: (
            key: string
        ) =>
            ipcRenderer.invoke(
                "settings:openBusinessDocument",
                key
            ),

        openWhatsApp: (
            payload: {
                phone: string;
                message: string;
            }
        ) =>
            ipcRenderer.invoke(
                "settings:openWhatsApp",
                payload
            ),

        changePassword: (
            data: {
                currentPassword: string;
                newPassword: string;
            }
        ) =>
            ipcRenderer.invoke(
                "settings:changePassword",
                data
            ),
        changeUsername: (
            data: {
                currentPassword: string;
                newUsername: string;
            }
        ) =>
            ipcRenderer.invoke(
                "settings:changeUsername",
                data
            ),


        createBackup: () =>
            ipcRenderer.invoke(
                "settings:createBackup"
            ),

        openBackupFolder: () =>
            ipcRenderer.invoke(
                "settings:openBackupFolder"
            ),

        createFullBackup: () =>
            ipcRenderer.invoke(
                "settings:createFullBackup"
            ),

        listFullBackups: () =>
            ipcRenderer.invoke(
                "settings:listFullBackups"
            ),

        restoreFullBackup: (
            folderPath: string
        ) =>
            ipcRenderer.invoke(
                "settings:restoreFullBackup",
                folderPath
            ),

    },

    invoices: {

        nextNumber: () =>
            ipcRenderer.invoke("invoices:nextNumber"),

        create: (data:any) =>
            ipcRenderer.invoke("invoices:create", data),

        addPayment: (payment:any) =>
            ipcRenderer.invoke(
                "invoices:addPayment",
                payment
            ),


        saveJpegAndQueue: (data:any) =>
            ipcRenderer.invoke(
                "invoices:saveJpegAndQueue",
                data
            ),


        list: (filters?:any) =>
            ipcRenderer.invoke("invoices:list", filters),

        getById: (id:number) =>
            ipcRenderer.invoke("invoices:getById", id),

        getByIdWithItems: (id:number) =>
            ipcRenderer.invoke("invoices:getByIdWithItems", id),

        getByInvoiceNumber: (number:string) =>
            ipcRenderer.invoke("invoices:getByInvoiceNumber", number),

        update: (data:any) =>
            ipcRenderer.invoke("invoices:update", data),

        delete: (id:number) =>
            ipcRenderer.invoke("invoices:delete", id),

        search: (keyword:string) =>
            ipcRenderer.invoke("invoices:search", keyword)
    },


    /*
     * SPECTRA PAYMENT MODULE
     *
     * Receive uses the existing validated
     * Invoice payment write path.
     */
    payments: {

        getCustomerPosition:
            (
                customerId:number
            ) =>
                ipcRenderer.invoke(
                    "payment:getCustomerPosition",
                    customerId
                ),


        receive: (
            data:any
        ) =>
            ipcRenderer.invoke(
                "payments:receiveAutoAllocate",
                data
            ),

        list: () =>
            ipcRenderer.invoke(
                "payment-ledger:list"
            ),

        summary: () =>
            ipcRenderer.invoke(
                "payment-ledger:summary"
            ),


        bankAccounts: () =>
            ipcRenderer.invoke(
                "payment-accounts:bank-list"
            ),

        mobileBankingAccounts: () =>
            ipcRenderer.invoke(
                "payment-accounts:mobile-list"
            ),


        updateLedger: (
            id: number,
            data: any
        ) =>
            ipcRenderer.invoke(
                "payment-ledger:update",
                id,
                data
            ),

        deleteLedger: (
            id: number
        ) =>
            ipcRenderer.invoke(
                "payment-ledger:delete",
                id
            ),
        saveReceiptAndQueue: (
            data:any
        ) =>
            ipcRenderer.invoke(
                "payments:saveReceiptAndQueue",
                data
            ),

    },

    finance: {

        summary: () =>
            ipcRenderer.invoke(
                "finance:summary"
            ),

        accounts: () =>
            ipcRenderer.invoke(
                "finance:accounts"
            ),


        createBankAccount: (
            data: any
        ) =>
            ipcRenderer.invoke(
                "finance:createBankAccount",
                data
            ),

        createMobileBankingAccount: (
            data: any
        ) =>
            ipcRenderer.invoke(
                "finance:createMobileBankingAccount",
                data
            ),

        updateBankAccount: (
            input:
                any
        ) =>
            ipcRenderer.invoke(
                "finance:updateBankAccount",
                input
            ),

        updateMobileBankingAccount: (
            input:
                any
        ) =>
            ipcRenderer.invoke(
                "finance:updateMobileBankingAccount",
                input
            ),

        deactivateBankAccount: (
            input:
                any
        ) =>
            ipcRenderer.invoke(
                "finance:deactivateBankAccount",
                input
            ),

        deactivateMobileBankingAccount: (
            input:
                any
        ) =>
            ipcRenderer.invoke(
                "finance:deactivateMobileBankingAccount",
                input
            ),


        transactions: (
            limit?: number
        ) =>
            ipcRenderer.invoke(
                "finance:transactions",
                limit
            ),

        transfer: (
            data: any
        ) =>
            ipcRenderer.invoke(
                "finance:transfer",
                data
            ),

        withdraw: (
            data: any
        ) =>
            ipcRenderer.invoke(
                "finance:withdraw",
                data
            ),

        cheques: () =>
            ipcRenderer.invoke(
                "finance:cheques"
            ),

        chequeDeposit: (
            data: any
        ) =>
            ipcRenderer.invoke(
                "finance:chequeDeposit",
                data
            ),

        chequeClear: (
            data: any
        ) =>
            ipcRenderer.invoke(
                "finance:chequeClear",
                data
            ),

        chequeBounce: (
            data: any
        ) =>
            ipcRenderer.invoke(
                "finance:chequeBounce",
                data
            ),
    },

    partners: {

        list: () =>
            ipcRenderer.invoke(
                "partners:list"
            ),

        create: (
            input: any
        ) =>
            ipcRenderer.invoke(
                "partners:create",
                input
            ),

        update: (
            id: number,
            input: any
        ) =>
            ipcRenderer.invoke(
                "partners:update",
                id,
                input
            ),

        uploadDocument: (
            partnerId: number,
            kind: "nid" | "deed" | "other",
            fileName: string,
            data: Uint8Array
        ) =>
            ipcRenderer.invoke(
                "partners:uploadDocument",
                partnerId,
                kind,
                fileName,
                data
            ),

        openDocument: (
            partnerId: number,
            kind: "nid" | "deed" | "other"
        ) =>
            ipcRenderer.invoke(
                "partners:openDocument",
                partnerId,
                kind
            ),

        uploadPhoto: (
            partnerId: number,
            fileName: string,
            data: Uint8Array
        ) =>
            ipcRenderer.invoke(
                "partners:uploadPhoto",
                partnerId,
                fileName,
                data
            ),

        readPhoto: (
            partnerId: number
        ) =>
            ipcRenderer.invoke(
                "partners:readPhoto",
                partnerId
            ),
    },

    expenses: {

        nextNumber: () =>
            ipcRenderer.invoke(
                "expenses:nextNumber"
            ),

        categories: () =>
            ipcRenderer.invoke(
                "expenses:categories"
            ),

        bankAccounts: () =>
            ipcRenderer.invoke(
                "expenses:bankAccounts"
            ),

        mobileAccounts: () =>
            ipcRenderer.invoke(
                "expenses:mobileAccounts"
            ),

        list: (filters?: any) =>
            ipcRenderer.invoke(
                "expenses:list",
                filters
            ),

        summary: () =>
            ipcRenderer.invoke(
                "expenses:summary"
            ),

        create: (data: any) =>
            ipcRenderer.invoke(
                "expenses:create",
                data
            ),

        update: (
            id: number,
            data: any
        ) =>
            ipcRenderer.invoke(
                "expenses:update",
                id,
                data
            ),

        delete: (
            id: number,
            userId?: number | null
        ) =>
            ipcRenderer.invoke(
                "expenses:delete",
                id,
                userId
            ),

        saveReceipt: (data: any) =>
            ipcRenderer.invoke(
                "expenses:saveReceipt",
                data
            ),

    },


    customer: {

        create: (data:any) =>
            ipcRenderer.invoke(
                "customers:create",
                data
            ),

        update: (
            id:number,
            data:any
        ) =>
            ipcRenderer.invoke(
                "customers:update",
                id,
                data
            ),

        delete: (id:number) =>
            ipcRenderer.invoke(
                "customers:delete",
                id
            ),

        deactivate: (id:number) =>
            ipcRenderer.invoke(
                "customers:deactivate",
                id
            ),

        getById: (id:number) =>
            ipcRenderer.invoke(
                "customers:getById",
                id
            ),

        list: (filters?:any) =>
            ipcRenderer.invoke(
                "customers:search",
                filters
            ),
        getAll: () => ipcRenderer.invoke("customers:getAll"),

        ledger: (id:number) =>
            ipcRenderer.invoke(
                "customers:ledger",
                id
            ),

        pendingChanges: () =>
            ipcRenderer.invoke(
                "customers:pendingChanges"
            ),

        approvalCount: () =>
            ipcRenderer.invoke(
                "customers:approvalCount"
            ),

        approveChange: (
            requestId:number
        ) =>
            ipcRenderer.invoke(
                "customers:approveChange",
                requestId
            ),

        rejectChange: (
            data:{
                requestId:number;
                reason?:string;
            }
        ) =>
            ipcRenderer.invoke(
                "customers:rejectChange",
                data
            )

    },

    customers: {
        list: (filters?: any) =>
            ipcRenderer.invoke(
                filters ? "customers:search" : "customers:getAll",
                filters
            ),
        getAll: () =>
            ipcRenderer.invoke("customers:getAll"),
        createReview: (payload: any) =>
            ipcRenderer.invoke("customers:createReview", payload),
        createComplaint: (payload: any) =>
            ipcRenderer.invoke("customers:createComplaint", payload),
        getComplaintProducts: (customerId: number) =>
            ipcRenderer.invoke("customers:getComplaintProducts", customerId),
        getComplaints: () =>
            ipcRenderer.invoke("customers:getComplaints"),
        getCustomerComplaints: (customerId: number) =>
            ipcRenderer.invoke("customers:getCustomerComplaints", customerId),
        updateComplaintStatus: (payload: any) =>
            ipcRenderer.invoke("customers:updateComplaintStatus", payload),
        getOpenComplaints: () =>
            ipcRenderer.invoke("customers:getOpenComplaints"),
        getComplaintSummary: () =>
            ipcRenderer.invoke("customers:getComplaintSummary"),
        getReviews: (customerId: number) =>
            ipcRenderer.invoke("customers:getReviews", customerId),
        getReviewSummary: (customerId: number) =>
            ipcRenderer.invoke("customers:getReviewSummary", customerId),
        getLowRatingReviews: () =>
            ipcRenderer.invoke("customers:getLowRatingReviews"),
        getPerformance: () =>
            ipcRenderer.invoke("customers:getPerformance"),
        calculatePerformance: () =>
            ipcRenderer.invoke("customers:calculatePerformance"),
        getCustomerScore: (customerId: number) =>
            ipcRenderer.invoke("customers:getCustomerScore", customerId),
    },

    /* ==========================================================
       SPECTRA SUPPLIER MANAGEMENT V1
    ========================================================== */

    supplier: {

        list: (
            filters?:
                any
        ) =>
            ipcRenderer.invoke(
                "suppliers:list",
                filters
            ),

        getById: (
            id:
                number
        ) =>
            ipcRenderer.invoke(
                "suppliers:getById",
                id
            ),

        create: (
            data:
                any
        ) =>
            ipcRenderer.invoke(
                "suppliers:create",
                data
            ),

        update: (
            id:
                number,
            data:
                any
        ) =>
            ipcRenderer.invoke(
                "suppliers:update",
                id,
                data
            ),

        deactivate: (
            id:
                number
        ) =>
            ipcRenderer.invoke(
                "suppliers:deactivate",
                id
            ),

        reactivate: (
            id:
                number
        ) =>
            ipcRenderer.invoke(
                "suppliers:reactivate",
                id
            ),
    },

    assets: {

        nextCode: () =>
            ipcRenderer.invoke("assets:nextCode"),

        categories: () =>
            ipcRenderer.invoke("assets:categories"),

        createCategory: (data:any) =>
            ipcRenderer.invoke("assets:createCategory", data),

        create: (data:any) =>
            ipcRenderer.invoke("assets:create", data),

        update: (id:number, data:any) =>
            ipcRenderer.invoke("assets:update", id, data),

        delete: (id:number) =>
            ipcRenderer.invoke("assets:delete", id),

        deactivate: (id:number) =>
            ipcRenderer.invoke("assets:deactivate", id),

        dispose: (data:any) =>
            ipcRenderer.invoke("assets:dispose", data),

        getById: (id:number) =>
            ipcRenderer.invoke("assets:getById", id),

        list: (filters:any = {}) =>
            ipcRenderer.invoke("assets:list", filters),

        search: (keyword:string) =>
            ipcRenderer.invoke("assets:search", keyword),

        summary: () =>
            ipcRenderer.invoke("assets:summary")

    },

    workorders: {

        nextNumber: () =>
            ipcRenderer.invoke("workorders:nextNumber"),

        nextInvoiceNumber: () =>
            ipcRenderer.invoke(
                "workorders:nextInvoiceNumber"
            ),

        create: (data:any) =>
            ipcRenderer.invoke("workorders:create", data),


        createFromInvoice: (data:any) =>
            ipcRenderer.invoke(
                "workorders:createFromInvoice",
                data
            ),

        list: (filters?:any) =>
            ipcRenderer.invoke("workorders:list", filters),

        getById: (id:number) =>
            ipcRenderer.invoke("workorders:getById", id),

        getByIdWithItems: (id:number) =>
            ipcRenderer.invoke("workorders:getByIdWithItems", id),

        update: (data:any) =>
            ipcRenderer.invoke("workorders:update", data),

        updateStatus: (data:any) =>
            ipcRenderer.invoke("workorders:updateStatus", data),

        delete: (id:number) =>
            ipcRenderer.invoke("workorders:delete", id),

        getSummary: () =>
            ipcRenderer.invoke("workorders:getSummary"),

        findByCustomer: (id:number) =>
            ipcRenderer.invoke("workorders:findByCustomer", id),

        findByStatus: (status:string) =>
            ipcRenderer.invoke("workorders:findByStatus", status),

        findByAssignedTo: (id:number) =>
            ipcRenderer.invoke("workorders:findByAssignedTo", id),

        search: (keyword:string) =>
            ipcRenderer.invoke("workorders:search", keyword),

        syncInvoiceItems: (jobId:number) =>
            ipcRenderer.invoke(
                "workorders:syncInvoiceItems",
                jobId
            ),

        listProductionItems: (jobId:number) =>
            ipcRenderer.invoke(
                "workorders:listProductionItems",
                jobId
            ),

        updateProductionItemStatus: (data:any) =>
            ipcRenderer.invoke(
                "workorders:updateProductionItemStatus",
                data
            ),

        createJobItem: (data:any) =>
            ipcRenderer.invoke("workorders:createJobItem", data),

        updateJobItem: (data:any) =>
            ipcRenderer.invoke("workorders:updateJobItem", data),

        deleteJobItem: (id:number) =>
            ipcRenderer.invoke("workorders:deleteJobItem", id),

        createJobAssignment: (data:any) =>
            ipcRenderer.invoke("workorders:createJobAssignment", data),

        updateJobAssignment: (data:any) =>
            ipcRenderer.invoke("workorders:updateJobAssignment", data),

        deleteJobAssignment: (id:number) =>
            ipcRenderer.invoke("workorders:deleteJobAssignment", id),

        createJobMaterial: (data:any) =>
            ipcRenderer.invoke("workorders:createJobMaterial", data),

        updateJobMaterial: (data:any) =>
            ipcRenderer.invoke("workorders:updateJobMaterial", data),

        deleteJobMaterial: (id:number) =>
            ipcRenderer.invoke("workorders:deleteJobMaterial", id),

        createJobAttachment: (data:any) =>
            ipcRenderer.invoke("workorders:createJobAttachment", data),

        deleteJobAttachment: (id:number) =>
            ipcRenderer.invoke("workorders:deleteJobAttachment", id),

        createJobProgress: (data:any) =>
            ipcRenderer.invoke("workorders:createJobProgress", data),

        updateJobProgress: (data:any) =>
            ipcRenderer.invoke("workorders:updateJobProgress", data),

        deleteJobProgress: (id:number) =>
            ipcRenderer.invoke("workorders:deleteJobProgress", id)
   }
,

employees: {

    list: () =>
        ipcRenderer.invoke(
            "employees:list"
        ),

    active: () =>
        ipcRenderer.invoke(
            "employees:active"
        ),

    getById: (id:number) =>
        ipcRenderer.invoke(
            "employees:getById",
            id
        ),

    create: (data:any) =>
        ipcRenderer.invoke(
            "employees:create",
            data
        ),

    update: (
        id:number,
        data:any
    ) =>
        ipcRenderer.invoke(
            "employees:update",
            id,
            data
        ),

    delete: (id:number) =>
        ipcRenderer.invoke(
            "employees:delete",
            id
        ),

    search: (filters:any) =>
        ipcRenderer.invoke(
            "employees:search",
            filters
        ),

    findByCode: (employeeCode:string) =>
        ipcRenderer.invoke(
            "employees:findByCode",
            employeeCode
        ),

    findByEmail: (email:string) =>
        ipcRenderer.invoke(
            "employees:findByEmail",
            email
        ),

    findByMobile: (mobile:string) =>
        ipcRenderer.invoke(
            "employees:findByMobile",
            mobile
        ),

    findByNid: (nid:string) =>
        ipcRenderer.invoke(
            "employees:findByNid",
            nid
        ),

    salaryLedger: (employeeId:number) =>
        ipcRenderer.invoke(
            "employees:salaryLedger",
            employeeId
        ),

    attendance: (employeeId:number) =>
        ipcRenderer.invoke(
            "employees:attendance",
            employeeId
        ),


    paySalary: (
        data:any
    ) =>
        ipcRenderer.invoke(
            "employees:paySalary",
            data
        ),


    salaryPaymentHistory: (
        employeeId:number
    ) =>
        ipcRenderer.invoke(
            "employees:salaryPaymentHistory",
            employeeId
        ),


    salaryAdvanceBalance: (
        employeeId:number
    ) =>
        ipcRenderer.invoke(
            "employees:salaryAdvanceBalance",
            employeeId
        ),

    salarySummary: (employeeId:number) =>
        ipcRenderer.invoke(
            "employees:salarySummary",
            employeeId
        ),

    ledger: (employeeId:number) =>
        ipcRenderer.invoke(
            "employees:ledger",
            employeeId
        ),

    totalSalary: () =>
        ipcRenderer.invoke(
            "employees:totalSalary"
        ),

    totalDue: () =>
        ipcRenderer.invoke(
            "employees:totalDue"
        ),

    count: () =>
        ipcRenderer.invoke(
            "employees:count"
        ),

    uploadPhoto: (
        employeeId: number,
        fileName: string,
        data: Uint8Array
    ) =>
        ipcRenderer.invoke(
            "employees:uploadPhoto",
            employeeId,
            fileName,
            data
        ),

    readPhoto: (
        employeeId: number
    ) =>
        ipcRenderer.invoke(
            "employees:readPhoto",
            employeeId
        ),

    exists: (employeeId:number) =>
        ipcRenderer.invoke(
            "employees:exists",
            employeeId
        ),

    uploadDocument: (
        employeeId:number,
        fileName:string,
        data:Uint8Array
    ) =>
        ipcRenderer.invoke(
            "employees:uploadDocument",
            employeeId,
            fileName,
            data
        ),

    /* SPECTRA EMPLOYEE PAYROLL PRELOAD V1 */

    payrollPreview: (
        input:any
    ) =>
        ipcRenderer.invoke(
            "employees:payrollPreview",
            input
        ),

    payrollFinalize: (
        input:any
    ) =>
        ipcRenderer.invoke(
            "employees:payrollFinalize",
            input
        ),

    /* SPECTRA PAYROLL BULK FINALIZE PRELOAD V1 */

    payrollBulkFinalize: (
        input:any
    ) =>
        ipcRenderer.invoke(
            "employees:payrollBulkFinalize",
            input
        ),

    /* SPECTRA PAYROLL PAYSLIP PRELOAD V1 */

    savePayrollPayslip: (
        input:
            any
    ) =>
        ipcRenderer.invoke(
            "employees:savePayrollPayslip",
            input
        ),

    payrollHistory: (
        employeeId:number
    ) =>
        ipcRenderer.invoke(
            "employees:payrollHistory",
            employeeId
        ),

    yearlyBonusSummary: (
        input:any
    ) =>
        ipcRenderer.invoke(
            "employees:yearlyBonusSummary",
            input
        ),

    yearlyBonusInstallment: (
        input:any
    ) =>
        ipcRenderer.invoke(
            "employees:yearlyBonusInstallment",
            input
        )

},

attendance: {

    getAll: () =>
        ipcRenderer.invoke("attendance:getAll"),

    getById: (id:number) =>
        ipcRenderer.invoke("attendance:getById", id),

    getByEmployee: (employeeId:number) =>
        ipcRenderer.invoke(
            "attendance:getByEmployee",
            employeeId
        ),

    getByDate: (date:string) =>
        ipcRenderer.invoke(
            "attendance:getByDate",
            date
        ),

    getByDateRange: (
        employeeId:number,
        fromDate:string,
        toDate:string
    ) =>
        ipcRenderer.invoke(
            "attendance:getByDateRange",
            employeeId,
            fromDate,
            toDate
        ),

    create: (data:any) =>
        ipcRenderer.invoke(
            "attendance:create",
            data
        ),

    update: (
        id:number,
        data:any
    ) =>
        ipcRenderer.invoke(
            "attendance:update",
            id,
            data
        ),

    delete: (id:number) =>
        ipcRenderer.invoke(
            "attendance:delete",
            id
        ),

    /* SPECTRA ATTENDANCE OPERATIONAL PRELOAD V1 */

    getSummary: (
        employeeId:number,
        fromDate:string,
        toDate:string
    ) =>
        ipcRenderer.invoke(
            "attendance:getSummary",
            employeeId,
            fromDate,
            toDate
        ),

    checkIn: (
        employeeId:number,
        date:string,
        checkInTime:string
    ) =>
        ipcRenderer.invoke(
            "attendance:checkIn",
            employeeId,
            date,
            checkInTime
        ),

    checkOut: (
        employeeId:number,
        date:string,
        checkOutTime:string,
        workHours:number,
        overtimeHours:number
    ) =>
        ipcRenderer.invoke(
            "attendance:checkOut",
            employeeId,
            date,
            checkOutTime,
            workHours,
            overtimeHours
        ),

    markAbsent: (
        employeeId:number,
        date:string,
        notes?:string
    ) =>
        ipcRenderer.invoke(
            "attendance:markAbsent",
            employeeId,
            date,
            notes
        ),

    markLeave: (
        employeeId:number,
        date:string,
        notes?:string
    ) =>
        ipcRenderer.invoke(
            "attendance:markLeave",
            employeeId,
            date,
            notes
        ),


    /* SPECTRA ATTENDANCE NAMAZ CHECKBOX V1 */

    getPrayerLogsByDate: (
        date:string
    ) =>
        ipcRenderer.invoke(
            "attendance:getPrayerLogsByDate",
            date
        ),

    setPrayer: (
        employeeId:number,
        attendanceId:number,
        date:string,
        prayerName:
            "Dhuhr"
            | "Asr"
            | "Maghrib"
            | "Isha",
        checked:boolean
    ) =>
        ipcRenderer.invoke(
            "attendance:setPrayer",
            employeeId,
            attendanceId,
            date,
            prayerName,
            checked
        ),


    /* SPECTRA ATTENDANCE V2 FOUNDATION V1 */

    v2DayContext: (
        employeeId:number,
        date:string
    ) =>
        ipcRenderer.invoke(
            "attendance:v2:dayContext",
            employeeId,
            date
        ),

    v2SetHoliday: (
        date:string,
        checked:boolean,
        name?:string
    ) =>
        ipcRenderer.invoke(
            "attendance:v2:setHoliday",
            date,
            checked,
            name
        ),

    v2AddBreak: (
        input:any
    ) =>
        ipcRenderer.invoke(
            "attendance:v2:addBreak",
            input
        ),

    v2DeleteBreak: (
        id:number
    ) =>
        ipcRenderer.invoke(
            "attendance:v2:deleteBreak",
            id
        ),

    v2SetLeave: (
        input:any
    ) =>
        ipcRenderer.invoke(
            "attendance:v2:setLeave",
            input
        ),

    v2ClearLeave: (
        employeeId:number,
        date:string
    ) =>
        ipcRenderer.invoke(
            "attendance:v2:clearLeave",
            employeeId,
            date
        ),

    v2MonthSummary: (
        employeeId:number,
        year:number,
        month:number,
        throughDate?:string
    ) =>
        ipcRenderer.invoke(
            "attendance:v2:monthSummary",
            employeeId,
            year,
            month,
            throughDate
        ),

    /* SPECTRA ATTENDANCE V2 OPERATIONAL BRIDGE V1 */

    v2CalendarDay: (
        date:string
    ) =>
        ipcRenderer.invoke(
            "attendance:v2:calendarDay",
            date
        ),

    v2SetAbsent: (
        employeeId:number,
        date:string,
        checked:boolean
    ) =>
        ipcRenderer.invoke(
            "attendance:v2:setAbsent",
            employeeId,
            date,
            checked
        ),

    v2RecalculateDay: (
        employeeId:number,
        date:string
    ) =>
        ipcRenderer.invoke(
            "attendance:v2:recalculateDay",
            employeeId,
            date
        ),

    v2UploadLeaveApplication: (
        employeeId:number,
        date:string
    ) =>
        ipcRenderer.invoke(
            "attendance:v2:uploadLeaveApplication",
            employeeId,
            date
        )
}

,

prayerDuty: {

    today: () =>
        ipcRenderer.invoke(
            "prayer-duty:today"
        ),

    context: () =>
        ipcRenderer.invoke(
            "prayer-duty:context"
        ),

    clockIn: () =>
        ipcRenderer.invoke(
            "prayer-duty:clockIn"
        ),

    clockOut: () =>
        ipcRenderer.invoke(
            "prayer-duty:clockOut"
        ),

    confirmPrayer: (
        prayerName:
            "Fajr"
            | "Dhuhr"
            | "Asr"
            | "Maghrib"
            | "Isha"
    ) =>
        ipcRenderer.invoke(
            "prayer-duty:confirmPrayer",
            prayerName
        ),

},

dashboard: {

    getKPI: () =>
        ipcRenderer.invoke(
            "dashboard:get-kpi"
        ),

    getSalesInsights: (
        period:
            "day" |
            "week" |
            "month" |
            "year"
    ) =>
        ipcRenderer.invoke(
            "dashboard:get-sales-insights",
            period
        ),

},


    files: {

        open: (
            filePath:string
        ) =>
            ipcRenderer.invoke(
                "files:open",
                filePath
            ),

    }

};

// SPECTRA THEMED COMPANY SWITCH CONFIRM V1

const SPECTRA_THEMED_COMPANY_SWITCH_CONFIRM =
    "SPECTRA THEMED COMPANY SWITCH CONFIRM V1";

void SPECTRA_THEMED_COMPANY_SWITCH_CONFIRM;


function showSpectraCompanySwitchConfirm(
    companyName: string
): Promise<boolean> {

    return new Promise((resolve) => {

        const doc: any =
            (globalThis as any).document;

        if (!doc?.body) {
            resolve(false);
            return;
        }

        const existing =
            doc.getElementById(
                "spectra-company-switch-confirm-overlay"
            );

        if (existing) {
            existing.remove();
        }

        const overlay =
            doc.createElement("div");

        overlay.id =
            "spectra-company-switch-confirm-overlay";

        overlay.innerHTML = `
<style>
#spectra-company-switch-confirm-overlay {
    position: fixed;
    inset: 0;
    z-index: 2147483647;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    background: rgba(2, 6, 23, 0.76);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    font-family: "Raleway", "Segoe UI", sans-serif;
    box-sizing: border-box;
}

#spectra-company-switch-confirm-overlay *,
#spectra-company-switch-confirm-overlay *::before,
#spectra-company-switch-confirm-overlay *::after {
    box-sizing: border-box;
}

.spectra-switch-confirm-card {
    position: relative;
    width: min(470px, calc(100vw - 40px));
    overflow: hidden;
    padding: 28px;
    border: 1px solid rgba(148, 163, 184, 0.20);
    border-radius: 16px;
    background:
        radial-gradient(
            circle at top right,
            rgba(245, 158, 11, 0.08),
            transparent 38%
        ),
        linear-gradient(
            145deg,
            #111a2b 0%,
            #0b1220 100%
        );
    color: #f8fafc;
    box-shadow:
        0 30px 80px rgba(0, 0, 0, 0.58),
        0 0 0 1px rgba(245, 158, 11, 0.04);
    animation:
        spectra-switch-confirm-in
        160ms ease-out;
}

.spectra-switch-confirm-card::before {
    content: "";
    position: absolute;
    top: 0;
    left: 28px;
    right: 28px;
    height: 2px;
    background:
        linear-gradient(
            90deg,
            transparent,
            #f59e0b,
            transparent
        );
}

@keyframes spectra-switch-confirm-in {
    from {
        opacity: 0;
        transform: translateY(8px) scale(0.985);
    }

    to {
        opacity: 1;
        transform: translateY(0) scale(1);
    }
}

.spectra-switch-confirm-close {
    position: absolute;
    top: 14px;
    right: 14px;
    display: grid;
    width: 32px;
    height: 32px;
    place-items: center;
    padding: 0;
    border: 1px solid transparent;
    border-radius: 9px;
    background: transparent;
    color: #94a3b8;
    font-size: 22px;
    line-height: 1;
    cursor: pointer;
    transition: 140ms ease;
}

.spectra-switch-confirm-close:hover {
    border-color: rgba(148, 163, 184, 0.16);
    background: rgba(148, 163, 184, 0.08);
    color: #ffffff;
}

.spectra-switch-confirm-icon {
    display: grid;
    width: 48px;
    height: 48px;
    margin-bottom: 18px;
    place-items: center;
    border: 1px solid rgba(245, 158, 11, 0.34);
    border-radius: 14px;
    background: rgba(245, 158, 11, 0.11);
    color: #f59e0b;
    font-size: 25px;
    font-weight: 800;
    box-shadow:
        inset 0 0 22px rgba(245, 158, 11, 0.05);
}

.spectra-switch-confirm-eyebrow {
    margin-bottom: 7px;
    color: #f59e0b;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 1.6px;
}

.spectra-switch-confirm-title {
    margin: 0;
    color: #ffffff;
    font-size: 23px;
    font-weight: 700;
    line-height: 1.2;
}

.spectra-switch-confirm-company {
    margin-top: 13px;
    overflow: hidden;
    color: #f59e0b;
    font-size: 17px;
    font-weight: 700;
    line-height: 1.35;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.spectra-switch-confirm-copy {
    margin: 10px 0 0;
    color: #aab6c7;
    font-size: 13.5px;
    font-weight: 500;
    line-height: 1.65;
}

.spectra-switch-confirm-divider {
    height: 1px;
    margin: 23px 0 19px;
    background:
        linear-gradient(
            90deg,
            rgba(51, 65, 85, 0.75),
            rgba(51, 65, 85, 0.20)
        );
}

.spectra-switch-confirm-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
}

.spectra-switch-confirm-button {
    min-width: 104px;
    height: 40px;
    padding: 0 17px;
    border-radius: 9px;
    font-family: inherit;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    transition:
        transform 120ms ease,
        background 120ms ease,
        border-color 120ms ease,
        box-shadow 120ms ease;
}

.spectra-switch-confirm-button:active {
    transform: translateY(1px);
}

.spectra-switch-confirm-cancel {
    border: 1px solid #334155;
    background: #151f30;
    color: #dbe3ee;
}

.spectra-switch-confirm-cancel:hover {
    border-color: #475569;
    background: #1b2739;
    color: #ffffff;
}

.spectra-switch-confirm-primary {
    min-width: 145px;
    border: 1px solid #f59e0b;
    background:
        linear-gradient(
            135deg,
            #f59e0b,
            #ed7a13
        );
    color: #111827;
    box-shadow:
        0 8px 24px rgba(245, 158, 11, 0.18);
}

.spectra-switch-confirm-primary:hover {
    background:
        linear-gradient(
            135deg,
            #fbbf24,
            #f59e0b
        );
    box-shadow:
        0 10px 28px rgba(245, 158, 11, 0.25);
}
</style>

<div
    class="spectra-switch-confirm-card"
    role="dialog"
    aria-modal="true"
    aria-labelledby="spectra-switch-confirm-title"
>
    <button
        class="spectra-switch-confirm-close"
        type="button"
        data-action="cancel"
        aria-label="Close"
    >&times;</button>

    <div class="spectra-switch-confirm-icon">!</div>

    <div class="spectra-switch-confirm-eyebrow">
        COMPANY SWITCH
    </div>

    <h2
        id="spectra-switch-confirm-title"
        class="spectra-switch-confirm-title"
    >
        Switch Company?
    </h2>

    <div
        class="spectra-switch-confirm-company"
        data-company-name
    ></div>

    <p class="spectra-switch-confirm-copy">
        Spectra ERP will restart and return to the
        login page.
    </p>

    <div class="spectra-switch-confirm-divider"></div>

    <div class="spectra-switch-confirm-actions">
        <button
            class="
                spectra-switch-confirm-button
                spectra-switch-confirm-cancel
            "
            type="button"
            data-action="cancel"
        >
            Cancel
        </button>

        <button
            class="
                spectra-switch-confirm-button
                spectra-switch-confirm-primary
            "
            type="button"
            data-action="confirm"
        >
            Switch &amp; Restart
        </button>
    </div>
</div>
`;

        const companyNode =
            overlay.querySelector(
                "[data-company-name]"
            );

        if (companyNode) {
            companyNode.textContent =
                companyName || "Selected company";
        }

        doc.body.appendChild(overlay);

        let completed = false;

        const finish = (
            confirmed: boolean
        ) => {

            if (completed) {
                return;
            }

            completed = true;

            doc.removeEventListener(
                "keydown",
                onKeyDown,
                true
            );

            overlay.remove();

            resolve(confirmed);
        };

        const onKeyDown = (
            event: any
        ) => {

            if (event.key === "Escape") {
                event.preventDefault();
                finish(false);
            }
        };

        const cancelButtons =
            overlay.querySelectorAll(
                '[data-action="cancel"]'
            );

        cancelButtons.forEach(
            (button: any) => {

                button.addEventListener(
                    "click",
                    () => finish(false)
                );
            }
        );

        const confirmButton =
            overlay.querySelector(
                '[data-action="confirm"]'
            );

        if (confirmButton) {

            confirmButton.addEventListener(
                "click",
                () => finish(true)
            );

            setTimeout(
                () => confirmButton.focus(),
                0
            );
        }

        overlay.addEventListener(
            "mousedown",
            (event: any) => {

                if (event.target === overlay) {
                    finish(false);
                }
            }
        );

        doc.addEventListener(
            "keydown",
            onKeyDown,
            true
        );
    });
}


contextBridge.exposeInMainWorld("api", spectra);


