import { getDb } from "../db/database";
import PurchaseOrderGrnService from "./purchase-order-grn.service";

/* SPECTRA PO / GRN / SUPPLIER INVOICE THREE-WAY MATCHING V1 */

type MatchStatus =
    "Draft" |
    "Unmatched" |
    "Matched" |
    "Exception" |
    "Approved Exception" |
    "Cancelled";

export class ThreeWayMatchingService {
    private static money(v:unknown){const n=Number(v??0);return Number.isFinite(n)?Number(n.toFixed(2)):0;}
    private static qty(v:unknown){const n=Number(v??0);return Number.isFinite(n)?Number(n.toFixed(4)):0;}
    private static cost(v:unknown){const n=Number(v??0);return Number.isFinite(n)?Number(n.toFixed(6)):0;}
    private static text(v:unknown){return String(v??"").trim();}
    private static integer(v:unknown){const n=Number(v);return Number.isInteger(n)?n:0;}
    private static today(){return new Date().toISOString().slice(0,10);}
    private static date(v:unknown){const s=this.text(v);if(!/^\d{4}-\d{2}-\d{2}$/.test(s))throw new Error("A valid date is required.");return s;}

    static ensureSchema(){
        PurchaseOrderGrnService.ensureSchema();
        const db=getDb();
        db.exec(`
            CREATE TABLE IF NOT EXISTS supplier_invoices (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                supplier_id INTEGER NOT NULL,
                goods_receipt_id INTEGER,
                purchase_order_id INTEGER,
                invoice_number TEXT NOT NULL,
                invoice_date TEXT NOT NULL,
                due_date TEXT,
                invoice_total REAL NOT NULL DEFAULT 0,
                reference_total REAL NOT NULL DEFAULT 0,
                price_variance REAL NOT NULL DEFAULT 0,
                overbill_amount REAL NOT NULL DEFAULT 0,
                unbilled_qty_after REAL NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'Draft'
                    CHECK(status IN ('Draft','Unmatched','Matched','Exception','Approved Exception','Cancelled')),
                payment_ready INTEGER NOT NULL DEFAULT 0 CHECK(payment_ready IN (0,1)),
                exception_summary TEXT,
                approval_note TEXT,
                reference TEXT,
                notes TEXT,
                created_by INTEGER,
                submitted_by INTEGER,
                submitted_at TEXT,
                approved_by INTEGER,
                approved_at TEXT,
                cancelled_by INTEGER,
                cancelled_at TEXT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(supplier_id) REFERENCES suppliers(id),
                FOREIGN KEY(goods_receipt_id) REFERENCES goods_receipts(id),
                FOREIGN KEY(purchase_order_id) REFERENCES purchase_orders(id),
                UNIQUE(supplier_id, invoice_number)
            );

            CREATE TABLE IF NOT EXISTS supplier_invoice_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                supplier_invoice_id INTEGER NOT NULL,
                goods_receipt_item_id INTEGER,
                purchase_order_item_id INTEGER,
                material_id INTEGER,
                description TEXT NOT NULL,
                invoiced_qty REAL NOT NULL DEFAULT 0,
                unit_price REAL NOT NULL DEFAULT 0,
                line_total REAL NOT NULL DEFAULT 0,
                po_unit_price REAL NOT NULL DEFAULT 0,
                price_variance REAL NOT NULL DEFAULT 0,
                notes TEXT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(supplier_invoice_id)
                    REFERENCES supplier_invoices(id)
                    ON DELETE CASCADE,
                FOREIGN KEY(goods_receipt_item_id)
                    REFERENCES goods_receipt_items(id),
                FOREIGN KEY(purchase_order_item_id)
                    REFERENCES purchase_order_items(id),
                FOREIGN KEY(material_id)
                    REFERENCES inventory_materials(id),
                CHECK(invoiced_qty >= 0),
                CHECK(unit_price >= 0),
                CHECK(line_total >= 0)
            );

            CREATE TABLE IF NOT EXISTS supplier_invoice_match_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                supplier_invoice_id INTEGER NOT NULL,
                event_type TEXT NOT NULL,
                note TEXT,
                actor_id INTEGER,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(supplier_invoice_id)
                    REFERENCES supplier_invoices(id)
                    ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_supplier_invoices_status
            ON supplier_invoices(status, invoice_date, id);

            CREATE INDEX IF NOT EXISTS idx_supplier_invoices_grn
            ON supplier_invoices(goods_receipt_id, status, id);

            CREATE INDEX IF NOT EXISTS idx_supplier_invoice_items_grn_line
            ON supplier_invoice_items(goods_receipt_item_id, supplier_invoice_id);
        `);
    }

