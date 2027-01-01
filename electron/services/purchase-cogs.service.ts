import {
    getDb,
} from "../db/database";

import { AccountingCoreService } from "./accounting-core.service";
import JournalPostingService from "./journal-posting.service";


type ReportInput = {
    from_date?: string | null;
    to_date?: string | null;
};


type JournalLine = {
    system_key: string;
    debit?: number;
    credit?: number;
    party_type?: string | null;
    party_id?: number | null;
    description?: string | null;
};


type SyncResult = {
    posted: number;
    voided: number;
    warnings: string[];
};


export class PurchaseCogsService {

    private static money(value: unknown): number {
        const number = Number(value ?? 0);

        if (!Number.isFinite(number)) {
            return 0;
        }

        return Number(number.toFixed(2));
    }


    private static qty(value: unknown): number {
        const number = Number(value ?? 0);

        if (!Number.isFinite(number)) {
            return 0;
        }

        return Number(number.toFixed(4));
    }


    private static unitCost(value: unknown): number {
        const number = Number(value ?? 0);

        if (!Number.isFinite(number)) {
            return 0;
        }

        return Number(number.toFixed(6));
    }


    private static cleanDate(value: unknown): string | null {
        const text = String(value ?? "").trim();

        if (!text) {
            return null;
        }

        const match = text.match(/^(\d{4}-\d{2}-\d{2})/);

        return match?.[1] ?? null;
    }


    private static today(): string {
        return new Date().toISOString().slice(0, 10);
    }


    private static tableExists(db: any, tableName: string): boolean {
        return Boolean(
            db.prepare(`
                SELECT 1
                FROM sqlite_master
                WHERE type = 'table'
                  AND name = ?
                LIMIT 1
            `).get(tableName)
        );
    }


