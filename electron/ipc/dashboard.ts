import { ipcMain } from "electron";
import { getDb } from "../db/database";

import DashboardPreferenceService
    from "../services/dashboard-preference.service";


ipcMain.handle(
    "dashboard:getPreferences",
    (
        _event,
        userId:number
    ) => {

        return DashboardPreferenceService
            .getPreferences(
                userId
            );

    }
);



ipcMain.handle(
    "dashboard:savePreferences",
    (
        _event,
        payload:{
            userId:number;
            items:any[];
        }
    ) => {

        return DashboardPreferenceService
            .savePreferences(
                payload.userId,
                payload.items
            );

    }
);



ipcMain.handle(
    "dashboard:resetPreferences",
    (
        _event,
        userId:number
    ) => {

        return DashboardPreferenceService
            .resetPreferences(
                userId
            );

    }
);



type SalesPeriod =
    | "day"
    | "week"
    | "month"
    | "year";


function normalizePeriod(
    value: unknown
): SalesPeriod {

    if (
        value === "week" ||
        value === "month" ||
        value === "year"
    ) {
        return value;
    }

    return "day";
}


function getAmountColumn(
    db: ReturnType<typeof getDb>
): string {

    const columns = db
        .prepare(
            "PRAGMA table_info(invoices)"
        )
        .all() as Array<{
            name: string;
        }>;

    const names =
        new Set(
            columns.map(
                (column) => column.name
            )
        );

    /* SPECTRA_DASHBOARD_SALES_EXACT_V5 */

    if (names.has("total_amount")) {
        return "total_amount";
    }

    if (names.has("total")) {
        return "total";
    }

    throw new Error(
        "Invoice total column was not found."
    );
}


function getPeriodConditions(
    period: SalesPeriod,
    alias = "i"
): {
    current: string;
    previous: string;
} {

    const invoiceDate =
        `date(${alias}.invoice_date)`;

    if (period === "day") {

        return {
            current:
                `${invoiceDate} = date('now','localtime')`,

            previous:
                `${invoiceDate} = date('now','localtime','-1 day')`,
        };
    }


    if (period === "week") {

        const daysSinceMonday =
            `((CAST(strftime('%w','now','localtime') AS INTEGER) + 6) % 7)`;

        return {
            current:
                `${invoiceDate} BETWEEN ` +
                `date('now','localtime','-' || ${daysSinceMonday} || ' days') ` +
                `AND date('now','localtime')`,

            previous:
                `${invoiceDate} BETWEEN ` +
                `date('now','localtime','-' || (${daysSinceMonday} + 7) || ' days') ` +
                `AND date('now','localtime','-7 days')`,
        };
    }


    if (period === "month") {

        const elapsedDays =
            `(CAST(strftime('%d','now','localtime') AS INTEGER) - 1)`;

        const previousMonthStart =
            `date('now','localtime','start of month','-1 month')`;

        const previousMonthEnd =
            `MIN(` +
            `date(${previousMonthStart}, '+' || ${elapsedDays} || ' days'), ` +
            `date('now','localtime','start of month','-1 day')` +
            `)`;

        return {
            current:
                `${invoiceDate} BETWEEN ` +
                `date('now','localtime','start of month') ` +
                `AND date('now','localtime')`,

            previous:
                `${invoiceDate} BETWEEN ` +
                `${previousMonthStart} ` +
                `AND ${previousMonthEnd}`,
        };
    }


    const elapsedYearDays =
        `(CAST(strftime('%j','now','localtime') AS INTEGER) - 1)`;

    const previousYearStart =
        `date('now','localtime','start of year','-1 year')`;

    const previousYearEnd =
        `MIN(` +
        `date(${previousYearStart}, '+' || ${elapsedYearDays} || ' days'), ` +
        `date('now','localtime','start of year','-1 day')` +
        `)`;

    return {
        current:
            `${invoiceDate} BETWEEN ` +
            `date('now','localtime','start of year') ` +
            `AND date('now','localtime')`,

        previous:
            `${invoiceDate} BETWEEN ` +
            `${previousYearStart} ` +
            `AND ${previousYearEnd}`,
    };
}


