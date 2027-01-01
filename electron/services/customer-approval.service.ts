import {
    getDb,
    logAudit,
} from "../db/database";

import {
    CustomerService,
} from "./customer.service";


type CustomerAction =
    | "ADD"
    | "EDIT"
    | "DELETE";


interface Actor {
    id: number;
    role_id?: number;
    username?: string;
    full_name?: string;
}


interface ChangeRequestRow {
    id: number;
    action: CustomerAction;
    customer_id: number | null;
    payload_json: string | null;
    base_updated_at: string | null;
    status: string;
    requested_by: number;
    requested_at: string;
}


const EDITABLE_FIELDS = [
    "name",
    "company_name",
    "contact_person",
    "address",
    "mobile",
    "alternate_mobile",
    "email",
    "website",
    "billing_address",
    "delivery_address",
    "district",
    "area",
    "postal_code",
    "customer_type",
    "trade_license",
    "tin_no",
    "vat_no",
    "nid",
    "opening_balance",
    "opening_balance_type",
    "credit_limit",
    "default_discount",
    "preferred_payment_method",
    "assigned_sales_person",
    "tags",
    "notes",
] as const;


export class CustomerApprovalService {

    private static db() {
        return getDb();
    }


    /* ========================================================
       SCHEMA
    ======================================================== */

    static ensureSchema(): void {

        const db =
            this.db();


        db.exec(`
            CREATE TABLE IF NOT EXISTS customer_change_requests
            (
                id INTEGER PRIMARY KEY AUTOINCREMENT,

                action TEXT NOT NULL
                    CHECK (
                        action IN (
                            'ADD',
                            'EDIT',
                            'DELETE'
                        )
                    ),

                customer_id INTEGER,

                payload_json TEXT,

                base_updated_at TEXT,

                status TEXT NOT NULL
                    DEFAULT 'Pending'
                    CHECK (
                        status IN (
                            'Pending',
                            'Approved',
                            'Rejected'
                        )
                    ),

                requested_by INTEGER NOT NULL,

                requested_at TEXT NOT NULL
                    DEFAULT CURRENT_TIMESTAMP,

                approved_by INTEGER,

                approved_at TEXT,

                rejected_by INTEGER,

                rejected_at TEXT,

                rejection_reason TEXT,

                resulting_customer_id INTEGER
            );


            CREATE INDEX IF NOT EXISTS
                idx_customer_change_status
            ON customer_change_requests(status);


            CREATE INDEX IF NOT EXISTS
                idx_customer_change_customer
            ON customer_change_requests(customer_id);


            CREATE TABLE IF NOT EXISTS erp_sequences
            (
                sequence_key TEXT PRIMARY KEY,

                last_value INTEGER NOT NULL
                    DEFAULT 0,

                updated_at TEXT NOT NULL
                    DEFAULT CURRENT_TIMESTAMP
            );
        `);


        const rows =
            db.prepare(`
                SELECT customer_code
                FROM customers
                WHERE customer_code LIKE 'CUS-%'
            `).all() as Array<{
                customer_code:
                    string | null;
            }>;


        let maxExisting =
            0;


        for (const row of rows) {

            const match =
                /^CUS-(\d+)$/
                    .exec(
                        row.customer_code ||
                        ""
                    );


            if (!match) {
                continue;
            }


            const value =
                Number(
                    match[1]
                );


            if (
                Number.isFinite(value) &&
                value > maxExisting
            ) {
                maxExisting =
                    value;
            }
        }


        db.prepare(`
            INSERT OR IGNORE INTO erp_sequences
            (
                sequence_key,
                last_value
            )
            VALUES
            (
                'customer_code',
                ?
            )
        `).run(maxExisting);


        db.prepare(`
            UPDATE erp_sequences
            SET
                last_value =
                    CASE
                        WHEN last_value < ?
                        THEN ?
                        ELSE last_value
                    END,

                updated_at =
                    CURRENT_TIMESTAMP

            WHERE sequence_key =
                'customer_code'
        `).run(
            maxExisting,
            maxExisting
        );
    }


    /* ========================================================
       SECURITY
    ======================================================== */

    private static requireActor(
        actor:
            Actor | null | undefined
    ): Actor {

        if (
            !actor ||
            !Number(actor.id)
        ) {

            throw new Error(
                "Authenticated user required."
            );
        }


        return actor;
    }


