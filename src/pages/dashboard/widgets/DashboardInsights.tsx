import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    AccountBalanceRounded,
    ArrowForwardRounded,
    GroupsRounded,
    HandymanRounded,
    PaymentsRounded,
    PersonRounded,
    ReceiptLongRounded,
    ShoppingCartRounded,
    TrendingDownRounded,
    TrendingUpRounded,
} from "@mui/icons-material";

import {
    Box,
    Button,
    Typography,
} from "@mui/material";

import {
    useNavigate,
} from "react-router-dom";

import "../../../styles/dashboard-insights.css";


type ActivityType =
    | "invoice"
    | "work"
    | "customer";


type ActivityItem = {
    id: string;
    type: ActivityType;
    title: string;
    subtitle: string;
    when: Date | null;
    path: string;
};


function rows(
    value: any
): any[] {

    if (
        Array.isArray(
            value
        )
    ) {
        return value;
    }

    const keys = [
        "rows",
        "data",
        "items",
        "records",
        "results",
    ];

    for (
        const key
        of keys
    ) {

        if (
            Array.isArray(
                value?.[key]
            )
        ) {
            return value[key];
        }
    }

    return [];
}


function firstValue(
    source: any,
    paths: string[]
) {

    for (
        const path
        of paths
    ) {

        let value =
            source;

        for (
            const key
            of path.split(".")
        ) {

            value =
                value?.[key];
        }

        if (
            value !== undefined
            &&
            value !== null
            &&
            value !== ""
        ) {

            return value;
        }
    }

    return undefined;
}


function numeric(
    value: unknown
): number | null {

    if (
        value === undefined
        ||
        value === null
        ||
        value === ""
    ) {

        return null;
    }

    const cleaned =
        String(
            value
        )
            .replace(
                /,/g,
                ""
            )
            .replace(
                /[^\d.-]/g,
                ""
            );

    const number =
        Number(
            cleaned
        );

    return Number.isFinite(
        number
    )
        ? number
        : null;
}


function recordNumber(
    row: any,
    fields: string[]
): number | null {

    for (
        const field
        of fields
    ) {

        const value =
            numeric(
                row?.[field]
            );

        if (
            value !== null
        ) {

            return value;
        }
    }

    return null;
}


function parseDate(
    row: any,
    fields: string[]
): Date | null {

    for (
        const field
        of fields
    ) {

        const value =
            row?.[field];

        if (
            !value
        ) {
            continue;
        }

        const date =
            new Date(
                value
            );

        if (
            !Number.isNaN(
                date.getTime()
            )
        ) {

            return date;
        }
    }

    return null;
}


function sameMonth(
    value: Date | null,
    now: Date
) {

    return (
        Boolean(value)
        &&
        value!.getFullYear()
            ===
            now.getFullYear()
        &&
        value!.getMonth()
            ===
            now.getMonth()
    );
}


function invoiceAmount(
    row: any
): number | null {

    return recordNumber(
        row,
        [
            "grand_total",
            "total_amount",
            "net_total",
            "invoice_total",
            "payable_amount",
            "total",
            "amount",
        ]
    );
}


function invoiceDue(
    row: any
): number | null {

    const explicit =
        recordNumber(
            row,
            [
                "due_amount",
                "balance_due",
                "outstanding_amount",
                "outstanding",
                "remaining_amount",
                "balance",
            ]
        );

    if (
        explicit !== null
    ) {

        return explicit;
    }

    const total =
        invoiceAmount(
            row
        );

    const paid =
        recordNumber(
            row,
            [
                "paid_amount",
                "amount_paid",
                "received_amount",
            ]
        );

    if (
        total !== null
        &&
        paid !== null
    ) {

        return Math.max(
            0,
            total - paid
        );
    }

    return null;
}


function expenseAmount(
    row: any
): number | null {

    return recordNumber(
        row,
        [
            "total_amount",
            "net_amount",
            "expense_amount",
            "amount",
            "total",
        ]
    );
}


function money(
    value: number | null
) {

    if (
        value === null
        ||
        !Number.isFinite(
            value
        )
    ) {

        return "--";
    }

    return (
        "\u09F3 "
        +
        new Intl.NumberFormat(
            "en-BD",
            {
                maximumFractionDigits:
                    0,
            }
        ).format(
            value
        )
    );
}


function compactMoney(
    value: number
) {

    if (
        value <= 0
    ) {

        return "0";
    }

    return new Intl.NumberFormat(
        "en-US",
        {
            notation:
                "compact",

            maximumFractionDigits:
                1,
        }
    ).format(
        value
    );
}


function formatDate(
    value: Date | null
) {

    if (
        !value
    ) {

        return "--";
    }

    return value.toLocaleDateString(
        "en-US",
        {
            day:
                "2-digit",

            month:
                "short",

            year:
                "numeric",
        }
    );
}


function formatTime(
    value: Date | null
) {

    if (
        !value
    ) {

        return "";
    }

    return value.toLocaleTimeString(
        "en-US",
        {
            hour:
                "2-digit",

            minute:
                "2-digit",

            hour12:
                true,
        }
    );
}