export function registerDashboardIPC(): void {

    ipcMain.handle(
        "dashboard:get-kpi",
        () => {

            const db =
                getDb();

            const amountColumn =
                getAmountColumn(db);


            const todaySales =
                db.prepare(`
                    SELECT
                        COALESCE(
                            SUM(${amountColumn}),
                            0
                        ) AS total
                    FROM invoices
                    WHERE
                        date(invoice_date) =
                        date('now','localtime')
                        AND LOWER(
                            COALESCE(
                                status,
                                ''
                            )
                        ) NOT IN (
                            'cancelled',
                            'canceled'
                        )
                `).get();


            const weekCondition =
                getPeriodConditions(
                    "week",
                    "invoices"
                ).current;


            const weekSales =
                db.prepare(`
                    SELECT
                        COALESCE(
                            SUM(${amountColumn}),
                            0
                        ) AS total
                    FROM invoices
                    WHERE ${weekCondition}
                    AND LOWER(
                        COALESCE(
                            status,
                            ''
                        )
                    ) NOT IN (
                        'cancelled',
                        'canceled'
                    )
                `).get();


            const monthSales =
                db.prepare(`
                    SELECT
                        COALESCE(
                            SUM(${amountColumn}),
                            0
                        ) AS total
                    FROM invoices
                    WHERE
                        strftime(
                            '%Y-%m',
                            date(invoice_date)
                        ) =
                        strftime(
                            '%Y-%m',
                            'now',
                            'localtime'
                        )
                        AND LOWER(
                            COALESCE(
                                status,
                                ''
                            )
                        ) NOT IN (
                            'cancelled',
                            'canceled'
                        )
                `).get();


            const yearSales =
                db.prepare(`
                    SELECT
                        COALESCE(
                            SUM(${amountColumn}),
                            0
                        ) AS total
                    FROM invoices
                    WHERE
                        strftime(
                            '%Y',
                            date(invoice_date)
                        ) =
                        strftime(
                            '%Y',
                            'now',
                            'localtime'
                        )
                        AND LOWER(
                            COALESCE(
                                status,
                                ''
                            )
                        ) NOT IN (
                            'cancelled',
                            'canceled'
                        )
                `).get();


            return {
                todaySales,
                weekSales,
                monthSales,
                yearSales,
            };
        }
    );


    ipcMain.handle(
        "dashboard:get-sales-insights",
        (
            _event,
            requestedPeriod
        ) => {

            const db =
                getDb();

            const period =
                normalizePeriod(
                    requestedPeriod
                );

            const amountColumn =
                getAmountColumn(db);

            const conditions =
                getPeriodConditions(
                    period,
                    "i"
                );


            const growth =
                db.prepare(`
                    SELECT

                        COALESCE(
                            SUM(
                                CASE
                                    WHEN ${conditions.current}
                                    THEN i.${amountColumn}
                                    ELSE 0
                                END
                            ),
                            0
                        ) AS current_sales,

                        COALESCE(
                            SUM(
                                CASE
                                    WHEN ${conditions.previous}
                                    THEN i.${amountColumn}
                                    ELSE 0
                                END
                            ),
                            0
                        ) AS previous_sales

                    FROM invoices i
                `).get() as {
                    current_sales: number;
                    previous_sales: number;
                };


            const currentSales =
                Number(
                    growth?.current_sales ?? 0
                );

            const previousSales =
                Number(
                    growth?.previous_sales ?? 0
                );

            const growthAmount =
                currentSales -
                previousSales;


            let growthPercent:
                number | null = 0;

            if (previousSales > 0) {

                growthPercent =
                    (
                        growthAmount /
                        previousSales
                    ) * 100;

            } else if (currentSales > 0) {

                growthPercent =
                    null;
            }


            const topSeller =
                db.prepare(`
                    SELECT

                        u.id,

                        COALESCE(
                            NULLIF(
                                TRIM(u.full_name),
                                ''
                            ),
                            u.username
                        ) AS full_name,

                        u.designation,

                        COALESCE(
                            SUM(
                                i.${amountColumn}
                            ),
                            0
                        ) AS sales,

                        COUNT(
                            DISTINCT i.id
                        ) AS invoice_count

                    FROM invoices i

                    INNER JOIN customers c
                        ON c.id =
                            i.customer_id

                    INNER JOIN users u
                        ON u.id =
                            c.assigned_sales_person

                    WHERE
                        ${conditions.current}

                    GROUP BY
                        u.id,
                        u.full_name,
                        u.username,
                        u.designation

                    ORDER BY
                        sales DESC,
                        invoice_count DESC,
                        u.id ASC

                    LIMIT 1
                `).get() as
                    | {
                        id: number;
                        full_name: string;
                        designation:
                            string | null;
                        sales: number;
                        invoice_count:
                            number;
                    }
                    | undefined;


            return {

                period,

                growth: {
                    currentSales,
                    previousSales,
                    growthAmount,
                    growthPercent,
                },

                topSeller:
                    topSeller
                        ? {
                            id:
                                Number(
                                    topSeller.id
                                ),

                            fullName:
                                topSeller.full_name,

                            designation:
                                topSeller.designation,

                            sales:
                                Number(
                                    topSeller.sales ??
                                    0
                                ),

                            invoiceCount:
                                Number(
                                    topSeller.invoice_count ??
                                    0
                                ),
                        }
                        : null,
            };
        }
    );
}