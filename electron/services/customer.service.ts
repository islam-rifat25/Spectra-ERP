import { AccountingCoreService } from "./accounting-core.service";
import {
    getDb,
    logAudit,
} from "../db/database";

const db = getDb();


export interface CustomerRow {

    id: number;

    customer_code: string | null;

    name: string;

    company_name: string | null;
    contact_person: string | null;

    address: string | null;

    mobile: string | null;
    alternate_mobile: string | null;

    email: string | null;
    website: string | null;

    billing_address: string | null;
    delivery_address: string | null;

    district: string | null;
    area: string | null;
    postal_code: string | null;

    customer_type: string;

    trade_license: string | null;
    tin_no: string | null;
    vat_no: string | null;
    nid: string | null;

    opening_balance: number;
    opening_balance_type: string;

    credit_limit: number;
    default_discount: number;

    preferred_payment_method: string;

    assigned_sales_person: number | null;

    tags: string | null;
    notes: string | null;

    is_active: number;

    created_by: number | null;
    updated_by: number | null;

    created_at: string;
    updated_at: string;
}


export interface CustomerListItem
    extends CustomerRow {

    total_invoices: number;

    total_billed: number;
    total_due: number;
    total_paid: number;

    created_by_name?: string | null;
    updated_by_name?: string | null;
}


export class CustomerService {

    private static db() {
        return db;
    }


    /* ========================================================
       CREATE
    ======================================================== */

    static create(
        payload: Partial<CustomerRow>
    ): number {
        /* SPECTRA_OPENING_CUSTOMER_WRITERS_V6B3A */

        const __v6b3aDb =
            this.db();


        const __v6b3aRun =
            __v6b3aDb.transaction(
                () => {


            const nextRow =
                this.db()
                    .prepare(`
                        SELECT
                            COALESCE(MAX(id), 0) + 1
                            AS next_id
                        FROM customers
                    `)
                    .get() as {
                        next_id: number
                    };

            const customerCode =
                payload.customer_code?.trim() ||
                `CUS-${String(
                    nextRow.next_id
                ).padStart(5, "0")}`;

            const address =
                payload.address ??
                payload.billing_address ??
                null;

            const stmt =
                this.db().prepare(`
                    INSERT INTO customers
                    (
                        customer_code,

                        name,
                        company_name,
                        contact_person,

                        address,

                        mobile,
                        alternate_mobile,

                        email,
                        website,

                        billing_address,
                        delivery_address,

                        district,
                        area,
                        postal_code,

                        customer_type,

                        trade_license,
                        tin_no,
                        vat_no,
                        nid,

                        opening_balance,
                        opening_balance_type,

                        credit_limit,
                        default_discount,

                        preferred_payment_method,

                        assigned_sales_person,

                        tags,
                        notes,

                        is_active,

                        created_by,
                        updated_by
                    )
                    VALUES
                    (
                        @customer_code,

                        @name,
                        @company_name,
                        @contact_person,

                        @address,

                        @mobile,
                        @alternate_mobile,

                        @email,
                        @website,

                        @billing_address,
                        @delivery_address,

                        @district,
                        @area,
                        @postal_code,

                        @customer_type,

                        @trade_license,
                        @tin_no,
                        @vat_no,
                        @nid,

                        @opening_balance,
                        @opening_balance_type,

                        @credit_limit,
                        @default_discount,

                        @preferred_payment_method,

                        @assigned_sales_person,

                        @tags,
                        @notes,

                        @is_active,

                        @created_by,
                        @updated_by
                    )
                `);

            const result = stmt.run({

                customer_code:
                    customerCode,

                name:
                    payload.name?.trim() ?? "",

                company_name:
                    payload.company_name ?? null,

                contact_person:
                    payload.contact_person ?? null,

                address,

                mobile:
                    payload.mobile ?? null,

                alternate_mobile:
                    payload.alternate_mobile ?? null,

                email:
                    payload.email ?? null,

                website:
                    payload.website ?? null,

                billing_address:
                    payload.billing_address ??
                    address,

                delivery_address:
                    payload.delivery_address ??
                    address,

                district:
                    payload.district ?? null,

                area:
                    payload.area ?? null,

                postal_code:
                    payload.postal_code ?? null,

                customer_type:
                    payload.customer_type ??
                    "Factory",

                trade_license:
                    payload.trade_license ?? null,

                tin_no:
                    payload.tin_no ?? null,

                vat_no:
                    payload.vat_no ?? null,

                nid:
                    payload.nid ?? null,

                opening_balance:
                    Number(
                        payload.opening_balance ?? 0
                    ),

                opening_balance_type:
                    payload.opening_balance_type ??
                    "Due",

                credit_limit:
                    Number(
                        payload.credit_limit ?? 0
                    ),

                default_discount:
                    Number(
                        payload.default_discount ?? 0
                    ),

                preferred_payment_method:
                    payload.preferred_payment_method ??
                    "Cash",

                assigned_sales_person:
                    payload.assigned_sales_person ??
                    null,

                tags:
                    payload.tags ?? null,

                notes:
                    payload.notes ?? null,

                is_active:
                    payload.is_active === 0
                        ? 0
                        : 1,

                created_by:
                    payload.created_by ?? null,

                updated_by:
                    payload.updated_by ?? null,
            });

            const id =
                Number(result.lastInsertRowid);

            logAudit(
                payload.created_by ?? null,
                "CREATE",
                "CRM",
                `Customer created: ${customerCode}`
            );

            AccountingCoreService
                    .syncOpeningCustomerSource(
                        id
                    );


                return id;
        
                }
            );


        return __v6b3aRun();
    }