    private static event(id:number,type:string,note:string|null,actor:number|null){
        getDb().prepare(`
            INSERT INTO supplier_invoice_match_events(
                supplier_invoice_id,event_type,note,actor_id
            ) VALUES(?,?,?,?)
        `).run(id,type,note,actor);
    }

    static lookups(){
        this.ensureSchema();
        const db=getDb();
        const suppliers=db.prepare(`
            SELECT id,supplier_code,name,company_name
            FROM suppliers
            WHERE COALESCE(is_active,1)=1
            ORDER BY COALESCE(company_name,name),id
        `).all();

        const grns=db.prepare(`
            SELECT
                gr.id,
                gr.grn_number,
                gr.receipt_date,
                gr.total_amount,
                gr.supplier_id,
                gr.supplier_invoice_number,
                gr.converted_purchase_id,
                po.id AS purchase_order_id,
                po.po_number,
                s.supplier_code,
                s.name AS supplier_name,
                s.company_name AS supplier_company,
                p.purchase_number AS converted_purchase_number
            FROM goods_receipts gr
            INNER JOIN purchase_orders po ON po.id=gr.purchase_order_id
            INNER JOIN suppliers s ON s.id=gr.supplier_id
            LEFT JOIN purchases p ON p.id=gr.converted_purchase_id
            WHERE gr.status='Posted'
            ORDER BY date(gr.receipt_date) DESC,gr.id DESC
            LIMIT 500
        `).all();

        return {suppliers,grns};
    }

    static grnContext(grnValue:unknown,excludeInvoiceValue:unknown=0){
        this.ensureSchema();
        const db=getDb();
        const grnId=this.integer(grnValue);
        const excludeId=this.integer(excludeInvoiceValue);
        const header=db.prepare(`
            SELECT
                gr.*,
                po.po_number,
                po.order_date,
                s.supplier_code,
                s.name AS supplier_name,
                s.company_name AS supplier_company,
                p.purchase_number AS converted_purchase_number
            FROM goods_receipts gr
            INNER JOIN purchase_orders po ON po.id=gr.purchase_order_id
            INNER JOIN suppliers s ON s.id=gr.supplier_id
            LEFT JOIN purchases p ON p.id=gr.converted_purchase_id
            WHERE gr.id=? AND gr.status='Posted'
            LIMIT 1
        `).get(grnId) as any;

        if(!header)throw new Error("Select a Posted GRN.");

        const rows=db.prepare(`
            SELECT
                gri.id AS goods_receipt_item_id,
                gri.purchase_order_item_id,
                gri.material_id,
                gri.description,
                gri.received_qty,
                gri.unit,
                gri.unit_cost AS grn_unit_price,
                gri.line_total AS grn_line_total,
                poi.unit_cost AS po_unit_price,
                poi.ordered_qty,
                m.material_code,
                m.material_name,
                COALESCE((
                    SELECT SUM(sii.invoiced_qty)
                    FROM supplier_invoice_items sii
                    INNER JOIN supplier_invoices si
                        ON si.id=sii.supplier_invoice_id
                    WHERE sii.goods_receipt_item_id=gri.id
                      AND si.id<>?
                      AND si.status IN ('Matched','Exception','Approved Exception')
                ),0) AS prior_invoiced_qty
            FROM goods_receipt_items gri
            INNER JOIN purchase_order_items poi
                ON poi.id=gri.purchase_order_item_id
            LEFT JOIN inventory_materials m
                ON m.id=gri.material_id
            WHERE gri.goods_receipt_id=?
            ORDER BY gri.id
        `).all(excludeId,grnId) as any[];

        const items=rows.map((r:any)=>{
            const received=this.qty(r.received_qty);
            const prior=this.qty(r.prior_invoiced_qty);
            const available=this.qty(Math.max(0,received-prior));
            const poPrice=this.cost(r.po_unit_price);
            return {
                ...r,
                received_qty:received,
                prior_invoiced_qty:prior,
                available_qty:available,
                po_unit_price:poPrice,
                grn_unit_price:this.cost(r.grn_unit_price),
                reference_value:this.money(available*poPrice)
            };
        });

        return {
            header,
            items,
            available_qty:this.qty(items.reduce((s:number,r:any)=>s+r.available_qty,0)),
            available_value:this.money(items.reduce((s:number,r:any)=>s+r.reference_value,0))
        };
    }