    private static requireSuperAdmin(
        actor:
            Actor | null | undefined
    ): Actor {

        const current =
            this.requireActor(
                actor
            );


        if (
            Number(
                current.role_id
            ) !== 1
        ) {

            throw new Error(
                "Super Admin approval required."
            );
        }


        return current;
    }


    /* ========================================================
       PAYLOAD SAFETY
    ======================================================== */

    private static sanitizePayload(
        input: any
    ): Record<string, any> {

        const source =
            input &&
            typeof input === "object"
                ? input
                : {};


        const clean:
            Record<string, any> =
            {};


        for (
            const key
            of EDITABLE_FIELDS
        ) {

            if (
                Object.prototype
                    .hasOwnProperty
                    .call(
                        source,
                        key
                    )
            ) {

                clean[key] =
                    source[key];
            }
        }


        return clean;
    }


    private static parsePayload(
        json:
            string | null
    ): Record<string, any> {

        if (!json) {
            return {};
        }


        try {

            const parsed =
                JSON.parse(json);


            return (
                parsed &&
                typeof parsed === "object"
            )
                ? parsed
                : {};

        } catch {

            return {};
        }
    }


    /* ========================================================
       REQUEST DUPLICATION
    ======================================================== */

    private static hasPendingRequest(
        customerId:
            number
    ): boolean {

        this.ensureSchema();


        const row =
            this.db()
                .prepare(`
                    SELECT id
                    FROM customer_change_requests
                    WHERE
                        customer_id = ?
                        AND status = 'Pending'
                    LIMIT 1
                `)
                .get(
                    customerId
                );


        return Boolean(row);
    }


    /* ========================================================
       ADD REQUEST
    ======================================================== */

    static requestAdd(
        payload: any,
        actor:
            Actor | null | undefined
    ) {

        this.ensureSchema();


        const requester =
            this.requireActor(
                actor
            );


        const clean =
            this.sanitizePayload(
                payload
            );


        const name =
            String(
                clean.name || ""
            ).trim();


        if (!name) {

            return {
                success: false,
                message:
                    "Customer name is required.",
            };
        }


        clean.name =
            name;


        const result =
            this.db()
                .prepare(`
                    INSERT INTO customer_change_requests
                    (
                        action,
                        customer_id,
                        payload_json,
                        status,
                        requested_by
                    )
                    VALUES
                    (
                        'ADD',
                        NULL,
                        ?,
                        'Pending',
                        ?
                    )
                `)
                .run(
                    JSON.stringify(
                        clean
                    ),
                    requester.id
                );


        const requestId =
            Number(
                result.lastInsertRowid
            );


        logAudit(
            requester.id,
            "REQUEST_ADD",
            "CRM",
            `Customer Add approval request #${requestId}`
        );


        return {
            success: true,
            pending: true,
            requestId,
            message:
                "Customer Add request submitted for Super Admin approval.",
        };
    }


    /* ========================================================
       EDIT REQUEST
    ======================================================== */

    static requestEdit(
        customerId: number,
        payload: any,
        actor:
            Actor | null | undefined
    ) {

        this.ensureSchema();


        const requester =
            this.requireActor(
                actor
            );


        const existing =
            CustomerService
                .getById(
                    Number(
                        customerId
                    )
                );


        if (!existing) {

            return {
                success: false,
                message:
                    "Customer was not found.",
            };
        }


        if (
            this.hasPendingRequest(
                Number(customerId)
            )
        ) {

            return {
                success: false,
                message:
                    "This customer already has a pending change request.",
            };
        }


        const clean =
            this.sanitizePayload(
                payload
            );


        if (
            Object.prototype
                .hasOwnProperty
                .call(
                    clean,
                    "name"
                )
        ) {

            clean.name =
                String(
                    clean.name ||
                    ""
                ).trim();


            if (!clean.name) {

                return {
                    success: false,
                    message:
                        "Customer name is required.",
                };
            }
        }


        const result =
            this.db()
                .prepare(`
                    INSERT INTO customer_change_requests
                    (
                        action,
                        customer_id,
                        payload_json,
                        base_updated_at,
                        status,
                        requested_by
                    )
                    VALUES
                    (
                        'EDIT',
                        ?,
                        ?,
                        ?,
                        'Pending',
                        ?
                    )
                `)
                .run(
                    Number(
                        customerId
                    ),

                    JSON.stringify(
                        clean
                    ),

                    existing.updated_at ??
                        null,

                    requester.id
                );


        const requestId =
            Number(
                result.lastInsertRowid
            );


        logAudit(
            requester.id,
            "REQUEST_EDIT",
            "CRM",
            `Customer Edit approval request #${requestId} for ${existing.customer_code ?? existing.id}`
        );


        return {
            success: true,
            pending: true,
            requestId,
            message:
                "Customer Edit request submitted for Super Admin approval.",
        };
    }


