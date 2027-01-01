import { ensureCanonicalRbacSeed } from "./canonical-rbac-seed";
import { ensureCanonicalBaseSchema } from "./canonical-base-schema";
import Database from "better-sqlite3";





/* ============================================================
   CUSTOMER PERFORMANCE SCORE SCHEMA V1
============================================================ */

function ensureCustomerPerformanceScoreSchema(
    db:any
):void {


    db.exec(`

        CREATE TABLE IF NOT EXISTS customer_performance_scores (

            id INTEGER PRIMARY KEY AUTOINCREMENT,


            customer_id INTEGER NOT NULL,


            work_score REAL DEFAULT 0,


            amount_score REAL DEFAULT 0,


            frequency_score REAL DEFAULT 0,


            payment_score REAL DEFAULT 0,


            growth_score REAL DEFAULT 0,


            final_score REAL DEFAULT 0,


            analysis_summary TEXT,


            analysis_date TEXT DEFAULT
                (datetime('now'))

        );



        CREATE INDEX IF NOT EXISTS
            idx_customer_performance_customer

        ON customer_performance_scores(customer_id);


    `);

}


/* ============================================================
   CUSTOMER INTELLIGENCE SCHEMA V1
============================================================ */

function ensureCustomerIntelligenceSchema(
    db:any
):void {


    db.exec(`

        CREATE TABLE IF NOT EXISTS customer_followup_alerts (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            customer_id INTEGER,

            customer_name TEXT NOT NULL,

            phone TEXT,

            last_order_date TEXT,

            last_payment_date TEXT,

            due_amount REAL DEFAULT 0,

            risk_level TEXT DEFAULT 'LOW',

            status TEXT DEFAULT 'OPEN',

            followup_note TEXT,

            next_action_date TEXT,

            created_at TEXT DEFAULT (datetime('now'))

        );


        CREATE TABLE IF NOT EXISTS customer_reviews (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            customer_id INTEGER NOT NULL,

            rating INTEGER DEFAULT 0,

            quality_score INTEGER,

            delivery_score INTEGER,

            communication_score INTEGER,

            product_quality INTEGER DEFAULT 0,

            service_quality INTEGER DEFAULT 0,

            delivery_rating INTEGER DEFAULT 0,

            communication_rating INTEGER DEFAULT 0,

            recommendation_score INTEGER DEFAULT 0,

            feedback TEXT,

            review_status TEXT DEFAULT 'OPEN',

            followup_required INTEGER DEFAULT 0,

            followup_note TEXT,

            created_by INTEGER,

            created_at TEXT DEFAULT (datetime('now')),

            updated_at TEXT DEFAULT (datetime('now'))

        );


        CREATE TABLE IF NOT EXISTS customer_complaints (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            customer_id INTEGER NOT NULL,

            product_id INTEGER,

            complaint_type TEXT,

            problem_category TEXT,

            description TEXT,

            responsible_person TEXT,

            location TEXT,

            image_path TEXT,

            priority TEXT DEFAULT 'MEDIUM',

            status TEXT DEFAULT 'OPEN',

            solution TEXT,

            created_by INTEGER,

            created_at TEXT DEFAULT (datetime('now')),

            updated_at TEXT DEFAULT (datetime('now')),

            closed_at TEXT

        );


        CREATE INDEX IF NOT EXISTS
            idx_customer_followup_customer

        ON customer_followup_alerts(customer_id);



        CREATE INDEX IF NOT EXISTS
            idx_customer_complaint_customer

        ON customer_complaints(customer_id);


    `);

}





/* ============================================================
   NOVA COMPLAINT INTELLIGENCE SCHEMA V1
============================================================ */

function ensureNovaComplaintAlertSchema(
    db:any
):void {


    db.exec(`

        CREATE TABLE IF NOT EXISTS nova_complaint_alerts (

            id INTEGER PRIMARY KEY AUTOINCREMENT,


            complaint_id INTEGER,


            customer_id INTEGER,


            alert_type TEXT NOT NULL,


            severity TEXT NOT NULL DEFAULT 'MEDIUM',


            message TEXT NOT NULL,


            is_read INTEGER NOT NULL DEFAULT 0,


            created_at TEXT DEFAULT
                (datetime('now'))

        );



        CREATE INDEX IF NOT EXISTS

            idx_nova_complaint_alert_read

        ON nova_complaint_alerts(is_read);



        CREATE INDEX IF NOT EXISTS

            idx_nova_complaint_alert_customer

        ON nova_complaint_alerts(customer_id);


    `);

}


