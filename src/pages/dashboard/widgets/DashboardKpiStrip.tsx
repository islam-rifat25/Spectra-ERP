import {
    useCallback,
    useEffect,
    useState,
    type CSSProperties,
    type ReactNode,
} from "react";

import {
    AccountBalanceRounded,
    AccountBalanceWalletRounded,
    AssessmentRounded,
    AssignmentTurnedInRounded,
    FactCheckRounded,
    GroupsRounded,
    LocalShippingRounded,
    PeopleRounded,
    ReceiptLongRounded,
    ScheduleRounded,
    SettingsSuggestRounded,
    ShoppingCartRounded,
} from "@mui/icons-material";

import {
    Box,
    Typography,
} from "@mui/material";

import "../../../styles/dashboard-kpi-strip.css";


type KpiItem = {
    key: string;
    label: string;
    value: string;
    note: string;
    accent: string;
    icon: ReactNode;
};


function toNumber(value: unknown): number | null {
    const number = Number(value);

    return Number.isFinite(number)
        ? number
        : null;
}


function money(value: unknown): string {
    const number = toNumber(value);

    if (number === null) {
        return "\u09F3 0";
    }

    return (
        "\u09F3 " +
        new Intl.NumberFormat(
            "en-US",
            {
                maximumFractionDigits: 0,
            }
        ).format(number)
    );
}


function count(value: unknown): string {
    const number = toNumber(value);

    return number === null
        ? "--"
        : String(number);
}


function pick(
    source: any,
    paths: string[]
): any {

    for (const path of paths) {

        let value = source;

        for (const key of path.split(".")) {
            value = value?.[key];
        }

        if (
            value !== undefined &&
            value !== null
        ) {
            return value;
        }
    }

    return undefined;
}


function extractRows(value: any): any[] {

    if (Array.isArray(value)) {
        return value;
    }

    if (Array.isArray(value?.rows)) {
        return value.rows;
    }

    if (Array.isArray(value?.data)) {
        return value.data;
    }

    if (Array.isArray(value?.items)) {
        return value.items;
    }

    return [];
}


async function firstAvailable(
    calls: Array<() => Promise<any>>
): Promise<any> {

    for (const call of calls) {

        try {
            const result = await call();

            if (
                result !== undefined &&
                result !== null
            ) {
                return result;
            }
        }
        catch {
            // Try the next available API.
        }
    }

    return null;
}


