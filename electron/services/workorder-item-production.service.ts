import CustomerGreetingService from "./customer-greeting.service";
import {
    getDb,
} from "../db/database";


export type WorkOrderItemStatus =
    | "Pending"
    | "Running"
    | "Ready"
    | "Delivered";


const VALID_STATUS =
    new Set<WorkOrderItemStatus>([
        "Pending",
        "Running",
        "Ready",
        "Delivered",
    ]);


export class WorkOrderItemProductionService {

    private static db() {

        return getDb();
    }


    /* ========================================================
       SAFE SCHEMA
    ======================================================== */

    static ensureSchema():
        void {

        const db =
            this.db();


        const columns =
            db.prepare(
                "PRAGMA table_info(job_items)"
            ).all() as Array<{
                name: string;
            }>;


        const names =
            new Set(
                columns.map(
                    (column) =>
                        column.name
                )
            );


        if (
            !names.has(
                "invoice_item_id"
            )
        ) {

            db.exec(`
                ALTER TABLE job_items
                ADD COLUMN invoice_item_id INTEGER
            `);
        }


        if (
            !names.has(
                "product_name"
            )
        ) {

            db.exec(`
                ALTER TABLE job_items
                ADD COLUMN product_name TEXT
            `);
        }


        if (
            !names.has(
                "production_status"
            )
        ) {

            db.exec(`
                ALTER TABLE job_items
                ADD COLUMN production_status TEXT
                NOT NULL DEFAULT 'Pending'
                CHECK (
                    production_status IN (
                        'Pending',
                        'Running',
                        'Ready',
                        'Delivered'
                    )
                )
            `);
        }


        if (
            !names.has(
                "updated_by"
            )
        ) {

            db.exec(`
                ALTER TABLE job_items
                ADD COLUMN updated_by INTEGER
            `);
        }


        if (
            !names.has(
                "updated_at"
            )
        ) {

            db.exec(`
                ALTER TABLE job_items
                ADD COLUMN updated_at TEXT
            `);
        }


        db.exec(`
            CREATE UNIQUE INDEX IF NOT EXISTS
                idx_job_items_invoice_item

            ON job_items(
                job_id,
                invoice_item_id
            )

            WHERE invoice_item_id
                IS NOT NULL
        `);


        db.exec(`
            CREATE TABLE IF NOT EXISTS business_events
            (
                id INTEGER PRIMARY KEY AUTOINCREMENT,

                event_key TEXT NOT NULL UNIQUE,

                event_type TEXT NOT NULL,

                module TEXT NOT NULL,

                entity_type TEXT NOT NULL,

                entity_id INTEGER NOT NULL,

                customer_id INTEGER,

                payload_json TEXT NOT NULL,

                status TEXT NOT NULL
                    DEFAULT 'Pending'
                    CHECK (
                        status IN (
                            'Pending',
                            'Processing',
                            'Processed',
                            'Failed'
                        )
                    ),

                created_by INTEGER,

                created_at TEXT NOT NULL
                    DEFAULT CURRENT_TIMESTAMP,

                processed_at TEXT
            )
        `);


        db.exec(`
            CREATE INDEX IF NOT EXISTS
                idx_business_events_status

            ON business_events(
                status,
                created_at
            )
        `);
    }


    /* ========================================================
       LIST PRODUCTS
    ======================================================== */

    static listByWorkOrder(
        jobId:
            number
    ) {

        this.ensureSchema();


        return this.db()
            .prepare(`
                SELECT
                    ji.id,
                    ji.job_id,
                    ji.invoice_item_id,

                    COALESCE(
                        NULLIF(
                            TRIM(
                                ji.product_name
                            ),
                            ''
                        ),
                        NULLIF(
                            TRIM(
                                ji.description
                            ),
                            ''
                        ),
                        'Product'
                    )
                        AS product_name,

                    ji.description,
                    ji.production_status,
                    ji.remarks,
                    ji.created_at,
                    ji.updated_at,
                    ji.updated_by,

                    COALESCE(
                        u.full_name,
                        u.username
                    )
                        AS updated_by_name

                FROM job_items ji

                LEFT JOIN users u
                    ON u.id =
                        ji.updated_by

                WHERE ji.job_id = ?

                ORDER BY ji.id
            `)
            .all(
                Number(jobId)
            );
    }


    /* ========================================================
       SYNC FROM REAL INVOICE ITEMS
    ======================================================== */