function statusClass(
    value: unknown
) {

    const status =
        String(
            value
            ||
            ""
        ).toLowerCase();

    if (
        status.includes(
            "paid"
        )
        &&
        !status.includes(
            "unpaid"
        )
    ) {

        return "good";
    }

    if (
        status.includes(
            "complete"
        )
        ||
        status.includes(
            "deliver"
        )
    ) {

        return "good";
    }

    if (
        status.includes(
            "overdue"
        )
        ||
        status.includes(
            "unpaid"
        )
        ||
        status.includes(
            "cancel"
        )
    ) {

        return "danger";
    }

    if (
        status.includes(
            "partial"
        )
        ||
        status.includes(
            "pending"
        )
        ||
        status.includes(
            "production"
        )
    ) {

        return "warning";
    }

    if (
        status.includes(
            "progress"
        )
        ||
        status.includes(
            "design"
        )
    ) {

        return "info";
    }

    return "neutral";
}


async function firstAvailable(
    calls:
        Array<
            () => any
        >
) {

    for (
        const call
        of calls
    ) {

        try {

            const result =
                await call();

            if (
                result !== undefined
                &&
                result !== null
            ) {

                return result;
            }

        }
        catch {
            // Continue to the next compatible API.
        }
    }

    return null;
}


function activityIcon(
    type: ActivityType
) {

    if (
        type ===
        "invoice"
    ) {

        return (
            <ReceiptLongRounded />
        );
    }

    if (
        type ===
        "work"
    ) {

        return (
            <HandymanRounded />
        );
    }

    return (
        <PersonRounded />
    );
}