    static listInvoices(input:any={}){
        this.ensureSchema();
        const q=this.text(input?.search).toLowerCase();
        const st=this.text(input?.status);
        return (getDb().prepare(`
            SELECT
                si.*,
                s.supplier_code,
                s.name AS supplier_name,
                s.company_name AS supplier_company,
                gr.grn_number,
                po.po_number,
                p.purchase_number AS converted_purchase_number
            FROM supplier_invoices si
            INNER JOIN suppliers s ON s.id=si.supplier_id
            LEFT JOIN goods_receipts gr ON gr.id=si.goods_receipt_id
            LEFT JOIN purchase_orders po ON po.id=si.purchase_order_id
            LEFT JOIN purchases p ON p.id=gr.converted_purchase_id
            WHERE (
                ?=''
                OR lower(si.invoice_number) LIKE ?
                OR lower(COALESCE(gr.grn_number,'')) LIKE ?
                OR lower(COALESCE(po.po_number,'')) LIKE ?
                OR lower(COALESCE(s.name,'')) LIKE ?
                OR lower(COALESCE(s.company_name,'')) LIKE ?
            )
            AND (?='' OR ?='All' OR si.status=?)
            ORDER BY date(si.invoice_date) DESC,si.id DESC
            LIMIT 500
        `).all(
            q,`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`,
            st,st,st
        ) as any[]).map((r:any)=>({
            ...r,
            invoice_total:this.money(r.invoice_total),
            reference_total:this.money(r.reference_total),
            price_variance:this.money(r.price_variance),
            overbill_amount:this.money(r.overbill_amount),
            unbilled_qty_after:this.qty(r.unbilled_qty_after),
            payment_ready:Boolean(r.payment_ready)
        }));
    }

    static getInvoice(idValue:unknown){
        this.ensureSchema();
        const id=this.integer(idValue);
        const db=getDb();
        const invoice=db.prepare(`
            SELECT
                si.*,
                s.supplier_code,
                s.name AS supplier_name,
                s.company_name AS supplier_company,
                gr.grn_number,
                po.po_number
            FROM supplier_invoices si
            INNER JOIN suppliers s ON s.id=si.supplier_id
            LEFT JOIN goods_receipts gr ON gr.id=si.goods_receipt_id
            LEFT JOIN purchase_orders po ON po.id=si.purchase_order_id
            WHERE si.id=?
            LIMIT 1
        `).get(id) as any;
        if(!invoice)throw new Error("Supplier Invoice was not found.");
        const items=db.prepare(`
            SELECT sii.*,m.material_code,m.material_name
            FROM supplier_invoice_items sii
            LEFT JOIN inventory_materials m ON m.id=sii.material_id
            WHERE sii.supplier_invoice_id=?
            ORDER BY sii.id
        `).all(id);
        const events=db.prepare(`
            SELECT *
            FROM supplier_invoice_match_events
            WHERE supplier_invoice_id=?
            ORDER BY id
        `).all(id);
        return {invoice,items,events};
    }