    /* ========================================================
       LIST / SEARCH
    ======================================================== */

    static list(
        filters?: {
            search?: string;
            customer_type?: string;
            is_active?: number;
        }
    ): CustomerListItem[] {

        const conditions: string[] = [];

        const params:
            Record<string, unknown> = {};

        if (filters?.search?.trim()) {

            conditions.push(`
                (
                    c.customer_code LIKE @search
                    OR c.name LIKE @search
                    OR c.mobile LIKE @search
                    OR c.company_name LIKE @search
                    OR c.email LIKE @search
                )
            `);

            params.search =
                `%${filters.search.trim()}%`;
        }

        if (filters?.customer_type) {

            conditions.push(
                "c.customer_type = @customer_type"
            );

            params.customer_type =
                filters.customer_type;
        }

        if (
            filters?.is_active !== undefined
        ) {

            conditions.push(
                "c.is_active = @is_active"
            );

            params.is_active =
                filters.is_active;
        }

        const where =
            conditions.length
                ? `WHERE ${conditions.join(" AND ")}`
                : "";

        return this.db()
            .prepare(`
                SELECT

                    c.*,

                    COALESCE(
                        MAX(created_user.full_name),
                        MAX(created_user.username)
                    ) AS created_by_name,

                    COALESCE(
                        MAX(updated_user.full_name),
                        MAX(updated_user.username)
                    ) AS updated_by_name,

                    COALESCE(
                        COUNT(DISTINCT i.id),
                        0
                    ) AS total_invoices,

                    COALESCE(
                        SUM(i.total_amount),
                        0
                    ) AS total_billed,

                    COALESCE(
                        SUM(i.paid_amount),
                        0
                    ) AS total_paid,

                    (
                        COALESCE(
                            SUM(
                                CASE
                                    WHEN (
                                        COALESCE(i.total_amount, 0) -
                                        COALESCE(i.paid_amount, 0)
                                    ) > 0
                                    THEN (
                                        COALESCE(i.total_amount, 0) -
                                        COALESCE(i.paid_amount, 0)
                                    )
                                    ELSE 0
                                END
                            ),
                            0
                        )
                        +
                        CASE
                            WHEN c.opening_balance_type = 'Due'
                            THEN COALESCE(c.opening_balance,0)
                            ELSE 0
                        END
                    ) AS total_due

                FROM customers c

                LEFT JOIN invoices i
                    ON i.customer_id = c.id


                LEFT JOIN users created_user
                    ON created_user.id =
                        c.created_by

                LEFT JOIN users updated_user
                    ON updated_user.id =
                        c.updated_by

                ${where}

                GROUP BY c.id

                ORDER BY
                    c.is_active DESC,
                    c.name ASC
            `)
            .all(params) as CustomerListItem[];
    }