    static syncFromInvoice(
        jobId:
            number
    ) {

        this.ensureSchema();


        const db =
            this.db();


        const mappedItem =
            db.prepare(`
                SELECT
                    invoice_item_id
                FROM job_items
                WHERE
                    job_id = ?
                    AND
                    invoice_item_id
                        IS NOT NULL
                ORDER BY id
                LIMIT 1
            `).get(
                Number(
                    jobId
                )
            ) as {
                invoice_item_id:
                    number;
            } | undefined;


        const mappedInvoiceItemId =
            mappedItem
                ?.invoice_item_id
                ? Number(
                    mappedItem
                        .invoice_item_id
                )
                : null;


        const invoice =
            db.prepare(`
                SELECT
                    i.id,
                    i.customer_id,
                    i.invoice_number

                FROM jobs j

                INNER JOIN invoices i
                    ON
                        LOWER(
                            TRIM(
                                i.invoice_number
                            )
                        )
                        =
                        LOWER(
                            TRIM(
                                j.invoice_number
                            )
                        )

                WHERE j.id = ?

                LIMIT 1
            `).get(
                Number(
                    jobId
                )
            ) as {
                id:
                    number;

                customer_id:
                    number | null;

                invoice_number:
                    string;
            } | undefined;


        if (!invoice) {

            return {
                success: false,
                synced: 0,
                message:
                    "No Invoice is linked to this Work Order.",
            };
        }


        const invoiceItems =
            db.prepare(`
                SELECT
                    id,

                    product_name,
                    description,

                    material_type,
                    service_type,
                    design_image_path,

                    quantity,
                    unit,

                    unit_price,
                    discount,
                    amount,

                    remarks

                FROM invoice_items

                WHERE
                    invoice_id = ?
                    AND
                    (
                        ? IS NULL
                        OR
                        id = ?
                    )

                ORDER BY id
            `).all(
                invoice.id,
                mappedInvoiceItemId,
                mappedInvoiceItemId
            ) as Array<{
                id:
                    number;

                product_name:
                    string | null;

                description:
                    string | null;

                material_type:
                    string | null;

                service_type:
                    string | null;

                design_image_path:
                    string | null;

                quantity:
                    number;

                unit:
                    string | null;

                unit_price:
                    number;

                discount:
                    number;

                amount:
                    number;

                remarks:
                    string | null;
            }>;


        let inserted =
            0;

        let updated =
            0;


        const transaction =
            db.transaction(
                () => {

                    for (
                        const item
                        of invoiceItems
                    ) {

                        const productName =
                            String(
                                item.product_name
                                ||
                                item.description
                                ||
                                `Product #${item.id}`
                            ).trim();


                        const existing =
                            db.prepare(`
                                SELECT id

                                FROM job_items

                                WHERE
                                    job_id = ?
                                    AND
                                    invoice_item_id = ?

                                LIMIT 1
                            `).get(
                                Number(
                                    jobId
                                ),
                                item.id
                            ) as {
                                id:
                                    number;
                            } | undefined;


                        if (existing) {

                            db.prepare(`
                                UPDATE job_items

                                SET
                                    product_name = ?,
                                    description = ?,

                                    material_type = ?,
                                    service_type = ?,
                                    design_image_path = ?,

                                    quantity = ?,
                                    unit = ?,

                                    unit_price = ?,
                                    discount = ?,
                                    amount = ?,

                                    remarks = ?,

                                    updated_at =
                                        datetime('now')

                                WHERE id = ?
                            `).run(

                                productName,

                                item.description
                                ??
                                null,

                                item.material_type
                                ??
                                null,

                                item.service_type
                                ??
                                null,

                                item.design_image_path
                                ??
                                null,

                                Number(
                                    item.quantity
                                    ||
                                    0
                                ),

                                item.unit
                                ??
                                null,

                                Number(
                                    item.unit_price
                                    ||
                                    0
                                ),

                                Number(
                                    item.discount
                                    ||
                                    0
                                ),

                                Number(
                                    item.amount
                                    ||
                                    0
                                ),

                                item.remarks
                                ??
                                null,

                                existing.id
                            );


                            updated +=
                                1;


                            continue;
                        }


                        db.prepare(`
                            INSERT INTO job_items
                            (
                                job_id,
                                invoice_item_id,

                                product_name,
                                description,

                                material_type,
                                service_type,
                                design_image_path,

                                quantity,
                                unit,

                                unit_price,
                                discount,
                                amount,

                                production_status,
                                remarks,

                                created_at,
                                updated_at
                            )

                            VALUES
                            (
                                ?,
                                ?,

                                ?,
                                ?,

                                ?,
                                ?,
                                ?,

                                ?,
                                ?,

                                ?,
                                ?,
                                ?,

                                'Pending',
                                ?,

                                datetime('now'),
                                datetime('now')
                            )
                        `).run(

                            Number(
                                jobId
                            ),

                            item.id,

                            productName,

                            item.description
                            ??
                            null,

                            item.material_type
                            ??
                            null,

                            item.service_type
                            ??
                            null,

                            item.design_image_path
                            ??
                            null,

                            Number(
                                item.quantity
                                ||
                                0
                            ),

                            item.unit
                            ??
                            null,

                            Number(
                                item.unit_price
                                ||
                                0
                            ),

                            Number(
                                item.discount
                                ||
                                0
                            ),

                            Number(
                                item.amount
                                ||
                                0
                            ),

                            item.remarks
                            ??
                            null
                        );


                        inserted +=
                            1;
                    }
                }
            );


        transaction();


        return {
            success: true,

            synced:
                inserted,

            inserted,

            updated,

            products:
                invoiceItems.length,

            invoice_id:
                invoice.id,

            invoice_number:
                invoice.invoice_number,
        };
    }