export default function DashboardInsights() {

    const navigate =
        useNavigate();


    const [
        invoiceRows,
        setInvoiceRows,
    ] =
        useState<any[]>(
            []
        );


    const [
        workRows,
        setWorkRows,
    ] =
        useState<any[]>(
            []
        );


    const [
        customerRows,
        setCustomerRows,
    ] =
        useState<any[]>(
            []
        );


    const [
        expenseRows,
        setExpenseRows,
    ] =
        useState<any[]>(
            []
        );


    const [
        finance,
        setFinance,
    ] =
        useState<any>(
            null
        );


    const [
        loading,
        setLoading,
    ] =
        useState(
            true
        );


    const load =
        useCallback(
            async () => {

                setLoading(
                    true
                );

                const api:
                    any =
                    (window as any)
                        .api
                    ||
                    {};


                const [
                    invoices,
                    works,
                    customers,
                    expenses,
                    financeSummary,
                ] =
                    await Promise.all([

                        firstAvailable([
                            () =>
                                api.invoices
                                    ?.search?.(""),

                            () =>
                                api.invoices
                                    ?.list?.(),
                        ]),


                        firstAvailable([
                            () =>
                                api.workorders
                                    ?.search?.(""),

                            () =>
                                api.workorders
                                    ?.list?.(),
                        ]),


                        firstAvailable([
                            () =>
                                api.customer
                                    ?.list?.({
                                        search:
                                            "",
                                    }),
                        ]),


                        firstAvailable([
                            () =>
                                api.expenses
                                    ?.search?.(""),

                            () =>
                                api.expenses
                                    ?.list?.({
                                        search:
                                            "",
                                    }),

                            () =>
                                api.expense
                                    ?.search?.(""),
                        ]),


                        firstAvailable([
                            () =>
                                api.finance
                                    ?.summary?.(),

                            () =>
                                api.finance
                                    ?.dashboardSummary?.(),

                            () =>
                                api.dashboard
                                    ?.summary?.(),

                            () =>
                                api.reports
                                    ?.dashboardSummary?.(),
                        ]),
                    ]);


                setInvoiceRows(
                    rows(
                        invoices
                    )
                );


                setWorkRows(
                    rows(
                        works
                    )
                );


                setCustomerRows(
                    rows(
                        customers
                    )
                );


                setExpenseRows(
                    rows(
                        expenses
                    )
                );


                setFinance(
                    financeSummary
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


    const now =
        new Date();


    const currentInvoices =
        useMemo(
            () => {

                return invoiceRows
                    .filter(
                        (
                            row
                        ) => {

                            const date =
                                parseDate(
                                    row,
                                    [
                                        "invoice_date",
                                        "date",
                                        "created_at",
                                        "createdAt",
                                    ]
                                );


                            const status =
                                String(
                                    row?.status
                                    ||
                                    ""
                                ).toLowerCase();


                            return (
                                sameMonth(
                                    date,
                                    now
                                )
                                &&
                                !status.includes(
                                    "cancel"
                                )
                                &&
                                !status.includes(
                                    "void"
                                )
                            );
                        }
                    );

            },
            [
                invoiceRows,
                now.getFullYear(),
                now.getMonth(),
            ]
        );


    const salesChart =
        useMemo(
            () => {

                const days =
                    new Date(
                        now.getFullYear(),
                        now.getMonth() + 1,
                        0
                    ).getDate();


                const totals =
                    Array.from(
                        {
                            length:
                                days,
                        },
                        () =>
                            0
                    );


                currentInvoices
                    .forEach(
                        (
                            row
                        ) => {

                            const date =
                                parseDate(
                                    row,
                                    [
                                        "invoice_date",
                                        "date",
                                        "created_at",
                                        "createdAt",
                                    ]
                                );


                            const amount =
                                invoiceAmount(
                                    row
                                );


                            if (
                                date
                                &&
                                amount !==
                                    null
                            ) {

                                totals[
                                    date.getDate()
                                    -
                                    1
                                ]
                                    +=
                                    amount;
                            }
                        }
                    );


                const width =
                    620;

                const height =
                    196;

                const left =
                    42;

                const right =
                    14;

                const top =
                    14;

                const bottom =
                    30;


                const plotWidth =
                    width
                    -
                    left
                    -
                    right;


                const plotHeight =
                    height
                    -
                    top
                    -
                    bottom;


                const max =
                    Math.max(
                        ...totals,
                        1
                    );


                const points =
                    totals.map(
                        (
                            value,
                            index
                        ) => {

                            const x =
                                left
                                +
                                (
                                    index
                                    /
                                    Math.max(
                                        1,
                                        days - 1
                                    )
                                )
                                *
                                plotWidth;


                            const y =
                                top
                                +
                                plotHeight
                                -
                                (
                                    value
                                    /
                                    max
                                )
                                *
                                plotHeight;


                            return {
                                x,
                                y,
                                value,
                                day:
                                    index + 1,
                            };
                        }
                    );


                const line =
                    points
                        .map(
                            (
                                point,
                                index
                            ) =>
                                (
                                    index ===
                                    0
                                        ? "M"
                                        : "L"
                                )
                                +
                                `${point.x.toFixed(1)} ${point.y.toFixed(1)}`
                        )
                        .join(
                            " "
                        );


                const area =
                    points.length
                        ? (
                            `M ${points[0].x} ${top + plotHeight} `
                            +
                            points
                                .map(
                                    (
                                        point
                                    ) =>
                                        `L ${point.x.toFixed(1)} ${point.y.toFixed(1)}`
                                )
                                .join(
                                    " "
                                )
                            +
                            ` L ${points[points.length - 1].x} ${top + plotHeight} Z`
                        )
                        : "";


                const xIndexes =
                    Array.from(
                        new Set([
                            0,
                            Math.floor(
                                (days - 1)
                                *
                                .25
                            ),
                            Math.floor(
                                (days - 1)
                                *
                                .5
                            ),
                            Math.floor(
                                (days - 1)
                                *
                                .75
                            ),
                            days - 1,
                        ])
                    );


                return {
                    width,
                    height,
                    left,
                    top,
                    plotHeight,
                    max,
                    points,
                    line,
                    area,
                    xIndexes,
                    hasSales:
                        totals.some(
                            (
                                value
                            ) =>
                                value >
                                0
                        ),
                };

            },
            [
                currentInvoices,
                now.getFullYear(),
                now.getMonth(),
            ]
        );


    const recentInvoices =
        useMemo(
            () => {

                return [
                    ...invoiceRows,
                ]
                    .sort(
                        (
                            a,
                            b
                        ) => {

                            const aDate =
                                parseDate(
                                    a,
                                    [
                                        "invoice_date",
                                        "created_at",
                                        "updated_at",
                                        "date",
                                    ]
                                );


                            const bDate =
                                parseDate(
                                    b,
                                    [
                                        "invoice_date",
                                        "created_at",
                                        "updated_at",
                                        "date",
                                    ]
                                );


                            return (
                                (
                                    bDate
                                        ?.getTime()
                                    ||
                                    Number(
                                        b?.id
                                    )
                                    ||
                                    0
                                )
                                -
                                (
                                    aDate
                                        ?.getTime()
                                    ||
                                    Number(
                                        a?.id
                                    )
                                    ||
                                    0
                                )
                            );
                        }
                    )
                    .slice(
                        0,
                        5
                    );

            },
            [
                invoiceRows,
            ]
        );


    const pendingWorks =
        useMemo(
            () => {

                const closed =
                    [
                        "completed",
                        "delivered",
                        "closed",
                        "cancelled",
                        "canceled",
                    ];


                return workRows
                    .filter(
                        (
                            row
                        ) => {

                            const status =
                                String(
                                    row?.status
                                    ||
                                    ""
                                ).toLowerCase();


                            return (
                                !closed.includes(
                                    status
                                )
                            );
                        }
                    )
                    .sort(
                        (
                            a,
                            b
                        ) => {

                            const aDate =
                                parseDate(
                                    a,
                                    [
                                        "due_date",
                                        "delivery_date",
                                        "expected_delivery_date",
                                        "order_date",
                                    ]
                                );


                            const bDate =
                                parseDate(
                                    b,
                                    [
                                        "due_date",
                                        "delivery_date",
                                        "expected_delivery_date",
                                        "order_date",
                                    ]
                                );


                            return (
                                (
                                    aDate
                                        ?.getTime()
                                    ||
                                    Number
                                        .MAX_SAFE_INTEGER
                                )
                                -
                                (
                                    bDate
                                        ?.getTime()
                                    ||
                                    Number
                                        .MAX_SAFE_INTEGER
                                )
                            );
                        }
                    )
                    .slice(
                        0,
                        5
                    );

            },
            [
                workRows,
            ]
        );


    const topCustomers =
        useMemo(
            () => {

                const map =
                    new Map<
                        string,
                        number
                    >();


                currentInvoices
                    .forEach(
                        (
                            row
                        ) => {

                            const name =
                                String(
                                    row
                                        ?.customer_name
                                    ||
                                    row
                                        ?.customer
                                        ?.name
                                    ||
                                    row
                                        ?.company_name
                                    ||
                                    "Unknown Customer"
                                ).trim();


                            const amount =
                                invoiceAmount(
                                    row
                                );


                            if (
                                amount ===
                                null
                            ) {

                                return;
                            }


                            map.set(
                                name,
                                (
                                    map.get(
                                        name
                                    )
                                    ||
                                    0
                                )
                                +
                                amount
                            );
                        }
                    );


                return Array
                    .from(
                        map.entries()
                    )
                    .map(
                        (
                            [
                                name,
                                amount,
                            ]
                        ) => ({
                            name,
                            amount,
                        })
                    )
                    .sort(
                        (
                            a,
                            b
                        ) =>
                            b.amount
                            -
                            a.amount
                    )
                    .slice(
                        0,
                        5
                    );

            },
            [
                currentInvoices,
            ]
        );


    const activities =
        useMemo(
            () => {

                const list:
                    ActivityItem[] =
                    [];


                invoiceRows
                    .slice(
                        0,
                        12
                    )
                    .forEach(
                        (
                            row,
                            index
                        ) => {

                            const number =
                                row
                                    ?.invoice_number
                                ||
                                `#${row?.id ?? index + 1}`;


                            list.push({
                                id:
                                    `invoice-${row?.id ?? index}`,

                                type:
                                    "invoice",

                                title:
                                    `Invoice ${number}`,

                                subtitle:
                                    String(
                                        row?.customer_name
                                        ||
                                        row?.status
                                        ||
                                        "Invoice record"
                                    ),

                                when:
                                    parseDate(
                                        row,
                                        [
                                            "updated_at",
                                            "created_at",
                                            "invoice_date",
                                            "date",
                                        ]
                                    ),

                                path:
                                    "/invoices",
                            });
                        }
                    );


                workRows
                    .slice(
                        0,
                        12
                    )
                    .forEach(
                        (
                            row,
                            index
                        ) => {

                            const number =
                                row
                                    ?.job_number
                                ||
                                `#${row?.id ?? index + 1}`;


                            list.push({
                                id:
                                    `work-${row?.id ?? index}`,

                                type:
                                    "work",

                                title:
                                    `Work Order ${number}`,

                                subtitle:
                                    String(
                                        row?.customer_name
                                        ||
                                        row?.order_by_name
                                        ||
                                        row?.status
                                        ||
                                        "Work order"
                                    ),

                                when:
                                    parseDate(
                                        row,
                                        [
                                            "updated_at",
                                            "created_at",
                                            "order_date",
                                        ]
                                    ),

                                path:
                                    "/work-orders",
                            });
                        }
                    );


                customerRows
                    .slice(
                        0,
                        8
                    )
                    .forEach(
                        (
                            row,
                            index
                        ) => {

                            list.push({
                                id:
                                    `customer-${row?.id ?? index}`,

                                type:
                                    "customer",

                                title:
                                    String(
                                        row?.name
                                        ||
                                        row?.company_name
                                        ||
                                        "Customer"
                                    ),

                                subtitle:
                                    String(
                                        row?.customer_code
                                        ||
                                        row?.mobile
                                        ||
                                        "Customer record"
                                    ),

                                when:
                                    parseDate(
                                        row,
                                        [
                                            "updated_at",
                                            "created_at",
                                            "created_on",
                                            "date",
                                        ]
                                    ),

                                path:
                                    "/customers",
                            });
                        }
                    );


                return list
                    .sort(
                        (
                            a,
                            b
                        ) =>
                            (
                                b.when
                                    ?.getTime()
                                ||
                                0
                            )
                            -
                            (
                                a.when
                                    ?.getTime()
                                ||
                                0
                            )
                    )
                    .slice(
                        0,
                        5
                    );

            },
            [
                invoiceRows,
                workRows,
                customerRows,
            ]
        );


    const financial =
        useMemo(
            () => {

                const invoiceAmounts =
                    currentInvoices
                        .map(
                            invoiceAmount
                        )
                        .filter(
                            (
                                value
                            ): value is number =>
                                value !==
                                null
                        );


                const sales =
                    invoiceAmounts.length
                        ? invoiceAmounts
                            .reduce(
                                (
                                    sum,
                                    value
                                ) =>
                                    sum
                                    +
                                    value,
                                0
                            )
                        : null;


                const dueValues =
                    currentInvoices
                        .map(
                            invoiceDue
                        )
                        .filter(
                            (
                                value
                            ): value is number =>
                                value !==
                                null
                        );


                const receivable =
                    dueValues.length
                        ? dueValues
                            .reduce(
                                (
                                    sum,
                                    value
                                ) =>
                                    sum
                                    +
                                    value,
                                0
                            )
                        : null;


                const monthExpenses =
                    expenseRows
                        .filter(
                            (
                                row
                            ) => {

                                const date =
                                    parseDate(
                                        row,
                                        [
                                            "expense_date",
                                            "date",
                                            "created_at",
                                        ]
                                    );


                                return sameMonth(
                                    date,
                                    now
                                );
                            }
                        )
                        .map(
                            expenseAmount
                        )
                        .filter(
                            (
                                value
                            ): value is number =>
                                value !==
                                null
                        );


                const calculatedExpense =
                    monthExpenses.length
                        ? monthExpenses
                            .reduce(
                                (
                                    sum,
                                    value
                                ) =>
                                    sum
                                    +
                                    value,
                                0
                            )
                        : null;


                const summaryIncome =
                    numeric(
                        firstValue(
                            finance,
                            [
                                "totalIncome",
                                "total_income",
                                "monthSales",
                                "monthlySales",
                                "sales.month",
                                "income.month",
                            ]
                        )
                    );


                const summaryExpense =
                    numeric(
                        firstValue(
                            finance,
                            [
                                "totalExpense",
                                "total_expense",
                                "monthExpense",
                                "monthlyExpense",
                                "expenses.month",
                            ]
                        )
                    );


                const income =
                    summaryIncome
                    ??
                    sales;


                const expense =
                    summaryExpense
                    ??
                    calculatedExpense;


                const summaryNet =
                    numeric(
                        firstValue(
                            finance,
                            [
                                "netProfit",
                                "net_profit",
                                "profit",
                                "netPosition",
                                "net_position",
                            ]
                        )
                    );


                const net =
                    summaryNet
                    ??
                    (
                        income !==
                            null
                        &&
                        expense !==
                            null
                            ? income
                                -
                                expense
                            : null
                    );


                const cash =
                    numeric(
                        firstValue(
                            finance,
                            [
                                "cashBalance",
                                "cash_balance",
                                "balances.cash",
                                "cash.balance",
                            ]
                        )
                    );


                const bank =
                    numeric(
                        firstValue(
                            finance,
                            [
                                "bankBalance",
                                "bank_balance",
                                "balances.bank",
                                "bank.balance",
                            ]
                        )
                    );


                return {
                    income,
                    expense,
                    net,
                    receivable,
                    cash,
                    bank,
                };

            },
            [
                currentInvoices,
                expenseRows,
                finance,
                now.getFullYear(),
                now.getMonth(),
            ]
        );


    /* SPECTRA_PNL_HELPERS_V1 */

    const pnlValues =
        [
            financial.income,
            financial.expense,
            financial.net,
        ]
            .filter(
                (
                    value
                ): value is number =>
                    value !== null
                    &&
                    Number.isFinite(
                        value
                    )
            );


    const pnlMax =
        Math.max(
            1,
            ...pnlValues.map(
                (
                    value
                ) =>
                    Math.abs(
                        value
                    )
            )
        );


    const pnlHasData =
        pnlValues.length > 0;


    const pnlPercent =
        (
            value:
                number | null
        ) => {

            if (
                value === null
            ) {
                return 0;
            }

            if (
                !Number.isFinite(
                    value
                )
            ) {
                return 0;
            }

            if (
                value === 0
            ) {
                return 2;
            }

            return Math.max(
                4,
                Math.min(
                    100,
                    (
                        Math.abs(
                            value
                        )
                        /
                        pnlMax
                    )
                    *
                    100
                )
            );
        };

    const monthLabel =
        now.toLocaleDateString(
            "en-US",
            {
                month:
                    "long",
                year:
                    "numeric",
            }
        );


    return (

        <Box className="spectra-insights-root">


            {/* ====================================================
                TOP ROW
            ==================================================== */}

            <Box className="spectra-insights-top">


                {/* SALES OVERVIEW */}

                <Box className="spectra-insight-card spectra-sales-overview">

                    <Box className="spectra-insight-heading">

                        <Box>

                            <Typography className="spectra-insight-title">
                                Sales Overview
                            </Typography>

                            <Typography className="spectra-insight-subtitle">
                                Live invoice sales - {monthLabel}
                            </Typography>

                        </Box>


                        <Box className="spectra-insight-period">
                            This Month
                        </Box>

                    </Box>


                    <Box className="spectra-sales-chart">

                        {loading
                            ? (

                                <Box className="spectra-insight-empty">
                                    Loading sales data...
                                </Box>

                            )
                            : (

                                <svg
                                    viewBox={
                                        `0 0 ${salesChart.width} ${salesChart.height}`
                                    }
                                    preserveAspectRatio="none"
                                >

                                    <defs>

                                        <linearGradient
                                            id="spectraSalesAreaGradient"
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                        >

                                            <stop
                                                offset="0%"
                                                stopColor="#FF6A00"
                                                stopOpacity="0.33"
                                            />

                                            <stop
                                                offset="100%"
                                                stopColor="#FF6A00"
                                                stopOpacity="0.015"
                                            />

                                        </linearGradient>

                                    </defs>


                                    {[1, .75, .5, .25, 0].map(
                                        (
                                            level
                                        ) => {

                                            const y =
                                                salesChart.top
                                                +
                                                (
                                                    1
                                                    -
                                                    level
                                                )
                                                *
                                                salesChart.plotHeight;


                                            return (

                                                <g
                                                    key={
                                                        level
                                                    }
                                                >

                                                    <line
                                                        x1={
                                                            salesChart.left
                                                        }
                                                        x2="606"
                                                        y1={
                                                            y
                                                        }
                                                        y2={
                                                            y
                                                        }
                                                        className="spectra-chart-grid"
                                                    />


                                                    <text
                                                        x="2"
                                                        y={
                                                            y
                                                            +
                                                            4
                                                        }
                                                        className="spectra-chart-axis-text"
                                                    >
                                                        {
                                                            compactMoney(
                                                                salesChart.max
                                                                *
                                                                level
                                                            )
                                                        }
                                                    </text>

                                                </g>
                                            );
                                        }
                                    )}


                                    {
                                        salesChart.area
                                        &&
                                        (
                                            <path
                                                d={
                                                    salesChart.area
                                                }
                                                fill="url(#spectraSalesAreaGradient)"
                                            />
                                        )
                                    }


                                    {
                                        salesChart.line
                                        &&
                                        (
                                            <path
                                                d={
                                                    salesChart.line
                                                }
                                                className="spectra-sales-line"
                                            />
                                        )
                                    }


                                    {salesChart.points
                                        .filter(
                                            (
                                                point
                                            ) =>
                                                point.value
                                                >
                                                0
                                        )
                                        .map(
                                            (
                                                point
                                            ) => (

                                                <circle
                                                    key={
                                                        point.day
                                                    }
                                                    cx={
                                                        point.x
                                                    }
                                                    cy={
                                                        point.y
                                                    }
                                                    r="3.8"
                                                    className="spectra-sales-dot"
                                                />

                                            )
                                        )
                                    }


                                    {salesChart.xIndexes.map(
                                        (
                                            index
                                        ) => {

                                            const point =
                                                salesChart
                                                    .points[
                                                    index
                                                ];


                                            if (
                                                !point
                                            ) {

                                                return null;
                                            }


                                            return (

                                                <text
                                                    key={
                                                        index
                                                    }
                                                    x={
                                                        point.x
                                                    }
                                                    y="191"
                                                    textAnchor="middle"
                                                    className="spectra-chart-x-text"
                                                >
                                                    {
                                                        String(
                                                            point.day
                                                        ).padStart(
                                                            2,
                                                            "0"
                                                        )
                                                    }{" "}
                                                    {
                                                        now.toLocaleDateString(
                                                            "en-US",
                                                            {
                                                                month:
                                                                    "short",
                                                            }
                                                        )
                                                    }
                                                </text>

                                            );
                                        }
                                    )}

                                </svg>

                            )
                        }


                        {!loading
                         &&
                         !salesChart.hasSales
                         &&
                         (

                            <Typography className="spectra-chart-no-data">
                                No invoice sales recorded for this month yet.
                            </Typography>

                         )
                        }

                    </Box>

                </Box>

                {/* SPECTRA_PNL_OVERVIEW_V1 */}

                <Box className="spectra-insight-card spectra-pnl-overview">

                    <Box className="spectra-insight-heading">

                        <Box>

                            <Typography className="spectra-insight-title">
                                Profit & Loss Overview
                            </Typography>

                            <Typography className="spectra-insight-subtitle">
                                Live income, expense & net - {monthLabel}
                            </Typography>

                        </Box>


                        <Box className="spectra-insight-period">
                            This Month
                        </Box>

                    </Box>


                    <Box className="spectra-pnl-chart">

                        {loading
                            ? (
                                <Box className="spectra-insight-empty">
                                    Loading profit & loss...
                                </Box>
                            )
                            : pnlHasData
                                ? (
                                    <>

                                        <Box className="spectra-pnl-summary">

                                            <Box className="spectra-pnl-stat income">

                                                <span>
                                                    Income
                                                </span>

                                                <strong>
                                                    {money(financial.income)}
                                                </strong>

                                            </Box>


                                            <Box className="spectra-pnl-stat expense">

                                                <span>
                                                    Expense
                                                </span>

                                                <strong>
                                                    {money(financial.expense)}
                                                </strong>

                                            </Box>


                                            <Box
                                                className={
                                                    financial.net !== null
                                                    && financial.net < 0
                                                        ? "spectra-pnl-stat loss"
                                                        : "spectra-pnl-stat profit"
                                                }
                                            >

                                                <span>
                                                    {
                                                        financial.net !== null
                                                        && financial.net < 0
                                                            ? "Net Loss"
                                                            : "Net Profit"
                                                    }
                                                </span>

                                                <strong>
                                                    {money(financial.net)}
                                                </strong>

                                            </Box>

                                        </Box>


                                        <Box className="spectra-pnl-bars">

                                            <Box className="spectra-pnl-column">

                                                <Box className="spectra-pnl-value income">
                                                    {money(financial.income)}
                                                </Box>

                                                <Box className="spectra-pnl-bar-track">

                                                    <Box
                                                        className="spectra-pnl-bar-fill income"
                                                        sx={{
                                                            height:
                                                                `${pnlPercent(financial.income)}%`,
                                                        }}
                                                    />

                                                </Box>

                                                <Box className="spectra-pnl-label">
                                                    Income
                                                </Box>

                                            </Box>


                                            <Box className="spectra-pnl-column">

                                                <Box className="spectra-pnl-value expense">
                                                    {money(financial.expense)}
                                                </Box>

                                                <Box className="spectra-pnl-bar-track">

                                                    <Box
                                                        className="spectra-pnl-bar-fill expense"
                                                        sx={{
                                                            height:
                                                                `${pnlPercent(financial.expense)}%`,
                                                        }}
                                                    />

                                                </Box>

                                                <Box className="spectra-pnl-label">
                                                    Expense
                                                </Box>

                                            </Box>


                                            <Box className="spectra-pnl-column">

                                                <Box
                                                    className={
                                                        financial.net !== null
                                                        && financial.net < 0
                                                            ? "spectra-pnl-value loss"
                                                            : "spectra-pnl-value profit"
                                                    }
                                                >
                                                    {money(financial.net)}
                                                </Box>

                                                <Box className="spectra-pnl-bar-track">

                                                    <Box
                                                        className={
                                                            financial.net !== null
                                                            && financial.net < 0
                                                                ? "spectra-pnl-bar-fill loss"
                                                                : "spectra-pnl-bar-fill profit"
                                                        }
                                                        sx={{
                                                            height:
                                                                `${pnlPercent(financial.net)}%`,
                                                        }}
                                                    />

                                                </Box>

                                                <Box className="spectra-pnl-label">
                                                    {
                                                        financial.net !== null
                                                        && financial.net < 0
                                                            ? "Net Loss"
                                                            : "Net Profit"
                                                    }
                                                </Box>

                                            </Box>

                                        </Box>

                                    </>
                                )
                                : (
                                    <Box className="spectra-pnl-empty">
                                        No verified profit & loss data for this month yet.
                                    </Box>
                                )
                        }

                    </Box>

                </Box>


                {/* RECENT ACTIVITIES */}

                <Box className="spectra-insight-card">

                    <Box className="spectra-insight-heading">

                        <Box>

                            <Typography className="spectra-insight-title">
                                Recent Activities
                            </Typography>

                            <Typography className="spectra-insight-subtitle">
                                Latest business records
                            </Typography>

                        </Box>

                    </Box>


                    <Box className="spectra-activity-list">

                        {
                            activities.length
                            ?
                            activities.map(
                                (
                                    item
                                ) => (

                                    <Box
                                        key={
                                            item.id
                                        }
                                        className="spectra-activity-row"
                                        onClick={
                                            () =>
                                                navigate(
                                                    item.path
                                                )
                                        }
                                    >

                                        <Box
                                            className={
                                                `spectra-activity-icon ${item.type}`
                                            }
                                        >
                                            {
                                                activityIcon(
                                                    item.type
                                                )
                                            }
                                        </Box>


                                        <Box className="spectra-activity-copy">

                                            <Typography>
                                                {item.title}
                                            </Typography>

                                            <Typography>
                                                {item.subtitle}
                                            </Typography>

                                        </Box>


                                        <Box className="spectra-activity-time">
                                            {
                                                formatTime(
                                                    item.when
                                                )
                                                ||
                                                formatDate(
                                                    item.when
                                                )
                                            }
                                        </Box>

                                    </Box>

                                )
                            )
                            :
                            (

                                <Box className="spectra-insight-empty">
                                    No recent activity available.
                                </Box>

                            )
                        }

                    </Box>

                </Box>


                {/* TOP CUSTOMERS */}

                <Box className="spectra-insight-card">

                    <Box className="spectra-insight-heading">

                        <Box>

                            <Typography className="spectra-insight-title">
                                Top Customers
                            </Typography>

                            <Typography className="spectra-insight-subtitle">
                                By sales - This Month
                            </Typography>

                        </Box>


                        <Button
                            className="spectra-view-all"
                            onClick={
                                () =>
                                    navigate(
                                        "/customers"
                                    )
                            }
                        >
                            View All
                        </Button>

                    </Box>


                    <Box className="spectra-top-customer-list">

                        {
                            topCustomers.length
                            ?
                            topCustomers.map(
                                (
                                    customer,
                                    index
                                ) => (

                                    <Box
                                        key={
                                            customer.name
                                        }
                                        className="spectra-top-customer-row"
                                    >

                                        <Box className="spectra-customer-rank">
                                            {index + 1}.
                                        </Box>


                                        <Typography className="spectra-customer-name">
                                            {customer.name}
                                        </Typography>


                                        <Typography className="spectra-customer-sales">
                                            {
                                                money(
                                                    customer.amount
                                                )
                                            }
                                        </Typography>

                                    </Box>

                                )
                            )
                            :
                            (

                                <Box className="spectra-insight-empty">
                                    No customer sales data this month.
                                </Box>

                            )
                        }

                    </Box>

                </Box>

            </Box>


            {/* ====================================================
                BOTTOM ROW
            ==================================================== */}

            <Box className="spectra-insights-bottom">


                {/* PENDING WORK ORDERS */}

                <Box className="spectra-insight-card">

                    <Box className="spectra-insight-heading">

                        <Box>

                            <Typography className="spectra-insight-title">
                                Pending Work Orders
                            </Typography>

                            <Typography className="spectra-insight-subtitle">
                                Current open jobs
                            </Typography>

                        </Box>


                        <Button
                            className="spectra-view-all"
                            endIcon={
                                <ArrowForwardRounded />
                            }
                            onClick={
                                () =>
                                    navigate(
                                        "/work-orders"
                                    )
                            }
                        >
                            View All
                        </Button>

                    </Box>


                    <Box className="spectra-table">

                        <Box className="spectra-table-head work">

                            <span>WO ID</span>
                            <span>Customer</span>
                            <span>Job Title</span>
                            <span>Status</span>
                            <span>Due Date</span>

                        </Box>


                        {
                            pendingWorks.length
                            ?
                            pendingWorks.map(
                                (
                                    row,
                                    index
                                ) => {

                                    const status =
                                        String(
                                            row?.status
                                            ||
                                            "Pending"
                                        );


                                    const dueDate =
                                        parseDate(
                                            row,
                                            [
                                                "due_date",
                                                "delivery_date",
                                                "expected_delivery_date",
                                                "order_date",
                                            ]
                                        );


                                    return (

                                        <Box
                                            key={
                                                row?.id
                                                ??
                                                index
                                            }
                                            className="spectra-table-row work"
                                        >

                                            <span className="strong">
                                                {
                                                    row?.job_number
                                                    ||
                                                    row?.work_order_number
                                                    ||
                                                    `WO-${row?.id ?? index + 1}`
                                                }
                                            </span>


                                            <span>
                                                {
                                                    row?.customer_name
                                                    ||
                                                    row?.order_by_name
                                                    ||
                                                    "--"
                                                }
                                            </span>


                                            <span>
                                                {
                                                    row?.job_title
                                                    ||
                                                    row?.title
                                                    ||
                                                    row?.work_name
                                                    ||
                                                    row?.description
                                                    ||
                                                    "--"
                                                }
                                            </span>


                                            <span>

                                                <Box
                                                    component="span"
                                                    className={
                                                        `spectra-status ${statusClass(status)}`
                                                    }
                                                >
                                                    {status}
                                                </Box>

                                            </span>


                                            <span>
                                                {
                                                    formatDate(
                                                        dueDate
                                                    )
                                                }
                                            </span>

                                        </Box>
                                    );
                                }
                            )
                            :
                            (

                                <Box className="spectra-insight-empty table-empty">
                                    No pending work orders found.
                                </Box>

                            )
                        }

                    </Box>

                </Box>


                {/* RECENT INVOICES */}

                <Box className="spectra-insight-card">

                    <Box className="spectra-insight-heading">

                        <Box>

                            <Typography className="spectra-insight-title">
                                Recent Invoices
                            </Typography>

                            <Typography className="spectra-insight-subtitle">
                                Latest invoice records
                            </Typography>

                        </Box>


                        <Button
                            className="spectra-view-all"
                            endIcon={
                                <ArrowForwardRounded />
                            }
                            onClick={
                                () =>
                                    navigate(
                                        "/invoices"
                                    )
                            }
                        >
                            View All
                        </Button>

                    </Box>


                    <Box className="spectra-table">

                        <Box className="spectra-table-head invoice">

                            <span>Invoice ID</span>
                            <span>Customer</span>
                            <span>Date</span>
                            <span>Amount</span>
                            <span>Status</span>

                        </Box>


                        {
                            recentInvoices.length
                            ?
                            recentInvoices.map(
                                (
                                    row,
                                    index
                                ) => {

                                    const date =
                                        parseDate(
                                            row,
                                            [
                                                "invoice_date",
                                                "created_at",
                                                "date",
                                            ]
                                        );


                                    const status =
                                        String(
                                            row?.status
                                            ||
                                            "--"
                                        );


                                    return (

                                        <Box
                                            key={
                                                row?.id
                                                ??
                                                index
                                            }
                                            className="spectra-table-row invoice"
                                        >

                                            <span className="strong">
                                                {
                                                    row?.invoice_number
                                                    ||
                                                    `INV-${row?.id ?? index + 1}`
                                                }
                                            </span>


                                            <span>
                                                {
                                                    row?.customer_name
                                                    ||
                                                    row?.customer?.name
                                                    ||
                                                    "--"
                                                }
                                            </span>


                                            <span>
                                                {
                                                    formatDate(
                                                        date
                                                    )
                                                }
                                            </span>


                                            <span className="amount">
                                                {
                                                    money(
                                                        invoiceAmount(
                                                            row
                                                        )
                                                    )
                                                }
                                            </span>


                                            <span>

                                                <Box
                                                    component="span"
                                                    className={
                                                        `spectra-status ${statusClass(status)}`
                                                    }
                                                >
                                                    {status}
                                                </Box>

                                            </span>

                                        </Box>
                                    );
                                }
                            )
                            :
                            (

                                <Box className="spectra-insight-empty table-empty">
                                    No invoice records available.
                                </Box>

                            )
                        }

                    </Box>

                </Box>



                

            
                {/* SPECTRA_APPROVAL_INSIGHT_INLINE_V1 */}

                <Box className="spectra-insight-card spectra-approval-control-inline">

                    <Box className="spectra-insight-heading">

                        <Box>

                            <Typography className="spectra-insight-title">
                                Approval & Control
                            </Typography>

                            <Typography className="spectra-insight-subtitle">
                                Review sensitive actions and business controls
                            </Typography>

                        </Box>

                        <Box className="spectra-insight-period">
                            Control
                        </Box>

                    </Box>


                    <Box
                        sx={{
                            display: "grid",
                            gap: .75,
                            alignContent: "start",
                            flex: 1,
                        }}
                    >

                        <Button
                            fullWidth
                            onClick={() =>
                                navigate("/approvals")
                            }
                            endIcon={
                                <ArrowForwardRounded />
                            }
                            sx={{
                                minHeight: 48,
                                px: 1.2,
                                borderRadius: "11px",
                                justifyContent: "space-between",
                                textTransform: "none",
                                color: "#FFF7ED",
                                fontSize: 10,
                                fontWeight: 900,
                                border:
                                    "1px solid rgba(255,122,26,.28)",
                                background:
                                    "linear-gradient(135deg,rgba(255,122,26,.17),rgba(255,122,26,.055))",
                                "&:hover": {
                                    borderColor:
                                        "rgba(255,122,26,.48)",
                                    background:
                                        "linear-gradient(135deg,rgba(255,122,26,.22),rgba(255,122,26,.075))",
                                },
                            }}
                        >
                            Open Approval Center
                        </Button>


                        <Box
                            sx={{
                                display: "grid",
                                gridTemplateColumns:
                                    "repeat(1,minmax(0,1fr))",
                                gap: .55,
                            }}
                        >


                            <Button
                                onClick={() =>
                                    navigate(
                                        "/audit-center"
                                    )
                                }
                                endIcon={
                                    <ArrowForwardRounded />
                                }
                                sx={{
                                    minHeight: 38,
                                    px: 1.05,
                                    borderRadius: "9px",
                                    justifyContent:
                                        "space-between",
                                    textTransform: "none",
                                    color: "#D8E2EC",
                                    fontSize: 9.2,
                                    fontWeight: 800,
                                    border:
                                        "1px solid rgba(148,163,184,.11)",
                                    background:
                                        "rgba(255,255,255,.018)",
                                }}
                            >
                                Activity Audit
                            </Button>


                            <Button
                                onClick={() =>
                                    navigate("/settings")
                                }
                                endIcon={
                                    <ArrowForwardRounded />
                                }
                                sx={{
                                    minHeight: 38,
                                    px: 1.05,
                                    borderRadius: "9px",
                                    justifyContent:
                                        "space-between",
                                    textTransform: "none",
                                    color: "#D8E2EC",
                                    fontSize: 9.2,
                                    fontWeight: 800,
                                    border:
                                        "1px solid rgba(148,163,184,.11)",
                                    background:
                                        "rgba(255,255,255,.018)",
                                }}
                            >
                                Settings
                            </Button>

                        </Box>

                    </Box>

                </Box>

</Box>

        </Box>
    );
}