/* ============================================================
   CUSTOMER COMPLAINT SYSTEM SCHEMA V1
============================================================ */

function ensureCustomerComplaintSchema(
    db:any
):void {


    db.exec(`

        CREATE TABLE IF NOT EXISTS customer_complaints (

            id INTEGER PRIMARY KEY AUTOINCREMENT,


            customer_id INTEGER NOT NULL,


            product_id INTEGER,


            complaint_type TEXT NOT NULL,


            problem_category TEXT,


            description TEXT,


            responsible_person TEXT,


            location TEXT,


            image_path TEXT,


            priority TEXT DEFAULT 'MEDIUM',


            status TEXT DEFAULT 'OPEN',


            solution TEXT,


            created_by INTEGER,


            created_at TEXT DEFAULT
                (datetime('now')),


            updated_at TEXT DEFAULT
                (datetime('now')),


            closed_at TEXT


        );



        CREATE INDEX IF NOT EXISTS

            idx_customer_complaints_customer

        ON customer_complaints(customer_id);



        CREATE INDEX IF NOT EXISTS

            idx_customer_complaints_status

        ON customer_complaints(status);


    `);

    const complaintColumns: Array<[string, string]> = [
        ["product_id", "INTEGER"],
        ["complaint_type", "TEXT"],
        ["problem_category", "TEXT"],
        ["responsible_person", "TEXT"],
        ["location", "TEXT"],
        ["image_path", "TEXT"],
        ["priority", "TEXT DEFAULT 'MEDIUM'"],
        ["solution", "TEXT"],
        ["created_by", "INTEGER"],
        ["updated_at", "TEXT"],
        ["closed_at", "TEXT"],
    ];

    for (const [columnName, definition] of complaintColumns) {
        ensureColumn(db, "customer_complaints", columnName, definition);
    }

}


/* ============================================================
   CUSTOMER REVIEW SYSTEM SCHEMA V1
============================================================ */

function ensureCustomerReviewSchema(
    db:any
):void {


    db.exec(`

        CREATE TABLE IF NOT EXISTS customer_reviews (

            id INTEGER PRIMARY KEY AUTOINCREMENT,


            customer_id INTEGER NOT NULL,


            rating INTEGER DEFAULT 0,


            product_quality INTEGER DEFAULT 0,


            service_quality INTEGER DEFAULT 0,


            delivery_rating INTEGER DEFAULT 0,


            communication_rating INTEGER DEFAULT 0,


            recommendation_score INTEGER DEFAULT 0,


            feedback TEXT,


            review_status TEXT DEFAULT 'OPEN',


            followup_required INTEGER DEFAULT 0,


            followup_note TEXT,


            created_by INTEGER,


            created_at TEXT DEFAULT
                (datetime('now')),


            updated_at TEXT DEFAULT
                (datetime('now'))

        );



        CREATE INDEX IF NOT EXISTS

            idx_customer_reviews_customer

        ON customer_reviews(customer_id);


    `);

    const reviewColumns: Array<[string, string]> = [
        ["product_quality", "INTEGER DEFAULT 0"],
        ["service_quality", "INTEGER DEFAULT 0"],
        ["delivery_rating", "INTEGER DEFAULT 0"],
        ["communication_rating", "INTEGER DEFAULT 0"],
        ["recommendation_score", "INTEGER DEFAULT 0"],
        ["review_status", "TEXT DEFAULT 'OPEN'"],
        ["followup_required", "INTEGER DEFAULT 0"],
        ["followup_note", "TEXT"],
        ["created_by", "INTEGER"],
        ["updated_at", "TEXT"],
    ];

    for (const [columnName, definition] of reviewColumns) {
        ensureColumn(db, "customer_reviews", columnName, definition);
    }

}


/* ============================================================
   DASHBOARD PERSONALIZATION SCHEMA V1
============================================================ */

