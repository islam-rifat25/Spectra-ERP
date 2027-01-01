import {
    getDb,
} from "../db/database";

import SupplierInvoiceApSettlementService
    from "./supplier-invoice-ap-settlement.service";


/* ============================================================
   SPECTRA SUPPLIER INVOICE AP AGING & PAYMENT DUE REPORT V1
============================================================ */


type AgingBucket =
    "Current" |
    "1-30 Days" |
    "31-60 Days" |
    "61-90 Days" |
    "91+ Days" |
    "No Due Date";


export class SupplierInvoiceApAgingService {


    private static money(
        value:
            unknown
    ):
        number {

        const n =
            Number(
                value
                ??
                0
            );

        return Number.isFinite(
            n
        )
            ? Number(
                n.toFixed(
                    2
                )
            )
            : 0;
    }


    private static text(
        value:
            unknown
    ):
        string {

        return String(
            value
            ??
            ""
        ).trim();
    }


    private static integer(
        value:
            unknown
    ):
        number {

        const n =
            Number(
                value
            );

        return Number.isInteger(
            n
        )
            ? n
            : 0;
    }


    private static today():
        string {

        return new Date()
            .toISOString()
            .slice(
                0,
                10
            );
    }


    private static date(
        value:
            unknown
    ):
        string {

        const text =
            this.text(
                value
            );

        if (
            !/^\d{4}-\d{2}-\d{2}$/
                .test(
                    text
                )
        ) {
            throw new Error(
                "A valid As Of date is required."
            );
        }

        return text;
    }


    private static days(
        fromDate:
            string,
        toDate:
            string
    ):
        number {

        const from =
            Date.parse(
                `${fromDate}T00:00:00Z`
            );

        const to =
            Date.parse(
                `${toDate}T00:00:00Z`
            );

        if (
            !Number.isFinite(
                from
            )
            ||
            !Number.isFinite(
                to
            )
        ) {
            return 0;
        }

        return Math.round(
            (
                to
                -
                from
            )
            /
            86400000
        );
    }


    private static bucket(
        dueDate:
            string |
            null,
        asOf:
            string
    ):
        {
            bucket:
                AgingBucket;

            days_overdue:
                number;

            days_until_due:
                number;
        } {

        if (
            !dueDate
            ||
            !/^\d{4}-\d{2}-\d{2}$/
                .test(
                    dueDate
                )
        ) {
            return {
                bucket:
                    "No Due Date",

                days_overdue:
                    0,

                days_until_due:
                    0,
            };
        }

        const age =
            this.days(
                dueDate,
                asOf
            );

        if (
            age <=
            0
        ) {
            return {
                bucket:
                    "Current",

                days_overdue:
                    0,

                days_until_due:
                    Math.max(
                        0,
                        -age
                    ),
            };
        }

        if (
            age <=
            30
        ) {
            return {
                bucket:
                    "1-30 Days",

                days_overdue:
                    age,

                days_until_due:
                    0,
            };
        }

        if (
            age <=
            60
        ) {
            return {
                bucket:
                    "31-60 Days",

                days_overdue:
                    age,

                days_until_due:
                    0,
            };
        }

        if (
            age <=
            90
        ) {
            return {
                bucket:
                    "61-90 Days",

                days_overdue:
                    age,

                days_until_due:
                    0,
            };
        }

        return {
            bucket:
                "91+ Days",

            days_overdue:
                age,

            days_until_due:
                0,
        };
    }


    static lookups() {

        return {
            suppliers:
                getDb()
                    .prepare(`
                        SELECT
                            id,
                            supplier_code,
                            name,
                            company_name
                        FROM suppliers
                        WHERE COALESCE(is_active,1)=1
                        ORDER BY COALESCE(company_name,name),id
                    `)
                    .all(),
        };
    }


