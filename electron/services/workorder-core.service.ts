import {
    getDb,
} from "../db/database";


export type WorkOrderStatus =
    | "Draft"
    | "Pending"
    | "Approved"
    | "Running"
    | "Completed"
    | "Delivered"
    | "Cancelled";


export type WorkOrderPriority =
    | "Low"
    | "Medium"
    | "High"
    | "Urgent";


export type WorkOrderUnit =
    | "Set"
    | "Pcs";


export type WorkOrderMaterial =
    | "Segun"
    | "Gamari"
    | "Chambul"
    | "Meheguni"
    | "Shil Koroi"
    | "Other";


export interface WorkOrderFilters {

    search?: string;

    status?: string;

    priority?: string;

    from?: string;

    to?: string;
}


export interface WorkOrderCreatePayload {

    customer_id?: number | null;

    design_name?: string | null;

    quantity?: number;

    material_type?:
        WorkOrderMaterial |
        null;

    thickness?: number | null;

    length?: number | null;

    width?: number | null;

    height?: number | null;

    estimated_machine_minutes?:
        number;

    selling_price?:
        number;

    description?: string | null;

    order_date?: string | null;

    order_unit?: WorkOrderUnit;

    priority?:
        WorkOrderPriority |
        null;

    delivery_date?: string | null;

    status?:
        WorkOrderStatus;

    remarks?: string | null;
}


const VALID_STATUS =
    new Set<WorkOrderStatus>([
        "Draft",
        "Pending",
        "Approved",
        "Running",
        "Completed",
        "Delivered",
        "Cancelled",
    ]);


const VALID_PRIORITY =
    new Set<WorkOrderPriority>([
        "Low",
        "Medium",
        "High",
        "Urgent",
    ]);


const VALID_UNIT =
    new Set<WorkOrderUnit>([
        "Set",
        "Pcs",
    ]);


const VALID_MATERIAL =
    new Set<WorkOrderMaterial>([
        "Segun",
        "Gamari",
        "Chambul",
        "Meheguni",
        "Shil Koroi",
        "Other",
    ]);


function localDate():
    string {

    const date =
        new Date();

    const year =
        date.getFullYear();

    const month =
        String(
            date.getMonth() + 1
        ).padStart(
            2,
            "0"
        );

    const day =
        String(
            date.getDate()
        ).padStart(
            2,
            "0"
        );


    return `${year}-${month}-${day}`;
}


function cleanText(
    value: any
):
    string | null {

    if (
        value === null ||
        value === undefined
    ) {
        return null;
    }


    const text =
        String(value)
            .trim();


    return text ||
        null;
}


function nonNegative(
    value: any,
    fallback = 0
):
    number {

    const number =
        Number(value);


    if (
        !Number.isFinite(number) ||
        number < 0
    ) {
        return fallback;
    }


    return number;
}


export class WorkOrderCoreService {

    private static db() {

        return getDb();
    }


    /* ========================================================
       SAFE SCHEMA MIGRATION
    ======================================================== */

    static ensureSchema():
        void {

        const db =
            this.db();


        const columns =
            db.prepare(
                "PRAGMA table_info(jobs)"
            ).all() as Array<{
                name: string;
            }>;


        const hasOrderUnit =
            columns.some(
                (column) =>
                    column.name ===
                    "order_unit"
            );


        if (!hasOrderUnit) {

            db.exec(`
                ALTER TABLE jobs
                ADD COLUMN order_unit TEXT
                NOT NULL DEFAULT 'Pcs'
                CHECK (
                    order_unit IN (
                        'Set',
                        'Pcs'
                    )
                )
            `);
        }


        const invoiceColumns =
            db.prepare(
                "PRAGMA table_info(jobs)"
            ).all() as Array<{
                name: string;
            }>;


        const hasInvoiceNumber =
            invoiceColumns.some(
                (column) =>
                    column.name ===
                    "invoice_number"
            );


        if (!hasInvoiceNumber) {

            db.exec(`
                ALTER TABLE jobs
                ADD COLUMN invoice_number TEXT
            `);
        }


        /*
         * SPECTRA PRODUCT WORK ORDER SPLIT V1
         *
         * One Invoice can contain multiple Products,
         * therefore the Invoice Number itself must not
         * be unique in jobs.
         */
        db.exec(`
            DROP INDEX IF EXISTS
                idx_jobs_invoice_number_unique
        `);

        db.exec(`
            CREATE INDEX IF NOT EXISTS
                idx_jobs_invoice_number
            ON jobs(invoice_number)
            WHERE invoice_number
                IS NOT NULL
        `);
    }


    /* ========================================================
       UPDATED BY SCHEMA
    ======================================================== */

    static ensureUpdatedBySchema():
        void {

        const db =
            this.db();


        const columns =
            db.prepare(
                "PRAGMA table_info(jobs)"
            ).all() as Array<{
                name: string;
            }>;


        const exists =
            columns.some(
                (column) =>
                    column.name ===
                    "updated_by"
            );


        if (!exists) {

            db.exec(`
                ALTER TABLE jobs
                ADD COLUMN updated_by INTEGER
                REFERENCES users(id)
            `);
        }
    }


    /* ========================================================
       NUMBER SEQUENCE
    ======================================================== */

    static ensureSequence():
        void {

        this.ensureSchema();

        this.ensureUpdatedBySchema();

        const db =
            this.db();


        db.exec(`
            CREATE TABLE IF NOT EXISTS erp_sequences
            (
                sequence_key TEXT PRIMARY KEY,

                last_value INTEGER NOT NULL
                    DEFAULT 0,

                updated_at TEXT NOT NULL
                    DEFAULT CURRENT_TIMESTAMP
            )
        `);


        const rows =
            db.prepare(`
                SELECT job_number
                FROM jobs
                WHERE job_number LIKE 'JOB-%'
            `).all() as Array<{
                job_number:
                    string;
            }>;


        let maximum =
            0;


        for (const row of rows) {

            const match =
                /^JOB-(\d+)$/
                    .exec(
                        row.job_number ||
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
                value > maximum
            ) {

                maximum =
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
                'work_order_number',
                ?
            )
        `).run(
            maximum
        );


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
                'work_order_number'
        `).run(
            maximum,
            maximum
        );
    }


