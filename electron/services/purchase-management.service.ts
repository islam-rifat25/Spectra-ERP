import { getDb } from "../db/database";
import PurchaseCogsService from "./purchase-cogs.service";
/* SPECTRA PURCHASE RETURN & SUPPLIER DEBIT NOTE ACCOUNTING V1 */
import PurchaseReturnService from "./purchase-return.service";

/* SPECTRA PURCHASE MANAGEMENT UI V1 - BACKEND */

export class PurchaseManagementService {
    private static ensure(): void { PurchaseCogsService.ensureSchema(); }
    private static money(v: unknown): number { const n = Number(v ?? 0); return Number.isFinite(n) ? Number(n.toFixed(2)) : 0; }
    private static qty(v: unknown): number { const n = Number(v ?? 0); return Number.isFinite(n) ? Number(n.toFixed(4)) : 0; }
    private static cost(v: unknown): number { const n = Number(v ?? 0); return Number.isFinite(n) ? Number(n.toFixed(6)) : 0; }
    private static text(v: unknown): string { return String(v ?? "").trim(); }
    private static integer(v: unknown): number { const n = Number(v); return Number.isInteger(n) ? n : 0; }
    private static today(): string { return new Date().toISOString().slice(0, 10); }
    private static date(v: unknown): string { const s = this.text(v); if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error("A valid date is required."); return s; }

    private static nextNumber(table: string, prefix: string, dateValue?: string): string {
        const db = getDb();
        const row = db.prepare(`SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM ${table}`).get() as any;
        const seq = String(Number(row?.next_id ?? 1)).padStart(6, "0");
        return dateValue ? `${prefix}-${dateValue.replace(/-/g, "")}-${seq}` : `${prefix}-${seq}`;
    }

    private static supplierExists(id: number): boolean {
        const row = getDb().prepare("SELECT id FROM suppliers WHERE id = ? AND COALESCE(is_active,1)=1 LIMIT 1").get(id) as any;
        return Boolean(row?.id);
    }

    private static material(id: number): any {
        return getDb().prepare("SELECT * FROM inventory_materials WHERE id = ? AND COALESCE(is_active,1)=1 LIMIT 1").get(id) as any;
    }

    private static journalExists(sourceType: string, sourceId: number): boolean {
        const row = getDb().prepare("SELECT id FROM journal_entries WHERE source_type=? AND source_id=? AND status='Posted' LIMIT 1").get(sourceType, sourceId) as any;
        return Boolean(row?.id);
    }

    private static inventoryState(materialId: number) {
        const row = getDb().prepare(`
            SELECT
                COALESCE(SUM(quantity_in - quantity_out),0) AS current_qty,
                COALESCE(SUM(CASE WHEN quantity_in > 0 THEN total_value ELSE -total_value END),0) AS inventory_value
            FROM inventory_movements WHERE material_id = ?
        `).get(materialId) as any;
        const current_qty = this.qty(row?.current_qty);
        const inventory_value = this.money(row?.inventory_value);
        return { current_qty, inventory_value, average_cost: current_qty > 0 ? this.cost(inventory_value / current_qty) : 0 };
    }

    static dashboard() {
        this.ensure();
        /* SPECTRA_READ_PURITY_DASHBOARD_V5A */
        const db = getDb();
        const p = db.prepare(`SELECT COALESCE(SUM(CASE WHEN status='Posted' THEN total_amount ELSE 0 END),0) posted_total, SUM(CASE WHEN status='Posted' THEN 1 ELSE 0 END) posted_count, SUM(CASE WHEN status='Draft' THEN 1 ELSE 0 END) draft_count FROM purchases`).get() as any;
        const pay = db.prepare(`SELECT COALESCE(SUM(CASE WHEN status='Posted' THEN amount ELSE 0 END),0) posted_total FROM supplier_payments`).get() as any;
        const inv = db.prepare(`SELECT COALESCE(SUM(quantity_in-quantity_out),0) total_qty, COALESCE(SUM(CASE WHEN quantity_in>0 THEN total_value ELSE -total_value END),0) inventory_value FROM inventory_movements`).get() as any;
        const mat = db.prepare("SELECT COUNT(*) total FROM inventory_materials WHERE COALESCE(is_active,1)=1").get() as any;
        const issue = db.prepare("SELECT COUNT(*) total FROM material_issues WHERE status='Posted'").get() as any;
        return {
            posted_purchase_total: this.money(p?.posted_total), posted_purchase_count: Number(p?.posted_count ?? 0), draft_purchase_count: Number(p?.draft_count ?? 0),
            supplier_payment_total: this.money(pay?.posted_total), inventory_quantity: this.qty(inv?.total_qty), inventory_value: this.money(inv?.inventory_value),
            material_count: Number(mat?.total ?? 0), posted_issue_count: Number(issue?.total ?? 0)
        };
    }