    /* ========================================================
       DELETE REQUEST
    ======================================================== */

    static requestDelete(
        customerId: number,
        actor:
            Actor | null | undefined
    ) {

        this.ensureSchema();


        const requester =
            this.requireActor(
                actor
            );


        const existing =
            CustomerService
                .getById(
                    Number(
                        customerId
                    )
                );


        if (!existing) {

            return {
                success: false,
                message:
                    "Customer was not found.",
            };
        }


        if (
            this.hasPendingRequest(
                Number(customerId)
            )
        ) {

            return {
                success: false,
                message:
                    "This customer already has a pending change request.",
            };
        }


        const snapshot = {

            customer_code:
                existing.customer_code,

            name:
                existing.name,
        };


        const result =
            this.db()
                .prepare(`
                    INSERT INTO customer_change_requests
                    (
                        action,
                        customer_id,
                        payload_json,
                        base_updated_at,
                        status,
                        requested_by
                    )
                    VALUES
                    (
                        'DELETE',
                        ?,
                        ?,
                        ?,
                        'Pending',
                        ?
                    )
                `)
                .run(
                    Number(
                        customerId
                    ),

                    JSON.stringify(
                        snapshot
                    ),

                    existing.updated_at ??
                        null,

                    requester.id
                );


        const requestId =
            Number(
                result.lastInsertRowid
            );


        logAudit(
            requester.id,
            "REQUEST_DELETE",
            "CRM",
            `Customer Delete approval request #${requestId} for ${existing.customer_code ?? existing.id}`
        );


        return {
            success: true,
            pending: true,
            requestId,
            message:
                "Customer Delete request submitted for Super Admin approval.",
        };
    }


    /* ========================================================
       CUSTOMER ID SEQUENCE
    ======================================================== */

    private static nextCustomerCode():
        string {

        this.ensureSchema();


        const db =
            this.db();


        db.prepare(`
            UPDATE erp_sequences
            SET
                last_value =
                    last_value + 1,

                updated_at =
                    CURRENT_TIMESTAMP

            WHERE sequence_key =
                'customer_code'
        `).run();


        const row =
            db.prepare(`
                SELECT last_value
                FROM erp_sequences
                WHERE sequence_key =
                    'customer_code'
            `).get() as {
                last_value: number;
            };


        return `CUS-${String(
            Number(
                row.last_value
            )
        ).padStart(
            5,
            "0"
        )}`;
    }


    /* ========================================================
       RELATIONSHIP SAFETY
    ======================================================== */

    private static tableExists(
        table:
            string
    ): boolean {

        const row =
            this.db()
                .prepare(`
                    SELECT name
                    FROM sqlite_master
                    WHERE
                        type = 'table'
                        AND name = ?
                `)
                .get(table);


        return Boolean(row);
    }


    private static tableHasCustomerId(
        table:
            string
    ): boolean {

        if (
            !this.tableExists(
                table
            )
        ) {
            return false;
        }


        const allowed =
            new Set([
                "invoices",
                "jobs",
                "work_orders",
                "payments",
            ]);


        if (
            !allowed.has(
                table
            )
        ) {
            return false;
        }


        const rows =
            this.db()
                .prepare(
                    `PRAGMA table_info(${table})`
                )
                .all() as Array<{
                    name: string;
                }>;


        return rows.some(
            (column) =>
                column.name ===
                "customer_id"
        );
    }