    static ensureSchema() {
        AccountingCoreService.ensureSchema();
        const db = getDb();

        if (
            !this.tableExists(db, "chart_of_accounts")
            ||
            !this.tableExists(db, "journal_entries")
            ||
            !this.tableExists(db, "journal_entry_lines")
        ) {
            throw new Error(
                "Accounting Core V1 is required before Purchase & COGS Accounting V1."
            );
        }

        db.exec(`
            CREATE TABLE IF NOT EXISTS inventory_materials (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                material_code TEXT NOT NULL UNIQUE,
                material_name TEXT NOT NULL,
                unit TEXT NOT NULL DEFAULT 'pcs',
                opening_qty REAL NOT NULL DEFAULT 0,
                opening_unit_cost REAL NOT NULL DEFAULT 0,
                reorder_level REAL NOT NULL DEFAULT 0,
                notes TEXT,
                is_active INTEGER NOT NULL DEFAULT 1,
                created_by INTEGER,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CHECK(opening_qty >= 0),
                CHECK(opening_unit_cost >= 0)
            );

            CREATE INDEX IF NOT EXISTS idx_inventory_materials_active
            ON inventory_materials(is_active, material_name);

            CREATE TABLE IF NOT EXISTS purchases (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                purchase_number TEXT NOT NULL UNIQUE,
                supplier_id INTEGER NOT NULL,
                purchase_date TEXT NOT NULL,
                purchase_type TEXT NOT NULL DEFAULT 'Inventory'
                    CHECK(purchase_type IN ('Inventory', 'Direct COGS')),
                subtotal REAL NOT NULL DEFAULT 0,
                discount REAL NOT NULL DEFAULT 0,
                tax REAL NOT NULL DEFAULT 0,
                shipping REAL NOT NULL DEFAULT 0,
                total_amount REAL NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'Draft'
                    CHECK(status IN ('Draft', 'Posted', 'Cancelled')),
                supplier_invoice_number TEXT,
                reference TEXT,
                notes TEXT,
                created_by INTEGER,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(supplier_id) REFERENCES suppliers(id),
                CHECK(subtotal >= 0),
                CHECK(discount >= 0),
                CHECK(tax >= 0),
                CHECK(shipping >= 0),
                CHECK(total_amount >= 0)
            );

            CREATE INDEX IF NOT EXISTS idx_purchases_supplier
            ON purchases(supplier_id, purchase_date, status);

            CREATE INDEX IF NOT EXISTS idx_purchases_date
            ON purchases(purchase_date, status);

            CREATE TABLE IF NOT EXISTS purchase_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                purchase_id INTEGER NOT NULL,
                material_id INTEGER,
                description TEXT,
                quantity REAL NOT NULL DEFAULT 1,
                unit TEXT,
                unit_cost REAL NOT NULL DEFAULT 0,
                line_total REAL NOT NULL DEFAULT 0,
                notes TEXT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(purchase_id)
                    REFERENCES purchases(id)
                    ON DELETE CASCADE,
                FOREIGN KEY(material_id)
                    REFERENCES inventory_materials(id),
                CHECK(quantity > 0),
                CHECK(unit_cost >= 0),
                CHECK(line_total >= 0)
            );

            CREATE INDEX IF NOT EXISTS idx_purchase_items_purchase
            ON purchase_items(purchase_id, id);

            CREATE INDEX IF NOT EXISTS idx_purchase_items_material
            ON purchase_items(material_id, purchase_id);

            CREATE TABLE IF NOT EXISTS supplier_payments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                payment_number TEXT NOT NULL UNIQUE,
                supplier_id INTEGER NOT NULL,
                purchase_id INTEGER,
                payment_date TEXT NOT NULL,
                amount REAL NOT NULL,
                payment_method TEXT NOT NULL DEFAULT 'Cash',
                bank_account_id INTEGER,
                mobile_banking_account_id INTEGER,
                reference TEXT,
                notes TEXT,
                status TEXT NOT NULL DEFAULT 'Posted'
                    CHECK(status IN ('Draft', 'Posted', 'Cancelled')),
                created_by INTEGER,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(supplier_id) REFERENCES suppliers(id),
                FOREIGN KEY(purchase_id) REFERENCES purchases(id),
                CHECK(amount > 0)
            );

            CREATE INDEX IF NOT EXISTS idx_supplier_payments_supplier
            ON supplier_payments(supplier_id, payment_date, status);

            CREATE INDEX IF NOT EXISTS idx_supplier_payments_purchase
            ON supplier_payments(purchase_id, payment_date, status);

            CREATE TABLE IF NOT EXISTS inventory_movements (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                material_id INTEGER NOT NULL,
                movement_date TEXT NOT NULL,
                movement_type TEXT NOT NULL
                    CHECK(movement_type IN (
                        'Opening',
                        'Purchase',
                        'Consumption',
                        'Adjustment'
                    )),
                quantity_in REAL NOT NULL DEFAULT 0,
                quantity_out REAL NOT NULL DEFAULT 0,
                unit_cost REAL NOT NULL DEFAULT 0,
                total_value REAL NOT NULL DEFAULT 0,
                source_type TEXT NOT NULL,
                source_id INTEGER NOT NULL,
                source_line_id INTEGER,
                reference TEXT,
                notes TEXT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(material_id) REFERENCES inventory_materials(id),
                CHECK(quantity_in >= 0),
                CHECK(quantity_out >= 0),
                CHECK(unit_cost >= 0),
                CHECK(total_value >= 0),
                CHECK(
                    (quantity_in > 0 AND quantity_out = 0)
                    OR
                    (quantity_out > 0 AND quantity_in = 0)
                )
            );

            CREATE INDEX IF NOT EXISTS idx_inventory_movements_material
            ON inventory_movements(material_id, movement_date, id);

            CREATE INDEX IF NOT EXISTS idx_inventory_movements_source
            ON inventory_movements(source_type, source_id, source_line_id);

            CREATE TABLE IF NOT EXISTS material_issues (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                issue_number TEXT NOT NULL UNIQUE,
                issue_date TEXT NOT NULL,
                job_id INTEGER,
                status TEXT NOT NULL DEFAULT 'Draft'
                    CHECK(status IN ('Draft', 'Posted', 'Cancelled')),
                reference TEXT,
                notes TEXT,
                created_by INTEGER,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(job_id) REFERENCES jobs(id)
            );

            CREATE INDEX IF NOT EXISTS idx_material_issues_date
            ON material_issues(issue_date, status);

            CREATE TABLE IF NOT EXISTS material_issue_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                issue_id INTEGER NOT NULL,
                material_id INTEGER NOT NULL,
                quantity REAL NOT NULL,
                unit_cost REAL NOT NULL DEFAULT 0,
                total_cost REAL NOT NULL DEFAULT 0,
                notes TEXT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(issue_id)
                    REFERENCES material_issues(id)
                    ON DELETE CASCADE,
                FOREIGN KEY(material_id)
                    REFERENCES inventory_materials(id),
                CHECK(quantity > 0),
                CHECK(unit_cost >= 0),
                CHECK(total_cost >= 0)
            );

            CREATE INDEX IF NOT EXISTS idx_material_issue_items_issue
            ON material_issue_items(issue_id, id);

            CREATE TABLE IF NOT EXISTS supplier_ledger_entries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                supplier_id INTEGER NOT NULL,
                entry_date TEXT NOT NULL,
                entry_type TEXT NOT NULL,
                debit REAL NOT NULL DEFAULT 0,
                credit REAL NOT NULL DEFAULT 0,
                description TEXT,
                reference TEXT,
                source_type TEXT,
                source_id INTEGER,
                created_by INTEGER,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(supplier_id) REFERENCES suppliers(id)
            );

            CREATE INDEX IF NOT EXISTS idx_supplier_ledger_supplier_date
            ON supplier_ledger_entries(supplier_id, entry_date, id);
        `);

        const assetRoot = db.prepare(`
            SELECT id
            FROM chart_of_accounts
            WHERE system_key = 'ASSET_ROOT'
            LIMIT 1
        `).get() as any;

        if (!assetRoot?.id) {
            throw new Error(
                "Accounting Core Asset root account is missing."
            );
        }

        const inventoryByKey = db.prepare(`
            SELECT id, account_code
            FROM chart_of_accounts
            WHERE system_key = 'INVENTORY'
            LIMIT 1
        `).get() as any;

        if (inventoryByKey?.id) {
            db.prepare(`
                UPDATE chart_of_accounts
                SET
                    account_name = 'Inventory and Raw Materials',
                    account_type = 'Asset',
                    account_subtype = 'Inventory',
                    normal_balance = 'Debit',
                    parent_id = ?,
                    is_system = 1,
                    is_postable = 1,
                    is_active = 1,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            `).run(
                Number(assetRoot.id),
                Number(inventoryByKey.id)
            );
        }
        else {
            const codeConflict = db.prepare(`
                SELECT id, system_key
                FROM chart_of_accounts
                WHERE account_code = '1300'
                LIMIT 1
            `).get() as any;

            if (codeConflict?.id) {
                throw new Error(
                    "Chart of Accounts code 1300 is already in use. Purchase/COGS installation stopped without overwriting it."
                );
            }

            db.prepare(`
                INSERT INTO chart_of_accounts (
                    account_code,
                    account_name,
                    account_type,
                    account_subtype,
                    normal_balance,
                    parent_id,
                    system_key,
                    is_system,
                    is_postable,
                    is_active
                )
                VALUES (
                    '1300',
                    'Inventory and Raw Materials',
                    'Asset',
                    'Inventory',
                    'Debit',
                    ?,
                    'INVENTORY',
                    1,
                    1,
                    1
                )
            `).run(Number(assetRoot.id));
        }
    
        /* SPECTRA_JOURNAL_KERNEL_READY_V6C4B1 */
        JournalPostingService.ensureSchema(
            db
        );
}


    private static accountId(
        db: any,
        systemKey: string
    ): number {
        const row = db.prepare(`
            SELECT id, is_postable
            FROM chart_of_accounts
            WHERE system_key = ?
            LIMIT 1
        `).get(systemKey) as any;

        if (
            !row?.id
            ||
            Number(row.is_postable) !== 1
        ) {
            throw new Error(
                `Accounting account unavailable: ${systemKey}`
            );
        }

        return Number(row.id);
    }


    private static voidJournal(
        db: any,
        sourceType: string,
        sourceId: number
    ): boolean {
        return JournalPostingService
            .voidSource(
                db,
                sourceType,
                sourceId
            )
            .voided;
    }


