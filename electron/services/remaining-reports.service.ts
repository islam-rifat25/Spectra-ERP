/*
 * SPECTRA ERP
 * REPORTS PHASE 2B - CUSTOMER + SALES + PAYMENTS
 * REAL REPORT SERVICE V1
 */

import {
    getDb,
} from "../db/database";
import PhaseExtendedReportsService from "./phase-extended-reports.service";


type ReportColumn = {

    key:
        string;

    label:
        string;
};


type ReportOutput = {

    available:
        boolean;

    report:
        string;

    rows:
        any[];

    columns:
        ReportColumn[];

    summary:
        any;
};


const PHASE_2B_KEYS =
    new Set([
        "customerAging",
        "customerStatement",
        "invoiceRegister",
        "salesSummary",
        "salesByCustomer",
        "salesByProduct",
        "invoiceStatus",
        "paymentCollection",
    ]);


export class RemainingReportsService {


    private static all(
        sql:
            string,
        params:
            any[] = []
    ): any[] {

        return (
            getDb()
                .prepare(
                    sql
                ) as any
        ).all(
            ...params
        );
    }


    private static one(
        sql:
            string,
        params:
            any[] = []
    ): any {

        return (
            getDb()
                .prepare(
                    sql
                ) as any
        ).get(
            ...params
        );
    }


    private static money(
        value:
            any
    ): string {

        return Number(
            value
            ||
            0
        ).toFixed(
            2
        );
    }


    private static number(
        value:
            any
    ): number {

        const parsed =
            Number(
                value
                ||
                0
            );

        return Number.isFinite(
            parsed
        )
            ?
            parsed
            :
            0;
    }


    private static customerNameSql(
        alias:
            string
    ): string {

        return `
            COALESCE(
                NULLIF(
                    TRIM(
                        ${alias}.company_name
                    ),
                    ''
                ),
                NULLIF(
                    TRIM(
                        ${alias}.name
                    ),
                    ''
                ),
                'Customer'
            )
        `;
    }


    private static invoiceFilter(
        input:
            any,
        options:
            {
                excludeCancelled?: boolean;
                allowStatus?: boolean;
            } = {}
    ): {
        sql:
            string;
        params:
            any[];
    } {

        const where:
            string[] = [
                "1 = 1",
            ];

        const params:
            any[] = [];


        if (
            options.excludeCancelled !==
            false
        ) {

            where.push(`
                LOWER(
                    COALESCE(
                        i.status,
                        ''
                    )
                )
                NOT IN (
                    'cancelled',
                    'canceled'
                )
            `);
        }


        const customerId =
            Number(
                input?.customer_id
                ||
                0
            );

        if (
            customerId >
            0
        ) {

            where.push(
                "i.customer_id = ?"
            );

            params.push(
                customerId
            );
        }


        const fromDate =
            String(
                input?.from_date
                ||
                ""
            ).trim();

        if (
            fromDate
        ) {

            where.push(
                "date(i.invoice_date) >= date(?)"
            );

            params.push(
                fromDate
            );
        }


        const toDate =
            String(
                input?.to_date
                ||
                ""
            ).trim();

        if (
            toDate
        ) {

            where.push(
                "date(i.invoice_date) <= date(?)"
            );

            params.push(
                toDate
            );
        }


        if (
            options.allowStatus
        ) {

            const status =
                String(
                    input?.status
                    ||
                    ""
                ).trim();

            if (
                status
                &&
                status.toLowerCase() !==
                "all"
            ) {

                where.push(
                    "LOWER(COALESCE(i.status,'')) = LOWER(?)"
                );

                params.push(
                    status
                );
            }
        }


        return {

            sql:
                where.join(
                    "\nAND "
                ),

            params,
        };
    }


    private static cards(
        entries:
            Array<{
                label:
                    string;
                value:
                    any;
            }>
    ) {

        return entries.map(
            entry => ({

                label:
                    entry.label,

                value:
                    String(
                        entry.value
                    ),
            })
        );
    }