    static nextNumber():
        string {

        this.ensureSequence();


        const row =
            this.db()
                .prepare(`
                    SELECT last_value
                    FROM erp_sequences
                    WHERE sequence_key =
                        'work_order_number'
                `)
                .get() as {
                    last_value:
                        number;
                };


        const next =
            Number(
                row?.last_value ||
                0
            )
            + 1;


        return `JOB-${String(
            next
        ).padStart(
            4,
            "0"
        )}`;
    }


    private static allocateNumber():
        string {

        this.ensureSequence();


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
                'work_order_number'
        `).run();


        const row =
            db.prepare(`
                SELECT last_value
                FROM erp_sequences
                WHERE sequence_key =
                    'work_order_number'
            `).get() as {
                last_value:
                    number;
            };


        return `JOB-${String(
            Number(
                row.last_value
            )
        ).padStart(
            4,
            "0"
        )}`;
    }


    /* ========================================================
       ALLOCATE WORK ORDER NUMBER
    ======================================================== */

    private static allocateWorkOrderNumber():
        string {

        this.ensureSequence();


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
                'work_order_number'
        `).run();


        const row =
            db.prepare(`
                SELECT last_value

                FROM erp_sequences

                WHERE sequence_key =
                    'work_order_number'
            `).get() as {
                last_value:
                    number;
            } | undefined;


        const value =
            Number(
                row?.last_value ||
                0
            );