export default function DashboardKpiStrip() {

    const [items, setItems] =
        useState<KpiItem[]>([]);

    const [loading, setLoading] =
        useState(true);


    const load =
        useCallback(
            async () => {

                setLoading(true);

                const api: any =
                    (window as any).api || {};


                /* SPECTRA_DASHBOARD_KPI_EXACT_V5 */

                const [
                    dashboardKpi,
                    finance,
                    invoices,
                    workorders,
                    attendance,
                    signupApprovals,
                    customerApprovals,
                ] =
                    await Promise.all([

                        firstAvailable([
                            () => api.dashboard?.getKPI?.(),
                        ]),

                        firstAvailable([
                            () => api.dashboard?.summary?.(),
                            () => api.finance?.dashboardSummary?.(),
                            () => api.finance?.summary?.(),
                            () => api.reports?.dashboardSummary?.(),
                        ]),

                        firstAvailable([
                            () => api.invoices?.list?.(),
                            () => api.invoices?.search?.(""),
                        ]),

                        firstAvailable([
                            () => api.workorders?.dashboardSummary?.(),
                            () => api.workorders?.summary?.(),
                            () => api.workorders?.search?.(""),
                        ]),

                        firstAvailable([
                            () => api.attendance?.todaySummary?.(),
                            () => api.attendance?.summary?.(),
                            () => api.attendance?.today?.(),
                        ]),

                        firstAvailable([
                            () => api.auth?.pendingSignups?.(),
                        ]),

                        firstAvailable([
                            () => api.customer?.pendingChanges?.(),
                        ]),
                    ]);



                /* SPECTRA_MOBILE_PROVIDER_KPI_DATA_V2_START */

                /*
                 * bKash / Nagad live balance source.
                 *
                 * Uses existing Finance accounts API directly.
                 * No fake balance is created.
                 */

                let spectraFinanceAccountsResult:
                    any =
                        null;


                try {

                    spectraFinanceAccountsResult =
                        await api.finance
                            ?.accounts?.();

                }
                catch (
                    error
                ) {

                    console.warn(
                        "Dashboard mobile balance accounts failed:",
                        error
                    );
                }


                const spectraCollectFinanceAccounts =
                    (
                        value:
                            any
                    ):
                        any[] => {

                        if (
                            Array.isArray(
                                value
                            )
                        ) {

                            return value
                                .flatMap(
                                    (
                                        entry:
                                            any
                                    ) =>
                                        spectraCollectFinanceAccounts(
                                            entry
                                        )
                                );
                        }


                        if (
                            !value
                            ||
                            typeof value !==
                                "object"
                        ) {

                            return [];
                        }


                        const looksLikeAccount =
                            (
                                "provider"
                                in value
                            )
                            ||
                            (
                                "provider_name"
                                in value
                            )
                            ||
                            (
                                "providerName"
                                in value
                            )
                            ||
                            (
                                "account_name"
                                in value
                            )
                            ||
                            (
                                "accountName"
                                in value
                            )
                            ||
                            (
                                "current_balance"
                                in value
                            )
                            ||
                            (
                                "currentBalance"
                                in value
                            )
                            ||
                            (
                                "balance"
                                in value
                            );


                        const nested =
                            Object.values(
                                value
                            )
                                .flatMap(
                                    (
                                        entry:
                                            any
                                    ) =>
                                        spectraCollectFinanceAccounts(
                                            entry
                                        )
                                );


                        return looksLikeAccount
                            ? [
                                value,
                                ...nested,
                            ]
                            : nested;
                    };


                const spectraFinanceAccountRows =
                    spectraCollectFinanceAccounts(
                        spectraFinanceAccountsResult
                    );


                const spectraProviderBalance =
                    (
                        providerName:
                            string
                    ):
                        number |
                        undefined => {

                        const wanted =
                            providerName
                                .trim()
                                .toLowerCase();


                        let found =
                            false;

                        let total =
                            0;


                        for (
                            const row
                            of spectraFinanceAccountRows
                        ) {

                            if (
                                !row
                                ||
                                typeof row !==
                                    "object"
                            ) {

                                continue;
                            }


                            const provider =
                                String(
                                    row?.provider
                                    ??
                                    row?.provider_name
                                    ??
                                    row?.providerName
                                    ??
                                    row?.mobile_provider
                                    ??
                                    row?.mobileProvider
                                    ??
                                    row?.account_name
                                    ??
                                    row?.accountName
                                    ??
                                    ""
                                )
                                    .trim()
                                    .toLowerCase();


                            if (
                                !provider.includes(
                                    wanted
                                )
                            ) {

                                continue;
                            }


                            const active =
                                row?.is_active
                                ??
                                row?.isActive
                                ??
                                1;


                            const activeText =
                                String(
                                    active
                                )
                                    .trim()
                                    .toLowerCase();


                            if (
                                active === 0
                                ||
                                active === false
                                ||
                                activeText ===
                                    "false"
                            ) {

                                continue;
                            }


                            /*
                             * Current/live fields only.
                             *
                             * opening_balance is intentionally
                             * NOT treated as current balance.
                             */
                            const rawBalance =
                                row?.current_balance
                                ??
                                row?.currentBalance
                                ??
                                row?.available_balance
                                ??
                                row?.availableBalance
                                ??
                                row?.ledger_balance
                                ??
                                row?.ledgerBalance
                                ??
                                row?.closing_balance
                                ??
                                row?.closingBalance
                                ??
                                row?.balance;


                            if (
                                rawBalance ===
                                    undefined
                                ||
                                rawBalance ===
                                    null
                                ||
                                rawBalance ===
                                    ""
                            ) {

                                continue;
                            }


                            const balance =
                                Number(
                                    rawBalance
                                );


                            if (
                                !Number.isFinite(
                                    balance
                                )
                            ) {

                                continue;
                            }


                            found =
                                true;

                            total +=
                                balance;
                        }


                        return found
                            ? total
                            : undefined;
                    };


                const spectraBkashBalance =
                    spectraProviderBalance(
                        "bkash"
                    );


                const spectraNagadBalance =
                    spectraProviderBalance(
                        "nagad"
                    );

                /* SPECTRA_MOBILE_PROVIDER_KPI_DATA_V2_END */


                const invoiceRows =
                    extractRows(invoices);

                const workRows =
                    extractRows(workorders);


                const pendingInvoiceRows =
                    invoiceRows.filter(
                        (row: any) => {

                            const status =
                                String(
                                    row?.status || ""
                                )
                                    .trim()
                                    .toLowerCase();


                            if (
                                status === "paid"
                                ||
                                status === "cancelled"
                                ||
                                status === "canceled"
                            ) {

                                return false;
                            }


                            const dueAmount =
                                Number(
                                    row?.due_amount
                                    ??
                                    row?.due
                                    ??
                                    0
                                );


                            return (
                                status.includes("pending")
                                ||
                                status.includes("unpaid")
                                ||
                                status.includes("due")
                                ||
                                status.includes("partial")
                                ||
                                (
                                    Number.isFinite(
                                        dueAmount
                                    )
                                    &&
                                    dueAmount > 0.005
                                )
                            );
                        }
                    );


                const invoiceReceivableDue =
                    invoiceRows.reduce(
                        (
                            total:
                                number,
                            row:
                                any
                        ) => {

                            const status =
                                String(
                                    row?.status || ""
                                )
                                    .trim()
                                    .toLowerCase();


                            if (
                                status === "cancelled"
                                ||
                                status === "canceled"
                            ) {

                                return total;
                            }


                            const dueAmount =
                                Number(
                                    row?.due_amount
                                    ??
                                    row?.due
                                    ??
                                    0
                                );


                            if (
                                !Number.isFinite(
                                    dueAmount
                                )
                                ||
                                dueAmount <= 0.005
                            ) {

                                return total;
                            }


                            return (
                                total
                                +
                                dueAmount
                            );
                        },
                        0
                    );


                const openWorkRows =
                    workRows.filter(
                        (row: any) => {

                            const status =
                                String(
                                    row?.status || ""
                                ).toLowerCase();

                            return ![
                                "completed",
                                "delivered",
                                "closed",
                                "cancelled",
                                "canceled",
                            ].includes(status);
                        }
                    );


                const productionRows =
                    workRows.filter(
                        (row: any) => {

                            const status =
                                String(
                                    row?.status || ""
                                ).toLowerCase();

                            return (
                                status.includes("production") ||
                                status.includes("progress") ||
                                status.includes("running")
                            );
                        }
                    );


                const deliveryRows =
                    workRows.filter(
                        (row: any) => {

                            const status =
                                String(
                                    row?.status || ""
                                ).toLowerCase();

                            return (
                                status.includes("ready") &&
                                (
                                    status.includes("delivery") ||
                                    status.includes("deliver")
                                )
                            );
                        }
                    );


                const now =
                    new Date();

                const overdueRows =
                    workRows.filter(
                        (row: any) => {

                            const status =
                                String(
                                    row?.status || ""
                                ).toLowerCase();

                            if (
                                status.includes("overdue")
                            ) {
                                return true;
                            }

                            const dueText =
                                row?.due_date ||
                                row?.delivery_date ||
                                row?.expected_delivery_date;

                            if (!dueText) {
                                return false;
                            }

                            const dueDate =
                                new Date(dueText);

                            if (
                                Number.isNaN(
                                    dueDate.getTime()
                                )
                            ) {
                                return false;
                            }

                            const closed =
                                [
                                    "completed",
                                    "delivered",
                                    "closed",
                                    "cancelled",
                                    "canceled",
                                ].includes(status);

                            return (
                                !closed &&
                                dueDate.getTime() <
                                now.getTime()
                            );
                        }
                    );


                const signupRows =
                    extractRows(
                        signupApprovals
                    );

                const customerRows =
                    extractRows(
                        customerApprovals
                    );

                const approvalCount =
                    signupRows.length +
                    customerRows.length;


                const pendingInvoiceCount =
                    pick(
                        invoices,
                        [
                            "pending",
                            "pending_count",
                            "pendingInvoices",
                            "pending_invoices",
                        ]
                    );


                const pendingWorkCount =
                    pick(
                        workorders,
                        [
                            "pending",
                            "pending_count",
                            "pendingWorkOrders",
                            "pending_work_orders",
                        ]
                    );


                const runningCount =
                    pick(
                        workorders,
                        [
                            "running",
                            "running_count",
                            "runningProduction",
                            "running_production",
                        ]
                    );


                const deliveryCount =
                    pick(
                        workorders,
                        [
                            "readyForDelivery",
                            "ready_for_delivery",
                            "readyDelivery",
                        ]
                    );


                const overdueCount =
                    pick(
                        workorders,
                        [
                            "overdue",
                            "overdue_count",
                            "overdueJobs",
                            "overdue_jobs",
                        ]
                    );


                const present =
                    pick(
                        attendance,
                        [
                            "present",
                            "present_count",
                            "today.present",
                        ]
                    );


                const totalEmployees =
                    pick(
                        attendance,
                        [
                            "total",
                            "total_employees",
                            "employee_count",
                            "today.total",
                        ]
                    );


                const attendanceValue =
                    present !== undefined &&
                    totalEmployees !== undefined
                        ? `${present} / ${totalEmployees}`
                        : "--";


                const attendanceNote =
                    present !== undefined &&
                    Number(totalEmployees) > 0
                        ? `${Math.round(
                            Number(present) /
                            Number(totalEmployees) *
                            100
                        )}% Present`
                        : "Today";


                const nextItems: KpiItem[] = [

                    {
                        key: "today-sales",
                        label: "Today's Sales",
                        value: money(
                            dashboardKpi
                                ?.todaySales
                                ?.total
                            ??
                            pick(
                                finance,
                                [
                                    "todaySales",
                                    "today_sales",
                                    "sales.today",
                                    "today.sales",
                                ]
                            )
                        ),
                        note: "Today's business",
                        accent: "#FF7A1A",
                        icon: <ShoppingCartRounded />,
                    },

                    {
                        key: "month-sales",
                        label: "This Month Sales",
                        value: money(
                            dashboardKpi
                                ?.monthSales
                                ?.total
                            ??
                            pick(
                                finance,
                                [
                                    "monthSales",
                                    "monthlySales",
                                    "month_sales",
                                    "sales.month",
                                    "currentMonthSales",
                                ]
                            )
                        ),
                        note: "Current month",
                        accent: "#8B6CFF",
                        icon: <AssessmentRounded />,
                    },

                    {
                        key: "cash",
                        label: "Cash Balance",
                        value: money(
                            pick(
                                finance,
                                [
                                    "cashBalance",
                                    "cash_balance",
                                    "balances.cash",
                                    "cash.balance",
                                ]
                            )
                        ),
                        note: "In Hand",
                        accent: "#19D47C",
                        icon: <AccountBalanceWalletRounded />,
                    },

                    {
                        key: "bank",
                        label: "Bank Balance",
                        value: money(
                            pick(
                                finance,
                                [
                                    "bankBalance",
                                    "bank_balance",
                                    "balances.bank",
                                    "bank.balance",
                                ]
                            )
                        ),
                        note: "Bank accounts",
                        accent: "#6EA8FF",
                        icon: <AccountBalanceRounded />,
                    },

                    {
                        key: "receivable",
                        label: "Receivable (Due)",
                        value: money(
                            invoiceReceivableDue
                        ),
                        note: "Customer due",
                        accent: "#FF8A38",
                        icon: <GroupsRounded />,
                    },

                    {
                        key: "pending-invoices",
                        label: "Pending Invoices",
                        value: count(
                            pendingInvoiceCount ??
                            (
                                invoiceRows.length
                                    ? pendingInvoiceRows.length
                                    : undefined
                            )
                        ),
                        note: "Open invoices",
                        accent: "#FF665C",
                        icon: <ReceiptLongRounded />,
                    },

                    
                    {
                        key:
                            "bkash-balance",

                        label:
                            "bKash Balance",

                        value:
                            (
                                spectraBkashBalance ===
                                    undefined
                                ||
                                spectraBkashBalance ===
                                    null
                            )
                                ? "\u09F3 0"
                                : money(
                                    spectraBkashBalance
                                ),

                        note:
                            "Mobile banking",

                        icon:
                            <AccountBalanceWalletRounded />,

                        accent:
                            "#E2136E",
                    },


                    {
                        key:
                            "nagad-balance",

                        label:
                            "Nagad Balance",

                        value:
                            (
                                spectraNagadBalance ===
                                    undefined
                                ||
                                spectraNagadBalance ===
                                    null
                            )
                                ? "\u09F3 0"
                                : money(
                                    spectraNagadBalance
                                ),

                        note:
                            "Mobile banking",

                        icon:
                            <AccountBalanceWalletRounded />,

                        accent:
                            "#F7941D",
                    },


{
                        key: "delivery",
                        label: "Ready for Delivery",
                        value: count(
                            deliveryCount ??
                            (
                                workRows.length
                                    ? deliveryRows.length
                                    : undefined
                            )
                        ),
                        note: "Ready jobs",
                        accent: "#9787FF",
                        icon: <LocalShippingRounded />,
                    },

                    {
                        key: "overdue",
                        label: "Overdue Jobs",
                        value: count(
                            overdueCount ??
                            (
                                workRows.length
                                    ? overdueRows.length
                                    : undefined
                            )
                        ),
                        note: "Needs attention",
                        accent: "#FF665C",
                        icon: <ScheduleRounded />,
                    },

                    {
                        key: "approvals",
                        label: "Pending Approvals",
                        value: String(
                            approvalCount
                        ),
                        note: "Approval Center",
                        accent: "#FF8A38",
                        icon: <FactCheckRounded />,
                    },

                    {
                        key: "attendance",
                        label: "Today's Attendance",
                        value: attendanceValue,
                        note: attendanceNote,
                        accent: "#19D47C",
                        icon: <PeopleRounded />,
                    },
                ];


                setItems(
                    nextItems
                );

                setLoading(
                    false
                );
            },
            []
        );


    useEffect(
        () => {

            void load();

            const timer =
                window.setInterval(
                    () => {
                        void load();
                    },
                    60000
                );

            return () => {
                window.clearInterval(
                    timer
                );
            };

        },
        [
            load,
        ]
    );


    return (

        <Box className="spectra-dashboard-kpi-grid">

            {items.map(
                (item) => (

                    <Box
                        key={item.key}
                        className="spectra-dashboard-kpi-card"
                        style={
                            {
                                "--spectra-kpi-accent":
                                    item.accent,
                            } as CSSProperties
                        }
                    >

                        <Box className="spectra-dashboard-kpi-icon">
                            {item.icon}
                        </Box>


                        <Box className="spectra-dashboard-kpi-copy">

                            <Typography className="spectra-dashboard-kpi-label">
                                {item.label}
                            </Typography>


                            <Typography className="spectra-dashboard-kpi-value">
                                {
                                    loading
                                        ? "..."
                                        : item.value
                                }
                            </Typography>


                            <Typography className="spectra-dashboard-kpi-note">
                                {
                                    loading
                                        ? "Loading live data"
                                        : item.note
                                }
                            </Typography>

                        </Box>

                    </Box>

                )
            )}

        </Box>
    );
}