function ensureDashboardPreferencesSchema(
    db:any
):void {

    db.exec(`
        CREATE TABLE IF NOT EXISTS dashboard_preferences (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            user_id INTEGER NOT NULL,

            widget_key TEXT NOT NULL,

            visible INTEGER NOT NULL
                DEFAULT 1,

            position INTEGER NOT NULL
                DEFAULT 0,

            updated_at TEXT NOT NULL
                DEFAULT (datetime('now')),

            UNIQUE(
                user_id,
                widget_key
            )

        );


        CREATE INDEX IF NOT EXISTS
            idx_dashboard_preferences_user
        ON dashboard_preferences(user_id);

    `);

}


/* ============================================================
   SPECTRA EMPLOYEES MODERN SCHEMA V1
============================================================ */

function ensureModernEmployeesSchema(
    db: any
): void {

    const tableRow =
        db.prepare(
            `
            SELECT name
            FROM sqlite_master
            WHERE type = 'table'
              AND name = 'employees'
            `
        ).get();


    const createModernTable =
        () => {

            db.exec(
                `
                CREATE TABLE employees (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,

                    employee_code TEXT NOT NULL UNIQUE,

                    first_name TEXT NOT NULL,
                    last_name TEXT,
                    full_name TEXT NOT NULL,

                    father_name TEXT,
                    mother_name TEXT,

                    gender TEXT NOT NULL
                        CHECK (
                            gender IN (
                                'Male',
                                'Female',
                                'Other'
                            )
                        ),

                    marital_status TEXT NOT NULL
                        CHECK (
                            marital_status IN (
                                'Single',
                                'Married',
                                'Divorced',
                                'Widowed'
                            )
                        ),

                    date_of_birth TEXT,

                    mobile TEXT NOT NULL UNIQUE,
                    email TEXT UNIQUE,
                    nid TEXT UNIQUE,

                    emergency_contact_name TEXT,
                    emergency_contact_number TEXT,

                    document_name TEXT,
                    document_path TEXT,

                    department TEXT NOT NULL,
                    designation TEXT NOT NULL,
                    employment_type TEXT NOT NULL,

                    joining_date TEXT NOT NULL,
                    resign_date TEXT,

                    basic_salary REAL NOT NULL
                        DEFAULT 0
                        CHECK (basic_salary >= 0),

                    overtime_rate REAL NOT NULL
                        DEFAULT 0
                        CHECK (overtime_rate >= 0),

                    allowance REAL NOT NULL
                        DEFAULT 0
                        CHECK (allowance >= 0),

                    bonus REAL NOT NULL
                        DEFAULT 0
                        CHECK (bonus >= 0),

                    is_active INTEGER NOT NULL
                        DEFAULT 1
                        CHECK (is_active IN (0,1)),

                    created_by INTEGER,
                    updated_by INTEGER,

                    created_at TEXT NOT NULL
                        DEFAULT (datetime('now')),

                    updated_at TEXT NOT NULL
                        DEFAULT (datetime('now'))
                );

                CREATE INDEX IF NOT EXISTS
                    idx_employees_full_name
                ON employees(full_name);

                CREATE INDEX IF NOT EXISTS
                    idx_employees_department
                ON employees(department);

                CREATE INDEX IF NOT EXISTS
                    idx_employees_designation
                ON employees(designation);

                CREATE INDEX IF NOT EXISTS
                    idx_employees_active
                ON employees(is_active);
                `
            );
        };


    if (!tableRow) {

        createModernTable();

        console.log(
            "EMPLOYEE SCHEMA: modern employees table created."
        );

        return;
    }


    const columns =
        db.prepare(
            `PRAGMA table_info(employees)`
        ).all();


    const columnNames =
        new Set(
            columns.map(
                (column: any) =>
                    String(
                        column.name
                    )
            )
        );


    const isModern =
        columnNames.has(
            "employee_code"
        )
        &&
        columnNames.has(
            "full_name"
        )
        &&
        columnNames.has(
            "mobile"
        )
        &&
        columnNames.has(
            "basic_salary"
        );


    if (isModern) {

        /* SPECTRA EMPLOYEE EMERGENCY DOCUMENT V1 */

        const additiveColumns = [
            [
                "advance_balance",
                "REAL NOT NULL DEFAULT 0",
            ],
            [
                "date_of_birth",
                "TEXT",
            ],
            [
                "emergency_contact_name",
                "TEXT",
            ],
            [
                "emergency_contact_number",
                "TEXT",
            ],
            [
                "document_name",
                "TEXT",
            ],
            [
                "document_path",
                "TEXT",
            ],
        ];


        for (
            const [
                columnName,
                definition,
            ]
            of additiveColumns
        ) {

            if (
                columnNames.has(
                    columnName
                )
            ) {

                continue;
            }


            db.exec(
                `ALTER TABLE employees ADD COLUMN ${columnName} ${definition}`
            );
        }


        return;
    }


    const isLegacy =
        columnNames.has(
            "name"
        )
        &&
        columnNames.has(
            "role"
        )
        &&
        columnNames.has(
            "phone"
        )
        &&
        columnNames.has(
            "monthly_salary"
        );


    if (!isLegacy) {

        throw new Error(
            "Unsupported employees table schema. Automatic migration stopped."
        );
    }


    const employeeCountRow =
        db.prepare(
            `
            SELECT COUNT(*) AS total
            FROM employees
            `
        ).get();


    const employeeCount =
        Number(
            employeeCountRow?.total
            ||
            0
        );


    if (employeeCount !== 0) {

        throw new Error(
            "Legacy employees table contains data. Automatic empty-table migration was stopped."
        );
    }


    const childReferences = [
        ["attendance", "employee_id"],
        ["employee_payments", "employee_id"],
        ["employee_prayer_logs", "employee_id"],
        ["employee_user_links", "employee_id"],
        ["job_assignments", "employee_id"],
        ["jobs", "operator_id"],
        ["jobs", "designer_id"],
    ];


    for (
        const [
            table,
            column,
        ]
        of childReferences
    ) {

        const childTable =
            db.prepare(
                `
                SELECT name
                FROM sqlite_master
                WHERE type = 'table'
                  AND name = ?
                `
            ).get(
                table
            );


        if (!childTable) {

            continue;
        }


        const childColumns =
            db.prepare(
                `PRAGMA table_info("${table}")`
            ).all();


        const hasColumn =
            childColumns.some(
                (item: any) =>
                    String(
                        item.name
                    ) ===
                    column
            );


        if (!hasColumn) {

            continue;
        }


        const row =
            db.prepare(
                `
                SELECT COUNT(*) AS total
                FROM "${table}"
                WHERE "${column}" IS NOT NULL
                `
            ).get();


        const total =
            Number(
                row?.total
                ||
                0
            );


        if (total !== 0) {

            throw new Error(
                `Employee migration blocked: ${table}.${column} contains references.`
            );
        }
    }


    db.pragma(
        "foreign_keys = OFF"
    );


    try {

        const migrate =
            db.transaction(
                () => {

                    db.exec(
                        `DROP TABLE employees`
                    );

                    createModernTable();
                }
            );


        migrate();

    }
    finally {

        
    db.pragma(
            "foreign_keys = ON"
        );
    }


    console.log(
        "EMPLOYEE SCHEMA: legacy empty table migrated to modern V1."
    );
}