    static report(
        input:
            any =
                {}
    ) {

        const asOf =
            this.date(
                input?.as_of_date
                ||
                this.today()
            );

        const supplierId =
            this.integer(
                input?.supplier_id
            );

        const view =
            this.text(
                input?.view
            )
            ||
            "All";

        const search =
            this.text(
                input?.search
            );

        const sourceRows =
            SupplierInvoiceApSettlementService
                .list({
                    search,

                    view:
                        "All",
                }) as any[];

        let rows =
            sourceRows
                .filter(
                    (
                        row:
                            any
                    ) =>
                        String(
                            row.status
                        ) !==
                        "Cancelled"
                )
                .filter(
                    (
                        row:
                            any
                    ) =>
                        supplierId <=
                        0
                        ||
                        Number(
                            row.supplier_id
                        ) ===
                        supplierId
                )
                .map(
                    (
                        row:
                            any
                    ) => {

                        const aging =
                            this.bucket(
                                this.text(
                                    row.due_date
                                )
                                ||
                                null,

                                asOf
                            );

                        const apOutstanding =
                            this.money(
                                row.recognized_ap_outstanding
                            );

                        const authorizedPending =
                            this.money(
                                Math.min(
                                    apOutstanding,
                                    Number(
                                        row.authorization_remaining
                                        ??
                                        0
                                    )
                                )
                            );

                        const unapprovedAp =
                            this.money(
                                Math.max(
                                    0,
                                    apOutstanding
                                    -
                                    authorizedPending
                                )
                            );

                        const varianceHold =
                            this.money(
                                row.variance_hold
                            );

                        return {
                            ...row,

                            as_of_date:
                                asOf,

                            aging_bucket:
                                aging.bucket,

                            days_overdue:
                                aging.days_overdue,

                            days_until_due:
                                aging.days_until_due,

                            ap_outstanding:
                                apOutstanding,

                            authorized_pending:
                                authorizedPending,

                            unapproved_ap:
                                unapprovedAp,

                            variance_hold:
                                varianceHold,

                            due_soon:
                                aging.bucket ===
                                "Current"
                                &&
                                aging.days_until_due >=
                                0
                                &&
                                aging.days_until_due <=
                                7,

                            overdue:
                                aging.days_overdue >
                                0,
                        };
                    }
                );


        if (
            view ===
            "Overdue"
        ) {

            rows =
                rows.filter(
                    (
                        row:
                            any
                    ) =>
                        row.overdue
                        &&
                        row.ap_outstanding >
                        0.01
                );
        }
        else if (
            view ===
            "Due in 7 Days"
        ) {

            rows =
                rows.filter(
                    (
                        row:
                            any
                    ) =>
                        row.due_soon
                        &&
                        row.ap_outstanding >
                        0.01
                );
        }
        else if (
            view ===
            "Variance Hold"
        ) {

            rows =
                rows.filter(
                    (
                        row:
                            any
                    ) =>
                        row.variance_hold >
                        0.01
                );
        }
        else if (
            [
                "Current",
                "1-30 Days",
                "31-60 Days",
                "61-90 Days",
                "91+ Days",
                "No Due Date",
            ].includes(
                view
            )
        ) {

            rows =
                rows.filter(
                    (
                        row:
                            any
                    ) =>
                        row.aging_bucket ===
                        view
                        &&
                        row.ap_outstanding >
                        0.01
                );
        }
        else {

            rows =
                rows.filter(
                    (
                        row:
                            any
                    ) =>
                        row.ap_outstanding >
                        0.01
                        ||
                        row.variance_hold >
                        0.01
                );
        }


        const bucketOrder:
            AgingBucket[] =
                [
                    "Current",
                    "1-30 Days",
                    "31-60 Days",
                    "61-90 Days",
                    "91+ Days",
                    "No Due Date",
                ];


        const bucketTotals =
            bucketOrder.map(
                (
                    bucket
                ) => {

                    const bucketRows =
                        rows.filter(
                            (
                                row:
                                    any
                            ) =>
                                row.aging_bucket ===
                                bucket
                                &&
                                row.ap_outstanding >
                                0.01
                        );

                    return {
                        bucket,

                        invoice_count:
                            bucketRows.length,

                        amount:
                            this.money(
                                bucketRows.reduce(
                                    (
                                        sum:
                                            number,
                                        row:
                                            any
                                    ) =>
                                        sum
                                        +
                                        row.ap_outstanding,
                                    0
                                )
                            ),
                    };
                }
            );


        const supplierMap =
            new Map<
                number,
                any
            >();


        for (
            const row
            of rows
        ) {

            const id =
                Number(
                    row.supplier_id
                );

            if (
                !supplierMap.has(
                    id
                )
            ) {

                supplierMap.set(
                    id,
                    {
                        supplier_id:
                            id,

                        supplier_code:
                            row.supplier_code,

                        supplier_name:
                            row.supplier_name,

                        supplier_company:
                            row.supplier_company,

                        invoice_count:
                            0,

                        ap_outstanding:
                            0,

                        authorized_pending:
                            0,

                        variance_hold:
                            0,

                        current:
                            0,

                        days_1_30:
                            0,

                        days_31_60:
                            0,

                        days_61_90:
                            0,

                        days_91_plus:
                            0,

                        no_due_date:
                            0,
                    }
                );
            }


            const summary =
                supplierMap.get(
                    id
                );

            summary.invoice_count +=
                1;

            summary.ap_outstanding =
                this.money(
                    summary.ap_outstanding
                    +
                    row.ap_outstanding
                );

            summary.authorized_pending =
                this.money(
                    summary.authorized_pending
                    +
                    row.authorized_pending
                );

            summary.variance_hold =
                this.money(
                    summary.variance_hold
                    +
                    row.variance_hold
                );


            if (
                row.aging_bucket ===
                "Current"
            ) {
                summary.current =
                    this.money(
                        summary.current
                        +
                        row.ap_outstanding
                    );
            }
            else if (
                row.aging_bucket ===
                "1-30 Days"
            ) {
                summary.days_1_30 =
                    this.money(
                        summary.days_1_30
                        +
                        row.ap_outstanding
                    );
            }
            else if (
                row.aging_bucket ===
                "31-60 Days"
            ) {
                summary.days_31_60 =
                    this.money(
                        summary.days_31_60
                        +
                        row.ap_outstanding
                    );
            }
            else if (
                row.aging_bucket ===
                "61-90 Days"
            ) {
                summary.days_61_90 =
                    this.money(
                        summary.days_61_90
                        +
                        row.ap_outstanding
                    );
            }
            else if (
                row.aging_bucket ===
                "91+ Days"
            ) {
                summary.days_91_plus =
                    this.money(
                        summary.days_91_plus
                        +
                        row.ap_outstanding
                    );
            }
            else {
                summary.no_due_date =
                    this.money(
                        summary.no_due_date
                        +
                        row.ap_outstanding
                    );
            }
        }


        const supplierSummary =
            Array.from(
                supplierMap.values()
            ).sort(
                (
                    a:
                        any,
                    b:
                        any
                ) =>
                    Number(
                        b.ap_outstanding
                    )
                    -
                    Number(
                        a.ap_outstanding
                    )
            );


        const totalAp =
            this.money(
                rows.reduce(
                    (
                        sum:
                            number,
                        row:
                            any
                    ) =>
                        sum
                        +
                        row.ap_outstanding,
                    0
                )
            );


        const totalAuthorized =
            this.money(
                rows.reduce(
                    (
                        sum:
                            number,
                        row:
                            any
                    ) =>
                        sum
                        +
                        row.authorized_pending,
                    0
                )
            );


        const totalVariance =
            this.money(
                rows.reduce(
                    (
                        sum:
                            number,
                        row:
                            any
                    ) =>
                        sum
                        +
                        row.variance_hold,
                    0
                )
            );


        return {
            as_of_date:
                asOf,

            summary:
                {
                    invoice_count:
                        rows.filter(
                            (
                                row:
                                    any
                            ) =>
                                row.ap_outstanding >
                                0.01
                        ).length,

                    total_ap_outstanding:
                        totalAp,

                    authorized_pending:
                        totalAuthorized,

                    unapproved_ap:
                        this.money(
                            Math.max(
                                0,
                                totalAp
                                -
                                totalAuthorized
                            )
                        ),

                    overdue_ap:
                        this.money(
                            rows
                                .filter(
                                    (
                                        row:
                                            any
                                    ) =>
                                        row.overdue
                                )
                                .reduce(
                                    (
                                        sum:
                                            number,
                                        row:
                                            any
                                    ) =>
                                        sum
                                        +
                                        row.ap_outstanding,
                                    0
                                )
                        ),

                    due_7_days:
                        this.money(
                            rows
                                .filter(
                                    (
                                        row:
                                            any
                                    ) =>
                                        row.due_soon
                                )
                                .reduce(
                                    (
                                        sum:
                                            number,
                                        row:
                                            any
                                    ) =>
                                        sum
                                        +
                                        row.ap_outstanding,
                                    0
                                )
                        ),

                    variance_hold:
                        totalVariance,
                },

            bucket_totals:
                bucketTotals,

            supplier_summary:
                supplierSummary,

            rows:
                rows.sort(
                    (
                        a:
                            any,
                        b:
                            any
                    ) => {

                        const aDue =
                            this.text(
                                a.due_date
                            )
                            ||
                            "9999-12-31";

                        const bDue =
                            this.text(
                                b.due_date
                            )
                            ||
                            "9999-12-31";

                        return aDue.localeCompare(
                            bDue
                        )
                        ||
                        Number(
                            a.id
                        )
                        -
                        Number(
                            b.id
                        );
                    }
                ),
        };
    }
}


export default SupplierInvoiceApAgingService;