    /* ========================================================
       STATUS UPDATE + EVENT OUTBOX
    ======================================================== */

    static updateStatus(
        itemId:
            number,
        status:
            string,
        userId:
            number | null
    ) {

        this.ensureSchema();


        if (
            !VALID_STATUS.has(
                status as
                    WorkOrderItemStatus
            )
        ) {

            return {
                success: false,
                message:
                    "Invalid product status.",
            };
        }


        const db =
            this.db();


        const item =
            db.prepare(`
                SELECT
                    ji.id,
                    ji.job_id,
                    ji.invoice_item_id,
                    ji.product_name,
                    ji.description,
                    ji.production_status,

                    j.customer_id,
                    j.job_number,
                    j.invoice_number

                FROM job_items ji

                INNER JOIN jobs j
                    ON j.id =
                        ji.job_id

                WHERE ji.id = ?

                LIMIT 1
            `).get(
                Number(itemId)
            ) as any;


        if (!item) {

            return {
                success: false,
                message:
                    "Work Order product was not found.",
            };
        }


        const previousStatus =
            String(
                item.production_status ||
                "Pending"
            );


        if (
            previousStatus ===
            status
        ) {

            return {
                success: true,
                changed: false,
                event_created: false,
            };
        }


        const transaction =
            db.transaction(
                () => {

                    db.prepare(`
                        UPDATE job_items

                        SET
                            production_status = ?,
                            updated_by = ?,
                            updated_at =
                                datetime('now')

                        WHERE id = ?
                    `).run(
                        status,
                        userId,
                        Number(itemId)
                    );

                    /*
                     * WORK ORDER STATUS SYNC FROM PRODUCTION
                     *
                     * Work Order status is derived from its
                     * Product Production statuses.
                     */

                    const productionSummary =
                        db.prepare(`
                            SELECT
                                COUNT(*) AS total,

                                SUM(
                                    CASE
                                        WHEN production_status =
                                            'Pending'
                                        THEN 1
                                        ELSE 0
                                    END
                                ) AS pending,

                                SUM(
                                    CASE
                                        WHEN production_status =
                                            'Running'
                                        THEN 1
                                        ELSE 0
                                    END
                                ) AS running,

                                SUM(
                                    CASE
                                        WHEN production_status =
                                            'Ready'
                                        THEN 1
                                        ELSE 0
                                    END
                                ) AS ready,

                                SUM(
                                    CASE
                                        WHEN production_status =
                                            'Delivered'
                                        THEN 1
                                        ELSE 0
                                    END
                                ) AS delivered

                            FROM job_items

                            WHERE job_id = ?
                        `).get(
                            Number(
                                item.job_id
                            )
                        ) as {
                            total:
                                number;

                            pending:
                                number;

                            running:
                                number;

                            ready:
                                number;

                            delivered:
                                number;
                        };


                    let workOrderStatus:
                        | "Pending"
                        | "Running"
                        | "Completed"
                        | "Delivered" =
                            "Pending";


                    if (
                        productionSummary.total > 0
                        &&
                        productionSummary.delivered ===
                            productionSummary.total
                    ) {

                        workOrderStatus =
                            "Delivered";

                    } else if (
                        productionSummary.total > 0
                        &&
                        (
                            productionSummary.ready
                            +
                            productionSummary.delivered
                        ) ===
                            productionSummary.total
                    ) {

                        workOrderStatus =
                            "Completed";

                    } else if (
                        productionSummary.running > 0
                        ||
                        productionSummary.ready > 0
                        ||
                        productionSummary.delivered > 0
                    ) {

                        workOrderStatus =
                            "Running";
                    }


                    db.prepare(`
                        UPDATE jobs

                        SET
                            status = ?,
                            updated_by = ?,
                            updated_at =
                                datetime('now')

                        WHERE id = ?
                    `).run(
                        workOrderStatus,
                        userId,
                        Number(
                            item.job_id
                        )
                    );



                    let eventCreated =
                        false;


                    if (
                        status === "Running" || status === "Ready" || status === "Delivered"
                    ) {

                        const eventType =
                            status ===
                                "Running"
                                ? "WORK_ORDER_ITEM_RUNNING"
                                : status ===
                                    "Ready"
                                    ? "WORK_ORDER_ITEM_READY"
                                    : "WORK_ORDER_ITEM_DELIVERED";


                        const eventKey =
                            `${eventType}:job-item:${item.id}`;


                        
                        /*
                         * SPECTRA BENGALI PRODUCTION GREETING V2
                         */
                        const productionCustomer =
                            db.prepare(
                                "SELECT c.id, c.name, c.mobile FROM invoices i INNER JOIN customers c ON c.id = i.customer_id WHERE i.invoice_number = ? LIMIT 1"
                            ).get(
                                item.invoice_number
                            ) as
                                {
                                    id:
                                        number;

                                    name:
                                        string | null;

                                    mobile:
                                        string | null;
                                }
                                |
                                undefined;


                        const productionCustomerName =
                            String(
                                productionCustomer
                                    ?.name
                                ||
                                ""
                            ).trim();


                        const productionCustomerMobile =
                            String(
                                productionCustomer
                                    ?.mobile
                                ||
                                ""
                            ).trim();


                        const productionGreetingMessage =
                            CustomerGreetingService
                                .productionStatus(
                                    productionCustomerName,

                                    item.product_name,

                                    item.invoice_number,

                                    status
                                );


const payload =
                            JSON.stringify({

                                job_id:
                                    item.job_id,

                                job_number:
                                    item.job_number,

                                job_item_id:
                                    item.id,

                                invoice_item_id:
                                    item.invoice_item_id,

                                invoice_number:
                                    item.invoice_number,

                                product_name:
                                    item.product_name
                                    ||
                                    item.description
                                    ||
                                    "Product",

                                previous_status:
                                    previousStatus,

                                new_status:
                                    status,

                                customer_name:
                                    productionCustomerName
                                    ||
                                    null,

                                customer_mobile:
                                    productionCustomerMobile
                                    ||
                                    null,

                                channel:
                                    "WhatsApp",

                                message_language:
                                    "bn",

                                greeting_message:
                                    productionGreetingMessage,

                                message_text:
                                    productionGreetingMessage,

                                auto_send:
                                    Boolean(
                                        productionCustomerMobile
                                    ),

                                communication_status:
                                    "Pending"
                            });


                        const result =
                            db.prepare(`
                                INSERT OR IGNORE INTO business_events
                                (
                                    event_key,
                                    event_type,
                                    module,
                                    entity_type,
                                    entity_id,
                                    customer_id,
                                    payload_json,
                                    status,
                                    created_by,
                                    created_at
                                )

                                VALUES
                                (
                                    ?,
                                    ?,
                                    'WorkOrders',
                                    'job_item',
                                    ?,
                                    ?,
                                    ?,
                                    'Pending',
                                    ?,
                                    datetime('now')
                                )
                            `).run(

                                eventKey,

                                eventType,

                                item.id,

                                item.customer_id,

                                payload,

                                userId
                            );


                        eventCreated =
                            result.changes >
                            0;
                    }


                    return eventCreated;
                }
            );


        const eventCreated =
            transaction();


        return {
            success: true,
            changed: true,

            event_created:
                eventCreated,

            previous_status:
                previousStatus,

            status,
        };
    }
}