    private static postJournal(
        db: any,
        input: {
            source_type: string;
            source_id: number;
            entry_date: unknown;
            memo: string;
            reference?: string | null;
            created_by?: number | null;
            lines: JournalLine[];
        }
    ) {
        return JournalPostingService
            .postSource(
                db,
                input
            )
            .journal_id;
    }


    private static supplierBalance(
        db: any,
        supplierId: number,
        systemKey: "AP" | "SUPPLIER_ADVANCES"
    ): number {
        const row = db.prepare(`
            SELECT
                COALESCE(SUM(jel.debit), 0) AS debit,
                COALESCE(SUM(jel.credit), 0) AS credit
            FROM journal_entry_lines jel
            INNER JOIN journal_entries je
                ON je.id = jel.journal_entry_id
            INNER JOIN chart_of_accounts coa
                ON coa.id = jel.account_id
            WHERE je.status = 'Posted'
              AND coa.system_key = ?
              AND jel.party_type = 'Supplier'
              AND jel.party_id = ?
        `).get(
            systemKey,
            supplierId
        ) as any;

        const debit =
            this.money(
                row?.debit
            );

        const credit =
            this.money(
                row?.credit
            );

        if (systemKey === "AP") {
            return this.money(
                credit - debit
            );
        }

        return this.money(
            debit - credit
        );
    }


    private static paymentAccountKey(
        row: any
    ): string | null {
        const method =
            String(
                row?.payment_method
                ??
                ""
            ).trim().toLowerCase();

        if (
            method.includes("cheque")
            ||
            method.includes("check")
        ) {
            return null;
        }

        if (
            row?.mobile_banking_account_id
            ||
            method.includes("mobile")
            ||
            method.includes("bkash")
            ||
            method.includes("nagad")
            ||
            method.includes("rocket")
            ||
            method.includes("upay")
        ) {
            return "MOBILE";
        }

        if (
            row?.bank_account_id
            ||
            method.includes("bank")
        ) {
            return "BANK";
        }

        if (
            !method
            ||
            method.includes("cash")
        ) {
            return "CASH";
        }

        return null;
    }


        private static inventoryState(
        db: any,
        materialId: number,
        asOfDate: string | null = null
    ) {
        /* SPECTRA_PCOGS_CHRONOLOGY_V4 */
        const cutoff =
            asOfDate
                ? this.cleanDate(asOfDate)
                : null;

        const row = db.prepare(`
            SELECT
                COALESCE(
                    SUM(quantity_in - quantity_out),
                    0
                ) AS qty_balance,
                COALESCE(
                    SUM(
                        CASE
                            WHEN quantity_in > 0
                                THEN total_value
                            ELSE -total_value
                        END
                    ),
                    0
                ) AS value_balance
            FROM inventory_movements
            WHERE material_id = ?
              AND (
                    ? IS NULL
                    OR date(movement_date) <= date(?)
                  )
        `).get(
            materialId,
            cutoff,
            cutoff
        ) as any;

        const qtyBalance =
            this.qty(
                row?.qty_balance
            );

        const valueBalance =
            this.money(
                row?.value_balance
            );

        return {
            qty: qtyBalance,
            value: valueBalance,
            average:
                qtyBalance > 0
                    ? this.unitCost(
                        valueBalance
                        /
                        qtyBalance
                    )
                    : 0,
        };
    }