import path from "path";
import fs from "fs";

import {
    getActiveCompanyDatabasePath,
} from "./company-registry";

let db: Database.Database | null = null;


/* ============================================================
   CUSTOMER SCHEMA MIGRATION
============================================================ */

function getColumnNames(
    database: Database.Database,
    tableName: string
): Set<string> {

    const rows = database
        .prepare(`PRAGMA table_info(${tableName})`)
        .all() as Array<{ name: string }>;

    return new Set(
        rows.map((row) => row.name)
    );
}


function ensureColumn(
    database: Database.Database,
    tableName: string,
    columnName: string,
    definition: string
): void {

    const columns = getColumnNames(
        database,
        tableName
    );

    if (columns.has(columnName)) {
        return;
    }

    database.exec(
        `ALTER TABLE ${tableName}
         ADD COLUMN ${columnName} ${definition}`
    );

    console.log(
        `DATABASE MIGRATION: ${tableName}.${columnName} added`
    );
}



/* ============================================================
   SPECTRA EMPLOYEE SALARY PAYMENT SCHEMA V1
============================================================ */

function ensureEmployeeSalaryPaymentSchema(
    database: Database.Database
): void {

    database.exec(
        `
        CREATE TABLE IF NOT EXISTS employee_salary_transactions (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            employee_id INTEGER NOT NULL
                REFERENCES employees(id),

            amount REAL NOT NULL
                CHECK(amount >= 0),

            transaction_type TEXT NOT NULL
                CHECK(
                    transaction_type IN (
                        'ADVANCE',
                        'SALARY'
                    )
                ),

            payment_method TEXT NOT NULL,

            note TEXT,

            transaction_date TEXT NOT NULL,

            adjusted_amount REAL NOT NULL
                DEFAULT 0,

            created_by INTEGER,

            created_at TEXT NOT NULL
                DEFAULT (datetime('now'))
        );


        CREATE INDEX IF NOT EXISTS
            idx_employee_salary_transactions_employee_date

        ON employee_salary_transactions(
            employee_id,
            transaction_date
        );
        `
    );

}