    static saveInvoice(input:any,actor:number|null=null){
        this.ensureSchema();
        const db=getDb();
        const id=this.integer(input?.id);
        let supplierId=this.integer(input?.supplier_id);
        const grnId=this.integer(input?.goods_receipt_id);
        const invoiceNumber=this.text(input?.invoice_number);
        const invoiceDate=this.date(input?.invoice_date||this.today());
        const dueDate=this.text(input?.due_date)?this.date(input.due_date):null;
        let invoiceTotal=this.money(input?.invoice_total);

        if(!invoiceNumber)throw new Error("Supplier invoice number is required.");

        let context:any=null;
        if(grnId>0){
            context=this.grnContext(grnId,id);
            if(supplierId<=0)supplierId=Number(context.header.supplier_id);
            if(supplierId!==Number(context.header.supplier_id)){
                throw new Error("Supplier Invoice supplier must match the GRN supplier.");
            }
        }

        if(!db.prepare("SELECT id FROM suppliers WHERE id=? AND COALESCE(is_active,1)=1").get(supplierId)){
            throw new Error("Select an active supplier.");
        }

        const duplicate=db.prepare(`
            SELECT id
            FROM supplier_invoices
            WHERE supplier_id=?
              AND invoice_number=?
              AND id<>?
            LIMIT 1
        `).get(supplierId,invoiceNumber,id) as any;
        if(duplicate?.id)throw new Error("This supplier invoice number already exists for the selected supplier.");

        const existing=id>0?db.prepare("SELECT * FROM supplier_invoices WHERE id=?").get(id) as any:null;
        if(id>0&&!existing)throw new Error("Supplier Invoice was not found.");
        if(existing&&!["Draft","Unmatched"].includes(String(existing.status))){
            throw new Error("Only Draft or Unmatched supplier invoices can be edited.");
        }

        const sourceItems=Array.isArray(input?.items)?input.items:[];
        const items:any[]=[];

        if(context){
            const map=new Map<number,any>((context.items??[]).map((r:any)=>[Number(r.goods_receipt_item_id),r]));
            const positive=sourceItems.filter((r:any)=>this.qty(r?.invoiced_qty)>0);
            if(!positive.length)throw new Error("Enter invoiced quantity for at least one GRN item.");
            const seen=new Set<number>();
            for(const src of positive){
                const gri=this.integer(src?.goods_receipt_item_id);
                if(gri<=0||seen.has(gri))throw new Error("Each GRN item can appear only once on the supplier invoice.");
                seen.add(gri);
                const ref:any=map.get(gri);
                if(!ref)throw new Error("Supplier Invoice line does not belong to the selected GRN.");
                const q=this.qty(src?.invoiced_qty);
                const price=this.cost(src?.unit_price);
                if(q<=0||price<=0)throw new Error("Invoice quantity and unit price must be greater than zero.");
                const lineTotal=this.money(q*price);
                items.push({
                    goods_receipt_item_id:gri,
                    purchase_order_item_id:Number(ref.purchase_order_item_id),
                    material_id:Number(ref.material_id),
                    description:this.text(src?.description)||this.text(ref.description)||this.text(ref.material_name),
                    invoiced_qty:q,
                    unit_price:price,
                    line_total:lineTotal,
                    po_unit_price:this.cost(ref.po_unit_price),
                    price_variance:this.money(lineTotal-this.money(q*this.cost(ref.po_unit_price))),
                    notes:this.text(src?.notes)||null
                });
            }
            const lineSum=this.money(items.reduce((s:number,r:any)=>s+r.line_total,0));
            if(invoiceTotal<=0)invoiceTotal=lineSum;
            if(Math.abs(invoiceTotal-lineSum)>0.01){
                throw new Error(`Supplier invoice total BDT ${invoiceTotal.toFixed(2)} does not match invoice lines BDT ${lineSum.toFixed(2)}.`);
            }
        }else{
            if(invoiceTotal<=0)throw new Error("Unmatched Supplier Invoice total must be greater than zero.");
        }

        const save=db.transaction(()=>{
            let invoiceId=id;
            if(invoiceId>0){
                db.prepare(`
                    UPDATE supplier_invoices
                    SET
                        supplier_id=?,
                        goods_receipt_id=?,
                        purchase_order_id=?,
                        invoice_number=?,
                        invoice_date=?,
                        due_date=?,
                        invoice_total=?,
                        reference_total=0,
                        price_variance=0,
                        overbill_amount=0,
                        unbilled_qty_after=0,
                        status='Draft',
                        payment_ready=0,
                        exception_summary=NULL,
                        approval_note=NULL,
                        reference=?,
                        notes=?,
                        updated_at=CURRENT_TIMESTAMP
                    WHERE id=?
                `).run(
                    supplierId,
                    grnId>0?grnId:null,
                    context?Number(context.header.purchase_order_id):null,
                    invoiceNumber,
                    invoiceDate,
                    dueDate,
                    invoiceTotal,
                    this.text(input?.reference)||null,
                    this.text(input?.notes)||null,
                    invoiceId
                );
                db.prepare("DELETE FROM supplier_invoice_items WHERE supplier_invoice_id=?").run(invoiceId);
            }else{
                invoiceId=Number(db.prepare(`
                    INSERT INTO supplier_invoices(
                        supplier_id,goods_receipt_id,purchase_order_id,
                        invoice_number,invoice_date,due_date,invoice_total,
                        status,payment_ready,reference,notes,created_by
                    )
                    VALUES(?,?,?,?,?,?,?,'Draft',0,?,?,?)
                `).run(
                    supplierId,
                    grnId>0?grnId:null,
                    context?Number(context.header.purchase_order_id):null,
                    invoiceNumber,
                    invoiceDate,
                    dueDate,
                    invoiceTotal,
                    this.text(input?.reference)||null,
                    this.text(input?.notes)||null,
                    actor
                ).lastInsertRowid);
                this.event(invoiceId,"Created",null,actor);
            }

            if(items.length){
                const ins=db.prepare(`
                    INSERT INTO supplier_invoice_items(
                        supplier_invoice_id,goods_receipt_item_id,purchase_order_item_id,
                        material_id,description,invoiced_qty,unit_price,line_total,
                        po_unit_price,price_variance,notes
                    )
                    VALUES(?,?,?,?,?,?,?,?,?,?,?)
                `);
                items.forEach((r:any)=>ins.run(
                    invoiceId,r.goods_receipt_item_id,r.purchase_order_item_id,
                    r.material_id,r.description,r.invoiced_qty,r.unit_price,r.line_total,
                    r.po_unit_price,r.price_variance,r.notes
                ));
            }
            return invoiceId;
        });

        return this.getInvoice(Number(save()));
    }