    private static definitions():
        Record<
            string,
            {
                label:
                    string;
                columns:
                    ReportColumn[];
            }
        > {

        return {

            ...PhaseExtendedReportsService.definitions(),

            customerAging: {

                label:
                    "Customer Aging / Receivable Aging",

                columns: [
                    {
                        key:"customer_name",
                        label:"Customer",
                    },
                    {
                        key:"invoice_number",
                        label:"Invoice",
                    },
                    {
                        key:"invoice_date",
                        label:"Invoice Date",
                    },
                    {
                        key:"due_date",
                        label:"Due Date",
                    },
                    {
                        key:"age_days",
                        label:"Days Overdue",
                    },
                    {
                        key:"bucket",
                        label:"Aging Bucket",
                    },
                    {
                        key:"total_amount",
                        label:"Total",
                    },
                    {
                        key:"paid_amount",
                        label:"Paid",
                    },
                    {
                        key:"due_amount",
                        label:"Due",
                    },
                ],
            },


            customerStatement: {

                label:
                    "Customer Statement",

                columns: [
                    {
                        key:"date",
                        label:"Date",
                    },
                    {
                        key:"type",
                        label:"Type",
                    },
                    {
                        key:"reference",
                        label:"Reference",
                    },
                    {
                        key:"debit",
                        label:"Debit",
                    },
                    {
                        key:"credit",
                        label:"Credit",
                    },
                    {
                        key:"balance",
                        label:"Balance",
                    },
                ],
            },


            invoiceRegister: {

                label:
                    "Invoice Register",

                columns: [
                    {
                        key:"invoice_number",
                        label:"Invoice",
                    },
                    {
                        key:"invoice_date",
                        label:"Date",
                    },
                    {
                        key:"customer_name",
                        label:"Customer",
                    },
                    {
                        key:"total_amount",
                        label:"Total",
                    },
                    {
                        key:"paid_amount",
                        label:"Paid",
                    },
                    {
                        key:"due_amount",
                        label:"Due",
                    },
                    {
                        key:"status",
                        label:"Status",
                    },
                ],
            },


            salesSummary: {

                label:
                    "Daily / Monthly Sales Summary",

                columns: [
                    {
                        key:"period",
                        label:"Period",
                    },
                    {
                        key:"invoice_count",
                        label:"Invoices",
                    },
                    {
                        key:"total_amount",
                        label:"Sales",
                    },
                    {
                        key:"paid_amount",
                        label:"Paid",
                    },
                    {
                        key:"due_amount",
                        label:"Due",
                    },
                ],
            },


            salesByCustomer: {

                label:
                    "Sales by Customer",

                columns: [
                    {
                        key:"customer_name",
                        label:"Customer",
                    },
                    {
                        key:"invoice_count",
                        label:"Invoices",
                    },
                    {
                        key:"total_amount",
                        label:"Sales",
                    },
                    {
                        key:"paid_amount",
                        label:"Paid",
                    },
                    {
                        key:"due_amount",
                        label:"Due",
                    },
                ],
            },


            salesByProduct: {

                label:
                    "Sales by Product / Item",

                columns: [
                    {
                        key:"item_name",
                        label:"Product / Item",
                    },
                    {
                        key:"invoice_count",
                        label:"Invoices",
                    },
                    {
                        key:"quantity",
                        label:"Quantity",
                    },
                    {
                        key:"total_amount",
                        label:"Gross Item Value",
                    },
                ],
            },


            invoiceStatus: {

                label:
                    "Paid / Unpaid / Partial Invoice Report",

                columns: [
                    {
                        key:"invoice_number",
                        label:"Invoice",
                    },
                    {
                        key:"invoice_date",
                        label:"Date",
                    },
                    {
                        key:"customer_name",
                        label:"Customer",
                    },
                    {
                        key:"total_amount",
                        label:"Total",
                    },
                    {
                        key:"paid_amount",
                        label:"Paid",
                    },
                    {
                        key:"due_amount",
                        label:"Due",
                    },
                    {
                        key:"status",
                        label:"Status",
                    },
                ],
            },


            paymentCollection: {

                label:
                    "Customer Payment Collection Report",

                columns: [
                    {
                        key:"payment_date",
                        label:"Date",
                    },
                    {
                        key:"receipt_number",
                        label:"Receipt",
                    },
                    {
                        key:"customer_name",
                        label:"Customer",
                    },
                    {
                        key:"invoice_number",
                        label:"Invoice",
                    },
                    {
                        key:"payment_method",
                        label:"Method",
                    },
                    {
                        key:"amount",
                        label:"Amount",
                    },
                ],
            },
        };
    }


    static meta(
        reportKey:
            string
    ): any {

        const definition =
            this.definitions()[
                reportKey
            ];


        if (
            !definition
        ) {

            return {

                available:
                    false,

                reportKey,

                columns:
                    [],
            };
        }


        return {

            available:
                true,

            reportKey,

            label:
                definition.label,

            columns:
                definition.columns,
        };
    }


    static run(
        reportKey:
            string,
        input:
            any = {}
    ): ReportOutput {

        if (PhaseExtendedReportsService.supports(reportKey)) {
            return PhaseExtendedReportsService.run(reportKey, input);
        }

        if (
            !PHASE_2B_KEYS.has(
                reportKey
            )
        ) {

            return {

                available:
                    false,

                report:
                    reportKey,

                rows:
                    [],

                columns:
                    [],

                summary:
                    {},
            };
        }


        switch (
            reportKey
        ) {

            case "customerAging":
                return this.customerAging(
                    input
                );


            case "customerStatement":
                return this.customerStatement(
                    input
                );


            case "invoiceRegister":
                return this.invoiceRegister(
                    input
                );


            case "salesSummary":
                return this.salesSummary(
                    input
                );


            case "salesByCustomer":
                return this.salesByCustomer(
                    input
                );


            case "salesByProduct":
                return this.salesByProduct(
                    input
                );


            case "invoiceStatus":
                return this.invoiceStatus(
                    input
                );


            case "paymentCollection":
                return this.paymentCollection(
                    input
                );


            default:

                return {

                    available:
                        false,

                    report:
                        reportKey,

                    rows:
                        [],

                    columns:
                        [],

                    summary:
                        {},
                };
        }
    }


