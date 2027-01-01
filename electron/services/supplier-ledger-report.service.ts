import {
    getDb,
} from "../db/database";


/* ==========================================================
   SPECTRA_SUPPLIER_LEDGER_CANONICAL_V1
========================================================== */


export class SupplierLedgerReportService {


    private static tableExists(
        name:
            string
    ):
        boolean {

        const row =
            getDb()
                .prepare(`
                    SELECT 1

                    FROM sqlite_master

                    WHERE
                        type = 'table'
                        AND
                        name = ?

                    LIMIT 1
                `)
                .get(
                    name
                );

        return Boolean(
            row
        );
    }



    private static supplierInvoiceColumns():
        Set<string> {

        const rows =
            getDb()
                .prepare(`
                    PRAGMA table_info(
                        supplier_invoices
                    )
                `)
                .all() as any[];


        return new Set(
            rows.map(
                row =>
                    String(
                        row?.name
                        ??
                        ""
                    )
            )
        );
    }



    static suppliers(): any[] {

        return getDb()
            .prepare(`
                SELECT
                    id,

                    name,

                    company_name,

                    mobile

                FROM suppliers

                ORDER BY
                    COALESCE(
                        NULLIF(
                            TRIM(
                                company_name
                            ),
                            ''
                        ),
                        name
                    ),
                    id
            `)
            .all();
    }



    static ledger(
        input:
            any
    ): any[] {

        const supplierId =
            Number(
                input?.supplier_id
                ??
                0
            );


        if (
            !Number.isInteger(
                supplierId
            )
            ||
            supplierId <= 0
        ) {

            return [];
        }


        const db =
            getDb();


        if (
            !this.tableExists(
                "supplier_invoices"
            )
        ) {

            return [];
        }


        const columns =
            this.supplierInvoiceColumns();


        for (
            const required
            of [
                "id",
                "supplier_id",
                "invoice_number",
                "invoice_date",
            ]
        ) {

            if (
                !columns.has(
                    required
                )
            ) {

                throw new Error(
                    `Supplier Invoice report requires column: ${required}`
                );
            }
        }


        const totalColumn =
            columns.has(
                "invoice_total"
            )
                ? "invoice_total"

                : columns.has(
                    "total_amount"
                )
                    ? "total_amount"

                    : columns.has(
                        "reference_total"
                    )
                        ? "reference_total"

                        : null;


        if (
            !totalColumn
        ) {

            throw new Error(
                "Supplier Invoice total column was not found."
            );
        }


        const statusExpression =
            columns.has(
                "status"
            )
                ? "COALESCE(si.status,'')"

                : "'Open'";


        const hasAllocation =
            this.tableExists(
                "supplier_invoice_payment_allocations"
            );


        const hasPayments =
            this.tableExists(
                "supplier_payments"
            );


        const paidExpression =
            hasAllocation
            &&
            hasPayments

                ? `
                    COALESCE(
                        (
                            SELECT
                                SUM(
                                    allocation.amount
                                )

                            FROM
                                supplier_invoice_payment_allocations
                                    allocation

                            INNER JOIN
                                supplier_payments
                                    payment

                                ON payment.id =
                                    allocation.supplier_payment_id

                            WHERE
                                allocation.supplier_invoice_id =
                                    si.id

                                AND
                                payment.status =
                                    'Posted'

                                AND
                                (
                                    (
                                        LOWER(
                                            COALESCE(
                                                payment.payment_method,
                                                ''
                                            )
                                        )
                                        NOT LIKE '%cheque%'

                                        AND

                                        LOWER(
                                            COALESCE(
                                                payment.payment_method,
                                                ''
                                            )
                                        )
                                        NOT LIKE '%check%'
                                    )

                                    OR

                                    (
                                        (
                                            LOWER(
                                                COALESCE(
                                                    payment.payment_method,
                                                    ''
                                                )
                                            )
                                            LIKE '%cheque%'

                                            OR

                                            LOWER(
                                                COALESCE(
                                                    payment.payment_method,
                                                    ''
                                                )
                                            )
                                            LIKE '%check%'
                                        )

                                        AND

                                        payment.cheque_status
                                            IN (
                                                'Issued',
                                                'Cleared'
                                            )
                                    )
                                )
                        ),
                        0
                    )
                `

                : "0";


        const sql =
            `
                WITH ledger_rows AS
                (
                    SELECT
                        si.id,

                        si.invoice_number,

                        si.invoice_date,

                        ROUND(
                            COALESCE(
                                si.${totalColumn},
                                0
                            ),
                            2
                        ) AS total_amount,

                        ROUND(
                            ${paidExpression},
                            2
                        ) AS paid_amount,

                        ${statusExpression}
                            AS status

                    FROM supplier_invoices si

                    WHERE
                        si.supplier_id = ?
                )

                SELECT
                    id,

                    invoice_number,

                    invoice_date,

                    total_amount,

                    paid_amount,

                    ROUND(
                        CASE
                            WHEN
                                total_amount
                                -
                                paid_amount
                                >
                                0

                            THEN
                                total_amount
                                -
                                paid_amount

                            ELSE
                                0
                        END,
                        2
                    ) AS due_amount,

                    status

                FROM ledger_rows

                ORDER BY
                    date(
                        invoice_date
                    ),
                    id
            `;


        return db
            .prepare(
                sql
            )
            .all(
                supplierId
            ) as any[];
    }



    static saveLedger(
        input:
            any
    ): any {

        return {
            success:
                true,

            data:
                input
                ??
                {},
        };
    }


}


export default SupplierLedgerReportService;
