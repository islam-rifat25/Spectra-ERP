import { BaseRepository } from "./BaseRepository";
import {
    Customer,
    CreateCustomerDto,
    UpdateCustomerDto,
    CustomerSearchFilters,
    CustomerLedger
} from "../types/Customer";

export class CustomerRepository extends BaseRepository {

    public create(customer: CreateCustomerDto): number {

        const sql = `
            INSERT INTO customers (
                customer_code,
                name,
                company_name,
                contact_person,
                mobile,
                alternate_mobile,
                email,
                website,
                billing_address,
                delivery_address,
                area,
                district,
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
            VALUES (
                ?,?,?,?,?,?,?,?,?,?,
                ?,?,?,?,?,?,?,?,?,?,
                ?,?,?,?,?,?,?,?,?
            )
        `;

        const result = this.execute(sql, [

            customer.customer_code,
            customer.name,
            customer.company_name,
            customer.contact_person,
            customer.mobile,
            customer.alternate_mobile,
            customer.email,
            customer.website,
            customer.billing_address,
            customer.delivery_address,
            customer.area,
            customer.district,
            customer.postal_code,
            customer.customer_type,
            customer.trade_license,
            customer.tin_no,
            customer.vat_no,
            customer.nid,
            customer.opening_balance,
            customer.opening_balance_type,
            customer.credit_limit,
            customer.default_discount,
            customer.preferred_payment_method,
            customer.assigned_sales_person,
            customer.tags,
            customer.notes,
            customer.is_active ? 1 : 0,
            customer.created_by,
            customer.updated_by

        ]);

        return Number(result.lastInsertRowid);
    }

    public update(
        id: number,
        customer: UpdateCustomerDto
    ): boolean {

        const sql = `
            UPDATE customers
            SET
                customer_code=?,
                name=?,
                company_name=?,
                contact_person=?,
                mobile=?,
                alternate_mobile=?,
                email=?,
                website=?,
                billing_address=?,
                delivery_address=?,
                area=?,
                district=?,
                postal_code=?,
                customer_type=?,
                trade_license=?,
                tin_no=?,
                vat_no=?,
                nid=?,
                opening_balance=?,
                opening_balance_type=?,
                credit_limit=?,
                default_discount=?,
                preferred_payment_method=?,
                assigned_sales_person=?,
                tags=?,
                notes=?,
                is_active=?,
                updated_by=?,
                updated_at=CURRENT_TIMESTAMP
            WHERE id=?
        `;

        const result = this.execute(sql, [

            customer.customer_code,
            customer.name,
            customer.company_name,
            customer.contact_person,
            customer.mobile,
            customer.alternate_mobile,
            customer.email,
            customer.website,
            customer.billing_address,
            customer.delivery_address,
            customer.area,
            customer.district,
            customer.postal_code,
            customer.customer_type,
            customer.trade_license,
            customer.tin_no,
            customer.vat_no,
            customer.nid,
            customer.opening_balance,
            customer.opening_balance_type,
            customer.credit_limit,
            customer.default_discount,
            customer.preferred_payment_method,
            customer.assigned_sales_person,
            customer.tags,
            customer.notes,
            customer.is_active ? 1 : 0,
            customer.updated_by,
            id

        ]);

        return result.changes > 0;
    }

    public delete(id: number): boolean {

        return this.execute(
            "DELETE FROM customers WHERE id=?",
            [id]
        ).changes > 0;
    }

    public deactivate(id: number): boolean {

        return this.execute(
            `
            UPDATE customers
            SET
                is_active=0,
                updated_at=CURRENT_TIMESTAMP
            WHERE id=?
            `,
            [id]
        ).changes > 0;
    }

    public findById(id: number): Customer | undefined {

        const row = this.queryOne<any>(
            "SELECT * FROM customers WHERE id=?",
            [id]
        );

        if (!row) return undefined;

        row.is_active = Boolean(row.is_active);

        return row;
    }