    /* SPECTRA_REPORTS_PHASE2B_CUSTOMER_AGING_V11_DUE_DATE_HISTORY */
    private static customerAging(input: any): ReportOutput {
        const customerId = Number(input?.customer_id || 0);
        const asOfDate = String(input?.as_of_date || "").trim();

        if (asOfDate) {
            const parsed = new Date(`${asOfDate}T00:00:00.000Z`);
            if (
                !/^\d{4}-\d{2}-\d{2}$/.test(asOfDate) ||
                !Number.isFinite(parsed.getTime()) ||
                parsed.toISOString().slice(0, 10) !== asOfDate
            ) {
                throw new Error("As-Of Date must be a valid YYYY-MM-DD date.");
            }
        }

        const customerFilter =
            Number.isInteger(customerId) && customerId > 0
                ? "AND i.customer_id = ?"
                : "";
        const params: any[] = [asOfDate, asOfDate, asOfDate, asOfDate];
        if (customerFilter) params.push(customerId);

        const rows = this.all(
            `
            /* SPECTRA_AGING_V11_SQL_BEGIN */
            WITH payment_totals AS (
                SELECT
                    ip.invoice_id,
                    ROUND(SUM(
                        CASE
                            WHEN date(ip.payment_date) <= date(COALESCE(NULLIF(?, ''), 'now'))
                            THEN COALESCE(ip.amount, 0)
                            ELSE 0
                        END
                    ), 2) AS paid_as_of,
                    ROUND(SUM(COALESCE(ip.amount, 0)), 2) AS all_recorded_payments,
                    SUM(CASE WHEN date(ip.payment_date) IS NULL THEN 1 ELSE 0 END)
                        AS undated_payment_count
                FROM invoice_payments ip
                GROUP BY ip.invoice_id
            ),
            snapshot AS (
                SELECT
                    i.id,
                    i.invoice_number,
                    i.invoice_date,
                    i.due_date,
                    ${this.customerNameSql("c")} AS customer_name,
                    ROUND(COALESCE(i.total_amount, 0), 2) AS total_amount,
                    ROUND(COALESCE(p.paid_as_of, 0), 2) AS paid_amount,
                    ROUND(COALESCE(i.total_amount, 0) - COALESCE(p.paid_as_of, 0), 2)
                        AS due_amount,
                    CASE
                        WHEN date(i.due_date) IS NULL THEN 'N/A'
                        WHEN date(i.due_date) >= date(COALESCE(NULLIF(?, ''), 'now')) THEN 0
                        ELSE CAST(
                            julianday(date(COALESCE(NULLIF(?, ''), 'now')))
                            - julianday(date(i.due_date)) AS INTEGER
                        )
                    END AS age_days,
                    ROUND(COALESCE(p.all_recorded_payments, 0) - COALESCE(i.paid_amount, 0), 2)
                        AS payment_reconciliation_difference,
                    COALESCE(p.undated_payment_count, 0) AS undated_payment_count
                FROM invoices i
                LEFT JOIN customers c ON c.id = i.customer_id
                LEFT JOIN payment_totals p ON p.invoice_id = i.id
                WHERE date(i.invoice_date) <= date(COALESCE(NULLIF(?, ''), 'now'))
                    AND LOWER(COALESCE(i.status, '')) NOT IN ('cancelled', 'canceled')
                    ${customerFilter}
            ),
            aged AS (
                SELECT s.*,
                    CASE
                        WHEN date(s.due_date) IS NULL THEN 'No Due Date'
                        WHEN s.age_days = 0 THEN 'Not Due'
                        WHEN s.age_days <= 30 THEN '1-30'
                        WHEN s.age_days <= 60 THEN '31-60'
                        WHEN s.age_days <= 90 THEN '61-90'
                        ELSE '90+'
                    END AS bucket
                FROM snapshot s
                WHERE s.due_amount > 0.005
            )
            SELECT * FROM aged
            ORDER BY
                CASE bucket
                    WHEN '90+' THEN 0
                    WHEN '61-90' THEN 1
                    WHEN '31-60' THEN 2
                    WHEN '1-30' THEN 3
                    WHEN 'Not Due' THEN 4
                    ELSE 5
                END,
                age_days DESC,
                invoice_date ASC,
                id ASC
            /* SPECTRA_AGING_V11_SQL_END */
            `,
            params
        );

        const total = rows.reduce(
            (sum, row) => sum + this.number(row.total_amount), 0
        );
        const paid = rows.reduce(
            (sum, row) => sum + this.number(row.paid_amount), 0
        );
        const due = rows.reduce(
            (sum, row) => sum + this.number(row.due_amount), 0
        );
        const missingDueDate = rows.filter(
            row => row.bucket === "No Due Date"
        ).length;
        const undatedPaymentInvoices = rows.filter(
            row => this.number(row.undated_payment_count) > 0
        ).length;
        const paymentMismatchInvoices = rows.filter(
            row => Math.abs(this.number(row.payment_reconciliation_difference)) > 0.02
        ).length;
        const paymentReviewCount = rows.filter(
            row => this.number(row.undated_payment_count) > 0 ||
                Math.abs(this.number(row.payment_reconciliation_difference)) > 0.02
        ).length;
        const cards = this.cards([
            { label: "Outstanding Invoices", value: rows.length },
            { label: "Invoice Value", value: this.money(total) },
            { label: "Paid As Of", value: this.money(paid) },
            { label: "Outstanding As Of", value: this.money(due) },
        ]);
        if (missingDueDate > 0) {
            cards.push({ label: "No Due Date (Review)", value: String(missingDueDate) });
        }
        if (paymentReviewCount > 0) {
            cards.push({
                label: "Payment Data Review",
                value: String(paymentReviewCount),
            });
        }

        return {
            available: true,
            report: "Customer Aging / Receivable Aging (Due Date)",
            rows,
            columns: this.definitions().customerAging.columns,
            summary: {
                count: rows.length,
                total_amount: total,
                paid_amount: paid,
                due_amount: due,
                as_of_date: asOfDate || "today (SQLite UTC)",
                missing_due_date_count: missingDueDate,
                undated_payment_invoice_count: undatedPaymentInvoices,
                payment_reconciliation_mismatch_count: paymentMismatchInvoices,
                historical_limitations: "Historical balance reconstructs dated payments using current invoice totals and current cancellation status; historical invoice edits and cancellation dates cannot be reconstructed.",
                cards,
            },
        };
    }