    private static customerReferences(
        customerId:
            number
    ) {

        const tables = [
            "invoices",
            "jobs",
            "work_orders",
            "payments",
        ];


        const references:
            Array<{
                table: string;
                count: number;
            }> =
            [];


        for (
            const table
            of tables
        ) {

            if (
                !this.tableHasCustomerId(
                    table
                )
            ) {
                continue;
            }


            const row =
                this.db()
                    .prepare(`
                        SELECT
                            COUNT(*) AS count
                        FROM ${table}
                        WHERE customer_id = ?
                    `)
                    .get(
                        customerId
                    ) as {
                        count: number;
                    };


            const count =
                Number(
                    row?.count ??
                    0
                );


            if (
                count > 0
            ) {

                references.push({
                    table,
                    count,
                });
            }
        }


        return references;
    }


    /* ========================================================
       PENDING LIST
    ======================================================== */

    static pendingChanges(
        actor:
            Actor | null | undefined
    ) {

        this.ensureSchema();


        this.requireSuperAdmin(
            actor
        );


        const rows =
            this.db()
                .prepare(`
                    SELECT
                        r.*,

                        u.username
                            AS requested_by_username,

                        u.full_name
                            AS requested_by_name,

                        c.customer_code
                            AS current_customer_code,

                        c.name
                            AS current_customer_name

                    FROM customer_change_requests r

                    LEFT JOIN users u
                        ON u.id =
                            r.requested_by

                    LEFT JOIN customers c
                        ON c.id =
                            r.customer_id

                    WHERE
                        r.status =
                            'Pending'

                    ORDER BY
                        r.requested_at ASC,
                        r.id ASC
                `)
                .all() as Array<
                    ChangeRequestRow &
                    Record<string, any>
                >;


        return {
            success: true,

            requests:
                rows.map(
                    (row) => ({

                        ...row,

                        payload:
                            this.parsePayload(
                                row.payload_json
                            ),

                        payload_json:
                            undefined,
                    })
                ),
        };
    }


    static pendingCountForSuperAdmin(
        actor:
            Actor | null | undefined
    ): number {

        this.ensureSchema();


        if (
            !actor ||
            Number(
                actor.role_id
            ) !== 1
        ) {
            return 0;
        }


        const row =
            this.db()
                .prepare(`
                    SELECT
                        COUNT(*) AS count

                    FROM customer_change_requests

                    WHERE status =
                        'Pending'
                `)
                .get() as {
                    count: number;
                };


        return Number(
            row?.count ??
            0
        );
    }


    static approvalCount(
        actor:
            Actor | null | undefined
    ) {

        return {
            success: true,

            count:
                this.pendingCountForSuperAdmin(
                    actor
                ),
        };
    }


    /* ========================================================
       APPROVE
    ======================================================== */