    private static addSupplierLedger(
        db: any,
        input: {
            supplier_id: number;
            entry_date: string;
            entry_type: string;
            debit?: number;
            credit?: number;
            description?: string | null;
            reference?: string | null;
            source_type: string;
            source_id: number;
            created_by?: number | null;
        }
    ) {
        db.prepare(`
            INSERT INTO supplier_ledger_entries (
                supplier_id,
                entry_date,
                entry_type,
                debit,
                credit,
                description,
                reference,
                source_type,
                source_id,
                created_by
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            input.supplier_id,
            input.entry_date,
            input.entry_type,
            this.money(input.debit),
            this.money(input.credit),
            input.description ?? null,
            input.reference ?? null,
            input.source_type,
            input.source_id,
            input.created_by ?? null
        );
    }


    static syncAccounting(): SyncResult {
        this.ensureSchema();

        const db =
            getDb();

        /* SPECTRA_PCOGS_ATOMIC_SYNC_V2 */
        const run = db.transaction(() => {

            let posted =
                0;

            let voided =
                0;

            const warnings:
                string[] = [];

            const moduleSourceTypes = [
                "PCOGS_MATERIAL_OPENING",
                "PCOGS_PURCHASE",
                "PCOGS_SUPPLIER_PAYMENT",
                "PCOGS_MATERIAL_ISSUE",
            ];

            /* SPECTRA_PCOGS_DIFFERENTIAL_RECONCILIATION_V6C4B1
             *
             * Do not mass-void valid PCOGS journals before rebuilding.
             *
             * Eligible sources flow through immutable postJournal(),
             * where identical postings are no-ops and changed postings
             * become reversal + replacement.
             *
             * Ineligible/cancelled sources are individually reversed
             * by the existing source loops through voidJournal().
             */

            

            db.prepare(`
                DELETE FROM supplier_ledger_entries
                WHERE source_type IN (
                    'PCOGS_PURCHASE',
                    'PCOGS_SUPPLIER_PAYMENT'
                )
            `).run();

            db.prepare(`
                DELETE FROM inventory_movements
                WHERE source_type IN (
                    'PCOGS_MATERIAL_OPENING',
                    'PCOGS_PURCHASE',
                    'PCOGS_MATERIAL_ISSUE'
                )
            `).run();

            const events:
                any[] = [];

            const materials = db.prepare(`
                SELECT
                    id,
                    material_code,
                    material_name,
                    opening_qty,
                    opening_unit_cost,
                    created_by,
                    created_at,
                    is_active
                FROM inventory_materials
            `).all() as any[];

            for (const row of materials) {
                const quantity =
                    this.qty(
                        row.opening_qty
                    );

                const unitCost =
                    this.unitCost(
                        row.opening_unit_cost
                    );

                if (
                    Number(
                        row.is_active
                        ??
                        1
                    ) === 1
                    &&
                    quantity > 0
                    &&
                    unitCost >= 0
                ) {
                    events.push({
                        date:
                            this.cleanDate(
                                row.created_at
                            )
                            ??
                            "1900-01-01",

                        priority:
                            0,

                        id:
                            Number(row.id),

                        kind:
                            "opening",

                        row,
                    });
                }
                else {
                    if (
                        this.voidJournal(
                            db,
                            "PCOGS_MATERIAL_OPENING",
                            Number(row.id)
                        )
                    ) {
                        voided +=
                            1;
                    }
                }
            }

            /* SPECTRA PURCHASE ORDER + GRN V1 - ACCOUNTING EXCLUSION */
            const purchases = db.prepare(`
                SELECT *
                FROM purchases
                WHERE grn_id IS NULL
                ORDER BY
                    date(purchase_date),
                    id
            `).all() as any[];

            for (const row of purchases) {
                if (
                    String(
                        row.status
                        ??
                        ""
                    ).toLowerCase() ===
                    "posted"
                    &&
                    this.money(
                        row.total_amount
                    ) > 0
                ) {
                    events.push({
                        date:
                            this.cleanDate(
                                row.purchase_date
                            )
                            ??
                            this.today(),

                        priority:
                            1,

                        id:
                            Number(row.id),

                        kind:
                            "purchase",

                        row,
                    });
                }
                else if (
                    this.voidJournal(
                        db,
                        "PCOGS_PURCHASE",
                        Number(row.id)
                    )
                ) {
                    voided +=
                        1;
                }
            }

            const payments = db.prepare(`
                SELECT *
                FROM supplier_payments
                ORDER BY
                    date(payment_date),
                    id
            `).all() as any[];

            for (const row of payments) {
                if (
                    String(
                        row.status
                        ??
                        ""
                    ).toLowerCase() ===
                    "posted"
                    &&
                    this.money(
                        row.amount
                    ) > 0
                ) {
                    events.push({
                        date:
                            this.cleanDate(
                                row.payment_date
                            )
                            ??
                            this.today(),

                        priority:
                            2,

                        id:
                            Number(row.id),

                        kind:
                            "payment",

                        row,
                    });
                }
                else if (
                    this.voidJournal(
                        db,
                        "PCOGS_SUPPLIER_PAYMENT",
                        Number(row.id)
                    )
                ) {
                    voided +=
                        1;
                }
            }

            const issues = db.prepare(`
                SELECT *
                FROM material_issues
                ORDER BY
                    date(issue_date),
                    id
            `).all() as any[];

            for (const row of issues) {
                if (
                    String(
                        row.status
                        ??
                        ""
                    ).toLowerCase() ===
                    "posted"
                ) {
                    events.push({
                        date:
                            this.cleanDate(
                                row.issue_date
                            )
                            ??
                            this.today(),

                        priority:
                            3,

                        id:
                            Number(row.id),

                        kind:
                            "issue",

                        row,
                    });
                }
                else if (
                    this.voidJournal(
                        db,
                        "PCOGS_MATERIAL_ISSUE",
                        Number(row.id)
                    )
                ) {
                    voided +=
                        1;
                }
            }

            events.sort(
                (a, b) =>
                    String(a.date).localeCompare(
                        String(b.date)
                    )
                    ||
                    Number(a.priority)
                    -
                    Number(b.priority)
                    ||
                    Number(a.id)
                    -
                    Number(b.id)
            );

            
            /* SPECTRA_PCOGS_STALE_CURRENT_RECONCILIATION_V6C4B11
             *
             * V6C.4B1 removed the destructive "void everything, then
             * rebuild everything" journal strategy.
             *
             * Source rows that still exist but are cancelled/inactive
             * are already handled by the source-specific loops above.
             *
             * This pass handles the remaining case: a business source
             * row was physically removed, so no source loop can see it.
             * Any current immutable journal without a desired event is
             * reversed exactly once.
             */
            const sourceTypeByEventKind:
                Record<string, string> = {
                    opening:
                        "PCOGS_MATERIAL_OPENING",

                    purchase:
                        "PCOGS_PURCHASE",

                    payment:
                        "PCOGS_SUPPLIER_PAYMENT",

                    issue:
                        "PCOGS_MATERIAL_ISSUE",
                };


            const desiredJournalSources =
                new Set<string>();


            for (
                const desiredEvent
                of events
            ) {

                const sourceType =
                    sourceTypeByEventKind[
                        String(
                            desiredEvent.kind
                            ??
                            ""
                        )
                    ];


                if (
                    sourceType
                ) {

                    desiredJournalSources.add(
                        `${sourceType}:${Number(desiredEvent.id)}`
                    );
                }
            }


            const staleCurrentRows =
                db.prepare(`
                    SELECT
                        source_type,
                        source_id
                    FROM journal_entries
                    WHERE source_type IN (
                        'PCOGS_MATERIAL_OPENING',
                        'PCOGS_PURCHASE',
                        'PCOGS_SUPPLIER_PAYMENT',
                        'PCOGS_MATERIAL_ISSUE'
                    )
                      AND status = 'Posted'
                      AND is_current = 1
                      AND source_id IS NOT NULL
                `).all() as any[];


            for (
                const stale
                of staleCurrentRows
            ) {

                const sourceType =
                    String(
                        stale.source_type
                        ??
                        ""
                    );


                const sourceId =
                    Number(
                        stale.source_id
                    );


                const key =
                    `${sourceType}:${sourceId}`;


                if (
                    !desiredJournalSources.has(
                        key
                    )
                ) {

                    if (
                        this.voidJournal(
                            db,
                            sourceType,
                            sourceId
                        )
                    ) {

                        voided +=
                            1;
                    }
                }
            }


for (const event of events) {

                if (event.kind === "opening") {
                    const row =
                        event.row;

                    const quantity =
                        this.qty(
                            row.opening_qty
                        );

                    const unitCost =
                        this.unitCost(
                            row.opening_unit_cost
                        );

                    const total =
                        this.money(
                            quantity
                            *
                            unitCost
                        );

                    if (
                        quantity <= 0
                        ||
                        total <= 0
                    ) {
                        continue;
                    }

                    db.prepare(`
                        INSERT INTO inventory_movements (
                            material_id,
                            movement_date,
                            movement_type,
                            quantity_in,
                            quantity_out,
                            unit_cost,
                            total_value,
                            source_type,
                            source_id,
                            reference,
                            notes
                        )
                        VALUES (?, ?, 'Opening', ?, 0, ?, ?, ?, ?, ?, ?)
                    `).run(
                        Number(row.id),
                        event.date,
                        quantity,
                        unitCost,
                        total,
                        "PCOGS_MATERIAL_OPENING",
                        Number(row.id),
                        row.material_code ?? null,
                        `Opening inventory - ${row.material_name ?? "Material"}`
                    );

                    this.postJournal(
                        db,
                        {
                            source_type:
                                "PCOGS_MATERIAL_OPENING",

                            source_id:
                                Number(row.id),

                            entry_date:
                                event.date,

                            memo:
                                `Opening inventory - ${row.material_name ?? "Material"}`,

                            reference:
                                row.material_code
                                ??
                                null,

                            created_by:
                                row.created_by
                                ??
                                null,

                            lines: [
                                {
                                    system_key:
                                        "INVENTORY",

                                    debit:
                                        total,
                                },
                                {
                                    system_key:
                                        "OPENING_EQUITY",

                                    credit:
                                        total,
                                },
                            ],
                        }
                    );

                    posted +=
                        1;

                    continue;
                }


                if (event.kind === "purchase") {
                    const row =
                        event.row;

                    const total =
                        this.money(
                            row.total_amount
                        );

                    const supplierId =
                        Number(
                            row.supplier_id
                        );

                    if (
                        total <= 0
                        ||
                        supplierId <= 0
                    ) {
                        continue;
                    }

                    const purchaseType =
                        String(
                            row.purchase_type
                            ??
                            "Inventory"
                        );

                    const items = db.prepare(`
                        SELECT
                            id,
                            material_id,
                            description,
                            quantity,
                            unit,
                            unit_cost,
                            line_total
                        FROM purchase_items
                        WHERE purchase_id = ?
                        ORDER BY id
                    `).all(
                        Number(row.id)
                    ) as any[];

                    if (
                        purchaseType === "Inventory"
                    ) {
                        const validItems =
                            items.filter(
                                (item) =>
                                    Number(
                                        item.material_id
                                    ) > 0
                                    &&
                                    this.qty(
                                        item.quantity
                                    ) > 0
                            );

                        if (
                            validItems.length === 0
                            ||
                            validItems.length !==
                            items.length
                        ) {
                            warnings.push(
                                `Inventory purchase ${row.purchase_number ?? row.id} was not posted because every item must have a material and positive quantity.`
                            );

                            continue;
                        }

                        const bases =
                            validItems.map(
                                (item) => {
                                    const explicit =
                                        this.money(
                                            item.line_total
                                        );

                                    if (
                                        explicit > 0
                                    ) {
                                        return explicit;
                                    }

                                    return this.money(
                                        this.qty(
                                            item.quantity
                                        )
                                        *
                                        this.unitCost(
                                            item.unit_cost
                                        )
                                    );
                                }
                            );

                        const baseTotal =
                            this.money(
                                bases.reduce(
                                    (sum, value) =>
                                        sum + value,
                                    0
                                )
                            );

                        if (
                            baseTotal <= 0
                        ) {
                            warnings.push(
                                `Inventory purchase ${row.purchase_number ?? row.id} was not posted because item landed-cost basis is zero.`
                            );

                            continue;
                        }

                        let allocated =
                            0;

                        validItems.forEach(
                            (item, index) => {
                                const quantity =
                                    this.qty(
                                        item.quantity
                                    );

                                const share =
                                    index ===
                                    validItems.length - 1
                                        ? this.money(
                                            total
                                            -
                                            allocated
                                        )
                                        : this.money(
                                            total
                                            *
                                            bases[index]
                                            /
                                            baseTotal
                                        );

                                allocated =
                                    this.money(
                                        allocated
                                        +
                                        share
                                    );

                                const landedUnitCost =
                                    this.unitCost(
                                        share
                                        /
                                        quantity
                                    );

                                db.prepare(`
                                    INSERT INTO inventory_movements (
                                        material_id,
                                        movement_date,
                                        movement_type,
                                        quantity_in,
                                        quantity_out,
                                        unit_cost,
                                        total_value,
                                        source_type,
                                        source_id,
                                        source_line_id,
                                        reference,
                                        notes
                                    )
                                    VALUES (?, ?, 'Purchase', ?, 0, ?, ?, ?, ?, ?, ?, ?)
                                `).run(
                                    Number(
                                        item.material_id
                                    ),
                                    event.date,
                                    quantity,
                                    landedUnitCost,
                                    share,
                                    "PCOGS_PURCHASE",
                                    Number(row.id),
                                    Number(item.id),
                                    row.purchase_number
                                        ??
                                        row.reference
                                        ??
                                        null,
                                    item.description
                                        ??
                                        null
                                );
                            }
                        );
                    }

                    const supplierAdvance =
                        Math.max(
                            0,
                            this.supplierBalance(
                                db,
                                supplierId,
                                "SUPPLIER_ADVANCES"
                            )
                        );

                    const advanceApplied =
                        this.money(
                            Math.min(
                                total,
                                supplierAdvance
                            )
                        );

                    const payable =
                        this.money(
                            total
                            -
                            advanceApplied
                        );

                    const lines:
                        JournalLine[] = [
                            {
                                system_key:
                                    purchaseType ===
                                    "Direct COGS"
                                        ? "PURCHASES_COGS"
                                        : "INVENTORY",

                                debit:
                                    total,
                            },
                        ];

                    if (
                        advanceApplied > 0
                    ) {
                        lines.push({
                            system_key:
                                "SUPPLIER_ADVANCES",

                            credit:
                                advanceApplied,

                            party_type:
                                "Supplier",

                            party_id:
                                supplierId,
                        });
                    }

                    if (
                        payable > 0
                    ) {
                        lines.push({
                            system_key:
                                "AP",

                            credit:
                                payable,

                            party_type:
                                "Supplier",

                            party_id:
                                supplierId,
                        });
                    }

                    this.postJournal(
                        db,
                        {
                            source_type:
                                "PCOGS_PURCHASE",

                            source_id:
                                Number(row.id),

                            entry_date:
                                event.date,

                            memo:
                                `Purchase ${row.purchase_number ?? row.id}`,

                            reference:
                                row.purchase_number
                                ??
                                row.supplier_invoice_number
                                ??
                                row.reference
                                ??
                                null,

                            created_by:
                                row.created_by
                                ??
                                null,

                            lines,
                        }
                    );

                    this.addSupplierLedger(
                        db,
                        {
                            supplier_id:
                                supplierId,

                            entry_date:
                                event.date,

                            entry_type:
                                "Purchase",

                            credit:
                                total,

                            description:
                                purchaseType ===
                                "Direct COGS"
                                    ? "Direct COGS purchase"
                                    : "Inventory purchase",

                            reference:
                                row.purchase_number
                                ??
                                row.supplier_invoice_number
                                ??
                                row.reference
                                ??
                                null,

                            source_type:
                                "PCOGS_PURCHASE",

                            source_id:
                                Number(row.id),

                            created_by:
                                row.created_by
                                ??
                                null,
                        }
                    );

                    posted +=
                        1;

                    continue;
                }


                if (event.kind === "payment") {
                    const row =
                        event.row;

                    const amount =
                        this.money(
                            row.amount
                        );

                    const supplierId =
                        Number(
                            row.supplier_id
                        );

                    /* SPECTRA SUPPLIER CHEQUE V1 - DEDICATED LIFECYCLE */
                    const paymentMethod =
                        String(row.payment_method ?? "").trim().toLowerCase();

                    if (
                        paymentMethod.includes("cheque")
                        || paymentMethod.includes("check")
                    ) {
                        continue;
                    }

                    const accountKey =
                        this.paymentAccountKey(
                            row
                        );

                    if (
                        amount <= 0
                        ||
                        supplierId <= 0
                    ) {
                        continue;
                    }

                    if (
                        !accountKey
                    ) {
                        warnings.push(
                            `Supplier payment ${row.payment_number ?? row.id} was not auto-posted because payment method "${row.payment_method ?? ""}" is not verified for V1. Cash, Bank and Mobile Banking are supported.`
                        );

                        continue;
                    }

                    const payable =
                        Math.max(
                            0,
                            this.supplierBalance(
                                db,
                                supplierId,
                                "AP"
                            )
                        );

                    const apDebit =
                        this.money(
                            Math.min(
                                amount,
                                payable
                            )
                        );

                    const advanceDebit =
                        this.money(
                            amount
                            -
                            apDebit
                        );

                    const lines:
                        JournalLine[] = [];

                    if (
                        apDebit > 0
                    ) {
                        lines.push({
                            system_key:
                                "AP",

                            debit:
                                apDebit,

                            party_type:
                                "Supplier",

                            party_id:
                                supplierId,
                        });
                    }

                    if (
                        advanceDebit > 0
                    ) {
                        lines.push({
                            system_key:
                                "SUPPLIER_ADVANCES",

                            debit:
                                advanceDebit,

                            party_type:
                                "Supplier",

                            party_id:
                                supplierId,
                        });
                    }

                    lines.push({
                        system_key:
                            accountKey,

                        credit:
                            amount,
                    });

                    this.postJournal(
                        db,
                        {
                            source_type:
                                "PCOGS_SUPPLIER_PAYMENT",

                            source_id:
                                Number(row.id),

                            entry_date:
                                event.date,

                            memo:
                                `Supplier payment ${row.payment_number ?? row.id}`,

                            reference:
                                row.payment_number
                                ??
                                row.reference
                                ??
                                null,

                            created_by:
                                row.created_by
                                ??
                                null,

                            lines,
                        }
                    );

                    this.addSupplierLedger(
                        db,
                        {
                            supplier_id:
                                supplierId,

                            entry_date:
                                event.date,

                            entry_type:
                                "Payment",

                            debit:
                                amount,

                            description:
                                "Supplier payment",

                            reference:
                                row.payment_number
                                ??
                                row.reference
                                ??
                                null,

                            source_type:
                                "PCOGS_SUPPLIER_PAYMENT",

                            source_id:
                                Number(row.id),

                            created_by:
                                row.created_by
                                ??
                                null,
                        }
                    );

                    posted +=
                        1;

                    continue;
                }


                if (event.kind === "issue") {
                    const row =
                        event.row;

                    const items = db.prepare(`
                        SELECT
                            id,
                            material_id,
                            quantity,
                            unit_cost,
                            total_cost,
                            notes
                        FROM material_issue_items
                        WHERE issue_id = ?
                        ORDER BY id
                    `).all(
                        Number(row.id)
                    ) as any[];

                    if (
                        items.length === 0
                    ) {
                        warnings.push(
                            `Material issue ${row.issue_number ?? row.id} was not posted because it has no items.`
                        );

                        continue;
                    }

                    const local =
                        new Map<
                            number,
                            {
                                qty: number;
                                value: number;
                            }
                        >();

                    const planned:
                        any[] = [];

                    let invalid =
                        false;

                    for (const item of items) {
                        const materialId =
                            Number(
                                item.material_id
                            );

                        const quantity =
                            this.qty(
                                item.quantity
                            );

                        if (
                            materialId <= 0
                            ||
                            quantity <= 0
                        ) {
                            invalid =
                                true;

                            break;
                        }

                        let state =
                            local.get(
                                materialId
                            );

                        if (!state) {
                            const current =
                                this.inventoryState(db, materialId, event.date);

                            state = {
                                qty:
                                    current.qty,

                                value:
                                    current.value,
                            };
                        }

                        if (
                            quantity >
                            state.qty + 0.0001
                        ) {
                            warnings.push(
                                `Material issue ${row.issue_number ?? row.id} exceeds available inventory for material #${materialId}.`
                            );

                            invalid =
                                true;

                            break;
                        }