    private static customerStatement(
        input:
            any
    ): ReportOutput {

        const customerId =
            Number(
                input?.customer_id
                ||
                0
            );


        if (
            customerId <=
            0
        ) {

            throw new Error(
                "Select a customer first."
            );
        }


        const fromDate =
            String(
                input?.from_date
                ||
                ""
            ).trim();

        const toDate =
            String(
                input?.to_date
                ||
                ""
            ).trim();


        const customer =
            this.one(
                `
                SELECT
                    id,
                    name,
                    company_name,
                    COALESCE(
                        opening_balance,
                        0
                    )
                        AS opening_balance,
                    COALESCE(
                        opening_balance_type,
                        ''
                    )
                        AS opening_balance_type
                FROM customers
                WHERE id = ?
                LIMIT 1
                `,
                [
                    customerId,
                ]
            );


        if (
            !customer
        ) {

            throw new Error(
                "Customer not found."
            );
        }


        const openingAmount =
            this.number(
                customer.opening_balance
            );

        const openingType =
            String(
                customer.opening_balance_type
                ||
                ""
            ).toLowerCase();


        let openingBalance =
            (
                openingType.includes(
                    "credit"
                )
                ||
                openingType ===
                "cr"
            )
                ?
                -openingAmount
                :
                openingAmount;


        if (
            fromDate
        ) {

            const priorInvoices =
                this.one(
                    `
                    SELECT
                        COALESCE(
                            SUM(
                                i.total_amount
                            ),
                            0
                        )
                            AS amount
                    FROM invoices i
                    WHERE
                        i.customer_id = ?

                        AND
                        date(
                            i.invoice_date
                        ) < date(?)

                        AND
                        LOWER(
                            COALESCE(
                                i.status,
                                ''
                            )
                        )
                        NOT IN (
                            'cancelled',
                            'canceled'
                        )
                    `,
                    [
                        customerId,
                        fromDate,
                    ]
                );


            const priorPayments =
                this.one(
                    `
                    SELECT
                        COALESCE(
                            SUM(
                                ip.amount
                            ),
                            0
                        )
                            AS amount
                    FROM invoice_payments ip

                    INNER JOIN invoices i
                        ON i.id =
                            ip.invoice_id

                    WHERE
                        i.customer_id = ?

                        AND
                        date(
                            ip.payment_date
                        ) < date(?)

                        AND
                        LOWER(
                            COALESCE(
                                i.status,
                                ''
                            )
                        )
                        NOT IN (
                            'cancelled',
                            'canceled'
                        )
                    `,
                    [
                        customerId,
                        fromDate,
                    ]
                );


            openingBalance +=
                this.number(
                    priorInvoices?.amount
                )
                -
                this.number(
                    priorPayments?.amount
                );
        }


        const invoiceWhere:
            string[] = [
                "i.customer_id = ?",
                `
                LOWER(
                    COALESCE(
                        i.status,
                        ''
                    )
                )
                NOT IN (
                    'cancelled',
                    'canceled'
                )
                `,
            ];

        const invoiceParams:
            any[] = [
                customerId,
            ];


        if (
            fromDate
        ) {

            invoiceWhere.push(
                "date(i.invoice_date) >= date(?)"
            );

            invoiceParams.push(
                fromDate
            );
        }


        if (
            toDate
        ) {

            invoiceWhere.push(
                "date(i.invoice_date) <= date(?)"
            );

            invoiceParams.push(
                toDate
            );
        }


        const invoices =
            this.all(
                `
                SELECT
                    i.invoice_date
                        AS date,

                    'Invoice'
                        AS type,

                    i.invoice_number
                        AS reference,

                    COALESCE(
                        i.total_amount,
                        0
                    )
                        AS debit,

                    0
                        AS credit,

                    i.id
                        AS sort_id

                FROM invoices i

                WHERE
                    ${invoiceWhere.join(
                        "\nAND "
                    )}
                `,
                invoiceParams
            );


        const paymentWhere:
            string[] = [
                "i.customer_id = ?",
                `
                LOWER(
                    COALESCE(
                        i.status,
                        ''
                    )
                )
                NOT IN (
                    'cancelled',
                    'canceled'
                )
                `,
            ];

        const paymentParams:
            any[] = [
                customerId,
            ];


        if (
            fromDate
        ) {

            paymentWhere.push(
                "date(ip.payment_date) >= date(?)"
            );

            paymentParams.push(
                fromDate
            );
        }


        if (
            toDate
        ) {

            paymentWhere.push(
                "date(ip.payment_date) <= date(?)"
            );

            paymentParams.push(
                toDate
            );
        }


        const payments =
            this.all(
                `
                SELECT
                    ip.payment_date
                        AS date,

                    'Payment'
                        AS type,

                    COALESCE(
                        NULLIF(
                            ip.receipt_number,
                            ''
                        ),
                        NULLIF(
                            ip.reference,
                            ''
                        ),
                        i.invoice_number
                    )
                        AS reference,

                    0
                        AS debit,

                    COALESCE(
                        ip.amount,
                        0
                    )
                        AS credit,

                    ip.id
                        AS sort_id

                FROM invoice_payments ip

                INNER JOIN invoices i
                    ON i.id =
                        ip.invoice_id

                WHERE
                    ${paymentWhere.join(
                        "\nAND "
                    )}
                `,
                paymentParams
            );


        const events =
            [
                ...invoices,
                ...payments,
            ]
            .sort(
                (
                    a,
                    b
                ) => {

                    const dateCompare =
                        String(
                            a.date
                            ||
                            ""
                        )
                        .localeCompare(
                            String(
                                b.date
                                ||
                                ""
                            )
                        );

                    if (
                        dateCompare !==
                        0
                    ) {
                        return dateCompare;
                    }

                    return (
                        this.number(
                            a.sort_id
                        )
                        -
                        this.number(
                            b.sort_id
                        )
                    );
                }
            );


        let runningBalance =
            openingBalance;


        const rows:
            any[] = [];


        if (
            openingBalance !==
            0
            ||
            fromDate
        ) {

            rows.push({

                date:
                    fromDate
                    ||
                    "",

                type:
                    "Opening",

                reference:
                    "Opening Balance",

                debit:
                    openingBalance >= 0
                        ?
                        openingBalance
                        :
                        0,

                credit:
                    openingBalance < 0
                        ?
                        Math.abs(
                            openingBalance
                        )
                        :
                        0,

                balance:
                    openingBalance,
            });
        }


        for (
            const event
            of events
        ) {

            const debit =
                this.number(
                    event.debit
                );

            const credit =
                this.number(
                    event.credit
                );

            runningBalance +=
                debit -
                credit;


            rows.push({

                date:
                    event.date,

                type:
                    event.type,

                reference:
                    event.reference,

                debit,

                credit,

                balance:
                    runningBalance,
            });
        }


        const totalDebit =
            rows.reduce(
                (
                    sum,
                    row
                ) =>
                    sum +
                    this.number(
                        row.debit
                    ),
                0
            );

        const totalCredit =
            rows.reduce(
                (
                    sum,
                    row
                ) =>
                    sum +
                    this.number(
                        row.credit
                    ),
                0
            );


        return {

            available:
                true,

            report:
                "Customer Statement",

            rows,

            columns:
                this.definitions()
                    .customerStatement
                    .columns,

            summary: {

                count:
                    rows.length,

                debit:
                    totalDebit,

                credit:
                    totalCredit,

                closing_balance:
                    runningBalance,

                cards:
                    this.cards([
                        {
                            label:
                                "Entries",
                            value:
                                rows.length,
                        },
                        {
                            label:
                                "Debit",
                            value:
                                this.money(
                                    totalDebit
                                ),
                        },
                        {
                            label:
                                "Credit",
                            value:
                                this.money(
                                    totalCredit
                                ),
                        },
                        {
                            label:
                                "Closing Balance",
                            value:
                                this.money(
                                    runningBalance
                                ),
                        },
                    ]),
            },
        };
    }