function migrateCustomersSchema(
    database: Database.Database
): void {

    database.exec(`
        CREATE TABLE IF NOT EXISTS customers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,

            customer_code TEXT,

            name TEXT NOT NULL,

            company_name TEXT,
            contact_person TEXT,

            address TEXT,

            mobile TEXT,
            alternate_mobile TEXT,

            email TEXT,
            website TEXT,

            billing_address TEXT,
            delivery_address TEXT,

            area TEXT,
            district TEXT,
            postal_code TEXT,

            customer_type TEXT DEFAULT 'Factory',

            trade_license TEXT,
            tin_no TEXT,
            vat_no TEXT,
            nid TEXT,

            opening_balance REAL DEFAULT 0,
            opening_balance_type TEXT DEFAULT 'Due',

            credit_limit REAL DEFAULT 0,
            default_discount REAL DEFAULT 0,

            preferred_payment_method TEXT DEFAULT 'Cash',

            assigned_sales_person INTEGER,

            tags TEXT,
            notes TEXT,

            is_active INTEGER DEFAULT 1,

            created_by INTEGER,
            updated_by INTEGER,

            created_at TEXT DEFAULT (datetime('now')),
            updated_at TEXT DEFAULT (datetime('now'))
        )
    `);

    const migration = database.transaction(() => {

        ensureColumn(
            database,
            "customers",
            "customer_code",
            "TEXT"
        );

        ensureColumn(
            database,
            "customers",
            "alternate_mobile",
            "TEXT"
        );

        ensureColumn(
            database,
            "customers",
            "website",
            "TEXT"
        );

        ensureColumn(
            database,
            "customers",
            "billing_address",
            "TEXT"
        );

        ensureColumn(
            database,
            "customers",
            "delivery_address",
            "TEXT"
        );

        ensureColumn(
            database,
            "customers",
            "area",
            "TEXT"
        );

        ensureColumn(
            database,
            "customers",
            "district",
            "TEXT"
        );

        ensureColumn(
            database,
            "customers",
            "postal_code",
            "TEXT"
        );

        ensureColumn(
            database,
            "customers",
            "trade_license",
            "TEXT"
        );

        ensureColumn(
            database,
            "customers",
            "tin_no",
            "TEXT"
        );

        ensureColumn(
            database,
            "customers",
            "vat_no",
            "TEXT"
        );

        ensureColumn(
            database,
            "customers",
            "nid",
            "TEXT"
        );

        ensureColumn(
            database,
            "customers",
            "default_discount",
            "REAL DEFAULT 0"
        );

        ensureColumn(
            database,
            "customers",
            "preferred_payment_method",
            "TEXT DEFAULT 'Cash'"
        );

        ensureColumn(
            database,
            "customers",
            "assigned_sales_person",
            "INTEGER"
        );

        ensureColumn(
            database,
            "customers",
            "tags",
            "TEXT"
        );

        ensureColumn(
            database,
            "customers",
            "created_by",
            "INTEGER"
        );

        ensureColumn(
            database,
            "customers",
            "updated_by",
            "INTEGER"
        );

    });

    migration();

    const columns =
        getColumnNames(database, "customers");

    if (
        columns.has("address") &&
        columns.has("billing_address")
    ) {
        database.exec(`
            UPDATE customers
            SET billing_address = address
            WHERE billing_address IS NULL
              AND address IS NOT NULL
        `);
    }

    if (
        columns.has("address") &&
        columns.has("delivery_address")
    ) {
        database.exec(`
            UPDATE customers
            SET delivery_address = address
            WHERE delivery_address IS NULL
              AND address IS NOT NULL
        `);
    }

    database.exec(`
        CREATE INDEX IF NOT EXISTS
            idx_customers_name
        ON customers(name);

        CREATE INDEX IF NOT EXISTS
            idx_customers_mobile
        ON customers(mobile);

        CREATE INDEX IF NOT EXISTS
            idx_customers_type
        ON customers(customer_type);

        CREATE INDEX IF NOT EXISTS
            idx_customers_active
        ON customers(is_active);

        CREATE UNIQUE INDEX IF NOT EXISTS
            idx_customers_code
        ON customers(customer_code)
        WHERE customer_code IS NOT NULL
          AND customer_code <> '';
    `);
}


