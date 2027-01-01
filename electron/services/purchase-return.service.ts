import { getDb } from "../db/database";
import { AccountingCoreService } from "./accounting-core.service";
import PurchaseCogsService from "./purchase-cogs.service";

import JournalPostingService from "./journal-posting.service";

/* SPECTRA PURCHASE RETURN & SUPPLIER DEBIT NOTE ACCOUNTING V1 */

type JournalLine = {
    system_key: string;
    debit?: number;
    credit?: number;
    party_type?: string | null;
    party_id?: number | null;
    description?: string | null;
};

export class PurchaseReturnService {
    private static money(value: unknown): number {
        const n = Number(value ?? 0);
        return Number.isFinite(n) ? Number(n.toFixed(2)) : 0;
    }

    private static qty(value: unknown): number {
        const n = Number(value ?? 0);
        return Number.isFinite(n) ? Number(n.toFixed(4)) : 0;
    }

    private static cost(value: unknown): number {
        const n = Number(value ?? 0);
        return Number.isFinite(n) ? Number(n.toFixed(6)) : 0;
    }

    private static text(value: unknown): string {
        return String(value ?? "").trim();
    }

    private static integer(value: unknown): number {
        const n = Number(value);
        return Number.isInteger(n) ? n : 0;
    }

    private static today(): string {
        return new Date().toISOString().slice(0, 10);
    }