    private static invoiceRegister(
        input:
            any
    ): ReportOutput {

        const filter =
            this.invoiceFilter(
                input,
                {
                    excludeCancelled:
                        false,
                    allowStatus:
                        true,
                }
            );


        const rows =
            this.all(
                `
                SELECT
                    i.id,
                    i.invoice_number,
                    i.invoice_date,

                    ${this.customerNameSql("c")}
                        AS customer_name,

                    COALESCE(
                        i.total_amount,
                        0
                    )
                        AS total_amount,

                    COALESCE(
                        i.paid_amount,
                        0
                    )
                        AS paid_amount,

                    COALESCE(
                        i.due_amount,
                        0
                    )
                        AS due_amount,

                    i.status

                FROM invoices i

                LEFT JOIN customers c
                    ON c.id =
                        i.customer_id

                WHERE
                    ${filter.sql}

                ORDER BY
                    i.invoice_date DESC,
                    i.id DESC
                `,
                filter.params
            );


        return this.invoiceLikeResult(
            "Invoice Register",
            "invoiceRegister",
            rows
        );
    }


    private static salesSummary(
        input:
            any
    ): ReportOutput {

        const filter =
            this.invoiceFilter(
                input,
                {
                    excludeCancelled:
                        true,
                }
            );


        const mode =
            String(
                input?.period_mode
                ||
                "daily"
            ).toLowerCase();


        const periodExpression =
            mode ===
            "monthly"
                ?
                "strftime('%Y-%m', i.invoice_date)"
                :
                "date(i.invoice_date)";


        const rows =
            this.all(
                `
                SELECT
                    ${periodExpression}
                        AS period,

                    COUNT(*)
                        AS invoice_count,

                    COALESCE(
                        SUM(
                            i.total_amount
                        ),
                        0
                    )
                        AS total_amount,

                    COALESCE(
                        SUM(
                            i.paid_amount
                        ),
                        0
                    )
                        AS paid_amount,

                    COALESCE(
                        SUM(
                            i.due_amount
                        ),
                        0
                    )
                        AS due_amount

                FROM invoices i

                WHERE
                    ${filter.sql}

                GROUP BY
                    ${periodExpression}

                ORDER BY
                    period DESC
                `,
                filter.params
            );


        const totals =
            this.totals(
                rows
            );


        return {

            available:
                true,

            report:
                "Daily / Monthly Sales Summary",

            rows,

            columns:
                this.definitions()
                    .salesSummary
                    .columns,

            summary: {

                count:
                    rows.length,

                ...totals,

                cards:
                    this.cards([
                        {
                            label:
                                mode === "monthly"
                                    ?
                                    "Months"
                                    :
                                    "Days",
                            value:
                                rows.length,
                        },
                        {
                            label:
                                "Sales",
                            value:
                                this.money(
                                    totals.total_amount
                                ),
                        },
                        {
                            label:
                                "Paid",
                            value:
                                this.money(
                                    totals.paid_amount
                                ),
                        },
                        {
                            label:
                                "Due",
                            value:
                                this.money(
                                    totals.due_amount
                                ),
                        },
                    ]),
            },
        };
    }