                        const average =
                            state.qty > 0
                                ? this.unitCost(
                                    state.value
                                    /
                                    state.qty
                                )
                                : 0;

                        const cost =
                            this.money(
                                quantity
                                *
                                average
                            );

                        planned.push({
                            item,
                            materialId,
                            quantity,
                            average,
                            cost,
                        });

                        local.set(
                            materialId,
                            {
                                qty:
                                    this.qty(
                                        state.qty
                                        -
                                        quantity
                                    ),

                                value:
                                    this.money(
                                        state.value
                                        -
                                        cost
                                    ),
                            }
                        );
                    }

                    if (
                        invalid
                        ||
                        planned.length === 0
                    ) {
                        continue;
                    }

                    const totalCost =
                        this.money(
                            planned.reduce(
                                (sum, item) =>
                                    sum
                                    +
                                    item.cost,
                                0
                            )
                        );

                    if (
                        totalCost <= 0
                    ) {
                        warnings.push(
                            `Material issue ${row.issue_number ?? row.id} has zero weighted-average cost and was not posted.`
                        );

                        continue;
                    }

                    for (const plan of planned) {
                        db.prepare(`
                            INSERT INTO inventory_movements (
                                material_id,
                                movement_date,
                                movement_type,
                                quantity_in,
                                quantity_out,
                                unit_cost,
                                total_value,
                                source_type,
                                source_id,
                                source_line_id,
                                reference,
                                notes
                            )
                            VALUES (?, ?, 'Consumption', 0, ?, ?, ?, ?, ?, ?, ?, ?)
                        `).run(
                            plan.materialId,
                            event.date,
                            plan.quantity,
                            plan.average,
                            plan.cost,
                            "PCOGS_MATERIAL_ISSUE",
                            Number(row.id),
                            Number(plan.item.id),
                            row.issue_number
                                ??
                                row.reference
                                ??
                                null,
                            plan.item.notes
                                ??
                                row.notes
                                ??
                                null
                        );
                    }

                    this.postJournal(
                        db,
                        {
                            source_type:
                                "PCOGS_MATERIAL_ISSUE",

                            source_id:
                                Number(row.id),

                            entry_date:
                                event.date,

                            memo:
                                `Material consumption ${row.issue_number ?? row.id}`,

                            reference:
                                row.issue_number
                                ??
                                row.reference
                                ??
                                null,

                            created_by:
                                row.created_by
                                ??
                                null,

                            lines: [
                                {
                                    system_key:
                                        "PURCHASES_COGS",

                                    debit:
                                        totalCost,
                                },
                                {
                                    system_key:
                                        "INVENTORY",

                                    credit:
                                        totalCost,
                                },
                            ],
                        }
                    );

                    posted +=
                        1;
                }
            }

            void moduleSourceTypes;

            /* SPECTRA_PCOGS_POSTED_ISSUE_INVARIANT_V4 */
            const brokenPostedIssues = db.prepare(`
                SELECT
                    mi.id,
                    mi.issue_number
                FROM material_issues mi
                WHERE lower(COALESCE(mi.status, '')) = 'posted'
                  AND (
                        NOT EXISTS (
                            SELECT 1
                            FROM journal_entries je
                            WHERE je.source_type = 'PCOGS_MATERIAL_ISSUE'
                              AND je.source_id = mi.id
                              AND je.status = 'Posted' AND is_current = 1
                        )
                        OR
                        NOT EXISTS (
                            SELECT 1
                            FROM inventory_movements im
                            WHERE im.source_type = 'PCOGS_MATERIAL_ISSUE'
                              AND im.source_id = mi.id
                        )
                      )
                ORDER BY
                    date(mi.issue_date),
                    mi.id
                LIMIT 10
            `).all() as any[];

            if (brokenPostedIssues.length > 0) {
                const refs =
                    brokenPostedIssues
                        .map(
                            (row: any) =>
                                row.issue_number
                                ??
                                row.id
                        )
                        .join(", ");

                const warningText =
                    warnings.length
                        ? ` ${warnings.join(" ")}`
                        : "";

                throw new Error(
                    `PCOGS chronological inventory rebuild failed for posted material issue(s): ${refs}.${warningText}`
                );
            }

            return {
                posted,
                voided,
                warnings,
            };
        
        });

        return run();
    }


    static purchaseStatement(
        input:
            ReportInput |
            any =
                {}
    ) {
        /* SPECTRA_READ_PURITY_PURCHASE_STATEMENT_V5A */

        const db =
            getDb();

        const fromDate =
            this.cleanDate(
                input?.from_date
            );

        const toDate =
            this.cleanDate(
                input?.to_date
            );

        const sourceRows = db.prepare(`
            SELECT
                p.id,
                p.purchase_number,
                p.purchase_date,
                p.purchase_type,
                p.subtotal,
                p.discount,
                p.tax,
                p.shipping,
                p.total_amount,
                p.status,
                p.supplier_invoice_number,
                p.reference,
                s.supplier_code,
                s.name AS supplier_name,
                s.company_name AS supplier_company,

                COALESCE((
                    SELECT SUM(sp.amount)
                    FROM supplier_payments sp
                    WHERE sp.purchase_id = p.id
                      AND lower(sp.status) = 'posted'
                ), 0) AS linked_paid,

                /* SPECTRA PURCHASE ORDER + GRN V1 - PURCHASE STATEMENT ADVANCE */
                COALESCE((SELECT gr.advance_applied FROM goods_receipts gr WHERE gr.id=p.grn_id AND gr.status='Posted' LIMIT 1),COALESCE((
                    SELECT SUM(jel.credit)
                    FROM journal_entries je
                    INNER JOIN journal_entry_lines jel ON jel.journal_entry_id = je.id
                    INNER JOIN chart_of_accounts coa ON coa.id = jel.account_id
                    WHERE je.status='Posted' AND je.source_type='PCOGS_PURCHASE' AND je.source_id=p.id AND coa.system_key='SUPPLIER_ADVANCES'
                ),0)) AS advance_applied

            FROM purchases p
            INNER JOIN suppliers s
                ON s.id = p.supplier_id
            WHERE (? IS NULL OR date(p.purchase_date) >= date(?))
              AND (? IS NULL OR date(p.purchase_date) <= date(?))
            ORDER BY
                date(p.purchase_date) ASC,
                p.id ASC
        `).all(
            fromDate,
            fromDate,
            toDate,
            toDate
        ) as any[];

        const rows =
            sourceRows.map(
                (row) => {
                    const total =
                        this.money(
                            row.total_amount
                        );

                    const paid =
                        this.money(
                            row.linked_paid
                        );

                    const advance =
                        this.money(
                            row.advance_applied
                        );

                    return {
                        date:
                            row.purchase_date,

                        purchase:
                            row.purchase_number,

                        supplier:
                            row.supplier_company
                            ||
                            row.supplier_name
                            ||
                            row.supplier_code
                            ||
                            "",

                        supplier_invoice:
                            row.supplier_invoice_number
                            ??
                            "",

                        type:
                            row.purchase_type,

                        status:
                            row.status,

                        total,

                        advance_applied:
                            advance,

                        paid,

                        due:
                            String(
                                row.status
                                ??
                                ""
                            ).toLowerCase() ===
                            "posted"
                                ? this.money(
                                    Math.max(
                                        0,
                                        total
                                        -
                                        advance
                                        -
                                        paid
                                    )
                                )
                                : 0,

                        reference:
                            row.reference
                            ??
                            "",
                    };
                }
            );

        const postedRows =
            rows.filter(
                (row) =>
                    String(
                        row.status
                    ).toLowerCase() ===
                    "posted"
            );

        const totalPurchases =
            this.money(
                postedRows.reduce(
                    (sum, row) =>
                        sum
                        +
                        row.total,
                    0
                )
            );

        const inventoryPurchases =
            this.money(
                postedRows
                    .filter(
                        (row) =>
                            row.type ===
                            "Inventory"
                    )
                    .reduce(
                        (sum, row) =>
                            sum
                            +
                            row.total,
                        0
                    )
            );

        const directCogs =
            this.money(
                postedRows
                    .filter(
                        (row) =>
                            row.type ===
                            "Direct COGS"
                    )
                    .reduce(
                        (sum, row) =>
                            sum
                            +
                            row.total,
                        0
                    )
            );

        const advancesApplied =
            this.money(
                postedRows.reduce(
                    (sum, row) =>
                        sum
                        +
                        row.advance_applied,
                    0
                )
            );

        const linkedPaid =
            this.money(
                postedRows.reduce(
                    (sum, row) =>
                        sum
                        +
                        row.paid,
                    0
                )
            );

        const linkedDue =
            this.money(
                postedRows.reduce(
                    (sum, row) =>
                        sum
                        +
                        row.due,
                    0
                )
            );

        const inventoryRow =
            db.prepare(`
                SELECT
                    COALESCE(
                        SUM(quantity_in - quantity_out),
                        0
                    ) AS total_qty,
                    COALESCE(
                        SUM(
                            CASE
                                WHEN quantity_in > 0
                                    THEN total_value
                                ELSE -total_value
                            END
                        ),
                        0
                    ) AS inventory_value
                FROM inventory_movements
            `).get() as any;

        return {
            title:
                "Purchase Statement",

            subtitle:
                "Real purchase, supplier-payable and COGS accounting",

            status:
                "live",

            summary_cards: [
                {
                    label:
                        "Posted Purchases",

                    value:
                        totalPurchases,

                    format:
                        "money",
                },
                {
                    label:
                        "Inventory Purchases",

                    value:
                        inventoryPurchases,

                    format:
                        "money",
                },
                {
                    label:
                        "Direct COGS",

                    value:
                        directCogs,

                    format:
                        "money",
                },
                {
                    label:
                        "Advance Applied",

                    value:
                        advancesApplied,

                    format:
                        "money",
                },
                {
                    label:
                        "Linked Payments",

                    value:
                        linkedPaid,

                    format:
                        "money",
                },
                {
                    label:
                        "Linked Purchase Due",

                    value:
                        linkedDue,

                    format:
                        "money",
                },
                {
                    label:
                        "Inventory Value",

                    value:
                        this.money(
                            inventoryRow?.inventory_value
                        ),

                    format:
                        "money",
                },
                {
                    label:
                        "Inventory Quantity",

                    value:
                        this.qty(
                            inventoryRow?.total_qty
                        ),

                    format:
                        "number",
                },
            ],

            columns: [
                {
                    key:
                        "date",

                    label:
                        "Date",

                    align:
                        "left",
                },
                {
                    key:
                        "purchase",

                    label:
                        "Purchase",

                    align:
                        "left",
                },
                {
                    key:
                        "supplier",

                    label:
                        "Supplier",

                    align:
                        "left",
                },
                {
                    key:
                        "supplier_invoice",

                    label:
                        "Supplier Invoice",

                    align:
                        "left",
                },
                {
                    key:
                        "type",

                    label:
                        "Accounting Type",

                    align:
                        "left",
                },
                {
                    key:
                        "status",

                    label:
                        "Status",

                    align:
                        "left",
                },
                {
                    key:
                        "total",

                    label:
                        "Total",

                    align:
                        "right",
                },
                {
                    key:
                        "advance_applied",

                    label:
                        "Advance Applied",

                    align:
                        "right",
                },
                {
                    key:
                        "paid",

                    label:
                        "Linked Paid",

                    align:
                        "right",
                },
                {
                    key:
                        "due",

                    label:
                        "Linked Due",

                    align:
                        "right",
                },
                {
                    key:
                        "reference",

                    label:
                        "Reference",

                    align:
                        "left",
                },
            ],

            rows,

            coverage:
                `LIVE from purchases, purchase_items, supplier_payments, inventory movements and posted Accounting Core journals. `
                +
                `Inventory purchases remain an Asset until explicit material consumption posts COGS. Direct COGS purchases expense immediately. `
                +
                `Purchase-level due uses supplier advances applied to that purchase plus supplier payments explicitly linked to it; unallocated supplier payments remain visible in the Supplier Ledger/AP position. `
                +
                `No purchase history is inferred from Assets or arbitrary supplier-ledger records. `
                +
                `This report is read-only and uses accounting records already committed by verified write transactions.`,
        };
    }
}


export default PurchaseCogsService;