    static submitAndMatch(idValue:unknown,actor:number|null=null){
        this.ensureSchema();
        const id=this.integer(idValue);
        const db=getDb();
        const invoice=db.prepare("SELECT * FROM supplier_invoices WHERE id=?").get(id) as any;
        if(!invoice)throw new Error("Supplier Invoice was not found.");
        if(!["Draft","Unmatched"].includes(String(invoice.status))){
            throw new Error("Only Draft or Unmatched Supplier Invoices can be submitted.");
        }

        if(!invoice.goods_receipt_id){
            db.prepare(`
                UPDATE supplier_invoices
                SET status='Unmatched',payment_ready=0,submitted_by=?,submitted_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP
                WHERE id=?
            `).run(actor,id);
            this.event(id,"Unmatched","No Posted GRN is linked.",actor);
            return this.getInvoice(id);
        }

        const context=this.grnContext(Number(invoice.goods_receipt_id),id);
        if(Number(context.header.supplier_id)!==Number(invoice.supplier_id)){
            throw new Error("Supplier mismatch between invoice and GRN.");
        }

        const items=db.prepare(`
            SELECT *
            FROM supplier_invoice_items
            WHERE supplier_invoice_id=?
            ORDER BY id
        `).all(id) as any[];
        if(!items.length)throw new Error("Supplier Invoice has no matchable lines.");

        const refMap=new Map<number,any>((context.items??[]).map((r:any)=>[Number(r.goods_receipt_item_id),r]));
        let referenceTotal=0;
        let priceVariance=0;
        let unbilledQtyAfter=0;
        const exceptions:string[]=[];

        for(const item of items){
            const ref:any=refMap.get(Number(item.goods_receipt_item_id));
            if(!ref)throw new Error("Invoice item is not part of the linked GRN.");
            const q=this.qty(item.invoiced_qty);
            const available=this.qty(ref.available_qty);
            if(q>available+0.0001){
                throw new Error(
                    `Over-billing blocked for ${ref.description||ref.material_name}: invoice qty ${q} exceeds uninvoiced received qty ${available}.`
                );
            }
            const poPrice=this.cost(ref.po_unit_price);
            const invoicePrice=this.cost(item.unit_price);
            const referenceLine=this.money(q*poPrice);
            const invoiceLine=this.money(q*invoicePrice);
            referenceTotal=this.money(referenceTotal+referenceLine);
            priceVariance=this.money(priceVariance+(invoiceLine-referenceLine));
            unbilledQtyAfter=this.qty(unbilledQtyAfter+Math.max(0,available-q));

            if(Math.abs(invoicePrice-poPrice)>0.000001){
                const direction=invoicePrice>poPrice?"OVER-PRICE":"UNDER-PRICE";
                exceptions.push(
                    `${direction}: ${ref.description||ref.material_name} PO ${poPrice.toFixed(2)} vs Invoice ${invoicePrice.toFixed(2)}`
                );
            }

            if(Math.abs(this.cost(ref.grn_unit_price)-poPrice)>0.000001){
                exceptions.push(
                    `GRN/PO PRICE MISMATCH: ${ref.description||ref.material_name}`
                );
            }
        }

        const invoiceTotal=this.money(invoice.invoice_total);
        const lineTotal=this.money(items.reduce((s:number,r:any)=>s+this.money(r.line_total),0));
        if(Math.abs(invoiceTotal-lineTotal)>0.01){
            throw new Error("Supplier Invoice total no longer matches its stored lines.");
        }

        const overbill=this.money(Math.max(0,invoiceTotal-referenceTotal));
        if(overbill>0.01){
            exceptions.push(`OVER-BILL VALUE: BDT ${overbill.toFixed(2)} above PO/GRN reference value for invoiced quantities.`);
        }

        const status:MatchStatus=exceptions.length?"Exception":"Matched";
        const paymentReady=status==="Matched"?1:0;
        const summary=exceptions.length?exceptions.join(" | "):"PO, GRN and Supplier Invoice quantities/prices matched.";

        db.prepare(`
            UPDATE supplier_invoices
            SET
                reference_total=?,
                price_variance=?,
                overbill_amount=?,
                unbilled_qty_after=?,
                status=?,
                payment_ready=?,
                exception_summary=?,
                submitted_by=?,
                submitted_at=CURRENT_TIMESTAMP,
                updated_at=CURRENT_TIMESTAMP
            WHERE id=?
        `).run(
            referenceTotal,
            priceVariance,
            overbill,
            unbilledQtyAfter,
            status,
            paymentReady,
            summary,
            actor,
            id
        );

        this.event(id,status,summary,actor);
        return this.getInvoice(id);
    }