    private static salesByCustomer(
        input:
            any
    ): ReportOutput {

        const filter =
            this.invoiceFilter(
                input,
                {
                    excludeCancelled:
                        true,
                }
            );


        const rows =
            this.all(
                `
                SELECT
                    i.customer_id,

                    ${this.customerNameSql("c")}
                        AS customer_name,

                    COUNT(*)
                        AS invoice_count,

                    COALESCE(
                        SUM(
                            i.total_amount
                        ),
                        0
                    )
                        AS total_amount,

                    COALESCE(
                        SUM(
                            i.paid_amount
                        ),
                        0
                    )
                        AS paid_amount,

                    COALESCE(
                        SUM(
                            i.due_amount
                        ),
                        0
                    )
                        AS due_amount

                FROM invoices i

                LEFT JOIN customers c
                    ON c.id =
                        i.customer_id

                WHERE
                    ${filter.sql}

                GROUP BY
                    i.customer_id,
                    c.name,
                    c.company_name

                ORDER BY
                    total_amount DESC,
                    customer_name ASC
                `,
                filter.params
            );


        const totals =
            this.totals(
                rows
            );


        return {

            available:
                true,

            report:
                "Sales by Customer",

            rows,

            columns:
                this.definitions()
                    .salesByCustomer
                    .columns,

            summary: {

                count:
                    rows.length,

                ...totals,

                cards:
                    this.cards([
                        {
                            label:
                                "Customers",
                            value:
                                rows.length,
                        },
                        {
                            label:
                                "Sales",
                            value:
                                this.money(
                                    totals.total_amount
                                ),
                        },
                        {
                            label:
                                "Paid",
                            value:
                                this.money(
                                    totals.paid_amount
                                ),
                        },
                        {
                            label:
                                "Due",
                            value:
                                this.money(
                                    totals.due_amount
                                ),
                        },
                    ]),
            },
        };
    }


