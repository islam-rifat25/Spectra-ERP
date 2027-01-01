/* SPECTRA_V13_1_FINAL_UI_INTEGRATION */
import {
    useEffect,
    useMemo,
    useState,
    useRef,
} from "react";

import {
    Alert,
    Box,
    Button,
    MenuItem,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Typography,
} from "@mui/material";

import {
    ReceiptLongOutlined,
    PaymentsOutlined,
    WalletOutlined,
    Inventory2Outlined,
} from "@mui/icons-material";

import DashboardLayout
    from "../../components/layout/DashboardLayout";

import DashboardHeader
    from "../dashboard/DashboardHeader";

import DashboardSidebar
    from "../dashboard/DashboardSidebar";

import "../../styles/payments.css";
import "../../styles/invoices.css";

/* ==========================================================
   SPECTRA_REPORTS_STATEMENTS_PHASE1B_V1
========================================================== */

import {
    REPORT_CATEGORIES,
    REPORT_REGISTRY,
    getReportDefinition,
} from "./reportRegistry";

/* SPECTRA_REPORTS_CORE_PHASE_2A_V3 */

type ReportKey =
    | "customerLedger"
    | "customerOutstanding"
    | "supplierLedger"
    | "accountStatement";

type ReportColumn = {

    key:
        string;

    label:
        string;

    money?:
        boolean;

    align?:
        "left"
        |
        "center"
        |
        "right";
};

const REPORT_LABELS:
    Record<
        ReportKey,
        string
    > = {

        customerLedger:
            "Customer Ledger",

        customerOutstanding:
            "Customer Outstanding",

        supplierLedger:
            "Supplier Ledger",

        accountStatement:
            "Account Statement",
    };

const REPORT_COLUMNS:
    Record<
        ReportKey,
        ReportColumn[]
    > = {

        customerLedger: [
            { key: "date", label: "Date" },
            { key: "invoice_number", label: "Invoice / Ref" },
            { key: "particulars", label: "Particulars" },
            {
                key: "debit",
                label: "Debit",
                money: true,
                align: "right",
            },
            {
                key: "credit",
                label: "Credit",
                money: true,
                align: "right",
            },
            {
                key: "balance",
                label: "Balance",
                money: true,
                align: "right",
            },
        ],

        customerOutstanding: [
            {
                key:
                    "customer_name",

                label:
                    "Customer",
            },
            {
                key:
                    "invoice_number",

                label:
                    "Invoice",
            },
            {
                key:
                    "invoice_date",

                label:
                    "Invoice Date",
            },
            {
                key:
                    "total_amount",

                label:
                    "Total",

                money:
                    true,

                align:
                    "right",
            },
            {
                key:
                    "paid_amount",

                label:
                    "Paid",

                money:
                    true,

                align:
                    "right",
            },
            {
                key:
                    "due_amount",

                label:
                    "Outstanding",

                money:
                    true,

                align:
                    "right",
            },
            {
                key:
                    "status",

                label:
                    "Status",
            },
        ],

        supplierLedger: [
            {
                key:
                    "invoice_number",

                label:
                    "Invoice",
            },
            {
                key:
                    "invoice_date",

                label:
                    "Date",
            },
            {
                key:
                    "total_amount",

                label:
                    "Total",

                money:
                    true,

                align:
                    "right",
            },
            {
                key:
                    "paid_amount",

                label:
                    "Paid",

                money:
                    true,

                align:
                    "right",
            },
            {
                key:
                    "due_amount",

                label:
                    "Due",

                money:
                    true,

                align:
                    "right",
            },
            {
                key:
                    "status",

                label:
                    "Status",
            },
        ],

        accountStatement: [
            {
                key:
                    "date",

                label:
                    "Date",
            },
            {
                key:
                    "reference",

                label:
                    "Reference",
            },
            {
                key:
                    "description",

                label:
                    "Description",
            },
            {
                key:
                    "debit",

                label:
                    "Debit",

                money:
                    true,

                align:
                    "right",
            },
            {
                key:
                    "credit",

                label:
                    "Credit",

                money:
                    true,

                align:
                    "right",
            },
            {
                key:
                    "balance",

                label:
                    "Balance",

                money:
                    true,

                align:
                    "right",
            },
        ],
    };

const numberValue =
    (
        value:
            any
    ) => {

        const amount =
            Number(
                value
                ??
                0
            );

        return Number.isFinite(
            amount
        )
            ? amount
            : 0;
    };

const money =
    (
        value:
            any
    ) =>
        numberValue(
            value
        )
            .toLocaleString(
                "en-BD",
                {
                    minimumFractionDigits:
                        2,

                    maximumFractionDigits:
                        2,
                }
            );