    static getAll(): CustomerListItem[] {
        return this.list();
    }


    static search(
        filters?: {
            search?: string;
            customer_type?: string;
            is_active?: number;
        }
    ): CustomerListItem[] {
        return this.list(filters);
    }


    /* ========================================================
       GET ONE
    ======================================================== */

    static getById(
        id: number
    ): CustomerRow | null {

        return (
            this.db()
                .prepare(`
                    SELECT *
                    FROM customers
                    WHERE id = ?
                `)
                .get(id) as CustomerRow | undefined
        ) ?? null;
    }


    /* ========================================================
       UPDATE
    ======================================================== */

    static update(
        payload:
            Partial<CustomerRow> & {
                id: number;
            }
    ): boolean {
        /* SPECTRA_OPENING_CUSTOMER_WRITERS_V6B3A */

        const __v6b3aDb =
            this.db();


        const __v6b3aRun =
            __v6b3aDb.transaction(
                () => {


            const existing =
                this.getById(payload.id);

            if (!existing) {
                return false;
            }

            const next = {
                ...existing,
                ...payload,
            };

            const result =
                this.db()
                    .prepare(`
                        UPDATE customers
                        SET
                            customer_code = @customer_code,

                            name = @name,
                            company_name = @company_name,
                            contact_person = @contact_person,

                            address = @address,

                            mobile = @mobile,
                            alternate_mobile = @alternate_mobile,

                            email = @email,
                            website = @website,

                            billing_address = @billing_address,
                            delivery_address = @delivery_address,

                            district = @district,
                            area = @area,
                            postal_code = @postal_code,

                            customer_type = @customer_type,

                            trade_license = @trade_license,
                            tin_no = @tin_no,
                            vat_no = @vat_no,
                            nid = @nid,

                            opening_balance = @opening_balance,
                            opening_balance_type = @opening_balance_type,

                            credit_limit = @credit_limit,
                            default_discount = @default_discount,

                            preferred_payment_method =
                                @preferred_payment_method,

                            assigned_sales_person =
                                @assigned_sales_person,

                            tags = @tags,
                            notes = @notes,

                            is_active = @is_active,

                            updated_by = @updated_by,

                            updated_at = datetime('now')

                        WHERE id = @id
                    `)
                    .run(next);

            if (result.changes > 0) {

                logAudit(
                    payload.updated_by ?? null,
                    "UPDATE",
                    "CRM",
                    `Customer updated: ${next.customer_code ?? next.id}`
                );

                AccountingCoreService
                        .syncOpeningCustomerSource(
                            payload.id
                        );


                    return true;
            }

            return false;
        
                }
            );


        return __v6b3aRun();
    }


    /* ========================================================
       DEACTIVATE
    ======================================================== */

    static deactivate(
        id: number
    ): boolean {

        const result =
            this.db()
                .prepare(`
                    UPDATE customers
                    SET
                        is_active = 0,
                        updated_at = datetime('now')
                    WHERE id = ?
                `)
                .run(id);

        return result.changes > 0;
    }


    /* ========================================================
   DELETE
======================================================== */