    private static salesByProduct(
        input:
            any
    ): ReportOutput {

        const filter =
            this.invoiceFilter(
                input,
                {
                    excludeCancelled:
                        true,
                }
            );


        const rows =
            this.all(
                `
                SELECT
                    COALESCE(
                        NULLIF(
                            TRIM(
                                ii.product_name
                            ),
                            ''
                        ),
                        NULLIF(
                            TRIM(
                                ii.description
                            ),
                            ''
                        ),
                        'Item'
                    )
                        AS item_name,

                    COUNT(
                        DISTINCT
                        i.id
                    )
                        AS invoice_count,

                    COALESCE(
                        SUM(
                            ii.quantity
                        ),
                        0
                    )
                        AS quantity,

                    COALESCE(
                        SUM(
                            COALESCE(ii.quantity, 0) * COALESCE(ii.unit_price, 0)
                        ),
                        0
                    )
                        AS total_amount

                FROM invoice_items ii

                INNER JOIN invoices i
                    ON i.id =
                        ii.invoice_id

                WHERE
                    ${filter.sql}

                GROUP BY
                    COALESCE(
                        NULLIF(
                            TRIM(
                                ii.product_name
                            ),
                            ''
                        ),
                        NULLIF(
                            TRIM(
                                ii.description
                            ),
                            ''
                        ),
                        'Item'
                    )

                ORDER BY
                    total_amount DESC,
                    item_name ASC
                `,
                filter.params
            );


        const quantity =
            rows.reduce(
                (
                    sum,
                    row
                ) =>
                    sum +
                    this.number(
                        row.quantity
                    ),
                0
            );


        const sales =
            rows.reduce(
                (
                    sum,
                    row
                ) =>
                    sum +
                    this.number(
                        row.total_amount
                    ),
                0
            );


        const invoiceCount =
            rows.reduce(
                (
                    sum,
                    row
                ) =>
                    sum +
                    this.number(
                        row.invoice_count
                    ),
                0
            );


        return {

            available:
                true,

            report:
                "Sales by Product / Item",

            rows,

            columns:
                this.definitions()
                    .salesByProduct
                    .columns,

            summary: {

                count:
                    rows.length,

                total_amount:
                    sales,

                cards:
                    this.cards([
                        {
                            label:
                                "Items",
                            value:
                                rows.length,
                        },
                        {
                            label:
                                "Quantity",
                            value:
                                quantity,
                        },
                        {
                            label:
                                "Invoice Links",
                            value:
                                invoiceCount,
                        },
                        {
                            label:
                                "Gross Item Value",
                            value:
                                this.money(
                                    sales
                                ),
                        },
                    ]),
            },
        };
    }


    private static invoiceStatus(
        input:
            any
    ): ReportOutput {

        const filter =
            this.invoiceFilter(
                input,
                {
                    excludeCancelled:
                        false,
                    allowStatus:
                        true,
                }
            );


        const hasStatus =
            String(
                input?.status
                ||
                ""
            ).trim();


        const statusRestriction =
            (
                !hasStatus
                ||
                hasStatus.toLowerCase() ===
                "all"
            )
                ?
                `
                AND
                LOWER(
                    COALESCE(
                        i.status,
                        ''
                    )
                )
                IN (
                    'paid',
                    'unpaid',
                    'partial'
                )
                `
                :
                "";


        const rows =
            this.all(
                `
                SELECT
                    i.id,
                    i.invoice_number,
                    i.invoice_date,

                    ${this.customerNameSql("c")}
                        AS customer_name,

                    COALESCE(
                        i.total_amount,
                        0
                    )
                        AS total_amount,

                    COALESCE(
                        i.paid_amount,
                        0
                    )
                        AS paid_amount,

                    COALESCE(
                        i.due_amount,
                        0
                    )
                        AS due_amount,

                    i.status

                FROM invoices i

                LEFT JOIN customers c
                    ON c.id =
                        i.customer_id

                WHERE
                    ${filter.sql}

                    ${statusRestriction}

                ORDER BY
                    i.invoice_date DESC,
                    i.id DESC
                `,
                filter.params
            );


        return this.invoiceLikeResult(
            "Paid / Unpaid / Partial Invoice Report",
            "invoiceStatus",
            rows
        );
    }