/**
 * ============================================================
 * Get Database Path
 * ============================================================
 */

export function getDatabasePath(): string {
    return getActiveCompanyDatabasePath();
}


/* ============================================================
   SPECTRA SUPPLIER MANAGEMENT V1
   SUPPLIER MASTER SCHEMA
============================================================ */

function migrateSuppliersSchema(
    database: Database.Database
): void {

    database.exec(`
        CREATE TABLE IF NOT EXISTS suppliers
        (
            id INTEGER PRIMARY KEY AUTOINCREMENT,

            supplier_code TEXT NOT NULL UNIQUE,

            name TEXT NOT NULL,

            company_name TEXT,
            contact_person TEXT,

            mobile TEXT,
            alternate_mobile TEXT,

            email TEXT,
            website TEXT,

            billing_address TEXT,
            pickup_address TEXT,

            area TEXT,
            district TEXT,
            postal_code TEXT,

            supplier_type TEXT NOT NULL
                DEFAULT 'Local Supplier',

            trade_license TEXT,
            tin_no TEXT,
            vat_no TEXT,
            nid TEXT,

            opening_balance REAL NOT NULL
                DEFAULT 0,

            opening_balance_type TEXT NOT NULL
                DEFAULT 'Payable',

            credit_limit REAL NOT NULL
                DEFAULT 0,

            preferred_payment_method TEXT NOT NULL
                DEFAULT 'Cash',

            bank_name TEXT,
            bank_account_name TEXT,
            bank_account_number TEXT,
            bank_branch TEXT,

            notes TEXT,
            tags TEXT,

            is_active INTEGER NOT NULL
                DEFAULT 1,

            created_by INTEGER,
            updated_by INTEGER,

            created_at TEXT NOT NULL
                DEFAULT CURRENT_TIMESTAMP,

            updated_at TEXT NOT NULL
                DEFAULT CURRENT_TIMESTAMP
        );


        CREATE INDEX IF NOT EXISTS
            idx_suppliers_name
        ON suppliers(name);


        CREATE INDEX IF NOT EXISTS
            idx_suppliers_mobile
        ON suppliers(mobile);


        CREATE INDEX IF NOT EXISTS
            idx_suppliers_active
        ON suppliers(is_active);
    `);
}

/* ============================================================
   AUTH APPROVAL / DESIGNATION MIGRATION V2
============================================================ */

function ensureAuthBaseSchema(
    database: Database.Database
): void {

    database.exec(`
        CREATE TABLE IF NOT EXISTS roles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE
        );

        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            full_name TEXT,
            email TEXT UNIQUE,
            phone TEXT,

            role_id INTEGER
                REFERENCES roles(id)
                ON DELETE SET NULL,

            created_at TEXT
                DEFAULT (datetime('now')),

            updated_at TEXT
                DEFAULT (datetime('now')),

            password_changed_at TEXT,

            created_by INTEGER
                REFERENCES users(id),

            last_login TEXT,
            profile_photo TEXT,

            failed_login_attempts INTEGER
                DEFAULT 0
                CHECK(failed_login_attempts >= 0),

            is_active INTEGER
                DEFAULT 1
                CHECK(is_active IN (0, 1)),

            locked_until TEXT
        );
    `);
}