    static listMaterials(input: any = {}) {
        this.ensure();
        const q = this.text(input?.search).toLowerCase();
        const rows = getDb().prepare(`
            SELECT m.*, COALESCE(SUM(im.quantity_in-im.quantity_out),0) current_qty,
                   COALESCE(SUM(CASE WHEN im.quantity_in>0 THEN im.total_value ELSE -im.total_value END),0) inventory_value
            FROM inventory_materials m LEFT JOIN inventory_movements im ON im.material_id=m.id
            WHERE COALESCE(m.is_active,1)=1 AND (?='' OR lower(m.material_code) LIKE ? OR lower(m.material_name) LIKE ? OR lower(COALESCE(m.unit,'')) LIKE ?)
            GROUP BY m.id ORDER BY m.material_name, m.id
        `).all(q, `%${q}%`, `%${q}%`, `%${q}%`) as any[];
        return rows.map(row => {
            const current_qty = this.qty(row.current_qty); const inventory_value = this.money(row.inventory_value); const reorder_level = this.qty(row.reorder_level);
            return { ...row, current_qty, inventory_value, average_cost: current_qty > 0 ? this.cost(inventory_value/current_qty) : 0, reorder: reorder_level > 0 && current_qty <= reorder_level };
        });
    }

    static listPurchases(input: any = {}) {
        this.ensure(); PurchaseReturnService.ensureSchema();
        const db = getDb(); const q = this.text(input?.search).toLowerCase(); const status = this.text(input?.status); const type = this.text(input?.purchase_type);
        const rows = db.prepare(`
            SELECT p.*, s.supplier_code, s.name supplier_name, s.company_name supplier_company,
              (SELECT COUNT(*) FROM purchase_items pi WHERE pi.purchase_id=p.id) item_count,
              COALESCE((SELECT SUM(sp.amount) FROM supplier_payments sp WHERE sp.purchase_id=p.id AND sp.status='Posted'),0) linked_payment_total,
              COALESCE((SELECT SUM(jel.debit) FROM supplier_payments sp JOIN journal_entries je ON je.source_type IN ('PCOGS_SUPPLIER_PAYMENT','SUPPLIER_CHEQUE_ISSUE') AND je.source_id=sp.id AND je.status='Posted' JOIN journal_entry_lines jel ON jel.journal_entry_id=je.id JOIN chart_of_accounts coa ON coa.id=jel.account_id WHERE sp.purchase_id=p.id AND sp.status='Posted' AND coa.system_key='AP'),0) linked_ap_paid,
              /* SPECTRA PURCHASE RETURN V1 - PURCHASE DUE */
              COALESCE((SELECT SUM(pr.total_amount) FROM purchase_returns pr WHERE pr.purchase_id=p.id AND pr.status='Posted'),0) return_total,
              /* SPECTRA PURCHASE ORDER + GRN V1 - DUE */ COALESCE((SELECT gr.advance_applied FROM goods_receipts gr WHERE gr.id=p.grn_id AND gr.status='Posted' LIMIT 1),COALESCE((SELECT SUM(jel.credit) FROM journal_entries je JOIN journal_entry_lines jel ON jel.journal_entry_id=je.id JOIN chart_of_accounts coa ON coa.id=jel.account_id WHERE je.source_type='PCOGS_PURCHASE' AND je.source_id=p.id AND je.status='Posted' AND coa.system_key='SUPPLIER_ADVANCES'),0)) advance_applied
            FROM purchases p JOIN suppliers s ON s.id=p.supplier_id
            WHERE (?='' OR lower(p.purchase_number) LIKE ? OR lower(COALESCE(p.supplier_invoice_number,'')) LIKE ? OR lower(COALESCE(p.reference,'')) LIKE ? OR lower(COALESCE(s.name,'')) LIKE ? OR lower(COALESCE(s.company_name,'')) LIKE ?)
              AND (?='' OR ?='All' OR p.status=?) AND (?='' OR ?='All' OR p.purchase_type=?)
            ORDER BY date(p.purchase_date) DESC, p.id DESC LIMIT 500
        `).all(q, `%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, status, status, status, type, type, type) as any[];
        return rows.map(row => {
            const total=this.money(row.total_amount), returns=this.money(row.return_total), netTotal=this.money(Math.max(0,total-returns)), advance=this.money(row.advance_applied), apPaid=this.money(row.linked_ap_paid), posted=String(row.status)==="Posted";
            return { ...row, total_amount:total, return_total:returns, net_total:netTotal, advance_applied:advance, linked_ap_paid:apPaid, linked_payment_total:this.money(row.linked_payment_total), settled_amount:posted?this.money(advance+apPaid):0, due:posted?this.money(Math.max(0,netTotal-advance-apPaid)):0 };
        });
    }

    static lookups() {
        this.ensure(); const db=getDb();
        const suppliers=db.prepare("SELECT id,supplier_code,name,company_name FROM suppliers WHERE COALESCE(is_active,1)=1 ORDER BY COALESCE(company_name,name),id").all() as any[];
        const banks=db.prepare("SELECT id,bank_name,account_name,account_number FROM bank_accounts WHERE COALESCE(is_active,1)=1 ORDER BY bank_name,id").all() as any[];
        const mobiles=db.prepare("SELECT id,provider,account_name,account_number FROM mobile_banking_accounts WHERE COALESCE(is_active,1)=1 ORDER BY provider,id").all() as any[];
        const jobs=db.prepare("SELECT id,job_number,design_name,status FROM jobs ORDER BY id DESC LIMIT 500").all() as any[];
        const materials=this.listMaterials(); const purchases=this.listPurchases({status:"Posted"}).filter((r:any)=>Number(r.due??0)>0);
        return {suppliers,banks,mobiles,jobs,materials,purchases};
    }

    static getPurchase(idValue: unknown) {
        this.ensure(); const db=getDb(); const id=this.integer(idValue); if(id<=0) throw new Error("Purchase ID is required.");
        const purchase=db.prepare(`SELECT p.*,s.supplier_code,s.name supplier_name,s.company_name supplier_company FROM purchases p JOIN suppliers s ON s.id=p.supplier_id WHERE p.id=? LIMIT 1`).get(id) as any;
        if(!purchase) throw new Error("Purchase was not found.");
        const items=db.prepare(`SELECT pi.*,m.material_code,m.material_name,m.unit material_unit FROM purchase_items pi LEFT JOIN inventory_materials m ON m.id=pi.material_id WHERE pi.purchase_id=? ORDER BY pi.id`).all(id) as any[];
        const summary=this.listPurchases({status:"All"}).find((r:any)=>Number(r.id)===id);
        return {purchase:{...purchase,due:summary?.due??0,advance_applied:summary?.advance_applied??0,linked_ap_paid:summary?.linked_ap_paid??0},items};
    }

    static savePurchase(input:any, actorId:number|null=null) {
        this.ensure(); const db=getDb(); const id=this.integer(input?.id); const supplierId=this.integer(input?.supplier_id);
        if(supplierId<=0 || !this.supplierExists(supplierId)) throw new Error("Select an active supplier.");
        const purchaseDate=this.date(input?.purchase_date||this.today()); const purchaseType=this.text(input?.purchase_type||"Inventory");
        if(!["Inventory","Direct COGS"].includes(purchaseType)) throw new Error("Purchase type must be Inventory or Direct COGS.");
        const sourceItems=Array.isArray(input?.items)?input.items:[]; if(sourceItems.length===0) throw new Error("Add at least one purchase item.");
        const items:any[]=[];
        sourceItems.forEach((source:any,index:number)=>{
            const materialId=this.integer(source?.material_id); const material=materialId>0?this.material(materialId):null;
            if(materialId>0 && !material) throw new Error(`Purchase line ${index+1}: selected material is not active.`);
            if(purchaseType==="Inventory" && !material) throw new Error(`Purchase line ${index+1}: Inventory purchases require a material.`);
            const quantity=this.qty(source?.quantity), unitCost=this.cost(source?.unit_cost); if(quantity<=0) throw new Error(`Purchase line ${index+1}: quantity must be greater than zero.`); if(unitCost<=0) throw new Error(`Purchase line ${index+1}: unit cost must be greater than zero.`);
            const lineTotal=this.money(quantity*unitCost); const description=this.text(source?.description)||this.text(material?.material_name)||(purchaseType==="Direct COGS"?"Direct COGS item":"Purchase item");
            items.push({material_id:materialId>0?materialId:null,description,quantity,unit:this.text(source?.unit)||this.text(material?.unit)||"pcs",unit_cost:unitCost,line_total:lineTotal,notes:this.text(source?.notes)||null});
        });
        const subtotal=this.money(items.reduce((s,r)=>s+r.line_total,0)), discount=this.money(input?.discount), tax=this.money(input?.tax), shipping=this.money(input?.shipping);
        if(discount<0 || discount>subtotal) throw new Error("Discount cannot be negative or greater than subtotal."); if(tax<0 || shipping<0) throw new Error("Tax and shipping cannot be negative.");
        const total=this.money(subtotal-discount+tax+shipping); if(total<=0) throw new Error("Purchase total must be greater than zero.");
        const save=db.transaction(()=>{
            let purchaseId=id;
            if(purchaseId>0){
                const old=db.prepare("SELECT id,status FROM purchases WHERE id=? LIMIT 1").get(purchaseId) as any; if(!old) throw new Error("Purchase was not found."); if(old.status!=="Draft") throw new Error("Only Draft purchases can be edited.");
                db.prepare(`UPDATE purchases SET supplier_id=?,purchase_date=?,purchase_type=?,subtotal=?,discount=?,tax=?,shipping=?,total_amount=?,supplier_invoice_number=?,reference=?,notes=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(supplierId,purchaseDate,purchaseType,subtotal,discount,tax,shipping,total,this.text(input?.supplier_invoice_number)||null,this.text(input?.reference)||null,this.text(input?.notes)||null,purchaseId);
                db.prepare("DELETE FROM purchase_items WHERE purchase_id=?").run(purchaseId);
            } else {
                const number=this.nextNumber("purchases","PUR",purchaseDate); const result=db.prepare(`INSERT INTO purchases (purchase_number,supplier_id,purchase_date,purchase_type,subtotal,discount,tax,shipping,total_amount,status,supplier_invoice_number,reference,notes,created_by) VALUES (?,?,?,?,?,?,?,?,?,'Draft',?,?,?,?)`).run(number,supplierId,purchaseDate,purchaseType,subtotal,discount,tax,shipping,total,this.text(input?.supplier_invoice_number)||null,this.text(input?.reference)||null,this.text(input?.notes)||null,actorId); purchaseId=Number(result.lastInsertRowid);
            }
            const stmt=db.prepare(`INSERT INTO purchase_items (purchase_id,material_id,description,quantity,unit,unit_cost,line_total,notes) VALUES (?,?,?,?,?,?,?,?)`);
            items.forEach(item=>stmt.run(purchaseId,item.material_id,item.description,item.quantity,item.unit,item.unit_cost,item.line_total,item.notes)); return purchaseId;
        });
        return this.getPurchase(Number(save()));
    }

    static postPurchase(idValue:unknown) {
        /* SPECTRA_PCOGS_CALLER_ATOMIC_V3 */
        this.ensure();

        const db = getDb();
        const id = this.integer(idValue);

        const run = db.transaction(() => {

            const p = db.prepare(
                "SELECT * FROM purchases WHERE id=? LIMIT 1"
            ).get(id) as any;

            if (!p) {
                throw new Error("Purchase was not found.");
            }

            if (p.status === "Posted") {
                return {
                    success: true,
                    already_posted: true
                };
            }

            if (p.status !== "Draft") {
                throw new Error(
                    "Only Draft purchases can be posted."
                );
            }

            const items = db.prepare(
                "SELECT * FROM purchase_items WHERE purchase_id=?"
            ).all(id) as any[];

            if (items.length === 0) {
                throw new Error("Purchase has no items.");
            }

            if (
                p.purchase_type === "Inventory"
                &&
                items.some(
                    r =>
                        Number(r.material_id ?? 0) <= 0
                        ||
                        Number(r.quantity ?? 0) <= 0
                )
            ) {
                throw new Error(
                    "Every Inventory purchase line must have a material and positive quantity."
                );
            }

            db.prepare(
                "UPDATE purchases SET status='Posted', updated_at=CURRENT_TIMESTAMP WHERE id=?"
            ).run(id);

            const sync =
                PurchaseCogsService.syncAccounting();

            if (
                !this.journalExists(
                    "PCOGS_PURCHASE",
                    id
                )
            ) {
                throw new Error(
                    `Purchase could not be posted. ${
                        sync?.warnings?.join(" ")
                        ||
                        "Accounting journal was not created."
                    }`
                );
            }

            return {
                success: true,
                sync
            };
        });

        return run();
    }

    static cancelPurchase(idValue:unknown) {
        /* SPECTRA_PCOGS_CALLER_ATOMIC_V3 */
        this.ensure();
        PurchaseReturnService.ensureSchema();

        const db = getDb();
        const id = this.integer(idValue);

        const run = db.transaction(() => {

            const row = db.prepare(
                "SELECT id,status,grn_id FROM purchases WHERE id=? LIMIT 1"
            ).get(id) as any;

            if (!row) {
                throw new Error("Purchase was not found.");
            }

            if (row.status === "Cancelled") {
                return {
                    success: true,
                    already_cancelled: true
                };
            }

            if (Number(row.grn_id ?? 0) > 0) {
                throw new Error(
                    "Converted GRN purchases cannot be cancelled directly. Use Purchase Return / Supplier Debit Note."
                );
            }

            const postedReturns = Number(
                (
                    db.prepare(
                        "SELECT COUNT(*) total FROM purchase_returns WHERE purchase_id=? AND status='Posted'"
                    ).get(id) as any
                )?.total ?? 0
            );

            if (postedReturns > 0) {
                throw new Error(
                    "Posted purchase returns must be cancelled before cancelling the original purchase."
                );
            }

            db.prepare(
                "UPDATE purchases SET status='Cancelled', updated_at=CURRENT_TIMESTAMP WHERE id=?"
            ).run(id);

            const sync =
                PurchaseCogsService.syncAccounting();

            if (
                this.journalExists(
                    "PCOGS_PURCHASE",
                    id
                )
            ) {
                throw new Error(
                    "Purchase cancellation failed because its accounting journal remained Posted."
                );
            }

            return {
                success: true,
                sync
            };
        });

        return run();
    }

    static createMaterial(input:any, actorId:number|null=null) {
        /* SPECTRA_PCOGS_CALLER_ATOMIC_V3 */
        this.ensure();

        const db = getDb();

        const name =
            this.text(input?.material_name);

        if (!name) {
            throw new Error(
                "Material name is required."
            );
        }

        const unit =
            this.text(input?.unit) || "pcs";

        const openingQty =
            this.qty(input?.opening_qty);

        const openingCost =
            this.cost(input?.opening_unit_cost);

        const reorder =
            this.qty(input?.reorder_level);

        if (
            openingQty < 0
            ||
            openingCost < 0
            ||
            reorder < 0
        ) {
            throw new Error(
                "Opening quantity, opening cost and reorder level cannot be negative."
            );
        }

        if (
            openingQty > 0
            &&
            openingCost <= 0
        ) {
            throw new Error(
                "Opening unit cost must be greater than zero when opening quantity is entered."
            );
        }

        const run = db.transaction(() => {

            let code =
                this.text(
                    input?.material_code
                ).toUpperCase();

            if (!code) {
                code =
                    this.nextNumber(
                        "inventory_materials",
                        "MAT"
                    );
            }

            if (
                db.prepare(
                    "SELECT id FROM inventory_materials WHERE upper(material_code)=upper(?) LIMIT 1"
                ).get(code)
            ) {
                throw new Error(
                    "Material code already exists."
                );
            }

            const result = db.prepare(`
                INSERT INTO inventory_materials (
                    material_code,
                    material_name,
                    unit,
                    opening_qty,
                    opening_unit_cost,
                    reorder_level,
                    notes,
                    is_active,
                    created_by
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
            `).run(
                code,
                name,
                unit,
                openingQty,
                openingCost,
                reorder,
                this.text(input?.notes) || null,
                actorId
            );

            const id =
                Number(result.lastInsertRowid);

            const sync =
                PurchaseCogsService.syncAccounting();

            if (
                openingQty > 0
                &&
                !this.journalExists(
                    "PCOGS_MATERIAL_OPENING",
                    id
                )
            ) {
                throw new Error(
                    `Material opening inventory could not be posted. ${
                        sync?.warnings?.join(" ")
                        ||
                        "Opening journal was not created."
                    }`
                );
            }

            return {
                success: true,
                id,
                material_code: code,
                sync
            };
        });

        return run();
    }

    static listSupplierPayments(input:any={}) {
        this.ensure(); const q=this.text(input?.search).toLowerCase(); const rows=getDb().prepare(`SELECT sp.*,s.supplier_code,s.name supplier_name,s.company_name supplier_company,p.purchase_number FROM supplier_payments sp JOIN suppliers s ON s.id=sp.supplier_id LEFT JOIN purchases p ON p.id=sp.purchase_id WHERE (?='' OR lower(sp.payment_number) LIKE ? OR lower(COALESCE(sp.reference,'')) LIKE ? OR lower(COALESCE(s.name,'')) LIKE ? OR lower(COALESCE(s.company_name,'')) LIKE ? OR lower(COALESCE(p.purchase_number,'')) LIKE ?) ORDER BY date(sp.payment_date) DESC,sp.id DESC LIMIT 500`).all(q,`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`) as any[];
        return rows.map(r=>({...r,amount:this.money(r.amount)}));
    }

    static createSupplierPayment(input:any, actorId:number|null=null) {
        /* SPECTRA_PCOGS_CALLER_ATOMIC_V3 */
        this.ensure();

        const db = getDb();

        const supplierId =
            this.integer(input?.supplier_id);

        const purchaseId =
            this.integer(input?.purchase_id);

        const date =
            this.date(
                input?.payment_date
                ||
                this.today()
            );

        const amount =
            this.money(input?.amount);

        const method =
            this.text(
                input?.payment_method
                ||
                "Cash"
            );

        const bankId =
            this.integer(
                input?.bank_account_id
            );

        const mobileId =
            this.integer(
                input?.mobile_banking_account_id
            );

        if (amount <= 0) {
            throw new Error(
                "Payment amount must be greater than zero."
            );
        }

        if (
            ![
                "Cash",
                "Bank",
                "Mobile Banking"
            ].includes(method)
        ) {
            throw new Error(
                "Supplier cheque auto-posting is disabled in V1. Use Cash, Bank or Mobile Banking."
            );
        }

        const run = db.transaction(() => {

            if (
                supplierId <= 0
                ||
                !this.supplierExists(
                    supplierId
                )
            ) {
                throw new Error(
                    "Select an active supplier."
                );
            }

            if (purchaseId > 0) {

                const purchase =
                    db.prepare(
                        "SELECT id,supplier_id,status FROM purchases WHERE id=? LIMIT 1"
                    ).get(
                        purchaseId
                    ) as any;

                if (
                    !purchase
                    ||
                    purchase.status !== "Posted"
                ) {
                    throw new Error(
                        "Linked purchase must be Posted."
                    );
                }

                if (
                    Number(
                        purchase.supplier_id
                    )
                    !==
                    supplierId
                ) {
                    throw new Error(
                        "Linked purchase belongs to a different supplier."
                    );
                }
            }

            if (
                method === "Bank"
                &&
                !db.prepare(
                    "SELECT id FROM bank_accounts WHERE id=? AND COALESCE(is_active,1)=1"
                ).get(bankId)
            ) {
                throw new Error(
                    "Select an active bank account."
                );
            }

            if (
                method === "Mobile Banking"
                &&
                !db.prepare(
                    "SELECT id FROM mobile_banking_accounts WHERE id=? AND COALESCE(is_active,1)=1"
                ).get(mobileId)
            ) {
                throw new Error(
                    "Select an active mobile banking account."
                );
            }

            const number =
                this.nextNumber(
                    "supplier_payments",
                    "SP",
                    date
                );

            const result = db.prepare(`
                INSERT INTO supplier_payments (
                    payment_number,
                    supplier_id,
                    purchase_id,
                    payment_date,
                    amount,
                    payment_method,
                    bank_account_id,
                    mobile_banking_account_id,
                    reference,
                    notes,
                    status,
                    created_by
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Posted', ?)
            `).run(
                number,
                supplierId,
                purchaseId > 0
                    ? purchaseId
                    : null,
                date,
                amount,
                method,
                method === "Bank"
                    ? bankId
                    : null,
                method === "Mobile Banking"
                    ? mobileId
                    : null,
                this.text(input?.reference) || null,
                this.text(input?.notes) || null,
                actorId
            );

            const id =
                Number(result.lastInsertRowid);

            const sync =
                PurchaseCogsService.syncAccounting();

            if (
                !this.journalExists(
                    "PCOGS_SUPPLIER_PAYMENT",
                    id
                )
            ) {
                throw new Error(
                    `Supplier payment could not be posted. ${
                        sync?.warnings?.join(" ")
                        ||
                        "Accounting journal was not created."
                    }`
                );
            }

            return {
                success: true,
                id,
                payment_number: number,
                sync
            };
        });

        return run();
    }

    static cancelSupplierPayment(idValue:unknown) {
        /* SPECTRA_PCOGS_CALLER_ATOMIC_V3 */
        this.ensure();

        const db = getDb();
        const id = this.integer(idValue);

        const run = db.transaction(() => {

            const row = db.prepare(
                "SELECT id,status,payment_method FROM supplier_payments WHERE id=? LIMIT 1"
            ).get(id) as any;

            if (!row) {
                throw new Error(
                    "Supplier payment was not found."
                );
            }

            const method =
                String(
                    row.payment_method
                    ??
                    ""
                ).toLowerCase();

            if (
                method.includes("cheque")
                ||
                method.includes("check")
            ) {
                throw new Error(
                    "Use the Supplier Cheque Clear / Bounce / Cancel lifecycle actions for cheque payments."
                );
            }

            if (
                row.status === "Cancelled"
            ) {
                return {
                    success: true,
                    already_cancelled: true
                };
            }

            db.prepare(
                "UPDATE supplier_payments SET status='Cancelled', updated_at=CURRENT_TIMESTAMP WHERE id=?"
            ).run(id);

            const sync =
                PurchaseCogsService.syncAccounting();

            if (
                this.journalExists(
                    "PCOGS_SUPPLIER_PAYMENT",
                    id
                )
            ) {
                throw new Error(
                    "Supplier payment cancellation failed because its accounting journal remained Posted."
                );
            }

            return {
                success: true,
                sync
            };
        });

        return run();
    }

    static listMaterialIssues(input:any={}) {
        this.ensure(); const q=this.text(input?.search).toLowerCase(); const rows=getDb().prepare(`SELECT mi.*,j.job_number,j.design_name,(SELECT COUNT(*) FROM material_issue_items mii WHERE mii.issue_id=mi.id) item_count,COALESCE((SELECT SUM(im.total_value) FROM inventory_movements im WHERE im.source_type='PCOGS_MATERIAL_ISSUE' AND im.source_id=mi.id AND im.movement_type='Consumption'),0) total_cost FROM material_issues mi LEFT JOIN jobs j ON j.id=mi.job_id WHERE (?='' OR lower(mi.issue_number) LIKE ? OR lower(COALESCE(mi.reference,'')) LIKE ? OR lower(COALESCE(j.job_number,'')) LIKE ? OR lower(COALESCE(j.design_name,'')) LIKE ?) ORDER BY date(mi.issue_date) DESC,mi.id DESC LIMIT 500`).all(q,`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`) as any[];
        return rows.map(r=>({...r,total_cost:this.money(r.total_cost)}));
    }

    static createMaterialIssue(input:any, actorId:number|null=null) {
        /* SPECTRA_PCOGS_CALLER_ATOMIC_V3 */
        this.ensure();

        const db = getDb();

        const run = db.transaction(() => {

            // Refresh the verified inventory base inside the same
            // outer transaction used to create and post the issue.
            PurchaseCogsService.syncAccounting();

            const date =
                this.date(
                    input?.issue_date
                    ||
                    this.today()
                );

            const jobId =
                this.integer(
                    input?.job_id
                );

            if (
                jobId > 0
                &&
                !db.prepare(
                    "SELECT id FROM jobs WHERE id=? LIMIT 1"
                ).get(jobId)
            ) {
                throw new Error(
                    "Selected job was not found."
                );
            }

            const src =
                Array.isArray(input?.items)
                    ? input.items
                    : [];

            if (src.length === 0) {
                throw new Error(
                    "Add at least one material issue line."
                );
            }

            const aggregate =
                new Map<number, number>();

            const items: any[] = [];

            src.forEach(
                (r: any, index: number) => {

                    const materialId =
                        this.integer(
                            r?.material_id
                        );

                    const material =
                        this.material(
                            materialId
                        );

                    if (!material) {
                        throw new Error(
                            `Material issue line ${index + 1}: select an active material.`
                        );
                    }

                    const quantity =
                        this.qty(
                            r?.quantity
                        );

                    if (quantity <= 0) {
                        throw new Error(
                            `Material issue line ${index + 1}: quantity must be greater than zero.`
                        );
                    }

                    const state =
                        this.inventoryState(
                            materialId
                        );

                    if (
                        state.average_cost <= 0
                    ) {
                        throw new Error(
                            `Material ${material.material_name} has no positive weighted-average inventory cost.`
                        );
                    }

                    aggregate.set(
                        materialId,
                        this.qty(
                            (
                                aggregate.get(
                                    materialId
                                )
                                ??
                                0
                            )
                            +
                            quantity
                        )
                    );

                    items.push({
                        material_id:
                            materialId,
                        quantity,
                        unit_cost:
                            state.average_cost,
                        total_cost:
                            this.money(
                                quantity
                                *
                                state.average_cost
                            ),
                        notes:
                            this.text(
                                r?.notes
                            )
                            ||
                            null
                    });
                }
            );

            for (
                const [
                    materialId,
                    requested
                ]
                of aggregate.entries()
            ) {

                const state =
                    this.inventoryState(
                        materialId
                    );

                if (
                    requested
                    >
                    state.current_qty
                    +
                    0.0001
                ) {
                    const material =
                        this.material(
                            materialId
                        );

                    throw new Error(
                        `Insufficient inventory for ${
                            material?.material_name
                            ??
                            materialId
                        }. Available ${state.current_qty}, requested ${requested}.`
                    );
                }
            }

            const number =
                this.nextNumber(
                    "material_issues",
                    "MI",
                    date
                );

            const result = db.prepare(`
                INSERT INTO material_issues (
                    issue_number,
                    issue_date,
                    job_id,
                    status,
                    reference,
                    notes,
                    created_by
                )
                VALUES (?, ?, ?, 'Posted', ?, ?, ?)
            `).run(
                number,
                date,
                jobId > 0
                    ? jobId
                    : null,
                this.text(input?.reference) || null,
                this.text(input?.notes) || null,
                actorId
            );

            const id =
                Number(result.lastInsertRowid);

            const stmt = db.prepare(`
                INSERT INTO material_issue_items (
                    issue_id,
                    material_id,
                    quantity,
                    unit_cost,
                    total_cost,
                    notes
                )
                VALUES (?, ?, ?, ?, ?, ?)
            `);

            items.forEach(
                r =>
                    stmt.run(
                        id,
                        r.material_id,
                        r.quantity,
                        r.unit_cost,
                        r.total_cost,
                        r.notes
                    )
            );

            const sync =
                PurchaseCogsService.syncAccounting();

            if (
                !this.journalExists(
                    "PCOGS_MATERIAL_ISSUE",
                    id
                )
            ) {
                throw new Error(
                    `Material issue could not be posted. ${
                        sync?.warnings?.join(" ")
                        ||
                        "Accounting journal was not created."
                    }`
                );
            }

            return {
                success: true,
                id,
                issue_number: number,
                sync
            };
        });

        return run();
    }

    static cancelMaterialIssue(idValue:unknown) {
        /* SPECTRA_PCOGS_CALLER_ATOMIC_V3 */
        this.ensure();

        const db = getDb();
        const id = this.integer(idValue);

        const run = db.transaction(() => {

            const row = db.prepare(
                "SELECT id,status FROM material_issues WHERE id=? LIMIT 1"
            ).get(id) as any;

            if (!row) {
                throw new Error(
                    "Material issue was not found."
                );
            }

            if (
                row.status === "Cancelled"
            ) {
                return {
                    success: true,
                    already_cancelled: true
                };
            }

            db.prepare(
                "UPDATE material_issues SET status='Cancelled', updated_at=CURRENT_TIMESTAMP WHERE id=?"
            ).run(id);

            const sync =
                PurchaseCogsService.syncAccounting();

            if (
                this.journalExists(
                    "PCOGS_MATERIAL_ISSUE",
                    id
                )
            ) {
                throw new Error(
                    "Material issue cancellation failed because its accounting journal remained Posted."
                );
            }

            return {
                success: true,
                sync
            };
        });

        return run();
    }
}

export default PurchaseManagementService;