    public findAll(): Customer[] {

        const rows = this.queryAll<any>(
            `
            SELECT
                c.*,
                COALESCE(inv.total_billed,0) AS total_billed,
                COALESCE(inv.total_due,0) AS total_due
            FROM customers c
            LEFT JOIN (
                SELECT
                    customer_id,
                    SUM(total_amount) AS total_billed,
                    SUM(due_amount) AS total_due
                FROM invoices
                GROUP BY customer_id
            ) inv
                ON inv.customer_id=c.id
            ORDER BY c.name ASC
            `
        );

        return rows.map(c => ({
            ...c,
            is_active: Boolean(c.is_active)
        }));
    }

    public search(
        filters: CustomerSearchFilters
    ): Customer[] {

        let sql = `
            SELECT
                c.*,
                COALESCE(inv.total_billed,0) AS total_billed,
                COALESCE(inv.total_due,0) AS total_due
            FROM customers c
            LEFT JOIN (
                SELECT
                    customer_id,
                    SUM(total_amount) AS total_billed,
                    SUM(due_amount) AS total_due
                FROM invoices
                GROUP BY customer_id
            ) inv
                ON inv.customer_id=c.id
            WHERE 1=1
        `;

        const params: any[] = [];

        if (filters.keyword) {

            sql += `
                AND (
                    c.customer_code LIKE ?
                    OR c.name LIKE ?
                    OR c.company_name LIKE ?
                    OR c.mobile LIKE ?
                    OR c.email LIKE ?
                )
            `;

            const keyword = `%${filters.keyword}%`;

            params.push(
                keyword,
                keyword,
                keyword,
                keyword,
                keyword
            );
        }

        if (filters.customer_type) {

            sql += `
                AND c.customer_type=?
            `;

            params.push(filters.customer_type);
        }

        if (filters.is_active !== undefined) {

            sql += `
                AND c.is_active=?
            `;

            params.push(filters.is_active ? 1 : 0);
        }

        sql += `
            ORDER BY c.name ASC
        `;

        const rows = this.queryAll<any>(sql, params);

        return rows.map(c => ({
            ...c,
            is_active: Boolean(c.is_active)
        }));
    }

    public ledger(customerId: number): CustomerLedger {

        const invoices = this.queryAll(
            `
            SELECT
                id,
                invoice_number,
                invoice_date,
                total_amount,
                paid_amount,
                due_amount,
                status
            FROM invoices
            WHERE customer_id=?
            ORDER BY invoice_date DESC
            `,
            [customerId]
        );

        const payments = this.queryAll(
            `
            SELECT
                ip.id,
                ip.invoice_id,
                ip.payment_date,
                ip.amount,
                ip.payment_method,

                ip.reference
                    AS reference_no,

                i.invoice_number

            FROM invoice_payments ip

            INNER JOIN invoices i
                ON i.id =
                    ip.invoice_id

            WHERE
                i.customer_id=?

            ORDER BY
                ip.payment_date DESC,
                ip.id DESC
            `,
            [
                customerId
            ]
        );


        const summary = this.queryOne<any>(
            `
            SELECT
                COALESCE(SUM(total_amount),0) total_billed,
                COALESCE(SUM(paid_amount),0) total_paid,
                COALESCE(SUM(due_amount),0) due_amount
            FROM invoices
            WHERE customer_id=?
            `,
            [customerId]
        );

        return {

            invoices,

            payments,

            summary: {

                total_billed: summary?.total_billed ?? 0,

                total_paid: summary?.total_paid ?? 0,

                total_due: summary?.due_amount ?? 0

            }

        };
    }

    public existsById(id: number): boolean {

        return super.existsQuery(
            "SELECT id FROM customers WHERE id=?",
            [id]
        );
    }

    public existsByCode(code: string): boolean {

        return super.existsQuery(
            "SELECT id FROM customers WHERE customer_code=?",
            [code]
        );
    }

    public existsByMobile(mobile: string): boolean {

        return super.existsQuery(
            "SELECT id FROM customers WHERE mobile=?",
            [mobile]
        );
    }

    public getLastCustomerCode(): string | null {

        const row = this.queryOne<{ customer_code: string }>(
            `
            SELECT customer_code
            FROM customers
            ORDER BY id DESC
            LIMIT 1
            `
        );

        return row?.customer_code ?? null;

    }
}