function ensureAuthUserColumn(
    database: Database.Database,
    columnName: string,
    definition: string
): void {

    const columns = database
        .prepare(
            "PRAGMA table_info(users)"
        )
        .all() as Array<{
            name: string;
        }>;

    const exists = columns.some(
        (column) =>
            column.name === columnName
    );

    if (exists) {
        return;
    }

    database.exec(
        `ALTER TABLE users
         ADD COLUMN ${columnName} ${definition}`
    );

    console.log(
        `AUTH MIGRATION: users.${columnName} added`
    );
}


function migrateAuthApprovalSchemaV2(
    database: Database.Database
): void {

    ensureAuthUserColumn(
        database,
        "designation",
        "TEXT"
    );

    ensureAuthUserColumn(
        database,
        "approval_status",
        "TEXT DEFAULT 'Approved'"
    );

    ensureAuthUserColumn(
        database,
        "approved_by",
        "INTEGER"
    );

    ensureAuthUserColumn(
        database,
        "approved_at",
        "TEXT"
    );

    ensureAuthUserColumn(
        database,
        "rejected_at",
        "TEXT"
    );

    ensureAuthUserColumn(
        database,
        "rejection_reason",
        "TEXT"
    );


    database.exec(`
        UPDATE users
        SET
            approval_status = 'Approved',
            approved_at = COALESCE(
                approved_at,
                created_at
            )
        WHERE
            is_active = 1
            AND (
                approval_status IS NULL
                OR approval_status = ''
                OR approval_status = 'Approved'
            );

        CREATE INDEX IF NOT EXISTS
            idx_users_approval_status
        ON users(approval_status);
    `);
}


/* ============================================================
   SPECTRA GOVERNANCE V1
   APPEND-ONLY ACTIVITY, AUTH SESSIONS AND ACTION APPROVALS
============================================================ */

function migrateGovernanceSchemaV1(
    database: Database.Database
): void {

    database.exec(`
        CREATE TABLE IF NOT EXISTS auth_sessions_v2 (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_token TEXT NOT NULL UNIQUE,
            user_id INTEGER NOT NULL,
            username TEXT NOT NULL,
            role_name TEXT,
            login_time TEXT NOT NULL DEFAULT (datetime('now')),
            logout_time TEXT,
            last_activity TEXT NOT NULL DEFAULT (datetime('now')),
            logout_reason TEXT,
            device TEXT NOT NULL DEFAULT 'Desktop',
            platform TEXT,
            app_version TEXT,
            is_active INTEGER NOT NULL DEFAULT 1
                CHECK (is_active IN (0, 1)),
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE INDEX IF NOT EXISTS idx_auth_sessions_v2_user
        ON auth_sessions_v2(user_id, login_time DESC);

        CREATE INDEX IF NOT EXISTS idx_auth_sessions_v2_active
        ON auth_sessions_v2(is_active, last_activity DESC);

        CREATE TABLE IF NOT EXISTS activity_audit_v2 (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_uuid TEXT NOT NULL UNIQUE,
            user_id INTEGER,
            session_id INTEGER,
            username TEXT,
            role_name TEXT,
            module TEXT NOT NULL,
            action TEXT NOT NULL,
            entity_type TEXT,
            entity_id TEXT,
            outcome TEXT NOT NULL DEFAULT 'SUCCESS'
                CHECK (outcome IN ('SUCCESS', 'FAILED', 'DENIED', 'PENDING')),
            details TEXT,
            metadata_json TEXT,
            device TEXT NOT NULL DEFAULT 'Desktop',
            platform TEXT,
            occurred_at TEXT NOT NULL DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (session_id) REFERENCES auth_sessions_v2(id)
        );

        CREATE INDEX IF NOT EXISTS idx_activity_audit_v2_time
        ON activity_audit_v2(occurred_at DESC, id DESC);

        CREATE INDEX IF NOT EXISTS idx_activity_audit_v2_user
        ON activity_audit_v2(user_id, occurred_at DESC);

        CREATE INDEX IF NOT EXISTS idx_activity_audit_v2_module
        ON activity_audit_v2(module, action, occurred_at DESC);

        CREATE TRIGGER IF NOT EXISTS activity_audit_v2_no_update
        BEFORE UPDATE ON activity_audit_v2
        BEGIN
            SELECT RAISE(ABORT, 'Activity audit records are immutable');
        END;

        CREATE TRIGGER IF NOT EXISTS activity_audit_v2_no_delete
        BEFORE DELETE ON activity_audit_v2
        BEGIN
            SELECT RAISE(ABORT, 'Activity audit records are immutable');
        END;

        CREATE TABLE IF NOT EXISTS business_action_requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            request_no TEXT NOT NULL UNIQUE,
            executor_key TEXT NOT NULL,
            module TEXT NOT NULL,
            action TEXT NOT NULL,
            entity_type TEXT,
            entity_id TEXT,
            payload_json TEXT NOT NULL,
            summary TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Pending'
                CHECK (status IN (
                    'Pending',
                    'Processing',
                    'Approved',
                    'Rejected',
                    'Failed',
                    'Cancelled'
                )),
            requested_by INTEGER NOT NULL,
            requested_at TEXT NOT NULL DEFAULT (datetime('now')),
            reviewed_by INTEGER,
            reviewed_at TEXT,
            review_note TEXT,
            execution_result_json TEXT,
            idempotency_key TEXT,
            FOREIGN KEY (requested_by) REFERENCES users(id),
            FOREIGN KEY (reviewed_by) REFERENCES users(id)
        );

        CREATE INDEX IF NOT EXISTS idx_business_action_pending
        ON business_action_requests(status, requested_at, id);

        CREATE INDEX IF NOT EXISTS idx_business_action_requester
        ON business_action_requests(requested_by, requested_at DESC);

        CREATE UNIQUE INDEX IF NOT EXISTS idx_business_action_idempotency
        ON business_action_requests(idempotency_key)
        WHERE idempotency_key IS NOT NULL
          AND idempotency_key <> '';
    `);
}