        return `JOB-${String(
            value
        ).padStart(
            4,
            "0"
        )}`;
    }


    /* ========================================================
       INVOICE NUMBER
    ======================================================== */

    static ensureInvoiceSequence():
        void {

        this.ensureSequence();


        const db =
            this.db();


        let maximum =
            0;


        const readNumber =
            (
                value:
                    string | null | undefined
            ) => {

                if (!value) {
                    return;
                }


                const match =
                    /(\d+)$/
                        .exec(
                            value
                        );


                if (!match) {
                    return;
                }


                const number =
                    Number(
                        match[1]
                    );


                if (
                    Number.isFinite(
                        number
                    )
                    &&
                    number > maximum
                ) {

                    maximum =
                        number;
                }
            };


        const tables =
            db.prepare(`
                SELECT name
                FROM sqlite_master
                WHERE type = 'table'
            `).all() as Array<{
                name: string;
            }>;


        const hasInvoices =
            tables.some(
                (table) =>
                    table.name ===
                    "invoices"
            );


        if (hasInvoices) {

            const invoices =
                db.prepare(`
                    SELECT invoice_number
                    FROM invoices
                    WHERE invoice_number
                        IS NOT NULL
                `).all() as Array<{
                    invoice_number:
                        string | null;
                }>;


            for (
                const invoice
                of invoices
            ) {

                readNumber(
                    invoice.invoice_number
                );
            }
        }


        const workOrders =
            db.prepare(`
                SELECT invoice_number
                FROM jobs
                WHERE invoice_number
                    IS NOT NULL
            `).all() as Array<{
                invoice_number:
                    string | null;
            }>;


        for (
            const workOrder
            of workOrders
        ) {

            readNumber(
                workOrder.invoice_number
            );
        }


        db.prepare(`
            INSERT OR IGNORE INTO erp_sequences
            (
                sequence_key,
                last_value
            )
            VALUES
            (
                'invoice_number',
                ?
            )
        `).run(
            maximum
        );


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
                'invoice_number'
        `).run(
            maximum,
            maximum
        );
    }


    static nextInvoiceNumber():
        string {

        this.ensureInvoiceSequence();


        const row =
            this.db()
                .prepare(`
                    SELECT last_value

                    FROM erp_sequences

                    WHERE sequence_key =
                        'invoice_number'
                `)
                .get() as {
                    last_value:
                        number;
                };


        const next =
            Number(
                row?.last_value ||
                0
            )
            + 1;


        return `INV-${String(
            next
        ).padStart(
            5,
            "0"
        )}`;
    }


    private static allocateInvoiceNumber():
        string {

        this.ensureInvoiceSequence();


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
                'invoice_number'
        `).run();


        const row =
            db.prepare(`
                SELECT last_value

                FROM erp_sequences

                WHERE sequence_key =
                    'invoice_number'
            `).get() as {
                last_value:
                    number;
            };


        return `INV-${String(
            Number(
                row.last_value
            )
        ).padStart(
            5,
            "0"
        )}`;
    }


    /* ========================================================
       CUSTOMER VALIDATION
    ======================================================== */

    private static activeCustomerExists(
        customerId:
            number
    ):
        boolean {

        const row =
            this.db()
                .prepare(`
                    SELECT id
                    FROM customers
                    WHERE
                        id = ?
                        AND is_active = 1
                    LIMIT 1
                `)
                .get(
                    customerId
                );


        return Boolean(row);
    }


    /* ========================================================
       CREATE
    ======================================================== */

    static create(
        payload:
            WorkOrderCreatePayload,
        userId:
            number | null
    ) {

        if (!userId) {

            return {
                success: false,
                message:
                    "Authenticated user required.",
            };
        }


        const customerId =
            Number(
                payload.customer_id
            );


        if (
            !customerId ||
            !this.activeCustomerExists(
                customerId
            )
        ) {

            return {
                success: false,
                message:
                    "Select an active Customer.",
            };
        }


        const quantity =
            Number(
                payload.quantity ??
                1
            );


        if (
            !Number.isFinite(quantity) ||
            quantity <= 0
        ) {

            return {
                success: false,
                message:
                    "Quantity must be greater than zero.",
            };
        }


        const priority =
            VALID_PRIORITY.has(
                payload.priority as
                    WorkOrderPriority
            )
                ? payload.priority!
                : "Medium";


        const unit =
            VALID_UNIT.has(
                payload.order_unit as
                    WorkOrderUnit
            )
                ? payload.order_unit!
                : "Pcs";



        const initialStatus:
            WorkOrderStatus =
                "Pending";


        const db =
            this.db();


        const transaction =
            db.transaction(
                () => {

                    const jobNumber =
                        this.allocateWorkOrderNumber();


                    const invoiceNumber =
                        this.allocateInvoiceNumber();


                    const result =
                        db.prepare(`
                            INSERT INTO jobs
                            (
                                job_number,
                                invoice_number,
                                customer_id,
                                design_name,
                                quantity,
                                material_type,
                                thickness,
                                length,
                                width,
                                height,
                                estimated_machine_minutes,
                                selling_price,
                                description,
                                order_date,
                                order_unit,
                                priority,
                                delivery_date,
                                remarks,
                                status,
                                created_by,
                                created_at,
                                updated_at
                            )
                            VALUES
                            (
                                @job_number,
                                @invoice_number,
                                @customer_id,
                                NULL,
                                @quantity,
                                NULL,
                                @thickness,
                                @length,
                                @width,
                                @height,
                                @estimated_machine_minutes,
                                @selling_price,
                                @description,
                                @order_date,
                                @order_unit,
                                @priority,
                                @delivery_date,
                                @remarks,
                                @status,
                                @created_by,
                                datetime('now'),
                                datetime('now')
                            )
                        `)
                        .run({

                            job_number:
                                jobNumber,

                            invoice_number:
                                invoiceNumber,

                            customer_id:
                                customerId,

                            quantity,
thickness:
                                payload.thickness ===
                                    null ||
                                payload.thickness ===
                                    undefined
                                    ? null
                                    : nonNegative(
                                        payload.thickness
                                    ),

                            length:
                                payload.length ===
                                    null ||
                                payload.length ===
                                    undefined
                                    ? null
                                    : nonNegative(
                                        payload.length
                                    ),

                            width:
                                payload.width ===
                                    null ||
                                payload.width ===
                                    undefined
                                    ? null
                                    : nonNegative(
                                        payload.width
                                    ),

                            height:
                                payload.height ===
                                    null ||
                                payload.height ===
                                    undefined
                                    ? null
                                    : nonNegative(
                                        payload.height
                                    ),

                            estimated_machine_minutes:
                                nonNegative(
                                    payload
                                        .estimated_machine_minutes
                                ),

                            selling_price:
                                nonNegative(
                                    payload.selling_price
                                ),

                            description:
                                cleanText(
                                    payload.description
                                ),

                            order_date:
                                cleanText(
                                    payload.order_date
                                ) ||
                                localDate(),

                            order_unit:
                                unit,

                            priority,

                            delivery_date:
                                cleanText(
                                    payload.delivery_date
                                ),

                            remarks:
                                cleanText(
                                    payload.remarks
                                ),

                            status:
                                initialStatus,

                            created_by:
                                userId,
                        });


                    return {
                        success: true,

                        id:
                            Number(
                                result.lastInsertRowid
                            ),

                        job_number:
                            jobNumber,

                        invoice_number:
                            invoiceNumber,
                    };
                }
            );


        return transaction();
    }


    /* ========================================================
       LIST
    ======================================================== */

    /* ========================================================
       CREATE FROM EXISTING INVOICE
    ======================================================== */


    /*
     * ========================================================
     * SPECTRA PRODUCT-SPECIFIC WORK ORDERS
     *
     * One Invoice Product = One Work Order.
     *
     * Legacy repair:
     * if an old Work Order currently contains several
     * Invoice Products, the first Product stays there and
     * the remaining job_items are moved into newly-created
     * Work Orders without recreating those job_items.
     * ========================================================
     */
    /*
     * ========================================================
     * SPECTRA AUTOMATIC LEGACY PRODUCT MIGRATION V2
     *
     * Detect old Work Orders where one Job still owns
     * more than one Invoice Product.
     *
     * The existing, tested product-aware create method
     * performs the actual split.
     *
     * Already-normal Work Orders are never touched.
     * ========================================================
     */
    static normalizeLegacyProductWorkOrders(
        userId:
            number | null
    ) {

        this.ensureSequence();

        const db =
            this.db();


        const legacyInvoices =
            db.prepare(`
                SELECT DISTINCT
                    legacy.invoice_number

                FROM
                (
                    SELECT
                        i.invoice_number
                            AS invoice_number,

                        j.id
                            AS job_id,

                        COUNT(
                            DISTINCT
                            ji.invoice_item_id
                        )
                            AS product_count

                    FROM jobs j

                    INNER JOIN job_items ji
                        ON ji.job_id =
                            j.id

                    INNER JOIN invoice_items ii
                        ON ii.id =
                            ji.invoice_item_id

                    INNER JOIN invoices i
                        ON i.id =
                            ii.invoice_id

                    WHERE
                        ji.invoice_item_id
                            IS NOT NULL

                        AND
                        j.invoice_number
                            IS NOT NULL

                        AND
                        LOWER(
                            TRIM(
                                j.invoice_number
                            )
                        )
                        =
                        LOWER(
                            TRIM(
                                i.invoice_number
                            )
                        )

                    GROUP BY
                        j.id,
                        i.invoice_number

                    HAVING
                        COUNT(
                            DISTINCT
                            ji.invoice_item_id
                        ) > 1

                ) legacy

                ORDER BY
                    legacy.invoice_number
            `).all() as Array<{
                invoice_number:
                    string;
            }>;


        if (
            legacyInvoices.length ===
            0
        ) {

            return {
                success:
                    true,

                legacy_invoice_count:
                    0,

                migrated_invoice_count:
                    0,

                created_job_count:
                    0,

                results:
                    [],
            };
        }


        const results:
            any[] =
            [];

        let migratedInvoiceCount =
            0;

        let createdJobCount =
            0;


        for (
            const legacy
            of legacyInvoices
        ) {

            const invoiceNumber =
                String(
                    legacy.invoice_number
                    ||
                    ""
                ).trim();


            if (!invoiceNumber) {
                continue;
            }


            const result =
                this.createProductWorkOrdersFromInvoice(
                    {
                        invoice_number:
                            invoiceNumber,
                    },
                    userId
                );


            results.push({
                invoice_number:
                    invoiceNumber,

                ...result,
            });


            if (
                result?.success
            ) {

                migratedInvoiceCount +=
                    1;

                createdJobCount +=
                    Number(
                        result.created_count
                        ||
                        0
                    );
            }
        }


        return {
            success:
                true,

            legacy_invoice_count:
                legacyInvoices.length,

            migrated_invoice_count:
                migratedInvoiceCount,

            created_job_count:
                createdJobCount,

            results,
        };
    }


    static createProductWorkOrdersFromInvoice(
        payload: {
            invoice_number:
                string;

            order_date?:
                string | null;

            delivery_date?:
                string | null;

            priority?:
                string | null;

            description?:
                string | null;

            remarks?:
                string | null;
        },
        userId:
            number | null
    ) {

        this.ensureSchema();
        this.ensureSequence();

        const db =
            this.db();

        const invoiceNumber =
            String(
                payload.invoice_number
                ||
                ""
            ).trim();

        if (!invoiceNumber) {

            return {
                success: false,
                message:
                    "Enter an Invoice Number.",
            };
        }


        const invoice =
            db.prepare(`
                SELECT
                    id,
                    invoice_number,
                    customer_id,
                    job_id
                FROM invoices
                WHERE
                    invoice_number = ?
                LIMIT 1
            `).get(
                invoiceNumber
            ) as {
                id:
                    number;

                invoice_number:
                    string;

                customer_id:
                    number | null;

                job_id:
                    number | null;
            } | undefined;


        if (!invoice) {

            return {
                success: false,
                message:
                    "Invoice Number was not found.",
            };
        }


        const customer =
            db.prepare(`
                SELECT
                    id,
                    name,
                    is_active
                FROM customers
                WHERE id = ?
                LIMIT 1
            `).get(
                invoice.customer_id
            ) as {
                id:
                    number;

                name:
                    string;

                is_active:
                    number;
            } | undefined;


        if (!customer) {

            return {
                success: false,
                message:
                    "Invoice Customer was not found.",
            };
        }


        if (
            Number(
                customer.is_active
            ) !== 1
        ) {

            return {
                success: false,
                message:
                    "Invoice Customer is inactive.",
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
                WHERE invoice_id = ?
                ORDER BY id
            `).all(
                invoice.id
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


        if (
            invoiceItems.length ===
            0
        ) {

            return {
                success: false,
                message:
                    "This Invoice has no Product Items.",
            };
        }


        /*
         * Existing mappings tell us which Invoice Product
         * currently belongs to which Work Order.
         */
        const existingMappings =
            db.prepare(`
                SELECT
                    ji.id
                        AS job_item_id,

                    ji.invoice_item_id,

                    ji.job_id,

                    ji.production_status,

                    j.job_number,

                    j.status
                        AS job_status,

                    j.order_date
                        AS source_order_date,

                    j.delivery_date
                        AS source_delivery_date,

                    j.priority
                        AS source_priority,

                    j.remarks
                        AS source_remarks

                FROM job_items ji

                INNER JOIN invoice_items ii
                    ON ii.id =
                        ji.invoice_item_id

                INNER JOIN jobs j
                    ON j.id =
                        ji.job_id

                WHERE
                    ii.invoice_id = ?

                ORDER BY
                    ji.job_id,
                    ii.id
            `).all(
                invoice.id
            ) as Array<{
                job_item_id:
                    number;

                invoice_item_id:
                    number;

                job_id:
                    number;

                production_status:
                    string | null;

                job_number:
                    string;

                job_status:
                    string | null;

                source_order_date:
                    string | null;

                source_delivery_date:
                    string | null;

                source_priority:
                    string | null;

                source_remarks:
                    string | null;
            }>;


        const mappingsByJob =
            new Map<
                number,
                typeof existingMappings
            >();


        for (
            const mapping
            of existingMappings
        ) {

            const jobId =
                Number(
                    mapping.job_id
                );

            const rows =
                mappingsByJob.get(
                    jobId
                )
                ||
                [];

            rows.push(
                mapping
            );

            mappingsByJob.set(
                jobId,
                rows
            );
        }


        /*
         * A correctly structured Work Order owns one item.
         *
         * If a legacy job owns 2+ invoice items,
         * keep the first item there and split all extras.
         */
        const splitMappings:
            typeof existingMappings =
            [];


        for (
            const rows
            of mappingsByJob.values()
        ) {

            if (
                rows.length >
                1
            ) {

                splitMappings.push(
                    ...rows.slice(
                        1
                    )
                );
            }
        }


        const mappedItemIds =
            new Set(
                existingMappings.map(
                    (
                        row
                    ) =>
                        Number(
                            row.invoice_item_id
                        )
                )
            );


        const unmappedItems =
            invoiceItems.filter(
                (
                    item
                ) =>
                    !mappedItemIds.has(
                        Number(
                            item.id
                        )
                    )
            );


        /*
         * Nothing to create/split means every Invoice Product
         * already has its own Work Order.
         */
        if (
            splitMappings.length ===
                0
            &&
            unmappedItems.length ===
                0
        ) {

            return {
                success: false,

                message:
                    "Every Product in this Invoice already has its own Work Order.",

                invoice_number:
                    invoice.invoice_number,
            };
        }


        const itemById =
            new Map(
                invoiceItems.map(
                    (
                        item
                    ) => [
                        Number(
                            item.id
                        ),
                        item,
                    ]
                )
            );


        const creationPlan:
            Array<{
                kind:
                    "split" |
                    "new";

                invoice_item_id:
                    number;

                source?:
                    typeof existingMappings[number];

                job_number:
                    string;
            }> =
            [];


        for (
            const mapping
            of splitMappings
        ) {

            creationPlan.push({
                kind:
                    "split",

                invoice_item_id:
                    Number(
                        mapping.invoice_item_id
                    ),

                source:
                    mapping,

                job_number:
                    this.allocateNumber(),
            });
        }


        for (
            const item
            of unmappedItems
        ) {

            creationPlan.push({
                kind:
                    "new",

                invoice_item_id:
                    Number(
                        item.id
                    ),

                job_number:
                    this.allocateNumber(),
            });
        }


        const priorityValues =
            new Set([
                "Low",
                "Medium",
                "High",
                "Urgent",
            ]);


        const requestedPriority =
            String(
                payload.priority
                ||
                "Medium"
            );


        const safePriority =
            priorityValues.has(
                requestedPriority
            )
                ? requestedPriority
                : "Medium";


        const insertJob =
            db.prepare(`
                INSERT INTO jobs
                (
                    job_number,
                    invoice_number,
                    customer_id,

                    design_name,
                    quantity,
                    material_type,

                    description,
                    order_date,
                    priority,
                    delivery_date,
                    remarks,

                    status,
                    created_by,
                    created_at,
                    updated_at
                )
                VALUES
                (
                    @job_number,
                    @invoice_number,
                    @customer_id,

                    @design_name,
                    @quantity,
                    @material_type,

                    @description,
                    @order_date,
                    @priority,
                    @delivery_date,
                    @remarks,

                    @status,
                    @created_by,
                    datetime('now'),
                    datetime('now')
                )
            `);


        const insertJobItem =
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
                    remarks,

                    production_status,

                    updated_by,
                    updated_at
                )
                VALUES
                (
                    @job_id,
                    @invoice_item_id,

                    @product_name,
                    @description,

                    @material_type,
                    @service_type,
                    @design_image_path,

                    @quantity,
                    @unit,

                    @unit_price,
                    @discount,
                    @amount,
                    @remarks,

                    'Pending',

                    @updated_by,
                    datetime('now')
                )
            `);


        const moveExistingJobItem =
            db.prepare(`
                UPDATE job_items
                SET
                    job_id = ?,
                    updated_by =
                        COALESCE(
                            ?,
                            updated_by
                        ),
                    updated_at =
                        datetime('now')
                WHERE id = ?
            `);


        const transaction =
            db.transaction(
                () => {

                    const created:
                        Array<{
                            id:
                                number;

                            job_number:
                                string;

                            invoice_item_id:
                                number;

                            mode:
                                string;
                        }> =
                        [];


                    for (
                        const plan
                        of creationPlan
                    ) {

                        const item =
                            itemById.get(
                                Number(
                                    plan.invoice_item_id
                                )
                            );


                        if (!item) {

                            throw new Error(
                                `Invoice Item ${plan.invoice_item_id} was not found.`
                            );
                        }


                        const productName =
                            String(
                                item.product_name
                                ||
                                item.description
                                ||
                                `Product #${item.id}`
                            ).trim();


                        const source =
                            plan.source;


                        const jobStatus =
                            plan.kind ===
                                "split"
                            &&
                            source
                            &&
                            source.production_status
                                ? String(
                                    source.production_status
                                )
                                : "Pending";


                        const result =
                            insertJob.run({

                                job_number:
                                    plan.job_number,

                                invoice_number:
                                    invoice.invoice_number,

                                customer_id:
                                    invoice.customer_id,

                                design_name:
                                    productName,

                                quantity:
                                    Number(
                                        item.quantity
                                        ||
                                        1
                                    ),

                                material_type:
                                    item.material_type
                                    ??
                                    null,

                                description:
                                    payload.description
                                        ?.trim()
                                    ||
                                    item.description
                                    ||
                                    productName,

                                order_date:
                                    source
                                        ?.source_order_date
                                    ||
                                    payload.order_date
                                        ?.trim()
                                    ||
                                    new Date()
                                        .toISOString()
                                        .slice(
                                            0,
                                            10
                                        ),

                                priority:
                                    source
                                        ?.source_priority
                                    ||
                                    safePriority,

                                delivery_date:
                                    source
                                        ?.source_delivery_date
                                    ||
                                    payload.delivery_date
                                        ?.trim()
                                    ||
                                    null,

                                remarks:
                                    source
                                        ?.source_remarks
                                    ||
                                    payload.remarks
                                        ?.trim()
                                    ||
                                    null,

                                status:
                                    jobStatus,

                                created_by:
                                    userId,
                            });


                        const newJobId =
                            Number(
                                result.lastInsertRowid
                            );


                        if (
                            plan.kind ===
                                "split"
                            &&
                            source
                        ) {

                            /*
                             * Move the existing job_item.
                             * This preserves item ID,
                             * Production Status,
                             * Ready/Delivered timestamps,
                             * and existing Event Engine keys.
                             */
                            moveExistingJobItem.run(
                                newJobId,
                                userId,
                                Number(
                                    source.job_item_id
                                )
                            );

                        }
                        else {

                            insertJobItem.run({

                                job_id:
                                    newJobId,

                                invoice_item_id:
                                    item.id,

                                product_name:
                                    item.product_name
                                    ||
                                    productName,

                                description:
                                    item.description
                                    ||
                                    productName,

                                material_type:
                                    item.material_type
                                    ??
                                    null,

                                service_type:
                                    item.service_type
                                    ??
                                    null,

                                design_image_path:
                                    item.design_image_path
                                    ??
                                    null,

                                quantity:
                                    Number(
                                        item.quantity
                                        ||
                                        1
                                    ),

                                unit:
                                    item.unit
                                    ??
                                    null,

                                unit_price:
                                    Number(
                                        item.unit_price
                                        ||
                                        0
                                    ),

                                discount:
                                    Number(
                                        item.discount
                                        ||
                                        0
                                    ),

                                /*
                                 * invoice_items.amount is READ ONLY here.
                                 * It is never INSERTed/UPDATEd in invoice_items.
                                 */
                                amount:
                                    Number(
                                        item.amount
                                        ||
                                        0
                                    ),

                                remarks:
                                    item.remarks
                                    ??
                                    null,

                                updated_by:
                                    userId,
                            });
                        }


                        created.push({

                            id:
                                newJobId,

                            job_number:
                                plan.job_number,

                            invoice_item_id:
                                Number(
                                    item.id
                                ),

                            mode:
                                plan.kind,
                        });
                    }


                    /*
                     * invoices.job_id stays as the backward-
                     * compatibility pointer to the first/
                     * existing primary Work Order.
                     */
                    if (
                        !invoice.job_id
                        &&
                        created.length >
                            0
                    ) {

                        db.prepare(`
                            UPDATE invoices
                            SET
                                job_id = ?,
                                updated_at =
                                    datetime('now')
                            WHERE id = ?
                        `).run(
                            created[0].id,
                            invoice.id
                        );
                    }


                    return created;
                }
            );


        const created =
            transaction();


        return {

            success:
                true,

            id:
                created[0]
                    ?.id
                ??
                invoice.job_id,

            job_number:
                created[0]
                    ?.job_number
                ??
                null,

            ids:
                created.map(
                    (
                        row
                    ) =>
                        row.id
                ),

            job_numbers:
                created.map(
                    (
                        row
                    ) =>
                        row.job_number
                ),

            jobs:
                created,

            created_count:
                created.length,

            split_count:
                splitMappings.length,

            new_item_count:
                unmappedItems.length,

            skipped_count:
                Math.max(
                    0,
                    existingMappings.length
                    -
                    splitMappings.length
                ),

            invoice_id:
                invoice.id,

            invoice_number:
                invoice.invoice_number,

            customer_id:
                invoice.customer_id,

            customer_name:
                customer.name,
        };
    }


    static createFromInvoice(
        payload: {
            invoice_number:
                string;

            order_date?:
                string | null;

            delivery_date?:
                string | null;

            priority?:
                string | null;

            description?:
                string | null;

            remarks?:
                string | null;
        },
        userId:
            number | null
    ) {

        this.ensureSchema();
        this.ensureSequence();


        const db =
            this.db();


        const invoiceNumber =
            String(
                payload.invoice_number ||
                ""
            ).trim();


        if (!invoiceNumber) {

            return {
                success: false,
                message:
                    "Enter an Invoice Number.",
            };
        }


        const invoice =
            db.prepare(`
                SELECT
                    id,
                    invoice_number,
                    customer_id,
                    job_id

                FROM invoices

                WHERE invoice_number = ?

                LIMIT 1
            `).get(
                invoiceNumber
            ) as {
                id:
                    number;

                invoice_number:
                    string;

                customer_id:
                    number;

                job_id:
                    number | null;
            } | undefined;


        if (!invoice) {

            return {
                success: false,
                message:
                    "Invoice Number was not found.",
            };
        }


        if (invoice.job_id) {

            const existing =
                db.prepare(`
                    SELECT
                        id,
                        job_number

                    FROM jobs

                    WHERE id = ?

                    LIMIT 1
                `).get(
                    invoice.job_id
                ) as {
                    id:
                        number;

                    job_number:
                        string;
                } | undefined;


            if (existing) {

                return {
                    success: false,
                    message:
                        `This Invoice is already linked to ${existing.job_number}.`,
                };
            }
        }


        const customer =
            db.prepare(`
                SELECT
                    id,
                    name,
                    is_active

                FROM customers

                WHERE id = ?

                LIMIT 1
            `).get(
                invoice.customer_id
            ) as {
                id:
                    number;

                name:
                    string;

                is_active:
                    number;
            } | undefined;


        if (
            !customer
            ||
            Number(
                customer.is_active
            ) !== 1
        ) {

            return {
                success: false,
                message:
                    "The Invoice Customer is not active.",
            };
        }


        const priorityValues =
            new Set([
                "Low",
                "Medium",
                "High",
                "Urgent",
            ]);


        const priority =
            priorityValues.has(
                String(
                    payload.priority ||
                    ""
                )
            )
                ? String(
                    payload.priority
                )
                : "Medium";


        const jobNumber =
            this.allocateNumber();


        const transaction =
            db.transaction(
                () => {

                    const result =
                        db.prepare(`
                            INSERT INTO jobs
                            (
                                job_number,
                                invoice_number,
                                customer_id,

                                design_name,
                                quantity,
                                material_type,

                                description,
                                order_date,
                                priority,
                                delivery_date,
                                remarks,

                                status,
                                created_by,
                                created_at,
                                updated_at
                            )

                            VALUES
                            (
                                @job_number,
                                @invoice_number,
                                @customer_id,

                                NULL,
                                1,
                                NULL,

                                @description,
                                @order_date,
                                @priority,
                                @delivery_date,
                                @remarks,

                                'Pending',
                                @created_by,
                                datetime('now'),
                                datetime('now')
                            )
                        `)
                        .run({

                            job_number:
                                jobNumber,

                            invoice_number:
                                invoice.invoice_number,

                            customer_id:
                                invoice.customer_id,

                            description:
                                payload.description
                                ?.trim()
                                ||
                                null,

                            order_date:
                                payload.order_date
                                ?.trim()
                                ||
                                new Date()
                                    .toISOString()
                                    .slice(
                                        0,
                                        10
                                    ),

                            priority,

                            delivery_date:
                                payload.delivery_date
                                ?.trim()
                                ||
                                null,

                            remarks:
                                payload.remarks
                                ?.trim()
                                ||
                                null,

                            created_by:
                                userId,
                        });


                    const jobId =
                        Number(
                            result.lastInsertRowid
                        );


                    db.prepare(`
                        UPDATE invoices

                        SET
                            job_id = ?,
                            updated_at =
                                datetime('now')

                        WHERE id = ?
                    `).run(
                        jobId,
                        invoice.id
                    );


                    return {
                        jobId,
                    };
                }
            );


        const created =
            transaction();


        return {
            success: true,

            id:
                created.jobId,

            job_number:
                jobNumber,

            invoice_id:
                invoice.id,

            invoice_number:
                invoice.invoice_number,

            customer_id:
                invoice.customer_id,

            customer_name:
                customer.name,
        };
    }


    static list(
        filters?:
            WorkOrderFilters
    ) {

        const where:
            string[] =
            [];

        const params:
            any[] =
            [];


        const search =
            filters?.search
                ?.trim();


        if (search) {

            const value =
                `%${search}%`;


            where.push(`
                (
                    j.job_number LIKE ?
                    OR j.invoice_number LIKE ?
                    OR j.description LIKE ?
                    OR j.remarks LIKE ?
                    OR c.name LIKE ?
                    OR c.customer_code LIKE ?
                    OR c.mobile LIKE ?
                )
            `);


            params.push(
                value,
                value,
                value,
                value,
                value,
                value,
                value
            );
        }


        if (
            filters?.status &&
            VALID_STATUS.has(
                filters.status as
                    WorkOrderStatus
            )
        ) {

            where.push(
                "j.status = ?"
            );

            params.push(
                filters.status
            );
        }


        if (
            filters?.priority &&
            VALID_PRIORITY.has(
                filters.priority as
                    WorkOrderPriority
            )
        ) {

            where.push(
                "j.priority = ?"
            );

            params.push(
                filters.priority
            );
        }


        if (
            filters?.from
        ) {

            where.push(
                "j.order_date >= ?"
            );

            params.push(
                filters.from
            );
        }


        if (
            filters?.to
        ) {

            where.push(
                "j.order_date <= ?"
            );

            params.push(
                filters.to
            );
        }


        const whereSql =
            where.length
                ? `WHERE ${where.join(
                    " AND "
                )}`
                : "";


        return this.db()
            .prepare(`
                SELECT
                    j.*,

                    c.customer_code,

                    c.name
                        AS customer_name,

                    c.company_name
                        AS customer_company,

                    c.mobile
                        AS customer_mobile,

                    COALESCE(
                        u.full_name,
                        u.username
                    )
                        AS created_by_name,

                    COALESCE(
                        uu.full_name,
                        uu.username
                    )
                        AS updated_by_name

                FROM jobs j

                LEFT JOIN customers c
                    ON c.id =
                        j.customer_id

                LEFT JOIN users u
                    ON u.id =
                        j.created_by

                LEFT JOIN users uu
                    ON uu.id =
                        j.updated_by

                ${whereSql}

                ORDER BY
                    j.created_at DESC,
                    j.id DESC
            `)
            .all(
                ...params
            );
    }


    /* ========================================================
       GET ONE
    ======================================================== */

    static getById(
        id:
            number
    ) {

        return this.db()
            .prepare(`
                SELECT
                    j.*,

                    c.customer_code,

                    c.name
                        AS customer_name,

                    c.company_name
                        AS customer_company,

                    c.mobile
                        AS customer_mobile,

                    COALESCE(
                        u.full_name,
                        u.username
                    )
                        AS created_by_name,

                    COALESCE(
                        uu.full_name,
                        uu.username
                    )
                        AS updated_by_name

                FROM jobs j

                LEFT JOIN customers c
                    ON c.id =
                        j.customer_id

                LEFT JOIN users u
                    ON u.id =
                        j.created_by

                LEFT JOIN users uu
                    ON uu.id =
                        j.updated_by

                WHERE j.id = ?

                LIMIT 1
            `)
            .get(
                Number(id)
            )
            ||
            null;
    }


    /* ========================================================
       UPDATE
    ======================================================== */

    static update(
        id: number,
        payload:
            WorkOrderCreatePayload,
        userId:
            number | null = null
    ) {

        const existing =
            this.getById(
                id
            ) as any;


        if (!existing) {

            return {
                success: false,
                message:
                    "Work Order was not found.",
            };
        }


        const fields:
            string[] =
            [];

        const values:
            any[] =
            [];


        const add =
            (
                field:
                    string,
                value:
                    any
            ) => {

                fields.push(
                    `${field} = ?`
                );

                values.push(
                    value
                );
            };


        if (
            payload.customer_id !==
            undefined
        ) {

            const customerId =
                Number(
                    payload.customer_id
                );


            if (
                !customerId ||
                !this.activeCustomerExists(
                    customerId
                )
            ) {

                return {
                    success: false,
                    message:
                        "Select an active Customer.",
                };
            }


            add(
                "customer_id",
                customerId
            );
        }


        if (
            payload.design_name !==
            undefined
        ) {

            const value =
                cleanText(
                    payload.design_name
                );


            if (!value) {

                return {
                    success: false,
                    message:
                        "Design Name is required.",
                };
            }


            add(
                "design_name",
                value
            );
        }


        if (
            payload.quantity !==
            undefined
        ) {

            const value =
                Number(
                    payload.quantity
                );


            if (
                !Number.isFinite(value) ||
                value <= 0
            ) {

                return {
                    success: false,
                    message:
                        "Quantity must be greater than zero.",
                };
            }


            add(
                "quantity",
                value
            );
        }



        for (
            const field
            of [
                "thickness",
                "length",
                "width",
                "height",
            ] as const
        ) {

            if (
                payload[field] !==
                undefined
            ) {

                add(
                    field,
                    payload[field] ===
                        null
                        ? null
                        : nonNegative(
                            payload[field]
                        )
                );
            }
        }


        if (
            payload
                .estimated_machine_minutes !==
            undefined
        ) {

            add(
                "estimated_machine_minutes",

                nonNegative(
                    payload
                        .estimated_machine_minutes
                )
            );
        }


        if (
            payload.selling_price !==
            undefined
        ) {

            add(
                "selling_price",

                nonNegative(
                    payload.selling_price
                )
            );
        }


        if (
            payload.description !==
            undefined
        ) {

            add(
                "description",

                cleanText(
                    payload.description
                )
            );
        }


        if (
            payload.order_date !==
            undefined
        ) {

            add(
                "order_date",

                cleanText(
                    payload.order_date
                )
            );
        }


        if (
            payload.order_unit !==
            undefined &&
            VALID_UNIT.has(
                payload.order_unit
            )
        ) {

            add(
                "order_unit",
                payload.order_unit
            );
        }


        if (
            payload.priority !==
            undefined &&
            payload.priority !==
            null &&
            VALID_PRIORITY.has(
                payload.priority
            )
        ) {

            add(
                "priority",
                payload.priority
            );
        }


        if (
            payload.delivery_date !==
            undefined
        ) {

            add(
                "delivery_date",

                cleanText(
                    payload.delivery_date
                )
            );
        }


        if (
            payload.remarks !==
            undefined
        ) {

            add(
                "remarks",

                cleanText(
                    payload.remarks
                )
            );
        }


        if (
            payload.status !==
            undefined &&
            VALID_STATUS.has(
                payload.status
            )
        ) {

            add(
                "status",
                payload.status
            );
        }


        if (
            fields.length ===
            0
        ) {

            return {
                success: false,
                message:
                    "No Work Order changes supplied.",
            };
        }


        if (userId) {

            fields.push(
                "updated_by = ?"
            );

            values.push(
                userId
            );
        }


        fields.push(
            "updated_at = datetime('now')"
        );


        values.push(
            Number(id)
        );


        const result =
            this.db()
                .prepare(`
                    UPDATE jobs
                    SET
                        ${fields.join(", ")}
                    WHERE id = ?
                `)
                .run(
                    ...values
                );


        return {
            success:
                result.changes >
                0,
        };
    }


    /* ========================================================
       STATUS
    ======================================================== */

    static updateStatus(
        id: number,
        status:
            string
    ) {

        if (
            !VALID_STATUS.has(
                status as
                    WorkOrderStatus
            )
        ) {

            return {
                success: false,
                message:
                    "Invalid Work Order status.",
            };
        }


        const completedAt =
            status ===
                "Completed"
                ? localDate()
                : null;


        const result =
            this.db()
                .prepare(`
                    UPDATE jobs
                    SET
                        status = ?,

                        completed_at =
                            CASE
                                WHEN ? = 'Completed'
                                THEN ?
                                ELSE completed_at
                            END,

                        updated_at =
                            datetime('now')

                    WHERE id = ?
                `)
                .run(
                    status,
                    status,
                    completedAt,
                    Number(id)
                );


        return {
            success:
                result.changes >
                0,
        };
    }


    /* ========================================================
       DELETE
    ======================================================== */

    static delete(
        id:
            number
    ) {

        const workOrderId =
            Number(id);


        const existing =
            this.getById(
                workOrderId
            ) as any;


        if (!existing) {

            return {
                success: false,
                message:
                    "Work Order was not found.",
            };
        }


        const db =
            this.db();


        const tables =
            new Set(
                (
                    db.prepare(`
                        SELECT name
                        FROM sqlite_master
                        WHERE type = 'table'
                    `).all() as Array<{
                        name: string;
                    }>
                )
                .map(
                    (row) =>
                        row.name
                )
            );


        if (
            tables.has(
                "invoices"
            )
        ) {

            const invoiceColumns =
                db.prepare(
                    "PRAGMA table_info(invoices)"
                ).all() as Array<{
                    name: string;
                }>;


            const hasJobId =
                invoiceColumns.some(
                    (column) =>
                        column.name ===
                        "job_id"
                );


            if (hasJobId) {

                const linked =
                    db.prepare(`
                        SELECT COUNT(*) AS total
                        FROM invoices
                        WHERE job_id = ?
                    `).get(
                        workOrderId
                    ) as {
                        total:
                            number;
                    };


                if (
                    Number(
                        linked?.total ||
                        0
                    ) > 0
                ) {

                    return {
                        success: false,
                        message:
                            "This Work Order has a linked Invoice and cannot be permanently deleted.",
                    };
                }
            }
        }


        const childTables = [
            "job_items",
            "job_assignments",
            "job_materials",
            "job_attachments",
            "job_progress",
        ];


        const transaction =
            db.transaction(
                () => {

                    for (
                        const table
                        of childTables
                    ) {

                        if (
                            !tables.has(
                                table
                            )
                        ) {
                            continue;
                        }


                        db.prepare(
                            `DELETE FROM ${table} WHERE job_id = ?`
                        ).run(
                            workOrderId
                        );
                    }


                    const result =
                        db.prepare(`
                            DELETE FROM jobs
                            WHERE id = ?
                        `).run(
                            workOrderId
                        );


                    return (
                        result.changes >
                        0
                    );
                }
            );


        return {
            success:
                transaction(),
        };
    }


    /* ========================================================
       SUMMARY
    ======================================================== */

    static getSummary() {

        const row =
            this.db()
                .prepare(`
                    SELECT
                        COUNT(*)
                            AS total_orders,

                        SUM(
                            CASE
                                WHEN status = 'Draft'
                                THEN 1
                                ELSE 0
                            END
                        )
                            AS draft,

                        SUM(
                            CASE
                                WHEN status = 'Pending'
                                THEN 1
                                ELSE 0
                            END
                        )
                            AS pending,

                        SUM(
                            CASE
                                WHEN status = 'Approved'
                                THEN 1
                                ELSE 0
                            END
                        )
                            AS approved,

                        SUM(
                            CASE
                                WHEN status = 'Running'
                                THEN 1
                                ELSE 0
                            END
                        )
                            AS running,

                        SUM(
                            CASE
                                WHEN status = 'Completed'
                                THEN 1
                                ELSE 0
                            END
                        )
                            AS completed,

                        SUM(
                            CASE
                                WHEN status = 'Delivered'
                                THEN 1
                                ELSE 0
                            END
                        )
                            AS delivered,

                        SUM(
                            CASE
                                WHEN status = 'Cancelled'
                                THEN 1
                                ELSE 0
                            END
                        )
                            AS cancelled

                    FROM jobs
                `)
                .get() as
                    Record<
                        string,
                        number
                    >;


        return {

            total_orders:
                Number(
                    row?.total_orders ||
                    0
                ),

            draft:
                Number(
                    row?.draft ||
                    0
                ),

            pending:
                Number(
                    row?.pending ||
                    0
                ),

            approved:
                Number(
                    row?.approved ||
                    0
                ),

            running:
                Number(
                    row?.running ||
                    0
                ),

            completed:
                Number(
                    row?.completed ||
                    0
                ),

            delivered:
                Number(
                    row?.delivered ||
                    0
                ),

            cancelled:
                Number(
                    row?.cancelled ||
                    0
                ),
        };
    }


    static findByCustomer(
        customerId:
            number
    ) {

        return this.list({
            search:
                undefined,
        }).filter(
            (job: any) =>
                Number(
                    job.customer_id
                ) ===
                Number(
                    customerId
                )
        );
    }


    static findByStatus(
        status:
            string
    ) {

        return this.list({
            status,
        });
    }


    static search(
        keyword:
            string
    ) {

        return this.list({
            search:
                keyword,
        });
    }
}