    static approve(
        requestId: number,
        actor:
            Actor | null | undefined
    ) {

        this.ensureSchema();


        const approver =
            this.requireSuperAdmin(
                actor
            );


        const db =
            this.db();


        const execute =
            db.transaction(
                () => {

                    const request =
                        db.prepare(`
                            SELECT *
                            FROM customer_change_requests
                            WHERE id = ?
                        `)
                        .get(
                            Number(
                                requestId
                            )
                        ) as
                            ChangeRequestRow |
                            undefined;


                    if (!request) {

                        return {
                            success: false,
                            message:
                                "Approval request was not found.",
                        };
                    }


                    if (
                        request.status !==
                        "Pending"
                    ) {

                        return {
                            success: false,
                            message:
                                "This request has already been processed.",
                        };
                    }


                    const payload =
                        this.parsePayload(
                            request.payload_json
                        );


                    let resultingCustomerId:
                        number | null =
                        request.customer_id;


                    let customerCode:
                        string | null =
                        null;


                    if (
                        request.action ===
                        "ADD"
                    ) {

                        customerCode =
                            this.nextCustomerCode();


                        resultingCustomerId =
                            CustomerService
                                .create({

                                    ...payload,

                                    customer_code:
                                        customerCode,

                                    created_by:
                                        request.requested_by,

                                    updated_by:
                                        request.requested_by,

                                    is_active:
                                        1,
                                });
                    }


                    if (
                        request.action ===
                        "EDIT"
                    ) {

                        if (
                            !request.customer_id
                        ) {

                            return {
                                success: false,
                                message:
                                    "Customer reference is missing.",
                            };
                        }


                        const existing =
                            CustomerService
                                .getById(
                                    request.customer_id
                                );


                        if (!existing) {

                            return {
                                success: false,
                                message:
                                    "Customer no longer exists.",
                            };
                        }


                        if (
                            request.base_updated_at &&
                            existing.updated_at &&
                            String(
                                request.base_updated_at
                            ) !==
                            String(
                                existing.updated_at
                            )
                        ) {

                            return {
                                success: false,
                                message:
                                    "Customer changed after this request was submitted. Reject it and submit a new Edit request.",
                            };
                        }


                        const updated =
                            CustomerService
                                .update({

                                    id:
                                        request.customer_id,

                                    ...payload,

                                    customer_code:
                                        existing.customer_code,

                                    updated_by:
                                        request.requested_by,
                                });


                        if (!updated) {

                            return {
                                success: false,
                                message:
                                    "Customer could not be updated.",
                            };
                        }


                        resultingCustomerId =
                            request.customer_id;

                        customerCode =
                            existing.customer_code;
                    }


                    if (
                        request.action ===
                        "DELETE"
                    ) {

                        if (
                            !request.customer_id
                        ) {

                            return {
                                success: false,
                                message:
                                    "Customer reference is missing.",
                            };
                        }


                        const existing =
                            CustomerService
                                .getById(
                                    request.customer_id
                                );


                        if (!existing) {

                            return {
                                success: false,
                                message:
                                    "Customer no longer exists.",
                            };
                        }


                        const references =
                            this.customerReferences(
                                request.customer_id
                            );


                        if (
                            references.length >
                            0
                        ) {

                            const summary =
                                references
                                    .map(
                                        (item) =>
                                            `${item.table}: ${item.count}`
                                    )
                                    .join(", ");


                            return {
                                success: false,
                                message:
                                    `Permanent delete blocked. Customer has linked records (${summary}).`,
                            };
                        }


                        customerCode =
                            existing.customer_code;


                        const deleted =
                            CustomerService
                                .delete(
                                    request.customer_id
                                );


                        if (!deleted) {

                            return {
                                success: false,
                                message:
                                    "Customer could not be deleted.",
                            };
                        }


                        resultingCustomerId =
                            request.customer_id;
                    }


                    db.prepare(`
                        UPDATE customer_change_requests
                        SET
                            status =
                                'Approved',

                            approved_by =
                                ?,

                            approved_at =
                                CURRENT_TIMESTAMP,

                            resulting_customer_id =
                                ?

                        WHERE id =
                            ?
                    `).run(
                        approver.id,
                        resultingCustomerId,
                        request.id
                    );


                    logAudit(
                        approver.id,
                        "APPROVE",
                        "CRM",
                        `Customer ${request.action} request #${request.id} approved; requester user #${request.requested_by}`
                    );


                    return {
                        success: true,

                        customerId:
                            resultingCustomerId,

                        customerCode,

                        message:
                            `Customer ${request.action} request approved.`,
                    };
                }
            );


        return execute();
    }


    /* ========================================================
       REJECT
    ======================================================== */

    static reject(
        requestId: number,
        reason: string | undefined,
        actor:
            Actor | null | undefined
    ) {

        this.ensureSchema();


        const approver =
            this.requireSuperAdmin(
                actor
            );


        const request =
            this.db()
                .prepare(`
                    SELECT *
                    FROM customer_change_requests
                    WHERE id = ?
                `)
                .get(
                    Number(
                        requestId
                    )
                ) as
                    ChangeRequestRow |
                    undefined;


        if (!request) {

            return {
                success: false,
                message:
                    "Approval request was not found.",
            };
        }


        if (
            request.status !==
            "Pending"
        ) {

            return {
                success: false,
                message:
                    "This request has already been processed.",
            };
        }


        this.db()
            .prepare(`
                UPDATE customer_change_requests
                SET
                    status =
                        'Rejected',

                    rejected_by =
                        ?,

                    rejected_at =
                        CURRENT_TIMESTAMP,

                    rejection_reason =
                        ?

                WHERE id =
                    ?
            `)
            .run(
                approver.id,
                reason?.trim() ||
                    "Rejected by Super Admin",
                request.id
            );


        logAudit(
            approver.id,
            "REJECT",
            "CRM",
            `Customer ${request.action} request #${request.id} rejected`
        );


        return {
            success: true,
            message:
                `Customer ${request.action} request rejected.`,
        };
    }
}