export default function ReportsStatementsPage() {

    /*
     * PHASE 2A CATALOG STATE
     */

    const [
        catalogReportType,
        setCatalogReportType,
    ] =
        useState(
            "customerLedger"
        );

    const activeCatalogReport =
        getReportDefinition(
            catalogReportType
        );

    const isEmbeddedCatalogReport =
        activeCatalogReport.execution ===
        "embedded";

    /* SPECTRA_REPORTS_PHASE_2B_REAL_V1 */

    const [
        dynamicColumns,
        setDynamicColumns,
    ] =
        useState<
            Array<{
                key:
                    string;
                label:
                    string;
            }>
        >(
            []
        );


    const [
        fromDate,
        setFromDate,
    ] =
        useState(
            ""
        );


    const [
        toDate,
        setToDate,
    ] =
        useState(
            ""
        );


    const [
        asOfDate,
        setAsOfDate,
    ] =
        useState(
            ""
        );


    const [
        statusFilter,
        setStatusFilter,
    ] =
        useState(
            "All"
        );


    const [
        paymentMethodFilter,
        setPaymentMethodFilter,
    ] =
        useState(
            "All"
        );


    const [
        periodMode,
        setPeriodMode,
    ] =
        useState(
            "daily"
        );

    const [extendedCategory,setExtendedCategory] = useState("");
    const [extendedWorkOrderId,setExtendedWorkOrderId] = useState("");
    const [selectedSupplierId,setSelectedSupplierId] = useState("");
    const [selectedMaterialId,setSelectedMaterialId] = useState("");
    const [selectedEmployeeId,setSelectedEmployeeId] = useState("");
    const [extendedUser,setExtendedUser] = useState("");
    const [materials,setMaterials] = useState<any[]>([]);
    const [employees,setEmployees] = useState<any[]>([]);


    const isPhase2BReport =
        activeCatalogReport.execution ===
        "remaining";


    const phase2bUsesCustomer =
        [
            "customerAging",
            "customerStatement",
            "invoiceRegister",
            "salesByCustomer",
            "paymentCollection",
        ].includes(
            catalogReportType
        );


    const phase2bRequiresCustomer =
        catalogReportType ===
        "customerStatement";


    const phase2bUsesSupplier =
        [
            "supplierStatement",
            "purchaseRegister",
        ].includes(
            catalogReportType
        );


    const phase2bUsesMaterial =
        [
            "stockSummary",
            "lowStockReorder",
            "slowDeadStock",
        ].includes(
            catalogReportType
        );


    const phase2bUsesEmployee =
        catalogReportType ===
        "employeeSalary";


    const phase2bUsesUser =
        catalogReportType ===
        "userActivityAudit";


    const phase2bUsesDateRange =
        isPhase2BReport
        &&
        !["customerAging", "receivablePayable", "stockSummary", "lowStockReorder"].includes(catalogReportType);


    const phase2bUsesAsOfDate =
        ["customerAging", "receivablePayable"].includes(catalogReportType);


    const phase2bUsesStatus =
        ["invoiceStatus", "workOrderStatus", "workOrderProfitability", "purchaseRegister"].includes(catalogReportType);


    const phase2bUsesPaymentMethod =
        catalogReportType ===
        "paymentCollection";


    const phase2bUsesPeriodMode =
        catalogReportType ===
        "salesSummary";


    const [
        reportType,
        setReportType,
    ] =
        useState<ReportKey>(
            "customerLedger"
        );

    const [
        customers,
        setCustomers,
    ] =
        useState<any[]>(
            []
        );

    const [
        suppliers,
        setSuppliers,
    ] =
        useState<any[]>(
            []
        );

    const [
        accounts,
        setAccounts,
    ] =
        useState<any[]>(
            []
        );

    const [
        rows,
        setRows,
    ] =
        useState<any[]>(
            []
        );

    const [
        reportSummary,
        setReportSummary,
    ] =
        useState<any>(
            {}
        );

    const [
        selectedId,
        setSelectedId,
    ] =
        useState(
            ""
        );

    const [
        loading,
        setLoading,
    ] =
        useState(
            false
        );

    const [
        error,
        setError,
    ] =
        useState(
            ""
        );

    const [
        exporting,
        setExporting,
    ] =
        useState(
            false
        );

    const [
        exportMessage,
        setExportMessage,
    ] =
        useState(
            ""
        );

    const [
        exportHistory,
        setExportHistory,
    ] =
        useState<any[]>(
            []
        );

    const [
        historyLoading,
        setHistoryLoading,
    ] =
        useState(
            false
        );

    const [
        exportPath,
        setExportPath,
    ] =
        useState(
            ""
        );

    const columns =
        useMemo(
            () =>
                isEmbeddedCatalogReport
                    ?
                    REPORT_COLUMNS[
                        reportType
                    ]
                    :
                    dynamicColumns,
            [
                reportType,
                isEmbeddedCatalogReport,
                dynamicColumns,
            ]
        );

    const requiresSelection =
        isEmbeddedCatalogReport
        &&
        reportType !==
        "customerOutstanding";

    const selectorLabel =
        reportType ===
        "customerLedger"
            ? "Customer"

            : reportType ===
                "supplierLedger"
                ? "Supplier"

                : reportType ===
                    "accountStatement"
                    ? "Account"

                    : "";

    const summaryCards =
        useMemo(
            () => {

                if (
                    !isEmbeddedCatalogReport
                    &&
                    Array.isArray(
                        reportSummary?.cards
                    )
                ) {

                    return reportSummary.cards;
                }


                                /* SPECTRA_LEDGER_SUMMARY_CARDS_V3 */
                if (reportType === "customerLedger") {
                    const safe = (value: unknown): number => {
                        const amount = Number(value ?? 0);
                        return Number.isFinite(amount) ? amount : 0;
                    };

                    const rawCount = Number(
                        reportSummary?.invoice_count
                    );

                    const invoiceCount =
                        Number.isInteger(rawCount) &&
                        rawCount >= 0 &&
                        reportSummary?.invoice_count != null
                            ? rawCount
                            : rows.filter(
                                (row: any) =>
                                    row?.particulars === "Sales Invoice"
                            ).length;

                    return [
                        {
                            label: "Invoices",
                            value: String(invoiceCount),
                        },
                        {
                            label: "Debit",
                            value: money(
                                safe(reportSummary?.total_debit)
                            ),
                        },
                        {
                            label: "Credit",
                            value: money(
                                safe(reportSummary?.total_credit)
                            ),
                        },
                        {
                            label: "Closing Balance",
                            value: money(
                                safe(reportSummary?.closing_balance)
                            ),
                        },
                    ];
                }
const total =
                    rows.reduce(
                        (
                            sum,
                            row
                        ) =>
                            sum
                            +
                            numberValue(
                                row?.total_amount
                            ),
                        0
                    );

                const paid =
                    rows.reduce(
                        (
                            sum,
                            row
                        ) =>
                            sum
                            +
                            numberValue(
                                row?.paid_amount
                            ),
                        0
                    );

                const due =
                    rows.reduce(
                        (
                            sum,
                            row
                        ) =>
                            sum
                            +
                            numberValue(
                                row?.due_amount
                            ),
                        0
                    );

                const debit =
                    rows.reduce(
                        (
                            sum,
                            row
                        ) =>
                            sum
                            +
                            numberValue(
                                row?.debit
                            ),
                        0
                    );

                const credit =
                    rows.reduce(
                        (
                            sum,
                            row
                        ) =>
                            sum
                            +
                            numberValue(
                                row?.credit
                            ),
                        0
                    );

                if (
                    reportType ===
                    "customerOutstanding"
                ) {

                    return [
                        {
                            label:
                                "Outstanding Invoices",

                            value:
                                String(
                                    rows.length
                                ),
                        },
                        {
                            label:
                                "Invoice Value",

                            value:
                                money(
                                    total
                                ),
                        },
                        {
                            label:
                                "Paid",

                            value:
                                money(
                                    paid
                                ),
                        },
                        {
                            label:
                                "Outstanding",

                            value:
                                money(
                                    due
                                ),
                        },
                    ];
                }

                if (
                    reportType ===
                    "accountStatement"
                ) {

                    const lastBalance =
                        rows.length > 0
                            ? numberValue(
                                rows[
                                    rows.length
                                    -
                                    1
                                ]?.balance
                            )
                            : numberValue(
                                reportSummary
                                    ?.closing_balance
                            );

                    return [
                        {
                            label:
                                "Entries",

                            value:
                                String(
                                    rows.length
                                ),
                        },
                        {
                            label:
                                "Debit",

                            value:
                                money(
                                    debit
                                ),
                        },
                        {
                            label:
                                "Credit",

                            value:
                                money(
                                    credit
                                ),
                        },
                        {
                            label:
                                "Closing Balance",

                            value:
                                money(
                                    lastBalance
                                ),
                        },
                    ];
                }

                return [
                    {
                        label:
                            "Invoices",

                        value:
                            String(
                                rows.length
                            ),
                    },
                    {
                        label:
                            "Total",

                        value:
                            money(
                                total
                            ),
                    },
                    {
                        label:
                            "Paid",

                        value:
                            money(
                                paid
                            ),
                    },
                    {
                        label:
                            "Due",

                        value:
                            money(
                                due
                            ),
                    },
                ];
            },
            [
                rows,
                reportType,
                reportSummary,
            ]
        );

    useEffect(
        () => {

            void loadReportData();

            void loadExportHistory();

        },
        []
    );

    async function loadReportData() {

        try {

            setError(
                ""
            );

            const [
                customerList,
                supplierList,
                accountList,
                stockLookup,
                employeeList,
            ] =
                await Promise.all(
                    [
                        window.api
                            .reports
                            .customerLedgerCustomers(),

                        window.api
                            .reports
                            .supplierLedgerSuppliers(),

                        window.api
                            .reports
                            .statementAccounts(),

                        window.api
                            .inventoryStockReport
                            ?.lookups?.()
                            .catch(() => ({ materials: [] })),

                        window.api
                            .employees
                            ?.list?.()
                            .catch(() => []),
                    ]
                );

            setCustomers(
                customerList
                ??
                []
            );

            setSuppliers(
                supplierList
                ??
                []
            );

            setAccounts(
                accountList
                ??
                []
            );

            setMaterials(
                Array.isArray(stockLookup?.materials)
                    ? stockLookup.materials
                    : []
            );

            setEmployees(
                Array.isArray(employeeList)
                    ? employeeList
                    : []
            );

        }
        catch (
            loadError:any
        ) {

            console.error(
                "REPORT LOOKUP ERROR",
                loadError
            );

            setError(
                loadError?.message
                ||
                "Unable to load report data."
            );
        }
    }

    async function loadExportHistory() {

        setHistoryLoading(
            true
        );

        try {

            const result =
                await window.api
                    .reports
                    .getExportHistory(
                        100
                    );

            setExportHistory(
                result
                ??
                []
            );

        }
        finally {

            setHistoryLoading(
                false
            );
        }
    }

    function changeReportType(
        value:
            ReportKey
    ) {

        setReportType(
            value
        );

        setSelectedId(
            ""
        );

        setRows(
            []
        );

        setReportSummary(
            {}
        );

        setError(
            ""
        );

        setExportMessage(
            ""
        );

        setExportPath(
            ""
        );
    }

    function changeCatalogReportType(
        value:
            string
    ) {

        const definition =
            getReportDefinition(
                value
            );

        generationRunRef.current += 1;
        setGeneratedFilterSnapshot(null);
        setLoading(false);

        setCatalogReportType(
            definition.key
        );


        setDynamicColumns(
            []
        );

        if (
            definition.execution ===
            "embedded"
            &&
            definition.embeddedKey
        ) {

            changeReportType(
                definition.embeddedKey
            );

            return;
        }

        setSelectedId(
            ""
        );

        setRows(
            []
        );

        setReportSummary(
            {}
        );

        setError(
            ""
        );

        setExportMessage(
            ""
        );

        setExportPath(
            ""
        );
    }

    const [generatedFilterSnapshot, setGeneratedFilterSnapshot] =
        useState<string | null>(null);

    function phase2bFilterSnapshot(): string {
        return JSON.stringify({
            report_key: catalogReportType,
            customer_id: selectedId ? Number(selectedId) : 0,
            supplier_id: selectedSupplierId ? Number(selectedSupplierId) : 0,
            material_id: selectedMaterialId ? Number(selectedMaterialId) : 0,
            employee_id: selectedEmployeeId ? Number(selectedEmployeeId) : 0,
            username: extendedUser,
            from_date: fromDate,
            to_date: toDate,
            as_of_date: asOfDate,
            status: statusFilter,
            payment_method: paymentMethodFilter,
            period_mode: periodMode,
            category: extendedCategory,
            work_order_id: extendedWorkOrderId
        });
    }

    const generationRunRef = useRef(0);
    const latestFiltersRef = useRef("");

    latestFiltersRef.current = phase2bFilterSnapshot();
    async function generateReport() {

        const catalogDefinition =
            getReportDefinition(
                catalogReportType
            );

        /*
         * Existing dedicated report module.
         */

        if (
            catalogDefinition.execution ===
            "route"
            &&
            catalogDefinition.route
        ) {

            setError(
                ""
            );

            setRows(
                []
            );

            window.location.hash =
                catalogDefinition.route;

            return;
        }

        /*
         * Phase 2B-2F reports are registered now.
         * No placeholder financial rows are allowed.
         */

        /*
         * Phase 2B reports use the already existing
         * reports:remainingReport IPC bridge.
         */

        if (
            catalogDefinition.execution ===
            "remaining"
        ) {

            if (
                phase2bRequiresCustomer
                &&
                !selectedId
            ) {

                setError(
                    "Select a customer first."
                );

                return;
            }


            const requestSerial = ++generationRunRef.current;
            const requestFilters = phase2bFilterSnapshot();

            setGeneratedFilterSnapshot(null);
            setRows([]);
            setDynamicColumns([]);
            setReportSummary({});
            setExportPath("");
            setLoading(
                true
            );

            setError(
                ""
            );

            setExportMessage(
                ""
            );


            try {

                const result =
                    await window.api
                        .reports
                        .remainingReport(
                            catalogReportType,
                            {
                                customer_id:
                                    selectedId
                                    ?
                                    Number(
                                        selectedId
                                    )
                                    :
                                    0,

                                supplier_id:
                                    selectedSupplierId
                                    ?
                                    Number(
                                        selectedSupplierId
                                    )
                                    :
                                    0,

                                material_id:
                                    selectedMaterialId
                                    ?
                                    Number(
                                        selectedMaterialId
                                    )
                                    :
                                    0,

                                employee_id:
                                    selectedEmployeeId
                                    ?
                                    Number(
                                        selectedEmployeeId
                                    )
                                    :
                                    0,

                                username: extendedUser,

                                from_date:
                                    fromDate,

                                to_date:
                                    toDate,

                                as_of_date:
                                    asOfDate,

                                status:
                                    statusFilter,

                                payment_method:
                                    paymentMethodFilter,

                                period_mode:
                                    periodMode,
                                category: extendedCategory,
                                work_order_id: extendedWorkOrderId,
                            }
                        );


                if (
                    generationRunRef.current !== requestSerial ||
                    latestFiltersRef.current !== requestFilters
                ) {
                    return;
                }
                if (
                    !result
                    ||
                    result.available ===
                    false
                ) {

                    throw new Error(
                        "This report is not available."
                    );
                }


                setRows(
                    Array.isArray(
                        result.rows
                    )
                        ?
                        result.rows
                        :
                        []
                );


                setDynamicColumns(
                    Array.isArray(
                        result.columns
                    )
                        ?
                        result.columns
                        :
                        []
                );


                setReportSummary(
                    result.summary
                    ??
                    {}
                );
                setGeneratedFilterSnapshot(requestFilters);
            }
            catch (
                reportError:any
            ) {

                if (
                    generationRunRef.current !== requestSerial ||
                    latestFiltersRef.current !== requestFilters
                ) {
                    return;
                }
                console.error(
                    "PHASE 2B REPORT ERROR",
                    reportError
                );

                setRows(
                    []
                );

                setDynamicColumns(
                    []
                );

                setReportSummary(
                    {}
                );

                setError(
                    reportError?.message
                    ||
                    "Unable to generate report."
                );
            }
            finally {

                if (generationRunRef.current === requestSerial) {
                    setLoading(false);
                }
            }


            return;
        }


        /*
         * Future Phase 2C-2F reports remain protected.
         */

        if (
            catalogDefinition.execution !==
            "embedded"
        ) {

            setRows(
                []
            );

            setDynamicColumns(
                []
            );

            setReportSummary(
                {}
            );

            setError(
                `${catalogDefinition.label} is not yet enabled.`
            );

            return;
        }

        setError(
            ""
        );

        setExportMessage(
            ""
        );

        if (
            requiresSelection
            &&
            !selectedId
        ) {

            setError(
                `Select a ${selectorLabel.toLowerCase()} first.`
            );

            return;
        }

        setLoading(
            true
        );

        try {

            let result:
                any =
                    [];

            if (
                reportType ===
                "customerLedger"
            ) {

                result =
                    await window.api
                        .reports
                        .customerLedger({
                            customer_id: selectedId,
                            from_date: fromDate,
                            to_date: toDate,
                        });
            }

            if (
                reportType ===
                "customerOutstanding"
            ) {

                result =
                    await window.api
                        .reports
                        .customerOutstanding();
            }

            if (
                reportType ===
                "supplierLedger"
            ) {

                result =
                    await window.api
                        .reports
                        .supplierLedger(
                            {
                                supplier_id:
                                    selectedId,
                            }
                        );
            }

            if (
                reportType ===
                "accountStatement"
            ) {

                result =
                    await window.api
                        .reports
                        .accountStatement(
                            {
                                account_id:
                                    selectedId,
                            }
                        );
            }

            const nextRows =
                Array.isArray(
                    result
                )
                    ? result

                    : Array.isArray(
                        result?.rows
                    )
                        ? result.rows

                        : [];

            setRows(
                nextRows
            );

            setReportSummary(
                result?.summary
                ??
                {}
            );

        }
        catch (
            reportError:any
        ) {

            console.error(
                "REPORT GENERATION ERROR",
                reportError
            );

            setRows(
                []
            );

            setReportSummary(
                {}
            );

            setError(
                reportError?.message
                ||
                "Unable to generate report."
            );

        }
        finally {

            setLoading(
                false
            );
        }
    }

    function exportPayload() {
        const currentFilters = phase2bFilterSnapshot();

        if (
            isPhase2BReport &&
            (
                loading ||
                !generatedFilterSnapshot ||
                generatedFilterSnapshot !== currentFilters
            )
        ) {
            throw new Error(
                "Report filters changed or generation is incomplete. Generate the report again."
            );
        }

        if (!rows.length || !columns.length) {
            throw new Error(
                "Generate a report with data and columns before exporting."
            );
        }

        if (isPhase2BReport && catalogReportType === "customerAging") {
            const required = [
                "customer_name",
                "invoice_number",
                "invoice_date",
                "due_date",
                "bucket",
                "age_days",
                "total_amount",
                "paid_amount",
                "due_amount"
            ];

            let dueTotal = 0;

            for (const row of rows) {
                if (
                    !row ||
                    required.some(key =>
                        !Object.prototype.hasOwnProperty.call(row, key)
                    )
                ) {
                    throw new Error(
                        "Customer Aging invoice data is incomplete."
                    );
                }

                const total = Number(row.total_amount);
                const paid = Number(row.paid_amount);
                const due = Number(row.due_amount);

                if (
                    !Number.isFinite(total) ||
                    !Number.isFinite(paid) ||
                    !Number.isFinite(due) ||
                    due <= 0 ||
                    Math.abs(total - paid - due) > 0.03
                ) {
                    throw new Error(
                        "Invalid Customer Aging invoice balance."
                    );
                }

                dueTotal += due;
            }

            const summaryDue = Number(reportSummary?.due_amount);

            if (
                reportSummary?.due_amount == null ||
                !Number.isFinite(summaryDue) ||
                Math.abs(dueTotal - summaryDue) > 0.03
            ) {
                throw new Error(
                    "Customer Aging total differs from report summary."
                );
            }

            const requestedAsOf = JSON.parse(
                currentFilters
            ).as_of_date;

            if (
                requestedAsOf &&
                reportSummary?.as_of_date !== requestedAsOf
            ) {
                throw new Error(
                    "Customer Aging As-Of Date differs from generated report."
                );
            }
        }

        return {
            report_name: activeCatalogReport.label,
            title: activeCatalogReport.label,
            report_key: catalogReportType,
            report_filters: JSON.parse(currentFilters),
            summary: reportSummary,
            rows,
            columns: columns.map(column => ({
                key: column.key,
                header: column.label
            }))
        };
    }
    async function exportPdfReport() {

        if (
            rows.length === 0
        ) {

            setError(
                "Generate a report before exporting."
            );

            return;
        }

        setExporting(
            true
        );

        setError(
            ""
        );

        setExportMessage(
            ""
        );

        try {

            const result =
                await window.api
                    .reports
                    .exportPdf(
                        exportPayload()
                    );

            if (
                result?.success !== true ||
                typeof result?.file_path !== "string" ||
                !result.file_path.trim() ||
                Number(result?.row_count) !== rows.length
            ) {
                throw new Error(
                    "Export did not return a verified file and row count."
                );
            }
            setExportPath(
                result?.file_path
                ??
                ""
            );

            setExportMessage(
                "PDF Export Completed"
            );

            await loadExportHistory();

        }
        catch (
            exportError:any
        ) {

            setError(
                exportError?.message
                ||
                "Unable to export PDF."
            );

        }
        finally {

            setExporting(
                false
            );
        }
    }

    async function exportCsvReport() {

        if (
            rows.length === 0
        ) {

            setError(
                "Generate a report before exporting."
            );

            return;
        }

        setExporting(
            true
        );

        setError(
            ""
        );

        setExportMessage(
            ""
        );

        try {

            const result =
                await window.api
                    .reports
                    .exportCsv(
                        exportPayload()
                    );

            if (
                result?.success !== true ||
                typeof result?.file_path !== "string" ||
                !result.file_path.trim() ||
                Number(result?.row_count) !== rows.length
            ) {
                throw new Error(
                    "Export did not return a verified file and row count."
                );
            }
            setExportPath(
                result?.file_path
                ??
                ""
            );

            setExportMessage(
                "CSV Export Completed"
            );

            await loadExportHistory();

        }
        catch (
            exportError:any
        ) {

            setError(
                exportError?.message
                ||
                "Unable to export CSV."
            );

        }
        finally {

            setExporting(
                false
            );
        }
    }

    function reset() {
        generationRunRef.current += 1;
        setGeneratedFilterSnapshot(null);
        setLoading(false);

        setDynamicColumns(
            []
        );

        setFromDate(
            ""
        );

        setToDate(
            ""
        );

        setAsOfDate(
            ""
        );

        setStatusFilter(
            "All"
        );

        setPaymentMethodFilter(
            "All"
        );

        setPeriodMode(
            "daily"
        );
        setExtendedCategory("");
        setExtendedWorkOrderId("");
        setSelectedSupplierId("");
        setSelectedMaterialId("");
        setSelectedEmployeeId("");
        setExtendedUser("");


        setSelectedId(
            ""
        );

        setRows(
            []
        );

        setReportSummary(
            {}
        );

        setError(
            ""
        );

        setExportMessage(
            ""
        );

        setExportPath(
            ""
        );
    }

    function renderValue(
        row:
            any,

        column:
            ReportColumn
    ) {

        const value =
            row?.[
                column.key
            ];

        if (
            column.money
        ) {

            return money(
                value
            );
        }

        const text =
            String(
                value
                ??
                ""
            )
                .trim();

        return text || "\u2014";
    }

    const options =
        reportType ===
        "customerLedger"
            ? customers

            : reportType ===
                "supplierLedger"
                ? suppliers

                : reportType ===
                    "accountStatement"
                    ? accounts

                    : [];

    return (

        <DashboardLayout
            sidebar={
                <DashboardSidebar />
            }
            header={
                <DashboardHeader />
            }
        >

            <Box
            sx={{
                p:
                    3,
            }}
        >

            <Box
                sx={{
                    mb:
                        3,
                }}
            >

                <Typography
                    variant="h5"
                    fontWeight={800}
                >
                    Reports & Statements
                </Typography>

                <Typography
                    sx={{
                        color:
                            "#94A3B8",
                    }}
                >
                    Financial reporting center
                </Typography>

            </Box>

<Box
                className="spectra-payment-kpis spectra-inv-payment-kpis"
                sx={{
                    columnGap: 1.25,
                    rowGap: 1.25,
                    mb: 2,
                }}
            >

                {
                    summaryCards.map(
                        (
                            card,
                            index
                        ) => (

                            <Paper
                                key={
                                    card.label
                                }
                                elevation={0}
                                className={
                                    `spectra-payment-kpi ${
                                        [
                                            "spectra-payment-kpi-total",
                                            "spectra-payment-kpi-billed",
                                            "spectra-payment-kpi-paid",
                                            "spectra-payment-kpi-due"
                                        ][index]
                                    }`
                                }
                            >

                                <Box className="spectra-payment-kpi-icon">

                                    {
                                        index === 0
                                            ?
                                            <ReceiptLongOutlined />
                                            :
                                        index === 1
                                            ?
                                            <WalletOutlined />
                                            :
                                        index === 2
                                            ?
                                            <PaymentsOutlined />
                                            :
                                            <Inventory2Outlined />
                                    }

                                </Box>

                                <Box className="spectra-payment-kpi-copy">

                                    <Typography>
                                        {
                                            card.label
                                        }
                                    </Typography>

                                    <strong>
                                        {
                                            card.value
                                        }
                                    </strong>

                                </Box>

                            </Paper>
                        )
                    )
                }

            </Box>

            {
                error
                &&
                <Alert
                    severity="error"
                    sx={{
                        mb:
                            2,
                    }}
                >
                    {error}
                </Alert>
            }

            {
                exportMessage
                &&
                <Alert
                    severity="success"
                    sx={{
                        mb:
                            2,
                    }}
                >
                    {exportMessage}
                </Alert>
            }

            <Paper
                className="spectra-inv-table-panel spectra-reports-main-panel"
                elevation={0}
                sx={{
                    mb: 2.25,
                    "& .MuiTableContainer-root": {
                        overflowX: "auto",
                    },
                    "& .MuiTableHead-root .MuiTableCell-root": {
                        whiteSpace: "nowrap",
                    },
                }}
            >

                <Box
                                    className="spectra-inv-toolbar spectra-reports-toolbar"
                                    sx={{
                                        flexWrap: "wrap",
                                        gap: 1.25,
                                        "& .MuiTextField-root": {
                                            minWidth: "190px",
                                        },
                                        "& .MuiButton-root": {
                                            minHeight: "40px !important",
                                            height: "40px",
                                            px: 2,
                                            borderRadius: "10px",
                                            fontWeight: 800,
                                        },
                                    }}
                                >
                <TextField
                    select
                    label="Report Type"
                    value={
                        catalogReportType
                    }
                    onChange={
                        event =>
                            changeCatalogReportType(
                                event.target.value
                            )
                    }
                    sx={{
                        minWidth:
                            310,
                    }}
                >

                    {
                        REPORT_CATEGORIES.flatMap(
                            category => {

                                const categoryReports =
                                    REPORT_REGISTRY.filter(
                                        report =>
                                            report.category ===
                                            category
                                    );

                                return [

                                    <MenuItem
                                        key={
                                            `category-${category}`
                                        }
                                        disabled
                                        sx={{
                                            opacity:
                                                "1 !important",

                                            color:
                                                "#ff7a00 !important",

                                            fontSize:
                                                11,

                                            fontWeight:
                                                900,

                                            letterSpacing:
                                                ".7px",

                                            textTransform:
                                                "uppercase",
                                        }}
                                    >
                                        {category}
                                    </MenuItem>,

                                    ...categoryReports.map(
                                        report =>
                                        (
                                            <MenuItem
                                                key={
                                                    report.key
                                                }
                                                value={
                                                    report.key
                                                }
                                            >
                                                {
                                                    report.label
                                                }
                                            </MenuItem>
                                        )
                                    ),
                                ];
                            }
                        )
                    }

                </TextField>


                {
                    isPhase2BReport
                    &&
                    phase2bUsesCustomer
                    &&
                    <TextField
                        select
                        label="Customer"
                        value={
                            selectedId
                        }
                        onChange={
                            event =>
                                setSelectedId(
                                    event.target.value
                                )
                        }
                        sx={{
                            minWidth:
                                220,
                        }}
                    >

                        <MenuItem value="">
                            All Customers
                        </MenuItem>

                        {
                            customers.map(
                                customer =>
                                (
                                    <MenuItem
                                        key={
                                            customer.id
                                        }
                                        value={
                                            customer.id
                                        }
                                    >
                                        {
                                            customer.company_name
                                            ||
                                            customer.name
                                        }
                                    </MenuItem>
                                )
                            )
                        }

                    </TextField>
                }


                {
                    isPhase2BReport
                    &&
                    phase2bUsesDateRange
                    &&
                    <TextField
                        label="From Date"
                        type="date"
                        value={
                            fromDate
                        }
                        onChange={
                            event =>
                                setFromDate(
                                    event.target.value
                                )
                        }
                        InputLabelProps={{
                            shrink:
                                true,
                        }}
                        sx={{
                            minWidth:
                                165,
                        }}
                    />
                }


                {
                    isPhase2BReport
                    &&
                    phase2bUsesDateRange
                    &&
                    <TextField
                        label="To Date"
                        type="date"
                        value={
                            toDate
                        }
                        onChange={
                            event =>
                                setToDate(
                                    event.target.value
                                )
                        }
                        InputLabelProps={{
                            shrink:
                                true,
                        }}
                        sx={{
                            minWidth:
                                165,
                        }}
                    />
                }


                {
                    isPhase2BReport
                    &&
                    phase2bUsesAsOfDate
                    &&
                    <TextField
                        label="As Of Date"
                        type="date"
                        value={
                            asOfDate
                        }
                        onChange={
                            event =>
                                setAsOfDate(
                                    event.target.value
                                )
                        }
                        InputLabelProps={{
                            shrink:
                                true,
                        }}
                        sx={{
                            minWidth:
                                165,
                        }}
                    />
                }


                {
                    isPhase2BReport
                    &&
                    phase2bUsesStatus
                    &&
                    <TextField
                        select
                        label="Status"
                        value={
                            statusFilter
                        }
                        onChange={
                            event =>
                                setStatusFilter(
                                    event.target.value
                                )
                        }
                        sx={{
                            minWidth:
                                150,
                        }}
                    >

                        {
                            [
                                "All",
                                ...(catalogReportType.startsWith("workOrder")
                                    ? ["Draft", "Pending", "Approved", "Running", "Completed", "Delivered", "Cancelled"]
                                    : catalogReportType === "purchaseRegister"
                                        ? ["Draft", "Posted", "Cancelled"]
                                        : ["Paid", "Unpaid", "Partial"]),
                            ].map(
                                status =>
                                (
                                    <MenuItem
                                        key={
                                            status
                                        }
                                        value={
                                            status
                                        }
                                    >
                                        {status}
                                    </MenuItem>
                                )
                            )
                        }

                    </TextField>
                }


                {
                    isPhase2BReport
                    &&
                    phase2bUsesPaymentMethod
                    &&
                    <TextField
                        select
                        label="Payment Method"
                        value={
                            paymentMethodFilter
                        }
                        onChange={
                            event =>
                                setPaymentMethodFilter(
                                    event.target.value
                                )
                        }
                        sx={{
                            minWidth:
                                190,
                        }}
                    >

                        {
                            [
                                "All",
                                "Cash",
                                "Bank",
                                "Mobile Banking",
                                "Cheque",
                            ].map(
                                method =>
                                (
                                    <MenuItem
                                        key={
                                            method
                                        }
                                        value={
                                            method
                                        }
                                    >
                                        {method}
                                    </MenuItem>
                                )
                            )
                        }

                    </TextField>
                }


                {
                    isPhase2BReport
                    &&
                    phase2bUsesPeriodMode
                    &&
                    <TextField
                        select
                        label="Group By"
                        value={
                            periodMode
                        }
                        onChange={
                            event =>
                                setPeriodMode(
                                    event.target.value
                                )
                        }
                        sx={{
                            minWidth:
                                145,
                        }}
                    >

                        <MenuItem value="daily">
                            Daily
                        </MenuItem>

                        <MenuItem value="monthly">
                            Monthly
                        </MenuItem>

                    </TextField>
                }


                                {
                                    requiresSelection
                                    &&
                                    <TextField
                                        select
                                        label={
                                            selectorLabel
                                        }
                                        value={
                                            selectedId
                                        }
                                        onChange={
                                            event => {
                
                                                setSelectedId(
                                                    event.target.value
                                                );
                
                                                setRows(
                                                    []
                                                );
                
                                                setReportSummary(
                                                    {}
                                                );
                
                                                setError(
                                                    ""
                                                );
                                            }
                                        }
                                        sx={{
                                            minWidth:
                                                260,
                                        }}
                                    >
                
                                        {
                                            options.length === 0
                                            &&
                                            <MenuItem
                                                value=""
                                                disabled
                                            >
                                                No {
                                                    selectorLabel
                                                } data found
                                            </MenuItem>
                                        }

                                        {
                                            options.map(
                                                option =>
                                                (
                                                    <MenuItem
                                                        key={
                                                            option.id
                                                        }
                                                        value={
                                                            option.id
                                                        }
                                                    >
                
                                                        {
                                                            reportType ===
                                                            "customerLedger"
                                                                ?
                                                                (
                                                                    option.company_name
                                                                    ||
                                                                    option.name
                                                                )
                
                                                                :
                                                            reportType ===
                                                            "supplierLedger"
                                                                ?
                                                                (
                                                                    option.company_name
                                                                    ||
                                                                    option.name
                                                                )
                
                                                                :
                                                                (
                                                                    option.name
                                                                    ||
                                                                    option.account_name
                                                                    ||
                                                                    `Account #${option.id}`
                                                                )
                                                        }
                
                                                    </MenuItem>
                                                )
                                            )
                                        }
                
                                    </TextField>
                                }

                                {isPhase2BReport && phase2bUsesSupplier &&
                                    <TextField select label="Supplier" value={selectedSupplierId}
                                        onChange={event => setSelectedSupplierId(event.target.value)} sx={{minWidth:220}}>
                                        <MenuItem value="">All Suppliers</MenuItem>
                                        {suppliers.map(supplier => (
                                            <MenuItem key={supplier.id} value={supplier.id}>
                                                {supplier.company_name || supplier.name}
                                            </MenuItem>
                                        ))}
                                    </TextField>}
                                {isPhase2BReport && phase2bUsesMaterial &&
                                    <TextField select label="Material / Item" value={selectedMaterialId}
                                        onChange={event => setSelectedMaterialId(event.target.value)} sx={{minWidth:210}}>
                                        <MenuItem value="">All Materials</MenuItem>
                                        {materials.map(material => (
                                            <MenuItem key={material.id} value={material.id}>
                                                {material.material_name}
                                            </MenuItem>
                                        ))}
                                    </TextField>}
                                {isPhase2BReport && phase2bUsesEmployee &&
                                    <TextField select label="Employee" value={selectedEmployeeId}
                                        onChange={event => setSelectedEmployeeId(event.target.value)} sx={{minWidth:210}}>
                                        <MenuItem value="">All Employees</MenuItem>
                                        {employees.map(emp => (
                                            <MenuItem key={emp.id} value={emp.id}>
                                                {emp.full_name || emp.name || `Employee #${emp.id}`}
                                            </MenuItem>
                                        ))}
                                    </TextField>}
                                {isPhase2BReport && phase2bUsesUser &&
                                    <TextField label="Username (optional)" size="small" value={extendedUser}
                                        onChange={event => setExtendedUser(event.target.value)} sx={{minWidth:190}} />}
                                {isPhase2BReport && ["expenseRegister", "expenseByCategory", "stockSummary", "lowStockReorder", "slowDeadStock"].includes(catalogReportType) &&
                                    <TextField
                                        label={phase2bUsesMaterial ? "Search / Material Filter (optional)" : "Expense Category (optional)"}
                                        size="small"
                                        value={extendedCategory}
                                        onChange={event => setExtendedCategory(event.target.value)}
                                        sx={{minWidth:210}}
                                    />}
                                {isPhase2BReport && catalogReportType.startsWith("workOrder") &&
                                    <TextField label="Work Order ID (optional)" size="small" type="number"
                                        value={extendedWorkOrderId} onChange={event => setExtendedWorkOrderId(event.target.value)} sx={{minWidth:190}} />}

                                <Button
                                    variant="contained"
                                    disabled={
                                        loading
                                        ||
                                        (
                                            requiresSelection
                                            &&
                                            !selectedId
                                        )
                                    }
                                    onClick={
                                        () =>
                                            void generateReport()
                                    }
                                    sx={{
                                        minHeight:
                                            48,
                
                                        px:
                                            2.5,
                
                                        fontWeight:
                                            800,
                                    }}
                                >
                                    {
                                        loading
                                            ?
                                            "Loading..."
                                            :
                                            "Generate"
                                    }
                                </Button>

                                <Button
                                    variant="outlined"
                                    disabled={
                                        exporting
                                        ||
                                        rows.length === 0
                                    }
                                    onClick={
                                        () =>
                                            void exportPdfReport()
                                    }
                                    sx={{
                                        minHeight:
                                            48,
                
                                        fontWeight:
                                            700,
                                    }}
                                >
                                    {
                                        exporting
                                            ?
                                            "Exporting..."
                                            :
                                            "Export PDF"
                                    }
                                </Button>

                                <Button
                                    variant="outlined"
                                    disabled={
                                        exporting
                                        ||
                                        rows.length === 0
                                    }
                                    onClick={
                                        () =>
                                            void exportCsvReport()
                                    }
                                    sx={{
                                        minHeight:
                                            48,
                
                                        fontWeight:
                                            700,
                                    }}
                                >
                                    {
                                        exporting
                                            ?
                                            "Exporting..."
                                            :
                                            "Export CSV"
                                    }
                                </Button>

                                {
                                    exportPath
                                    &&
                                    <Button
                                        variant="outlined"
                                        onClick={
                                            () =>
                                                void window.api
                                                    .reports
                                                    .openFolder(
                                                        exportPath
                                                    )
                                        }
                                        sx={{
                                            minHeight:
                                                48,
                                        }}
                                    >
                                        Open File
                                    </Button>
                                }

                                <Button
                                    variant="outlined"
                                    onClick={
                                        reset
                                    }
                                    sx={{
                                        minHeight:
                                            48,
                                    }}
                                >
                                    Reset
                                </Button>
                
                                </Box>

                <TableContainer>
                
                                <Table
                                    size="small"
                                    sx={{
                                        minWidth:
                                            850,
                                    }}
                                >
                
                                    <TableHead>
                
                                        <TableRow>
                
                                            {
                                                columns.map(
                                                    column =>
                                                    (
                                                        <TableCell
                                                            key={
                                                                column.key
                                                            }
                                                            align={
                                                                ("align" in column && column.align === "right" ? "right" : "align" in column && column.align === "center" ? "center" : "align" in column && column.align === "left" ? "left" : "align" in column && column.align === "justify" ? "justify" : "align" in column && column.align === "inherit" ? "inherit" : undefined)
                                                                ??
                                                                "left"
                                                            }
                                                            sx={{
                                                                fontWeight:
                                                                    800,
                
                                                                color:
                                                                    "#AFC3DA",
                
                                                                whiteSpace:
                                                                    "nowrap",
                
                                                                py:
                                                                    1.5,
                                                            }}
                                                        >
                                                            {
                                                                column.label
                                                            }
                                                        </TableCell>
                                                    )
                                                )
                                            }
                
                                        </TableRow>
                
                                    </TableHead>

                                    <TableBody>
                
                                        {
                                            rows.length ===
                                            0
                                                ?
                                                <TableRow>
                
                                                    <TableCell
                                                        colSpan={
                                                            columns.length
                                                        }
                                                        align="center"
                                                        sx={{
                                                            py:
                                                                3,
                
                                                            color:
                                                                "text.secondary",
                                                        }}
                                                    >
                                                        {
                                                            requiresSelection
                                                            &&
                                                            !selectedId
                                                                ?
                                                                `Select a ${selectorLabel.toLowerCase()} to generate this report`
                                                                :
                                                                "No report data found"
                                                        }
                                                    </TableCell>
                
                                                </TableRow>
                
                                                :
                
                                                rows.map(
                                                    (
                                                        row:
                                                            any,
                
                                                        index
                                                    ) =>
                                                    (
                                                        <TableRow
                                                            key={
                                                                row?.id
                                                                ??
                                                                index
                                                            }
                                                            hover
                                                        >
                
                                                            {
                                                                columns.map(
                                                                    column =>
                                                                    (
                                                                        <TableCell
                                                                            key={
                                                                                column.key
                                                                            }
                                                                            align={
                                                                                ("align" in column && column.align === "right" ? "right" : "align" in column && column.align === "center" ? "center" : "align" in column && column.align === "left" ? "left" : "align" in column && column.align === "justify" ? "justify" : "align" in column && column.align === "inherit" ? "inherit" : undefined)
                                                                                ??
                                                                                "left"
                                                                            }
                                                                            sx={{
                                                                                whiteSpace:
                                                                                    column.key ===
                                                                                    "description"
                                                                                        ?
                                                                                        "normal"
                                                                                        :
                                                                                        "nowrap",
                
                                                                                fontWeight:
                                                                                    column.key ===
                                                                                    "due_amount"
                                                                                    ||
                                                                                    column.key ===
                                                                                    "balance"
                                                                                        ?
                                                                                        700
                                                                                        :
                                                                                        400,
                                                                            }}
                                                                        >
                                                                            {
                                                                                renderValue(
                                                                                    row,
                                                                                    column
                                                                                )
                                                                            }
                                                                        </TableCell>
                                                                    )
                                                                )
                                                            }
                
                                                        </TableRow>
                                                    )
                                                )
                                        }
                
                                    </TableBody>
                
                                </Table>
                
                            </TableContainer>

            </Paper>

            <Paper
                className="spectra-inv-table-panel spectra-reports-history-panel"
                elevation={0}
                sx={{
                    mt: 2.25,
                    "& > .MuiTypography-root": {
                        px: 1.75,
                        pt: 1.5,
                        pb: 0.75,
                        mb: "0 !important",
                    },
                    "& .MuiTableContainer-root": {
                        overflowX: "auto",
                    },
                }}
            >

                <Typography
                    variant="h6"
                    fontWeight={800}
                    sx={{
                        mb:
                            2,
                    }}
                >
                    Export History
                </Typography>

                <TableContainer>

                    <Table
                        size="small"
                    >

                        <TableHead>

                            <TableRow>

                                <TableCell>
                                    Report
                                </TableCell>

                                <TableCell>
                                    Format
                                </TableCell>

                                <TableCell>
                                    Generated
                                </TableCell>

                                <TableCell
                                    align="right"
                                >
                                    Rows
                                </TableCell>

                                <TableCell
                                    align="right"
                                >
                                    Action
                                </TableCell>

                            </TableRow>

                        </TableHead>

                        <TableBody>

                            {
                                historyLoading
                                    ?
                                    <TableRow>

                                        <TableCell
                                            colSpan={5}
                                            align="center"
                                        >
                                            Loading export history...
                                        </TableCell>

                                    </TableRow>

                                    :

                                exportHistory.length ===
                                0
                                    ?
                                    <TableRow>

                                        <TableCell
                                            colSpan={5}
                                            align="center"
                                        >
                                            No export history found
                                        </TableCell>

                                    </TableRow>

                                    :

                                    exportHistory.map(
                                        (
                                            item:
                                                any,

                                            index
                                        ) =>
                                        (
                                            <TableRow
                                                key={
                                                    item?.id
                                                    ??
                                                    index
                                                }
                                            >

                                                <TableCell>
                                                    {
                                                        item.report_name
                                                        ||
                                                        "Report"
                                                    }
                                                </TableCell>

                                                <TableCell>
                                                    {
                                                        item.format
                                                        ||
                                                        "\u2014"
                                                    }
                                                </TableCell>

                                                <TableCell>
                                                    {
                                                        item.generated_at
                                                        ||
                                                        "\u2014"
                                                    }
                                                </TableCell>

                                                <TableCell
                                                    align="right"
                                                >
                                                    {
                                                        item.row_count
                                                        ??
                                                        0
                                                    }
                                                </TableCell>

                                                <TableCell
                                                    align="right"
                                                >

                                                    {
                                                        item.file_path
                                                        &&
                                                        <Button
                                                            size="small"
                                                            variant="outlined"
                                                            onClick={
                                                                () =>
                                                                    void window.api
                                                                        .reports
                                                                        .openFolder(
                                                                            item.file_path
                                                                        )
                                                            }
                                                        >
                                                            Open File
                                                        </Button>
                                                    }

                                                </TableCell>

                                            </TableRow>
                                        )
                                    )
                            }

                        </TableBody>

                    </Table>

                </TableContainer>

            </Paper>

                    </Box>

        </DashboardLayout>
    );
}