    static delete(
        id: number
    ): boolean {
        /* SPECTRA_OPENING_CUSTOMER_WRITERS_V6B3A */

        const __v6b3aDb =
            this.db();


        const __v6b3aRun =
            __v6b3aDb.transaction(
                () => {


            const database =
                this.db();


            const customer =
                this.getById(id);


            if (!customer) {

                throw new Error(
                    "Customer was not found."
                );
            }


            const invoiceCount =
                Number(
                    (
                        database.prepare(`
                            SELECT COUNT(*) AS count
                            FROM invoices
                            WHERE customer_id = ?
                        `)
                        .get(id) as {
                            count: number;
                        }
                    )?.count ?? 0
                );


            const jobCount =
                Number(
                    (
                        database.prepare(`
                            SELECT COUNT(*) AS count
                            FROM jobs
                            WHERE customer_id = ?
                        `)
                        .get(id) as {
                            count: number;
                        }
                    )?.count ?? 0
                );


            if (
                invoiceCount > 0 ||
                jobCount > 0
            ) {

                throw new Error(
                    "This customer has linked invoices or work orders. Deactivate the customer instead of deleting it."
                );
            }


            const result =
                database.prepare(`
                    DELETE FROM customers
                    WHERE id = ?
                `)
                .run(id);


            if (result.changes > 0) {

                logAudit(
                    null,
                    "DELETE",
                    "CRM",
                    `Customer deleted: ${customer.customer_code ?? customer.id}`
                );

                AccountingCoreService
                        .syncOpeningCustomerSource(
                            id
                        );


                    return true;
            }


            return false;
        
                }
            );


        return __v6b3aRun();
    }

/* ========================================================
       LEDGER
    ======================================================== */

    static ledger(
        customerId: number
    ) {

        const database =
            this.db();

        const invoices =
            database.prepare(`
                SELECT
                    i.id,
                    i.invoice_number,
                    i.invoice_date,

                    i.total_amount AS total,

                    i.paid_amount AS paid,

                    (
                        COALESCE(i.total_amount, 0) -
                        COALESCE(i.paid_amount, 0)
                    ) AS due,

                    i.status

                FROM invoices i

                WHERE i.customer_id = ?

                  AND LOWER(
                        COALESCE(i.status,'')
                      )
                      NOT IN (
                        'cancelled',
                        'canceled'
                      )

                ORDER BY
                    i.invoice_date DESC
            `)
            .all(customerId);

        const payments =
            database.prepare(`
                /* CUSTOMER_SAFETY_FIX_V1_2 */

                SELECT
                    p.id,
                    p.payment_date,
                    p.amount,

                    p.payment_method,

                    p.notes,
                    p.reference,

                    p.receipt_number,

                    i.invoice_number

                FROM invoice_payments p

                LEFT JOIN invoices i
                    ON i.id = p.invoice_id

                WHERE i.customer_id = ?

                  AND LOWER(
                        COALESCE(i.status,'')
                      )
                      NOT IN (
                        'cancelled',
                        'canceled'
                      )

                ORDER BY
                    p.payment_date DESC
            `)
            .all(customerId);

        const summary =
            database.prepare(`
                SELECT

                    COALESCE(
                        SUM(i.total_amount),
                        0
                    ) AS total_billed,

                    COALESCE(
                        SUM(i.paid_amount),
                        0
                    ) AS total_paid,

                    (
                        COALESCE(
                            SUM(
                                CASE
                                    WHEN (
                                        COALESCE(i.total_amount, 0) -
                                        COALESCE(i.paid_amount, 0)
                                    ) > 0
                                    THEN (
                                        COALESCE(i.total_amount, 0) -
                                        COALESCE(i.paid_amount, 0)
                                    )
                                    ELSE 0
                                END
                            ),
                            0
                        )
                        +
                        CASE
                            WHEN c.opening_balance_type = 'Due'
                            THEN COALESCE(c.opening_balance,0)
                            ELSE 0
                        END
                    ) AS total_due

                FROM invoices i

                WHERE i.customer_id = ?

                  AND LOWER(
                        COALESCE(i.status,'')
                      )
                      NOT IN (
                        'cancelled',
                        'canceled'
                      )
            `)
            .get(customerId);

        return {
            invoices,
            payments,
            summary,
        };
    }
}