/**
 * ============================================================
 * Database Initialize
 * ============================================================
 */

export function initDatabase(): Database.Database {

    if (db) {
        return db;
    }

    const databasePath =
        getDatabasePath();

    fs.mkdirSync(
        path.dirname(databasePath),
        {
            recursive: true
        }
    );

    db = new Database(
        databasePath
    );

    db.pragma(
        "journal_mode = WAL"
    );

    db.pragma(
        "foreign_keys = ON"
    );

    db.pragma(
        "synchronous = NORMAL"
    );

    db.pragma(
        "temp_store = MEMORY"
    );

    db.pragma(
        "busy_timeout = 5000"
    );

    ensureModernEmployeesSchema(db);

    ensureDashboardPreferencesSchema(db);

    ensureCustomerIntelligenceSchema(db);

    ensureCustomerReviewSchema(db);

    ensureCustomerComplaintSchema(db);

    ensureNovaComplaintAlertSchema(db);

    ensureCustomerPerformanceScoreSchema(db);
    ensureEmployeeSalaryPaymentSchema(db);

    migrateCustomersSchema(db);
    migrateSuppliersSchema(db);
    ensureAuthBaseSchema(db);
    migrateAuthApprovalSchemaV2(db);
    ensureCanonicalBaseSchema(db);

/* SPECTRA CANONICAL RBAC SEED V6D7B */
ensureCanonicalRbacSeed(db);
    migrateGovernanceSchemaV1(db);

    console.log(
        "DATABASE CONNECTED:",
        databasePath
    );

    return db;
}


/**
 * ============================================================
 * Get Active Database
 * ============================================================
 */

export function getDb(): Database.Database {

    if (!db) {
        return initDatabase();
    }

    return db;
}


/**
 * ============================================================
 * Close Database
 * ============================================================
 */

export function closeDatabase(): void {

    if (db) {

        db.close();

        db = null;

        console.log(
            "DATABASE CLOSED"
        );
    }
}


/**
 * ============================================================
 * Audit Log Helper
 * ============================================================
 */

export function logAudit(
    userId: number | null,
    action: string | null,
    module: string | null,
    description: string | null
): void {

    const database =
        getDb();

    database.prepare(
        `
        INSERT INTO audit_logs
        (
            user_id,
            action,
            module,
            details,
            logged_at
        )
        VALUES
        (?, ?, ?, ?, datetime('now'))
        `
    ).run(
        userId,
        action,
        module,
        description
    );
}