    private static date(value: unknown): string {
        const text = this.text(value);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
            throw new Error("A valid return date is required.");
        }
        return text;
    }

    private static tableExists(db: any, table: string): boolean {
        return Boolean(
            db.prepare(`
                SELECT 1
                FROM sqlite_master
                WHERE type='table' AND name=?
                LIMIT 1
            `).get(table)
        );
    }

    static ensureSchema(): void {
        AccountingCoreService.ensureSchema();
        PurchaseCogsService.ensureSchema();
        const db = getDb();
        JournalPostingService.ensureSchema(db);

        const required = [
            "purchases",
            "purchase_items",
            "suppliers",
            "inventory_materials",
            "inventory_movements",
            "supplier_ledger_entries",
            "chart_of_accounts",
            "journal_entries",
            "journal_entry_lines",
        ];

        for (const table of required) {
            if (!this.tableExists(db, table)) {
                throw new Error(`Purchase Return prerequisite table missing: ${table}`);
            }
        }

        db.exec(`
            CREATE TABLE IF NOT EXISTS purchase_returns (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                return_number TEXT NOT NULL UNIQUE,
                debit_note_number TEXT NOT NULL UNIQUE,
                purchase_id INTEGER NOT NULL,
                supplier_id INTEGER NOT NULL,
                return_date TEXT NOT NULL,
                total_amount REAL NOT NULL DEFAULT 0,
                reason TEXT,
                reference TEXT,
                notes TEXT,
                status TEXT NOT NULL DEFAULT 'Posted'
                    CHECK(status IN ('Posted','Cancelled')),
                created_by INTEGER,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(purchase_id) REFERENCES purchases(id),
                FOREIGN KEY(supplier_id) REFERENCES suppliers(id),
                CHECK(total_amount > 0)
            );

            CREATE INDEX IF NOT EXISTS idx_purchase_returns_purchase
            ON purchase_returns(purchase_id, return_date, status);

            CREATE INDEX IF NOT EXISTS idx_purchase_returns_supplier
            ON purchase_returns(supplier_id, return_date, status);

            CREATE TABLE IF NOT EXISTS purchase_return_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                purchase_return_id INTEGER NOT NULL,
                purchase_item_id INTEGER NOT NULL,
                material_id INTEGER,
                description TEXT,
                quantity REAL NOT NULL,
                unit TEXT,
                unit_cost REAL NOT NULL,
                line_total REAL NOT NULL,
                notes TEXT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(purchase_return_id)
                    REFERENCES purchase_returns(id)
                    ON DELETE CASCADE,
                FOREIGN KEY(purchase_item_id)
                    REFERENCES purchase_items(id),
                FOREIGN KEY(material_id)
                    REFERENCES inventory_materials(id),
                CHECK(quantity > 0),
                CHECK(unit_cost >= 0),
                CHECK(line_total > 0)
            );

            CREATE INDEX IF NOT EXISTS idx_purchase_return_items_return
            ON purchase_return_items(purchase_return_id, id);

            CREATE INDEX IF NOT EXISTS idx_purchase_return_items_purchase_item
            ON purchase_return_items(purchase_item_id, purchase_return_id);
        `);
    
        /* SPECTRA_JOURNAL_KERNEL_READY_V6C4B1 */
        JournalPostingService.ensureSchema(
            db
        );
}

    private static accountId(db: any, systemKey: string): number {
        const row = db.prepare(`
            SELECT id, is_postable
            FROM chart_of_accounts
            WHERE system_key=?
            LIMIT 1
        `).get(systemKey) as any;

        if (!row?.id || Number(row.is_postable) !== 1) {
            throw new Error(`Accounting account unavailable: ${systemKey}`);
        }

        return Number(row.id);
    }

    private static nextNumber(table: string, prefix: string, dateValue: string): string {
        const db = getDb();
        const row = db.prepare(`SELECT COALESCE(MAX(id),0)+1 AS next_id FROM ${table}`).get() as any;
        const sequence = String(Number(row?.next_id ?? 1)).padStart(6, "0");
        return `${prefix}-${dateValue.replace(/-/g, "")}-${sequence}`;
    }

    private static journalExists(db: any, sourceId: number): boolean {
        const row = db.prepare(`
            SELECT id
            FROM journal_entries
            WHERE source_type='PCOGS_PURCHASE_RETURN'
              AND source_id=?
              AND status='Posted' AND is_current = 1
            LIMIT 1
        `).get(sourceId) as any;
        return Boolean(row?.id);
    }

    private static postJournal(
        db: any,
        input: {
            source_id: number;
            entry_date: string;
            memo: string;
            reference?: string | null;
            created_by?: number | null;
            lines: JournalLine[];
        }
    ): number {
        return JournalPostingService
            .postSource(
                db,
                {
                    source_type:
                        "PCOGS_PURCHASE_RETURN",

                    source_id:
                        input.source_id,

                    entry_date:
                        input.entry_date,

                    memo:
                        input.memo,

                    reference:
                        input.reference
                        ??
                        null,

                    created_by:
                        input.created_by
                        ??
                        null,

                    lines:
                        input.lines,
                }
            )
            .journal_id;
    }

    private static supplierApBalance(db: any, supplierId: number): number {
        const row = db.prepare(`
            SELECT
                COALESCE(SUM(jel.debit),0) AS debit,
                COALESCE(SUM(jel.credit),0) AS credit
            FROM journal_entry_lines jel
            INNER JOIN journal_entries je
                ON je.id=jel.journal_entry_id
            INNER JOIN chart_of_accounts coa
                ON coa.id=jel.account_id
            WHERE je.status='Posted'
              AND coa.system_key='AP'
              AND jel.party_type='Supplier'
              AND jel.party_id=?
        `).get(supplierId) as any;

        return this.money(
            this.money(row?.credit) - this.money(row?.debit)
        );
    }

    private static inventoryQty(db: any, materialId: number): number {
        const row = db.prepare(`
            SELECT COALESCE(SUM(quantity_in-quantity_out),0) AS qty
            FROM inventory_movements
            WHERE material_id=?
        `).get(materialId) as any;
        return this.qty(row?.qty);
    }

    private static originalItemValuation(
        db: any,
        purchase: any,
        item: any,
        allItems: any[]
    ): { unit_cost: number; allocated_total: number } {
        const quantity = this.qty(item.quantity);

        if (quantity <= 0) {
            throw new Error(`Purchase item ${item.id} has invalid quantity.`);
        }

        if (String(purchase.purchase_type) === "Inventory") {
            /* SPECTRA PURCHASE ORDER + GRN V1 - RETURN VALUATION */
            const movement = db.prepare(`
                SELECT unit_cost,total_value,quantity_in FROM inventory_movements
                WHERE movement_type='Purchase' AND ((source_type='PCOGS_PURCHASE' AND source_id=? AND source_line_id=?) OR (? IS NOT NULL AND ? IS NOT NULL AND source_type='PCOGS_GRN' AND source_id=? AND source_line_id=?))
                ORDER BY id LIMIT 1
            `).get(Number(purchase.id),Number(item.id),purchase.grn_id??null,item.grn_item_id??null,purchase.grn_id??null,item.grn_item_id??null) as any;

            if (!movement || this.money(movement.total_value) <= 0 || this.qty(movement.quantity_in) <= 0) {
                throw new Error(
                    `Verified landed-cost movement is missing for purchase item ${item.id}. Return value will not be guessed.`
                );
            }

            return {
                unit_cost: this.cost(this.money(movement.total_value) / this.qty(movement.quantity_in)),
                allocated_total: this.money(movement.total_value),
            };
        }

        const bases = allItems.map((row) => {
            const explicit = this.money(row.line_total);
            if (explicit > 0) return explicit;
            return this.money(this.qty(row.quantity) * this.cost(row.unit_cost));
        });

        const baseTotal = this.money(bases.reduce((sum, value) => sum + value, 0));
        if (baseTotal <= 0) {
            throw new Error(`Direct COGS purchase ${purchase.purchase_number} has no verified allocation basis.`);
        }

        const index = allItems.findIndex((row) => Number(row.id) === Number(item.id));
        if (index < 0) {
            throw new Error("Purchase item allocation failed.");
        }

        let allocatedBefore = 0;
        for (let i = 0; i < index; i++) {
            allocatedBefore = this.money(
                allocatedBefore + this.money(this.money(purchase.total_amount) * bases[i] / baseTotal)
            );
        }

        const allocatedTotal = index === allItems.length - 1
            ? this.money(this.money(purchase.total_amount) - allocatedBefore)
            : this.money(this.money(purchase.total_amount) * bases[index] / baseTotal);

        return {
            unit_cost: this.cost(allocatedTotal / quantity),
            allocated_total: allocatedTotal,
        };
    }

    private static returnHistory(db: any, purchaseId: number): any[] {
        return db.prepare(`
            SELECT
                pr.id,
                pr.return_number,
                pr.debit_note_number,
                pr.return_date,
                pr.total_amount,
                pr.reason,
                pr.reference,
                pr.notes,
                pr.status,
                pr.created_at,
                COALESCE((
                    SELECT SUM(pri.quantity)
                    FROM purchase_return_items pri
                    WHERE pri.purchase_return_id=pr.id
                ),0) AS returned_quantity
            FROM purchase_returns pr
            WHERE pr.purchase_id=?
            ORDER BY date(pr.return_date) DESC, pr.id DESC
        `).all(purchaseId) as any[];
    }

    static returnablePurchase(purchaseIdValue: unknown) {
        this.ensureSchema();

        /* SPECTRA_READ_PURITY_RETURN_PREVIEW_V5A */
        // Read-only preview. Accounting synchronization is performed
        // only by verified write transactions.

        const db = getDb();
        const purchaseId = this.integer(purchaseIdValue);

        if (purchaseId <= 0) {
            throw new Error("Purchase ID is required.");
        }

        const purchase = db.prepare(`
            SELECT
                p.*,
                s.supplier_code,
                s.name AS supplier_name,
                s.company_name AS supplier_company
            FROM purchases p
            INNER JOIN suppliers s ON s.id=p.supplier_id
            WHERE p.id=?
            LIMIT 1
        `).get(purchaseId) as any;

        if (!purchase) {
            throw new Error("Purchase was not found.");
        }

        if (String(purchase.status) !== "Posted") {
            throw new Error("Only a Posted purchase can be returned.");
        }

        const items = db.prepare(`
            SELECT
                pi.*,
                m.material_code,
                m.material_name,
                m.unit AS material_unit
            FROM purchase_items pi
            LEFT JOIN inventory_materials m
                ON m.id=pi.material_id
            WHERE pi.purchase_id=?
            ORDER BY pi.id
        `).all(purchaseId) as any[];

        const rows = items.map((item) => {
            const valuation = this.originalItemValuation(db, purchase, item, items);

            const returned = db.prepare(`
                SELECT
                    COALESCE(SUM(pri.quantity),0) AS qty,
                    COALESCE(SUM(pri.line_total),0) AS value
                FROM purchase_return_items pri
                INNER JOIN purchase_returns pr
                    ON pr.id=pri.purchase_return_id
                WHERE pri.purchase_item_id=?
                  AND pr.status='Posted'
            `).get(Number(item.id)) as any;

            const purchasedQty = this.qty(item.quantity);
            const returnedQty = this.qty(returned?.qty);
            const returnedValue = this.money(returned?.value);
            const remainingQty = this.qty(Math.max(0, purchasedQty - returnedQty));
            const remainingValue = this.money(Math.max(0, valuation.allocated_total - returnedValue));

            const currentQty = Number(item.material_id) > 0
                ? this.inventoryQty(db, Number(item.material_id))
                : 0;

            const maxReturnable = String(purchase.purchase_type) === "Inventory"
                ? this.qty(Math.max(0, Math.min(remainingQty, currentQty)))
                : remainingQty;

            return {
                ...item,
                purchased_quantity: purchasedQty,
                already_returned: returnedQty,
                remaining_quantity: remainingQty,
                current_inventory_quantity: currentQty,
                max_returnable: maxReturnable,
                effective_unit_cost: valuation.unit_cost,
                allocated_purchase_value: valuation.allocated_total,
                returned_value: returnedValue,
                remaining_value: remainingValue,
            };
        });

        return {
            purchase,
            items: rows,
            returns: this.returnHistory(db, purchaseId),
        };
    }

    static list(input: any = {}) {
        this.ensureSchema();
        const db = getDb();
        const q = this.text(input?.search).toLowerCase();
        const status = this.text(input?.status);

        return db.prepare(`
            SELECT
                pr.*,
                p.purchase_number,
                p.purchase_type,
                s.supplier_code,
                s.name AS supplier_name,
                s.company_name AS supplier_company,
                (SELECT COUNT(*) FROM purchase_return_items pri WHERE pri.purchase_return_id=pr.id) AS item_count
            FROM purchase_returns pr
            INNER JOIN purchases p ON p.id=pr.purchase_id
            INNER JOIN suppliers s ON s.id=pr.supplier_id
            WHERE (
                ?=''
                OR lower(pr.return_number) LIKE ?
                OR lower(pr.debit_note_number) LIKE ?
                OR lower(COALESCE(pr.reference,'')) LIKE ?
                OR lower(p.purchase_number) LIKE ?
                OR lower(COALESCE(s.name,'')) LIKE ?
                OR lower(COALESCE(s.company_name,'')) LIKE ?
            )
              AND (?='' OR ?='All' OR pr.status=?)
            ORDER BY date(pr.return_date) DESC, pr.id DESC
            LIMIT 500
        `).all(
            q,
            `%${q}%`,
            `%${q}%`,
            `%${q}%`,
            `%${q}%`,
            `%${q}%`,
            `%${q}%`,
            status,
            status,
            status
        ) as any[];
    }

    private static addSupplierLedger(
        db: any,
        input: {
            supplier_id: number;
            entry_date: string;
            amount: number;
            reference: string;
            source_id: number;
            description: string;
            created_by?: number | null;
        }
    ): void {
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
            VALUES (?, ?, 'Purchase Return / Debit Note', ?, 0, ?, ?, 'PCOGS_PURCHASE_RETURN', ?, ?)
        `).run(
            input.supplier_id,
            input.entry_date,
            this.money(input.amount),
            input.description,
            input.reference,
            input.source_id,
            input.created_by ?? null
        );
    }

    private static postAccounting(returnId: number): void {
        const db = getDb();

        const header = db.prepare(`
            SELECT
                pr.*,
                p.purchase_number,
                p.purchase_type,
                p.purchase_date
            FROM purchase_returns pr
            INNER JOIN purchases p ON p.id=pr.purchase_id
            WHERE pr.id=?
            LIMIT 1
        `).get(returnId) as any;

        if (!header || String(header.status) !== "Posted") {
            throw new Error("Posted purchase return was not found.");
        }

        if (String(header.return_date) < String(header.purchase_date)) {
            throw new Error("Return date cannot be earlier than purchase date.");
        }

        const items = db.prepare(`
            SELECT pri.*, pi.quantity AS purchased_quantity
            FROM purchase_return_items pri
            INNER JOIN purchase_items pi ON pi.id=pri.purchase_item_id
            WHERE pri.purchase_return_id=?
            ORDER BY pri.id
        `).all(returnId) as any[];

        if (!items.length) {
            throw new Error("Purchase return has no items.");
        }

        const total = this.money(items.reduce((sum, item) => sum + this.money(item.line_total), 0));
        if (total <= 0 || Math.abs(total - this.money(header.total_amount)) > 0.01) {
            throw new Error("Purchase return total does not match its verified return items.");
        }

        if (String(header.purchase_type) === "Inventory") {
            const aggregated = new Map<number, number>();

            for (const item of items) {
                const materialId = this.integer(item.material_id);
                if (materialId <= 0) {
                    throw new Error("Inventory return item is missing a material.");
                }
                aggregated.set(
                    materialId,
                    this.qty((aggregated.get(materialId) ?? 0) + this.qty(item.quantity))
                );
            }

            for (const [materialId, requested] of aggregated.entries()) {
                const available = this.inventoryQty(db, materialId);
                if (requested > available + 0.0001) {
                    throw new Error(
                        `Insufficient on-hand inventory for return. Material ${materialId}: available ${available}, return ${requested}.`
                    );
                }
            }
        }

        // A supplier debit note first reduces current AP. If AP is already
        // settled, the remaining supplier credit becomes Supplier Advances.
        const apAvailable = Math.max(0, this.supplierApBalance(db, Number(header.supplier_id)));
        const apDebit = this.money(Math.min(total, apAvailable));
        const advanceDebit = this.money(total - apDebit);

        const lines: JournalLine[] = [];

        if (apDebit > 0) {
            lines.push({
                system_key: "AP",
                debit: apDebit,
                party_type: "Supplier",
                party_id: Number(header.supplier_id),
            });
        }

        if (advanceDebit > 0) {
            lines.push({
                system_key: "SUPPLIER_ADVANCES",
                debit: advanceDebit,
                party_type: "Supplier",
                party_id: Number(header.supplier_id),
            });
        }

        lines.push({
            system_key: String(header.purchase_type) === "Direct COGS" ? "PURCHASES_COGS" : "INVENTORY",
            credit: total,
        });

        this.postJournal(db, {
            source_id: returnId,
            entry_date: String(header.return_date),
            memo: `Purchase Return / Supplier Debit Note ${header.debit_note_number}`,
            reference: header.debit_note_number,
            created_by: header.created_by ?? null,
            lines,
        });

        db.prepare(`
            DELETE FROM supplier_ledger_entries
            WHERE source_type='PCOGS_PURCHASE_RETURN'
              AND source_id=?
        `).run(returnId);

        this.addSupplierLedger(db, {
            supplier_id: Number(header.supplier_id),
            entry_date: String(header.return_date),
            amount: total,
            reference: String(header.debit_note_number),
            source_id: returnId,
            description: `Purchase return against ${header.purchase_number}`,
            created_by: header.created_by ?? null,
        });

        db.prepare(`
            DELETE FROM inventory_movements
            WHERE source_type='PCOGS_PURCHASE_RETURN'
              AND source_id=?
        `).run(returnId);

        if (String(header.purchase_type) === "Inventory") {
            const insertMovement = db.prepare(`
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
                VALUES (?, ?, 'Adjustment', 0, ?, ?, ?, 'PCOGS_PURCHASE_RETURN', ?, ?, ?, ?)
            `);

            for (const item of items) {
                insertMovement.run(
                    Number(item.material_id),
                    String(header.return_date),
                    this.qty(item.quantity),
                    this.cost(item.unit_cost),
                    this.money(item.line_total),
                    returnId,
                    Number(item.id),
                    header.debit_note_number,
                    item.description ?? null
                );
            }
        }
    
        /* SPECTRA_PURCHASE_RETURN_REVALUE_V4 */
        PurchaseCogsService.syncAccounting();
    }

    static create(
        input: any,
        actorId: number | null = null
    ) {
        this.ensureSchema();

        /* SPECTRA_PURCHASE_RETURN_CREATE_ATOMIC_V4 */
        const atomicOperationV4 = getDb().transaction(() => {


            // Make original purchase / issue accounting current before valuation.
            PurchaseCogsService.syncAccounting();

            const db = getDb();
            const purchaseId = this.integer(input?.purchase_id);
            const returnDate = this.date(input?.return_date || this.today());

            const base = this.returnablePurchase(purchaseId);
            const purchase = base.purchase;

            if (returnDate < String(purchase.purchase_date)) {
                throw new Error("Return date cannot be earlier than purchase date.");
            }

            const requested = Array.isArray(input?.items) ? input.items : [];
            const positive = requested.filter((row: any) => this.qty(row?.quantity) > 0);

            if (!positive.length) {
                throw new Error("Enter a return quantity for at least one purchase item.");
            }

            const seen = new Set<number>();
            const itemById = new Map<number, any>(
                (base.items ?? []).map((row: any) => [Number(row.id), row])
            );

            const returnItems: any[] = [];
            const inventoryRequested = new Map<number, number>();

            for (const source of positive) {
                const purchaseItemId = this.integer(source?.purchase_item_id);
                const quantity = this.qty(source?.quantity);

                if (purchaseItemId <= 0 || seen.has(purchaseItemId)) {
                    throw new Error("Each purchase item can appear only once in a return.");
                }
                seen.add(purchaseItemId);

                const item = itemById.get(purchaseItemId);
                if (!item) {
                    throw new Error(`Purchase item ${purchaseItemId} does not belong to this purchase.`);
                }

                const remainingQty = this.qty(item.remaining_quantity);
                if (quantity > remainingQty + 0.0001) {
                    throw new Error(
                        `Return quantity for ${item.description || item.material_name || purchaseItemId} exceeds remaining purchased quantity ${remainingQty}.`
                    );
                }

                if (String(purchase.purchase_type) === "Inventory") {
                    const materialId = this.integer(item.material_id);
                    if (materialId <= 0) {
                        throw new Error("Inventory return item is missing a material.");
                    }
                    inventoryRequested.set(
                        materialId,
                        this.qty((inventoryRequested.get(materialId) ?? 0) + quantity)
                    );
                }

                const fullRemaining = Math.abs(quantity - remainingQty) <= 0.0001;
                const lineTotal = fullRemaining
                    ? this.money(item.remaining_value)
                    : this.money(quantity * this.cost(item.effective_unit_cost));

                if (lineTotal <= 0) {
                    throw new Error("Return accounting value must be greater than zero.");
                }

                returnItems.push({
                    purchase_item_id: purchaseItemId,
                    material_id: Number(item.material_id) > 0 ? Number(item.material_id) : null,
                    description: item.description || item.material_name || "Purchase return item",
                    quantity,
                    unit: item.unit || item.material_unit || "pcs",
                    unit_cost: this.cost(lineTotal / quantity),
                    line_total: lineTotal,
                    notes: this.text(source?.notes) || null,
                });
            }

            if (String(purchase.purchase_type) === "Inventory") {
                for (const [materialId, quantity] of inventoryRequested.entries()) {
                    const available = this.inventoryQty(db, materialId);
                    if (quantity > available + 0.0001) {
                        throw new Error(
                            `Inventory return exceeds on-hand stock. Material ${materialId}: available ${available}, requested ${quantity}.`
                        );
                    }
                }
            }

            const totalAmount = this.money(
                returnItems.reduce((sum, item) => sum + item.line_total, 0)
            );

            if (totalAmount <= 0) {
                throw new Error("Purchase return total must be greater than zero.");
            }

            const returnNumber = this.nextNumber("purchase_returns", "PR", returnDate);
            const debitNoteNumber = this.nextNumber("purchase_returns", "DN", returnDate);

            const create = db.transaction(() => {
                const result = db.prepare(`
                    INSERT INTO purchase_returns (
                        return_number,
                        debit_note_number,
                        purchase_id,
                        supplier_id,
                        return_date,
                        total_amount,
                        reason,
                        reference,
                        notes,
                        status,
                        created_by
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Posted', ?)
                `).run(
                    returnNumber,
                    debitNoteNumber,
                    Number(purchase.id),
                    Number(purchase.supplier_id),
                    returnDate,
                    totalAmount,
                    this.text(input?.reason) || null,
                    this.text(input?.reference) || null,
                    this.text(input?.notes) || null,
                    actorId
                );

                const returnId = Number(result.lastInsertRowid);
                const insertItem = db.prepare(`
                    INSERT INTO purchase_return_items (
                        purchase_return_id,
                        purchase_item_id,
                        material_id,
                        description,
                        quantity,
                        unit,
                        unit_cost,
                        line_total,
                        notes
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                `);

                for (const item of returnItems) {
                    insertItem.run(
                        returnId,
                        item.purchase_item_id,
                        item.material_id,
                        item.description,
                        item.quantity,
                        item.unit,
                        item.unit_cost,
                        item.line_total,
                        item.notes
                    );
                }

                return returnId;
            });

            const returnId = Number(create());

            try {
                this.postAccounting(returnId);

                if (!this.journalExists(db, returnId)) {
                    throw new Error("Purchase Return accounting journal was not created.");
                }

                return {
                    success: true,
                    id: returnId,
                    return_number: returnNumber,
                    debit_note_number: debitNoteNumber,
                    total_amount: totalAmount,
                };
            }
            catch (cause) {
                db.transaction(() => {
                    db.prepare("DELETE FROM inventory_movements WHERE source_type='PCOGS_PURCHASE_RETURN' AND source_id=?").run(returnId);
                    db.prepare("DELETE FROM supplier_ledger_entries WHERE source_type='PCOGS_PURCHASE_RETURN' AND source_id=?").run(returnId);
                    /* SPECTRA_PURCHASE_RETURN_OUTER_ROLLBACK_OWNS_JOURNAL_V6C4B1
                     *
                     * Immutable journal rows are never physically deleted.
                     * The enclosing atomicOperationV4 transaction owns
                     * rollback of a failed Purchase Return creation.
                     */
                    
                    db.prepare("DELETE FROM purchase_return_items WHERE purchase_return_id=?").run(returnId);
                    db.prepare("DELETE FROM purchase_returns WHERE id=?").run(returnId);
                })();

                throw cause;
            }
        
        });

        return atomicOperationV4();
    }

    static cancel(returnIdValue: unknown) {
        this.ensureSchema();

        /* SPECTRA_PURCHASE_RETURN_CANCEL_ATOMIC_V4 */
        const atomicOperationV4 = getDb().transaction(() => {

            const db = getDb();
            const returnId = this.integer(returnIdValue);

            const row = db.prepare(`
                SELECT id, status, purchase_id
                FROM purchase_returns
                WHERE id=?
                LIMIT 1
            `).get(returnId) as any;

            if (!row) {
                throw new Error("Purchase return / debit note was not found.");
            }

            if (String(row.status) === "Cancelled") {
                return { success: true, already_cancelled: true };
            }

            db.transaction(() => {
                db.prepare(`
                    UPDATE purchase_returns
                    SET status='Cancelled', updated_at=CURRENT_TIMESTAMP
                    WHERE id=?
                `).run(returnId);

                db.prepare(`
                    DELETE FROM inventory_movements
                    WHERE source_type='PCOGS_PURCHASE_RETURN'
                      AND source_id=?
                `).run(returnId);

                db.prepare(`
                    DELETE FROM supplier_ledger_entries
                    WHERE source_type='PCOGS_PURCHASE_RETURN'
                      AND source_id=?
                `).run(returnId);

                const journal = db.prepare(`
                    SELECT id
                    FROM journal_entries
                    WHERE source_type='PCOGS_PURCHASE_RETURN'
                      AND source_id=?
                    AND status='Posted'
                      AND is_current=1
                    LIMIT 1
                `).get(returnId) as any;

                if (journal?.id) {
                    JournalPostingService.voidSource(
                        db,
                        "PCOGS_PURCHASE_RETURN",
                        returnId
                    );
                }
            })();

            // Rebuild base Purchase/COGS movements after the return movement is
            // removed so subsequent material-consumption valuation stays current.
            const sync = PurchaseCogsService.syncAccounting();

            return {
                success: true,
                purchase_id: Number(row.purchase_id),
                sync,
            };
        
        });

        return atomicOperationV4();
    }

    static enhancePurchaseStatement(input: any, base: any) {
        this.ensureSchema();
        const db = getDb();

        const toDate = this.text(input?.to_date) || null;

        const grouped = db.prepare(`
            SELECT
                p.purchase_number,
                COALESCE(SUM(pr.total_amount),0) AS return_total
            FROM purchase_returns pr
            INNER JOIN purchases p ON p.id=pr.purchase_id
            WHERE pr.status='Posted'
              AND (? IS NULL OR date(pr.return_date) <= date(?))
            GROUP BY p.purchase_number
        `).all(toDate, toDate) as any[];

        const byPurchase = new Map<string, number>(
            grouped.map((row) => [String(row.purchase_number), this.money(row.return_total)])
        );

        const rows = (Array.isArray(base?.rows) ? base.rows : []).map((row: any) => {
            const returnTotal = this.money(byPurchase.get(String(row.purchase)) ?? 0);
            const gross = this.money(row.total);
            return {
                ...row,
                return_total: returnTotal,
                net_total: this.money(Math.max(0, gross - returnTotal)),
                due: String(row.status).toLowerCase() === "posted"
                    ? this.money(Math.max(0, this.money(row.due) - returnTotal))
                    : 0,
            };
        });

        const postedRows = rows.filter((row: any) => String(row.status).toLowerCase() === "posted");
        const totalReturns = this.money(postedRows.reduce((sum: number, row: any) => sum + this.money(row.return_total), 0));
        const netPurchases = this.money(postedRows.reduce((sum: number, row: any) => sum + this.money(row.net_total), 0));
        const linkedDue = this.money(postedRows.reduce((sum: number, row: any) => sum + this.money(row.due), 0));

        const columns = Array.isArray(base?.columns) ? [...base.columns] : [];
        const totalIndex = columns.findIndex((column: any) => column?.key === "total");

        if (!columns.some((column: any) => column?.key === "return_total")) {
            const insertAt = totalIndex >= 0 ? totalIndex + 1 : columns.length;
            columns.splice(
                insertAt,
                0,
                { key: "return_total", label: "Returns / Debit Notes", align: "right" },
                { key: "net_total", label: "Net Purchase", align: "right" }
            );
        }

        const originalCards = Array.isArray(base?.summary_cards) ? base.summary_cards : [];
        const cards = originalCards.filter((card: any) => String(card?.label ?? "") !== "Linked Purchase Due");

        cards.push(
            { label: "Purchase Returns", value: totalReturns, format: "money" },
            { label: "Net Purchases", value: netPurchases, format: "money" },
            { label: "Linked Purchase Due", value: linkedDue, format: "money" }
        );

        return {
            ...base,
            subtitle: "Real purchases, supplier debit notes, payable and COGS accounting",
            summary_cards: cards,
            columns,
            rows,
            coverage:
                String(base?.coverage ?? "")
                + " Purchase Return & Supplier Debit Note V1 is integrated. Inventory returns reverse verified landed-cost inventory; Direct COGS returns reverse the allocated original purchase cost. Supplier debit notes reduce AP first and create Supplier Advance for any excess credit. No tax, landed cost or return value is fabricated.",
        };
    }
}

export default PurchaseReturnService;