    private static paymentCollection(
        input:
            any
    ): ReportOutput {

        const where:
            string[] = [
                "1 = 1",
            ];

        const params:
            any[] = [];


        const customerId =
            Number(
                input?.customer_id
                ||
                0
            );

        if (
            customerId >
            0
        ) {

            where.push(
                "i.customer_id = ?"
            );

            params.push(
                customerId
            );
        }


        const fromDate =
            String(
                input?.from_date
                ||
                ""
            ).trim();

        if (
            fromDate
        ) {

            where.push(
                "date(ip.payment_date) >= date(?)"
            );

            params.push(
                fromDate
            );
        }


        const toDate =
            String(
                input?.to_date
                ||
                ""
            ).trim();

        if (
            toDate
        ) {

            where.push(
                "date(ip.payment_date) <= date(?)"
            );

            params.push(
                toDate
            );
        }


        const method =
            String(
                input?.payment_method
                ||
                ""
            ).trim();

        if (
            method
            &&
            method.toLowerCase() !==
            "all"
        ) {

            where.push(
                "LOWER(ip.payment_method) = LOWER(?)"
            );

            params.push(
                method
            );
        }


        const rows =
            this.all(
                `
                SELECT
                    ip.id,

                    ip.payment_date,

                    COALESCE(
                        NULLIF(
                            ip.receipt_number,
                            ''
                        ),
                        NULLIF(
                            ip.reference,
                            ''
                        ),
                        ''
                    )
                        AS receipt_number,

                    ${this.customerNameSql("c")}
                        AS customer_name,

                    i.invoice_number,

                    ip.payment_method,

                    COALESCE(
                        ip.amount,
                        0
                    )
                        AS amount,

                    COALESCE(
                        ip.amount,
                        0
                    )
                        AS total_amount,

                    COALESCE(
                        ip.amount,
                        0
                    )
                        AS paid_amount,

                    0
                        AS due_amount

                FROM invoice_payments ip

                INNER JOIN invoices i
                    ON i.id =
                        ip.invoice_id

                LEFT JOIN customers c
                    ON c.id =
                        i.customer_id

                WHERE
                    ${where.join(
                        "\nAND "
                    )}

                ORDER BY
                    ip.payment_date DESC,
                    ip.id DESC
                `,
                params
            );


        const total =
            rows.reduce(
                (
                    sum,
                    row
                ) =>
                    sum +
                    this.number(
                        row.amount
                    ),
                0
            );


        const customers =
            new Set(
                rows.map(
                    row =>
                        String(
                            row.customer_name
                            ||
                            ""
                        )
                )
                .filter(
                    Boolean
                )
            );


        const methods =
            new Set(
                rows.map(
                    row =>
                        String(
                            row.payment_method
                            ||
                            ""
                        )
                )
                .filter(
                    Boolean
                )
            );


        return {

            available:
                true,

            report:
                "Customer Payment Collection Report",

            rows,

            columns:
                this.definitions()
                    .paymentCollection
                    .columns,

            summary: {

                count:
                    rows.length,

                total_amount:
                    total,

                paid_amount:
                    total,

                due_amount:
                    0,

                cards:
                    this.cards([
                        {
                            label:
                                "Receipts",
                            value:
                                rows.length,
                        },
                        {
                            label:
                                "Collected",
                            value:
                                this.money(
                                    total
                                ),
                        },
                        {
                            label:
                                "Customers",
                            value:
                                customers.size,
                        },
                        {
                            label:
                                "Methods",
                            value:
                                methods.size,
                        },
                    ]),
            },
        };
    }


    private static totals(
        rows:
            any[]
    ) {

        return {

            total_amount:
                rows.reduce(
                    (
                        sum,
                        row
                    ) =>
                        sum +
                        this.number(
                            row.total_amount
                        ),
                    0
                ),

            paid_amount:
                rows.reduce(
                    (
                        sum,
                        row
                    ) =>
                        sum +
                        this.number(
                            row.paid_amount
                        ),
                    0
                ),

            due_amount:
                rows.reduce(
                    (
                        sum,
                        row
                    ) =>
                        sum +
                        this.number(
                            row.due_amount
                        ),
                    0
                ),
        };
    }


    private static invoiceLikeResult(
        label:
            string,
        definitionKey:
            string,
        rows:
            any[]
    ): ReportOutput {

        const totals =
            this.totals(
                rows
            );


        return {

            available:
                true,

            report:
                label,

            rows,

            columns:
                this.definitions()[
                    definitionKey
                ].columns,

            summary: {

                count:
                    rows.length,

                ...totals,

                cards:
                    this.cards([
                        {
                            label:
                                "Invoices",
                            value:
                                rows.length,
                        },
                        {
                            label:
                                "Total",
                            value:
                                this.money(
                                    totals.total_amount
                                ),
                        },
                        {
                            label:
                                "Paid",
                            value:
                                this.money(
                                    totals.paid_amount
                                ),
                        },
                        {
                            label:
                                "Due",
                            value:
                                this.money(
                                    totals.due_amount
                                ),
                        },
                    ]),
            },
        };
    }
}


export default RemainingReportsService;
