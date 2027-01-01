import { getDb } from "../db/database";
import PurchaseCogsService from "./purchase-cogs.service";

import JournalPostingService from "./journal-posting.service";

/* SPECTRA SUPPLIER CHEQUE CLEARING ACCOUNTING V1 */

type ChequeStatus = "Issued" | "Cleared" | "Bounced" | "Cancelled";

type JournalLine = {
    system_key: string;
    debit?: number;
    credit?: number;
    party_type?: string | null;
    party_id?: number | null;
    description?: string | null;
};

export class SupplierChequeService {
    private static money(value: unknown): number {
        const n = Number(value ?? 0);
        return Number.isFinite(n) ? Number(n.toFixed(2)) : 0;
    }

    private static text(value: unknown): string {
        return String(value ?? "").trim();
    }

    private static integer(value: unknown): number {
        const n = Number(value);
        return Number.isInteger(n) ? n : 0;
    }

    private static date(value: unknown): string {
        const text = this.text(value);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
            throw new Error("A valid date is required.");
        }
        return text;
    }

    private static today(): string {
        return new Date().toISOString().slice(0, 10);
    }

    private static tableExists(db: any, table: string): boolean {
        return Boolean(
            db.prepare(`SELECT 1 FROM sqlite_master WHERE type='table' AND name=? LIMIT 1`).get(table)
        );
    }

    private static columns(db: any, table: string): Set<string> {
        const rows = db.prepare(`PRAGMA table_info(${table})`).all() as any[];
        return new Set(rows.map((row) => String(row.name)));
    }

    static ensureSchema(): void {
        PurchaseCogsService.ensureSchema();
        const db = getDb();

        if (!this.tableExists(db, "supplier_payments")) {
            throw new Error("Purchase & COGS supplier_payments table is unavailable.");
        }

        const columns = this.columns(db, "supplier_payments");
        const additions: Array<[string, string]> = [
            ["cheque_bank_name", "TEXT"],
            ["cheque_number", "TEXT"],
            ["cheque_date", "TEXT"],
            ["cheque_status", "TEXT"],
            ["cheque_issued_at", "TEXT"],
            ["cheque_cleared_at", "TEXT"],
            ["cheque_bounced_at", "TEXT"],
            ["cheque_cancelled_at", "TEXT"],
            ["cheque_settlement_note", "TEXT"],
            ["cheque_ap_amount", "REAL NOT NULL DEFAULT 0"],
            ["cheque_advance_amount", "REAL NOT NULL DEFAULT 0"],
        ];

        for (const [name, definition] of additions) {
            if (!columns.has(name)) {
                db.exec(`ALTER TABLE supplier_payments ADD COLUMN ${name} ${definition}`);
            }
        }

        db.exec(`
            CREATE TABLE IF NOT EXISTS supplier_cheque_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                supplier_payment_id INTEGER NOT NULL,
                event_type TEXT NOT NULL
                    CHECK(event_type IN ('Issued','Cleared','Bounced','Cancelled')),
                event_date TEXT NOT NULL,
                bank_account_id INTEGER,
                note TEXT,
                created_by INTEGER,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(supplier_payment_id, event_type),
                FOREIGN KEY(supplier_payment_id) REFERENCES supplier_payments(id),
                FOREIGN KEY(bank_account_id) REFERENCES bank_accounts(id)
            );

            CREATE INDEX IF NOT EXISTS idx_supplier_cheque_events_payment
            ON supplier_cheque_events(supplier_payment_id, event_date, id);

            CREATE INDEX IF NOT EXISTS idx_supplier_cheque_status
            ON supplier_payments(cheque_status, bank_account_id, payment_date);
        `);

        const liabilityRoot = db.prepare(`
            SELECT id
            FROM chart_of_accounts
            WHERE system_key = 'LIABILITY_ROOT'
            LIMIT 1
        `).get() as any;

        if (!liabilityRoot?.id) {
            throw new Error("Accounting Core liability root is unavailable.");
        }

        const byKey = db.prepare(`
            SELECT id, account_code
            FROM chart_of_accounts
            WHERE system_key = 'CHEQUES_PAYABLE'
            LIMIT 1
        `).get() as any;

        if (byKey?.id) {
            db.prepare(`
                UPDATE chart_of_accounts
                SET account_name='Cheques Issued / Outstanding',
                    account_type='Liability',
                    account_subtype='Current Liability',
                    normal_balance='Credit',
                    parent_id=?,
                    is_system=1,
                    is_postable=1,
                    is_active=1,
                    updated_at=CURRENT_TIMESTAMP
                WHERE id=?
            `).run(Number(liabilityRoot.id), Number(byKey.id));
        } else {
            const conflict = db.prepare(`
                SELECT id, system_key
                FROM chart_of_accounts
                WHERE account_code='2110'
                LIMIT 1
            `).get() as any;

            if (conflict?.id) {
                throw new Error("Chart of Accounts code 2110 is already in use. Supplier Cheque V1 will not overwrite it.");
            }

            db.prepare(`
                INSERT INTO chart_of_accounts (
                    account_code, account_name, account_type, account_subtype,
                    normal_balance, parent_id, system_key,
                    is_system, is_postable, is_active
                ) VALUES ('2110','Cheques Issued / Outstanding','Liability','Current Liability','Credit',?,'CHEQUES_PAYABLE',1,1,1)
            `).run(Number(liabilityRoot.id));
        }
    
        /* SPECTRA_JOURNAL_KERNEL_READY_V6C4B1 */
        JournalPostingService.ensureSchema(
            db
        );
}

    private static accountId(db: any, key: string): number {
        const row = db.prepare(`
            SELECT id, is_postable
            FROM chart_of_accounts
            WHERE system_key=?
            LIMIT 1
        `).get(key) as any;

        if (!row?.id || Number(row.is_postable) !== 1) {
            throw new Error(`Accounting account unavailable: ${key}`);
        }

        return Number(row.id);
    }

    private static nextJournalNumber(db: any, date: string): string {
        const row = db.prepare(`SELECT COALESCE(MAX(id),0)+1 AS next_id FROM journal_entries`).get() as any;
        return `JV-${date.replace(/-/g, "")}-${String(Number(row?.next_id ?? 1)).padStart(6, "0")}`;
    }

    private static postJournal(
        db: any,
        input: {
            source_type: string;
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
                input
            )
            .journal_id;
    }

    private static supplierPosition(db: any, supplierId: number) {
        const rows = db.prepare(`
            SELECT coa.system_key,
                   COALESCE(SUM(jel.debit),0) AS debit,
                   COALESCE(SUM(jel.credit),0) AS credit
            FROM journal_entry_lines jel
            INNER JOIN journal_entries je ON je.id=jel.journal_entry_id
            INNER JOIN chart_of_accounts coa ON coa.id=jel.account_id
            WHERE je.status='Posted'
              AND coa.system_key IN ('AP','SUPPLIER_ADVANCES')
              AND jel.party_type='Supplier'
              AND jel.party_id=?
            GROUP BY coa.system_key
        `).all(supplierId) as any[];

        let ap = 0;
        let advance = 0;

        for (const row of rows) {
            const debit = this.money(row.debit);
            const credit = this.money(row.credit);
            if (row.system_key === "AP") {
                ap = this.money(credit - debit);
            } else if (row.system_key === "SUPPLIER_ADVANCES") {
                advance = this.money(debit - credit);
            }
        }

        return {
            ap: Math.max(0, ap),
            advance: Math.max(0, advance),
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
            description: string;
            reference?: string | null;
            source_type: string;
            source_id: number;
            created_by?: number | null;
        }
    ): void {
        db.prepare(`
            INSERT INTO supplier_ledger_entries (
                supplier_id, entry_date, entry_type, debit, credit,
                description, reference, source_type, source_id, created_by
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            input.supplier_id,
            input.entry_date,
            input.entry_type,
            this.money(input.debit),
            this.money(input.credit),
            input.description,
            input.reference ?? null,
            input.source_type,
            input.source_id,
            input.created_by ?? null
        );
    }

    private static addEvent(
        db: any,
        paymentId: number,
        eventType: ChequeStatus,
        eventDate: string,
        bankAccountId: number | null,
        note: string | null,
        actorId: number | null
    ): void {
        db.prepare(`
            INSERT INTO supplier_cheque_events (
                supplier_payment_id, event_type, event_date,
                bank_account_id, note, created_by
            ) VALUES (?, ?, ?, ?, ?, ?)
        `).run(paymentId, eventType, eventDate, bankAccountId, note, actorId);
    }

    private static chequeRow(db: any, id: number): any {
        return db.prepare(`
            SELECT sp.*,
                   s.supplier_code,
                   s.name AS supplier_name,
                   s.company_name AS supplier_company,
                   p.purchase_number,
                   b.bank_name,
                   b.account_name AS bank_account_name,
                   b.account_number AS bank_account_number
            FROM supplier_payments sp
            INNER JOIN suppliers s ON s.id=sp.supplier_id
            LEFT JOIN purchases p ON p.id=sp.purchase_id
            LEFT JOIN bank_accounts b ON b.id=sp.bank_account_id
            WHERE sp.id=?
              AND lower(COALESCE(sp.payment_method,'')) LIKE '%cheque%'
            LIMIT 1
        `).get(id) as any;
    }

    static list(input: any = {}) {
        this.ensureSchema();
        const db = getDb();
        const search = this.text(input?.search).toLowerCase();
        const status = this.text(input?.status);

        const rows = db.prepare(`
            SELECT sp.*,
                   s.supplier_code,
                   s.name AS supplier_name,
                   s.company_name AS supplier_company,
                   p.purchase_number,
                   b.bank_name,
                   b.account_name AS bank_account_name,
                   b.account_number AS bank_account_number
            FROM supplier_payments sp
            INNER JOIN suppliers s ON s.id=sp.supplier_id
            LEFT JOIN purchases p ON p.id=sp.purchase_id
            LEFT JOIN bank_accounts b ON b.id=sp.bank_account_id
            WHERE lower(COALESCE(sp.payment_method,'')) LIKE '%cheque%'
              AND (?='' OR ?='All' OR COALESCE(sp.cheque_status,'Unverified')=?)
              AND (
                    ?=''
                    OR lower(COALESCE(sp.payment_number,'')) LIKE ?
                    OR lower(COALESCE(sp.cheque_number,'')) LIKE ?
                    OR lower(COALESCE(sp.reference,'')) LIKE ?
                    OR lower(COALESCE(s.name,'')) LIKE ?
                    OR lower(COALESCE(s.company_name,'')) LIKE ?
                    OR lower(COALESCE(p.purchase_number,'')) LIKE ?
                    OR lower(COALESCE(b.bank_name,'')) LIKE ?
              )
            ORDER BY date(sp.payment_date) DESC, sp.id DESC
            LIMIT 500
        `).all(
            status, status, status,
            search,
            `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`,
            `%${search}%`, `%${search}%`, `%${search}%`
        ) as any[];

        return rows.map((row) => ({
            ...row,
            amount: this.money(row.amount),
            cheque_ap_amount: this.money(row.cheque_ap_amount),
            cheque_advance_amount: this.money(row.cheque_advance_amount),
            cheque_status: row.cheque_status || "Unverified",
        }));
    }

    static issue(input: any, actorId: number | null = null) {
        this.ensureSchema();
        PurchaseCogsService.syncAccounting();
        const db = getDb();

        const supplierId = this.integer(input?.supplier_id);
        const purchaseId = this.integer(input?.purchase_id);
        const issueDate = this.date(input?.payment_date || this.today());
        const chequeDate = this.date(input?.cheque_date || issueDate);
        const amount = this.money(input?.amount);
        const bankId = this.integer(input?.bank_account_id);
        const chequeNumber = this.text(input?.cheque_number);
        const reference = this.text(input?.reference) || null;
        const notes = this.text(input?.notes) || null;

        if (supplierId <= 0) {
            throw new Error("Select an active supplier.");
        }
        const supplier = db.prepare(`SELECT id FROM suppliers WHERE id=? AND COALESCE(is_active,1)=1 LIMIT 1`).get(supplierId) as any;
        if (!supplier) {
            throw new Error("Select an active supplier.");
        }
        if (amount <= 0) {
            throw new Error("Cheque amount must be greater than zero.");
        }
        if (!chequeNumber) {
            throw new Error("Cheque number is required.");
        }

        const bank = db.prepare(`
            SELECT id, bank_name, account_name, account_number
            FROM bank_accounts
            WHERE id=? AND COALESCE(is_active,1)=1
            LIMIT 1
        `).get(bankId) as any;
        if (!bank) {
            throw new Error("Select an active bank account for the cheque.");
        }

        if (purchaseId > 0) {
            const purchase = db.prepare(`SELECT id,supplier_id,status FROM purchases WHERE id=? LIMIT 1`).get(purchaseId) as any;
            if (!purchase || String(purchase.status) !== "Posted") {
                throw new Error("Linked purchase must be Posted.");
            }
            if (Number(purchase.supplier_id) !== supplierId) {
                throw new Error("Linked purchase belongs to a different supplier.");
            }
        }

        const duplicate = db.prepare(`
            SELECT id, payment_number
            FROM supplier_payments
            WHERE bank_account_id=?
              AND trim(COALESCE(cheque_number,''))=trim(?)
              AND lower(COALESCE(payment_method,'')) LIKE '%cheque%'
            LIMIT 1
        `).get(bankId, chequeNumber) as any;
        if (duplicate?.id) {
            throw new Error(`Cheque number ${chequeNumber} already exists for this bank account.`);
        }

        const position = this.supplierPosition(db, supplierId);
        const apAmount = this.money(Math.min(amount, position.ap));
        const advanceAmount = this.money(amount - apAmount);

        const create = db.transaction(() => {
            const next = db.prepare(`SELECT COALESCE(MAX(id),0)+1 AS next_id FROM supplier_payments`).get() as any;
            const paymentNumber = `SC-${issueDate.replace(/-/g, "")}-${String(Number(next?.next_id ?? 1)).padStart(6, "0")}`;

            const result = db.prepare(`
                INSERT INTO supplier_payments (
                    payment_number, supplier_id, purchase_id, payment_date, amount,
                    payment_method, bank_account_id, mobile_banking_account_id,
                    reference, notes, status, created_by,
                    cheque_bank_name, cheque_number, cheque_date, cheque_status,
                    cheque_issued_at, cheque_ap_amount, cheque_advance_amount
                ) VALUES (?, ?, ?, ?, ?, 'Cheque', ?, NULL, ?, ?, 'Posted', ?, ?, ?, ?, 'Issued', ?, ?, ?)
            `).run(
                paymentNumber,
                supplierId,
                purchaseId > 0 ? purchaseId : null,
                issueDate,
                amount,
                bankId,
                reference,
                notes,
                actorId,
                bank.bank_name ?? null,
                chequeNumber,
                chequeDate,
                issueDate,
                apAmount,
                advanceAmount
            );

            const id = Number(result.lastInsertRowid);
            const lines: JournalLine[] = [];

            if (apAmount > 0) {
                lines.push({
                    system_key: "AP",
                    debit: apAmount,
                    party_type: "Supplier",
                    party_id: supplierId,
                    description: "Supplier cheque issued - Accounts Payable",
                });
            }

            if (advanceAmount > 0) {
                lines.push({
                    system_key: "SUPPLIER_ADVANCES",
                    debit: advanceAmount,
                    party_type: "Supplier",
                    party_id: supplierId,
                    description: "Supplier cheque issued - Supplier Advance",
                });
            }

            lines.push({
                system_key: "CHEQUES_PAYABLE",
                credit: amount,
                description: "Outstanding supplier cheque",
            });

            this.postJournal(db, {
                source_type: "SUPPLIER_CHEQUE_ISSUE",
                source_id: id,
                entry_date: issueDate,
                memo: `Supplier cheque ${chequeNumber} issued`,
                reference: paymentNumber,
                created_by: actorId,
                lines,
            });

            this.addSupplierLedger(db, {
                supplier_id: supplierId,
                entry_date: issueDate,
                entry_type: "Cheque Issued",
                debit: amount,
                description: `Supplier cheque issued - ${chequeNumber}`,
                reference: paymentNumber,
                source_type: "SUPPLIER_CHEQUE_ISSUE",
                source_id: id,
                created_by: actorId,
            });

            this.addEvent(db, id, "Issued", issueDate, bankId, notes, actorId);

            return { id, payment_number: paymentNumber };
        });

        const created = create();
        return {
            success: true,
            ...created,
            cheque_status: "Issued",
            ap_amount: apAmount,
            advance_amount: advanceAmount,
        };
    }

    static clear(idValue: unknown, input: any = {}, actorId: number | null = null) {
        this.ensureSchema();
        const db = getDb();
        const id = this.integer(idValue);
        const row = this.chequeRow(db, id);
        if (!row) {
            throw new Error("Supplier cheque was not found.");
        }
        if (String(row.cheque_status || "") !== "Issued" || String(row.status) !== "Posted") {
            throw new Error(`Only a verified Issued supplier cheque can be cleared. Current status: ${row.cheque_status || row.status || "Unverified"}.`);
        }

        const issueJournal = db.prepare(`
            SELECT id
            FROM journal_entries
            WHERE source_type='SUPPLIER_CHEQUE_ISSUE'
              AND source_id=?
              AND status='Posted' AND is_current = 1
            LIMIT 1
        `).get(id) as any;

        const issueEvent = db.prepare(`
            SELECT id
            FROM supplier_cheque_events
            WHERE supplier_payment_id=?
              AND event_type='Issued'
            LIMIT 1
        `).get(id) as any;

        if (!issueJournal?.id || !issueEvent?.id) {
            throw new Error("This supplier cheque has no verified Issue accounting/event record. It will not be cleared automatically; manual review is required.");
        }

        const clearDate = this.date(input?.date || this.today());
        const chequeDate = this.date(row.cheque_date || row.payment_date);
        if (clearDate < chequeDate) {
            throw new Error("Cheque clear date cannot be earlier than the cheque date.");
        }

        const note = this.text(input?.note) || null;
        const amount = this.money(row.amount);
        const bankId = this.integer(row.bank_account_id);
        const bank = db.prepare(`SELECT id FROM bank_accounts WHERE id=? LIMIT 1`).get(bankId) as any;
        if (!bank) {
            throw new Error("The cheque bank account no longer exists. Manual review is required.");
        }

        const settle = db.transaction(() => {
            this.postJournal(db, {
                source_type: "SUPPLIER_CHEQUE_CLEARING",
                source_id: id,
                entry_date: clearDate,
                memo: `Supplier cheque ${row.cheque_number ?? id} cleared`,
                reference: row.payment_number ?? row.reference ?? null,
                created_by: actorId,
                lines: [
                    {
                        system_key: "CHEQUES_PAYABLE",
                        debit: amount,
                        description: "Outstanding supplier cheque cleared",
                    },
                    {
                        system_key: "BANK",
                        credit: amount,
                        description: "Supplier cheque cleared from bank",
                    },
                ],
            });

            db.prepare(`
                UPDATE supplier_payments
                SET cheque_status='Cleared',
                    cheque_cleared_at=?,
                    cheque_settlement_note=?,
                    updated_at=CURRENT_TIMESTAMP
                WHERE id=?
            `).run(clearDate, note, id);

            this.addEvent(db, id, "Cleared", clearDate, bankId, note, actorId);
        });

        settle();
        return { success: true, id, cheque_status: "Cleared" };
    }

    private static reverseIssuedCheque(
        idValue: unknown,
        input: any,
        eventType: "Bounced" | "Cancelled",
        actorId: number | null
    ) {
        this.ensureSchema();
        const db = getDb();
        const id = this.integer(idValue);
        const row = this.chequeRow(db, id);

        if (!row) {
            throw new Error("Supplier cheque was not found.");
        }
        if (String(row.cheque_status || "") !== "Issued" || String(row.status) !== "Posted") {
            throw new Error(`Only a verified Issued supplier cheque can be ${eventType.toLowerCase()}. Current status: ${row.cheque_status || row.status || "Unverified"}.`);
        }

        const issueJournal = db.prepare(`
            SELECT id
            FROM journal_entries
            WHERE source_type='SUPPLIER_CHEQUE_ISSUE'
              AND source_id=?
              AND status='Posted' AND is_current = 1
            LIMIT 1
        `).get(id) as any;

        const issueEvent = db.prepare(`
            SELECT id
            FROM supplier_cheque_events
            WHERE supplier_payment_id=?
              AND event_type='Issued'
            LIMIT 1
        `).get(id) as any;

        if (!issueJournal?.id || !issueEvent?.id) {
            throw new Error("This supplier cheque has no verified Issue accounting/event record. It will not be reversed automatically; manual review is required.");
        }

        const eventDate = this.date(input?.date || this.today());
        const issueDate = this.date(row.payment_date);
        if (eventDate < issueDate) {
            throw new Error(`${eventType} date cannot be earlier than the cheque issue date.`);
        }

        const note = this.text(input?.note) || null;
        const amount = this.money(row.amount);
        const apAmount = this.money(row.cheque_ap_amount);
        const advanceAmount = this.money(row.cheque_advance_amount);
        const supplierId = Number(row.supplier_id);
        const bankId = this.integer(row.bank_account_id);

        if (this.money(apAmount + advanceAmount) !== amount) {
            throw new Error("Stored cheque allocation does not equal cheque amount. Manual review is required.");
        }

        const reverse = db.transaction(() => {
            const lines: JournalLine[] = [
                {
                    system_key: "CHEQUES_PAYABLE",
                    debit: amount,
                    description: `Supplier cheque ${eventType.toLowerCase()}`,
                },
            ];

            if (apAmount > 0) {
                lines.push({
                    system_key: "AP",
                    credit: apAmount,
                    party_type: "Supplier",
                    party_id: supplierId,
                    description: "Restore Accounts Payable",
                });
            }

            if (advanceAmount > 0) {
                lines.push({
                    system_key: "SUPPLIER_ADVANCES",
                    credit: advanceAmount,
                    party_type: "Supplier",
                    party_id: supplierId,
                    description: "Reverse Supplier Advance created by cheque",
                });
            }

            this.postJournal(db, {
                source_type: "SUPPLIER_CHEQUE_REVERSAL",
                source_id: id,
                entry_date: eventDate,
                memo: `Supplier cheque ${row.cheque_number ?? id} ${eventType.toLowerCase()}`,
                reference: row.payment_number ?? row.reference ?? null,
                created_by: actorId,
                lines,
            });

            this.addSupplierLedger(db, {
                supplier_id: supplierId,
                entry_date: eventDate,
                entry_type: eventType === "Bounced" ? "Cheque Bounced" : "Cheque Cancelled",
                credit: amount,
                description: `Supplier cheque ${eventType.toLowerCase()} - ${row.cheque_number ?? ""}`,
                reference: row.payment_number ?? row.reference ?? null,
                source_type: "SUPPLIER_CHEQUE_REVERSAL",
                source_id: id,
                created_by: actorId,
            });

            if (eventType === "Bounced") {
                db.prepare(`
                    UPDATE supplier_payments
                    SET status='Cancelled',
                        cheque_status='Bounced',
                        cheque_bounced_at=?,
                        cheque_settlement_note=?,
                        updated_at=CURRENT_TIMESTAMP
                    WHERE id=?
                `).run(eventDate, note, id);
            } else {
                db.prepare(`
                    UPDATE supplier_payments
                    SET status='Cancelled',
                        cheque_status='Cancelled',
                        cheque_cancelled_at=?,
                        cheque_settlement_note=?,
                        updated_at=CURRENT_TIMESTAMP
                    WHERE id=?
                `).run(eventDate, note, id);
            }

            this.addEvent(db, id, eventType, eventDate, bankId > 0 ? bankId : null, note, actorId);
        });

        reverse();
        return { success: true, id, cheque_status: eventType };
    }

    static bounce(idValue: unknown, input: any = {}, actorId: number | null = null) {
        return this.reverseIssuedCheque(idValue, input, "Bounced", actorId);
    }

    static cancel(idValue: unknown, input: any = {}, actorId: number | null = null) {
        return this.reverseIssuedCheque(idValue, input, "Cancelled", actorId);
    }

    static enhanceBankStatement(input: any, base: any) {
        this.ensureSchema();
        const db = getDb();
        const accountId = this.integer(input?.account_id);
        if (accountId <= 0) {
            return base;
        }

        const fromDate = this.text(input?.from_date) || null;
        const toDate = this.text(input?.to_date) || null;

        const rows = db.prepare(`
            SELECT sp.id, sp.payment_number, sp.cheque_number,
                   sp.cheque_cleared_at, sp.amount,
                   s.name AS supplier_name, s.company_name AS supplier_company,
                   p.purchase_number
            FROM supplier_payments sp
            INNER JOIN suppliers s ON s.id=sp.supplier_id
            LEFT JOIN purchases p ON p.id=sp.purchase_id
            WHERE lower(COALESCE(sp.payment_method,'')) LIKE '%cheque%'
              AND sp.cheque_status='Cleared'
              AND sp.status='Posted'
              AND sp.bank_account_id=?
              AND (? IS NULL OR date(sp.cheque_cleared_at)>=date(?))
              AND (? IS NULL OR date(sp.cheque_cleared_at)<=date(?))
            ORDER BY date(sp.cheque_cleared_at), sp.id
        `).all(accountId, fromDate, fromDate, toDate, toDate) as any[];

        let prior = 0;
        if (fromDate) {
            const priorRow = db.prepare(`
                SELECT COALESCE(SUM(amount),0) AS total
                FROM supplier_payments
                WHERE lower(COALESCE(payment_method,'')) LIKE '%cheque%'
                  AND cheque_status='Cleared'
                  AND status='Posted'
                  AND bank_account_id=?
                  AND date(cheque_cleared_at)<date(?)
            `).get(accountId, fromDate) as any;
            prior = this.money(priorRow?.total);
        }

        const baseRows = Array.isArray(base?.rows) ? base.rows : [];
        const cards = Array.isArray(base?.summary_cards) ? base.summary_cards : [];
        const openingCard = cards.find((card: any) => String(card?.label ?? "").toLowerCase() === "opening balance");
        const opening = this.money(this.money(openingCard?.value) - prior);

        const merged = [
            ...baseRows.map((row: any, index: number) => ({
                ...row,
                debit: this.money(row?.debit),
                credit: this.money(row?.credit),
                __order: 10,
                __id: index,
            })),
            ...rows.map((row: any) => ({
                date: row.cheque_cleared_at,
                type: "Supplier Cheque Cleared",
                description: [
                    row.supplier_company || row.supplier_name || "Supplier",
                    row.purchase_number ? `Purchase ${row.purchase_number}` : null,
                ].filter(Boolean).join(" - "),
                reference: row.payment_number || row.cheque_number || "",
                debit: 0,
                credit: this.money(row.amount),
                balance: 0,
                __order: 90,
                __id: Number(row.id),
            })),
        ].sort((a: any, b: any) =>
            String(a.date ?? "").localeCompare(String(b.date ?? ""))
            || Number(a.__order ?? 0) - Number(b.__order ?? 0)
            || Number(a.__id ?? 0) - Number(b.__id ?? 0)
        );

        let running = opening;
        let totalDebit = 0;
        let totalCredit = 0;

        const normalized = merged.map((row: any) => {
            const debit = this.money(row.debit);
            const credit = this.money(row.credit);
            totalDebit = this.money(totalDebit + debit);
            totalCredit = this.money(totalCredit + credit);
            running = this.money(running + debit - credit);
            const { __order, __id, ...clean } = row;
            return { ...clean, debit, credit, balance: running };
        });

        return {
            ...base,
            summary_cards: [
                { label: "Opening Balance", value: opening, format: "money" },
                { label: "Total Debit", value: totalDebit, format: "money" },
                { label: "Total Credit", value: totalCredit, format: "money" },
                { label: "Closing Balance", value: running, format: "money" },
            ],
            rows: normalized,
            coverage: `${base?.coverage ?? ""} Cleared supplier cheques are recognized against the exact bank account on cheque_cleared_at; Issued-but-not-cleared cheques do not reduce Bank.`,
        };
    }

    static enhanceChequeStatement(input: any, base: any) {
        this.ensureSchema();
        const db = getDb();
        const fromDate = this.text(input?.from_date) || null;
        const toDate = this.text(input?.to_date) || null;

        const supplierRows = db.prepare(`
            SELECT sp.id, sp.payment_number, sp.payment_date, sp.amount,
                   sp.cheque_number, sp.cheque_date, sp.cheque_status,
                   sp.cheque_bank_name, sp.reference,
                   s.name AS supplier_name, s.company_name AS supplier_company,
                   p.purchase_number, b.bank_name
            FROM supplier_payments sp
            INNER JOIN suppliers s ON s.id=sp.supplier_id
            LEFT JOIN purchases p ON p.id=sp.purchase_id
            LEFT JOIN bank_accounts b ON b.id=sp.bank_account_id
            WHERE lower(COALESCE(sp.payment_method,'')) LIKE '%cheque%'
              AND (? IS NULL OR date(sp.payment_date)>=date(?))
              AND (? IS NULL OR date(sp.payment_date)<=date(?))
            ORDER BY date(sp.payment_date), sp.id
        `).all(fromDate, fromDate, toDate, toDate) as any[];

        const baseRows = Array.isArray(base?.rows) ? base.rows : [];
        const added = supplierRows.map((row: any) => ({
            date: row.payment_date,
            direction: "Issued",
            party: row.supplier_company || row.supplier_name || "",
            document: row.purchase_number || row.payment_number || "",
            bank: row.bank_name || row.cheque_bank_name || "",
            cheque_number: row.cheque_number || "",
            cheque_date: row.cheque_date || "",
            status: row.cheque_status || "Unverified",
            amount: this.money(row.amount),
        }));

        const rows = [...baseRows, ...added].sort((a: any, b: any) =>
            String(a.date ?? "").localeCompare(String(b.date ?? ""))
        );

        const received = this.money(rows.filter((row: any) => row.direction === "Received").reduce((sum: number, row: any) => sum + this.money(row.amount), 0));
        const issued = this.money(rows.filter((row: any) => row.direction === "Issued").reduce((sum: number, row: any) => sum + this.money(row.amount), 0));
        const pending = this.money(added.filter((row: any) => row.status === "Issued").reduce((sum: number, row: any) => sum + this.money(row.amount), 0));
        const cleared = this.money(added.filter((row: any) => row.status === "Cleared").reduce((sum: number, row: any) => sum + this.money(row.amount), 0));

        return {
            ...base,
            subtitle: "Received, expense-issued and supplier cheque lifecycle activity",
            summary_cards: [
                { label: "Cheques Received", value: received, format: "money" },
                { label: "Cheques Issued", value: issued, format: "money" },
                { label: "Supplier Pending", value: pending, format: "money" },
                { label: "Supplier Cleared", value: cleared, format: "money" },
                { label: "Cheque Entries", value: rows.length, format: "number" },
            ],
            rows,
            coverage: `${base?.coverage ?? ""} Supplier cheques now include Issued, Cleared, Bounced and Cancelled lifecycle states from Purchase Management.`,
        };
    }
}

export default SupplierChequeService;