    static approveException(idValue:unknown,noteValue:unknown,actor:number|null=null){
        this.ensureSchema();
        const id=this.integer(idValue);
        const note=this.text(noteValue);
        if(!note)throw new Error("Approval note is required for a three-way match exception.");
        const db=getDb();
        const row=db.prepare("SELECT status FROM supplier_invoices WHERE id=?").get(id) as any;
        if(!row)throw new Error("Supplier Invoice was not found.");
        if(String(row.status)!=="Exception")throw new Error("Only an Exception invoice can be approved.");
        db.prepare(`
            UPDATE supplier_invoices
            SET
                status='Approved Exception',
                payment_ready=1,
                approval_note=?,
                approved_by=?,
                approved_at=CURRENT_TIMESTAMP,
                updated_at=CURRENT_TIMESTAMP
            WHERE id=?
        `).run(note,actor,id);
        this.event(id,"Approved Exception",note,actor);
        return this.getInvoice(id);
    }

    static cancelInvoice(idValue:unknown,actor:number|null=null){
        this.ensureSchema();
        const id=this.integer(idValue);
        const db=getDb();
        const row=db.prepare("SELECT status FROM supplier_invoices WHERE id=?").get(id) as any;
        if(!row)throw new Error("Supplier Invoice was not found.");
        if(String(row.status)==="Cancelled")return {success:true,already_cancelled:true};
        db.prepare(`
            UPDATE supplier_invoices
            SET
                status='Cancelled',
                payment_ready=0,
                cancelled_by=?,
                cancelled_at=CURRENT_TIMESTAMP,
                updated_at=CURRENT_TIMESTAMP
            WHERE id=?
        `).run(actor,id);
        this.event(id,"Cancelled",null,actor);
        return {success:true};
    }

    static dashboard(){
        this.ensureSchema();
        const row=getDb().prepare(`
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN status='Unmatched' THEN 1 ELSE 0 END) AS unmatched,
                SUM(CASE WHEN status='Matched' THEN 1 ELSE 0 END) AS matched,
                SUM(CASE WHEN status='Exception' THEN 1 ELSE 0 END) AS exceptions,
                SUM(CASE WHEN status='Approved Exception' THEN 1 ELSE 0 END) AS approved_exceptions,
                SUM(CASE WHEN payment_ready=1 AND status<>'Cancelled' THEN 1 ELSE 0 END) AS payment_ready
            FROM supplier_invoices
        `).get() as any;
        return {
            total:Number(row?.total??0),
            unmatched:Number(row?.unmatched??0),
            matched:Number(row?.matched??0),
            exceptions:Number(row?.exceptions??0),
            approved_exceptions:Number(row?.approved_exceptions??0),
            payment_ready:Number(row?.payment_ready??0)
        };
    }
}

export default ThreeWayMatchingService;