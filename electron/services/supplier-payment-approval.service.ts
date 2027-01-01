import {getDb} from "../db/database";
import SupplierPaymentRunService from "./supplier-payment-run.service";
/* SPECTRA SUPPLIER PAYMENT APPROVAL MATRIX & MAKER-CHECKER V1 */
type Actor={id:number;username:string;role_id:number;is_active:number;approval_status?:string};
export class SupplierPaymentApprovalService{
 private static money(v:unknown){const n=Number(v??0);return Number.isFinite(n)?Number(n.toFixed(2)):0;}
 private static text(v:unknown){return String(v??"").trim();}
 private static int(v:unknown){const n=Number(v);return Number.isInteger(n)?n:0;}
 private static cols(table:string){return new Set((getDb().prepare(`PRAGMA table_info("${table}")`).all() as any[]).map(x=>String(x.name)));}
 private static has(table:string,col:string){return this.cols(table).has(col);}
 private static ensureCol(table:string,col:string,def:string){if(!this.has(table,col))getDb().exec(`ALTER TABLE "${table}" ADD COLUMN "${col}" ${def}`);}
 static ensureSchema(){
  SupplierPaymentRunService.ensureSchema();
  const db=getDb();
  this.ensureCol("supplier_payment_runs","approval_control_required","INTEGER NOT NULL DEFAULT 0");
  this.ensureCol("supplier_payment_runs","approval_case_id","INTEGER");
  this.ensureCol("supplier_payment_runs","approval_case_status","TEXT");
  this.ensureCol("supplier_payment_runs","maker_user_id","INTEGER");
  this.ensureCol("supplier_payment_runs","approval_submitted_at","TEXT");
  db.exec(`
   CREATE TABLE IF NOT EXISTS supplier_payment_approval_matrix(
    id INTEGER PRIMARY KEY AUTOINCREMENT,stage_no INTEGER NOT NULL UNIQUE,label TEXT NOT NULL,threshold_amount REAL NOT NULL DEFAULT 0,
    approver_role_id INTEGER,approver_user_id INTEGER,is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN(0,1)),
    is_system_default INTEGER NOT NULL DEFAULT 0 CHECK(is_system_default IN(0,1)),created_by INTEGER,updated_by INTEGER,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(approver_role_id) REFERENCES roles(id),FOREIGN KEY(approver_user_id) REFERENCES users(id),
    FOREIGN KEY(created_by) REFERENCES users(id),FOREIGN KEY(updated_by) REFERENCES users(id),
    CHECK(stage_no>0),CHECK(threshold_amount>=0),CHECK(approver_role_id IS NOT NULL OR approver_user_id IS NOT NULL));
   CREATE TABLE IF NOT EXISTS supplier_payment_approval_cases(
    id INTEGER PRIMARY KEY AUTOINCREMENT,payment_run_id INTEGER NOT NULL,amount_snapshot REAL NOT NULL,maker_user_id INTEGER NOT NULL,submitted_by INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN('Pending','Finalizing','Approved','Rejected','Withdrawn','Cancelled')),
    current_stage_no INTEGER,submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,finalized_at TEXT,rejection_reason TEXT,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(payment_run_id) REFERENCES supplier_payment_runs(id),FOREIGN KEY(maker_user_id) REFERENCES users(id),FOREIGN KEY(submitted_by) REFERENCES users(id),CHECK(amount_snapshot>=0));
   CREATE TABLE IF NOT EXISTS supplier_payment_approval_stages(
    id INTEGER PRIMARY KEY AUTOINCREMENT,approval_case_id INTEGER NOT NULL,stage_no INTEGER NOT NULL,matrix_rule_id INTEGER,label TEXT NOT NULL,threshold_amount REAL NOT NULL,
    approver_role_id INTEGER,approver_user_id INTEGER,status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN('Pending','Approved','Rejected','Cancelled')),
    approver_id INTEGER,decision_note TEXT,decided_at TEXT,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(approval_case_id) REFERENCES supplier_payment_approval_cases(id) ON DELETE CASCADE,FOREIGN KEY(matrix_rule_id) REFERENCES supplier_payment_approval_matrix(id),
    FOREIGN KEY(approver_role_id) REFERENCES roles(id),FOREIGN KEY(approver_user_id) REFERENCES users(id),FOREIGN KEY(approver_id) REFERENCES users(id),
    UNIQUE(approval_case_id,stage_no));
   CREATE TABLE IF NOT EXISTS supplier_payment_approval_events(
    id INTEGER PRIMARY KEY AUTOINCREMENT,approval_case_id INTEGER,payment_run_id INTEGER NOT NULL,stage_no INTEGER,event_type TEXT NOT NULL,
    actor_id INTEGER,amount REAL NOT NULL DEFAULT 0,note TEXT,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(approval_case_id) REFERENCES supplier_payment_approval_cases(id),FOREIGN KEY(payment_run_id) REFERENCES supplier_payment_runs(id),
    FOREIGN KEY(actor_id) REFERENCES users(id),CHECK(amount>=0));
   CREATE UNIQUE INDEX IF NOT EXISTS idx_supplier_payment_approval_active_case ON supplier_payment_approval_cases(payment_run_id) WHERE status IN('Pending','Finalizing');
   CREATE INDEX IF NOT EXISTS idx_supplier_payment_approval_case_status ON supplier_payment_approval_cases(status,current_stage_no,id);
   CREATE INDEX IF NOT EXISTS idx_supplier_payment_approval_stage_case ON supplier_payment_approval_stages(approval_case_id,stage_no,status);
   CREATE INDEX IF NOT EXISTS idx_supplier_payment_approval_event_run ON supplier_payment_approval_events(payment_run_id,id);
   CREATE TRIGGER IF NOT EXISTS supplier_payment_runs_maker_checker_new AFTER INSERT ON supplier_payment_runs BEGIN
    UPDATE supplier_payment_runs SET approval_control_required=1,approval_case_status='Not Submitted',maker_user_id=NEW.created_by WHERE id=NEW.id;
   END;
   CREATE TRIGGER IF NOT EXISTS supplier_payment_runs_maker_checker_cancel AFTER UPDATE OF status ON supplier_payment_runs WHEN NEW.status='Cancelled' BEGIN
    UPDATE supplier_payment_approval_cases SET status='Cancelled',finalized_at=COALESCE(finalized_at,CURRENT_TIMESTAMP),updated_at=CURRENT_TIMESTAMP
     WHERE payment_run_id=NEW.id AND status IN('Pending','Finalizing','Approved');
    UPDATE supplier_payment_approval_stages SET status='Cancelled' WHERE approval_case_id IN
     (SELECT id FROM supplier_payment_approval_cases WHERE payment_run_id=NEW.id AND status='Cancelled') AND status='Pending';
    UPDATE supplier_payment_runs SET approval_case_status='Cancelled' WHERE id=NEW.id;
   END;
  `);
  const count=Number((db.prepare("SELECT COUNT(*) total FROM supplier_payment_approval_matrix").get() as any)?.total??0);
  if(count===0){
   if(!db.prepare("SELECT id FROM roles WHERE id=1 LIMIT 1").get())throw new Error("Super Admin role_id=1 is required for safe default approval matrix.");
   db.prepare("INSERT INTO supplier_payment_approval_matrix(stage_no,label,threshold_amount,approver_role_id,is_active,is_system_default) VALUES(1,'Super Admin Checker (Safe Default)',0,1,1,1)").run();
  }
 }
 private static actor(idv:unknown):Actor{
  const id=this.int(idv);if(id<=0)throw new Error("Authenticated user is required.");
  const hasApproval=this.has("users","approval_status");
  const u=getDb().prepare(`SELECT id,username,role_id,is_active${hasApproval?",approval_status":""} FROM users WHERE id=? LIMIT 1`).get(id) as any;
  if(!u||Number(u.is_active)!==1)throw new Error("Current user is not active.");
  if(hasApproval&&this.text(u.approval_status)&&this.text(u.approval_status)!=="Approved")throw new Error("Current user account is not approved.");
  return {id:Number(u.id),username:this.text(u.username),role_id:Number(u.role_id??0),is_active:Number(u.is_active),approval_status:u.approval_status};
 }
 private static superAdmin(id:unknown){const a=this.actor(id);if(a.role_id!==1)throw new Error("Super Admin access is required to configure the Supplier Payment Approval Matrix.");return a;}
 private static uname(){const c=this.cols("users");return c.has("full_name")?"COALESCE(NULLIF(u.full_name,''),u.username)":c.has("name")?"COALESCE(NULLIF(u.name,''),u.username)":"u.username";}
 private static rname(){const c=this.cols("roles");return c.has("name")?"r.name":c.has("role_name")?"r.role_name":"CAST(r.id AS TEXT)";}
 private static event(caseId:number|null,runId:number,stage:number|null,type:string,actor:number|null,amount:number,note:string|null){
  getDb().prepare("INSERT INTO supplier_payment_approval_events(approval_case_id,payment_run_id,stage_no,event_type,actor_id,amount,note) VALUES(?,?,?,?,?,?,?)")
   .run(caseId,runId,stage,type,actor,this.money(amount),note);
 }
 static lookups(actorId:unknown){
  this.ensureSchema();const a=this.actor(actorId),db=getDb(),rn=this.rname(),un=this.uname();
  const af=this.has("users","approval_status")?"AND (u.approval_status IS NULL OR u.approval_status='' OR u.approval_status='Approved')":"";
  return {current_user:a,is_super_admin:a.role_id===1,
   roles:db.prepare(`SELECT r.id,${rn} name FROM roles r ORDER BY r.id`).all(),
   users:db.prepare(`SELECT u.id,u.username,u.role_id,${un} display_name FROM users u WHERE u.is_active=1 ${af} ORDER BY display_name,u.id`).all()};
 }
 static matrix(actorId:unknown){
  this.ensureSchema();this.actor(actorId);const rn=this.rname(),un=this.uname();
  return getDb().prepare(`SELECT m.*,${rn} approver_role_name,${un} approver_user_name FROM supplier_payment_approval_matrix m
   LEFT JOIN roles r ON r.id=m.approver_role_id LEFT JOIN users u ON u.id=m.approver_user_id ORDER BY m.stage_no,m.id`).all();
 }
 private static validateMatrix(){
  const rows=getDb().prepare("SELECT stage_no,threshold_amount FROM supplier_payment_approval_matrix WHERE is_active=1 ORDER BY stage_no").all() as any[];
  let ps=0,pt=-1;for(const x of rows){const s=Number(x.stage_no),t=this.money(x.threshold_amount);if(s<=ps)throw new Error("Approval stages must be strictly increasing.");if(t<pt)throw new Error("Approval thresholds must be non-decreasing by stage.");ps=s;pt=t;}
 }
 static saveMatrixRule(input:any,actorId:unknown){
  this.ensureSchema();const a=this.superAdmin(actorId),db=getDb(),id=this.int(input?.id),stage=this.int(input?.stage_no),label=this.text(input?.label),
   threshold=this.money(input?.threshold_amount),role=this.int(input?.approver_role_id),user=this.int(input?.approver_user_id),active=Number(input?.is_active??1)===1?1:0;
  if(stage<=0)throw new Error("Stage number must be greater than zero.");if(!label)throw new Error("Stage label is required.");if(threshold<0)throw new Error("Threshold cannot be negative.");
  if(role<=0&&user<=0)throw new Error("Assign an approver role or specific user.");
  if(role>0&&!db.prepare("SELECT id FROM roles WHERE id=?").get(role))throw new Error("Selected approver role does not exist.");
  if(user>0){const u=db.prepare("SELECT id,is_active,role_id FROM users WHERE id=?").get(user) as any;if(!u||Number(u.is_active)!==1)throw new Error("Selected approver user is not active.");if(role>0&&Number(u.role_id)!==role)throw new Error("Specific approver user must belong to the selected approver role.");}
  db.transaction(()=>{if(id>0){db.prepare(`UPDATE supplier_payment_approval_matrix SET stage_no=?,label=?,threshold_amount=?,approver_role_id=?,approver_user_id=?,is_active=?,is_system_default=0,updated_by=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
   .run(stage,label,threshold,role>0?role:null,user>0?user:null,active,a.id,id);}else{db.prepare(`INSERT INTO supplier_payment_approval_matrix(stage_no,label,threshold_amount,approver_role_id,approver_user_id,is_active,is_system_default,created_by,updated_by) VALUES(?,?,?,?,?,?,0,?,?)`)
   .run(stage,label,threshold,role>0?role:null,user>0?user:null,active,a.id,a.id);}this.validateMatrix();})();
  return {success:true,matrix:this.matrix(a.id)};
 }
 static deleteMatrixRule(idv:unknown,actorId:unknown){
  this.ensureSchema();const a=this.superAdmin(actorId),db=getDb(),id=this.int(idv),row=db.prepare("SELECT * FROM supplier_payment_approval_matrix WHERE id=?").get(id) as any;
  if(!row)throw new Error("Approval Matrix rule not found.");const active=Number((db.prepare("SELECT COUNT(*) n FROM supplier_payment_approval_matrix WHERE is_active=1").get() as any)?.n??0);
  if(Number(row.is_active)===1&&active<=1)throw new Error("At least one active approval stage must remain.");
  const used=Number((db.prepare("SELECT COUNT(*) n FROM supplier_payment_approval_stages WHERE matrix_rule_id=?").get(id) as any)?.n??0);
  if(used>0)throw new Error("This matrix rule is already referenced by an approval case. Disable it instead of deleting it.");
  db.prepare("DELETE FROM supplier_payment_approval_matrix WHERE id=?").run(id);return {success:true,matrix:this.matrix(a.id)};
 }
 private static eligible(rule:any,maker:number,excluded:number[]=[]){
  const db=getDb(),af=this.has("users","approval_status")?"AND (approval_status IS NULL OR approval_status='' OR approval_status='Approved')":"";
  const rows=(Number(rule.approver_user_id??0)>0?
   db.prepare(`SELECT id,username,role_id FROM users WHERE id=? AND is_active=1 ${af}`).all(Number(rule.approver_user_id)):
   db.prepare(`SELECT id,username,role_id FROM users WHERE role_id=? AND is_active=1 ${af}`).all(Number(rule.approver_role_id))) as any[];
  const block=new Set([maker,...excluded]);return rows.filter(x=>!block.has(Number(x.id)));
 }
 private static activeCase(runId:number){return getDb().prepare("SELECT * FROM supplier_payment_approval_cases WHERE payment_run_id=? AND status IN('Pending','Finalizing') ORDER BY id DESC LIMIT 1").get(runId) as any;}
 static submit(runIdv:unknown,actorId:unknown){
  this.ensureSchema();const a=this.actor(actorId),runId=this.int(runIdv),db=getDb(),run=db.prepare("SELECT * FROM supplier_payment_runs WHERE id=?").get(runId) as any;
  if(!run)throw new Error("Supplier Payment Run not found.");if(String(run.status)!=="Draft")throw new Error("Only a Draft Payment Run can be submitted.");
  const pending=this.activeCase(runId);if(pending)return {success:true,already_pending:true,case:this.caseDetails(pending.id,a.id)};
  const maker=this.int(run.created_by)||a.id;if(a.id!==maker&&a.role_id!==1)throw new Error("Only the Payment Run maker or a Super Admin can submit this run.");
  const amount=this.money(run.total_proposed);if(amount<=0)throw new Error("Payment Run total must be greater than zero.");
  const rules=db.prepare("SELECT * FROM supplier_payment_approval_matrix WHERE is_active=1 AND threshold_amount<=? ORDER BY stage_no").all(amount) as any[];
  if(!rules.length)throw new Error("No active approval stage applies to this amount.");this.validateMatrix();
  const reserved:number[]=[];for(const r of rules){const e=this.eligible(r,maker,reserved);if(!e.length)throw new Error(`Stage ${r.stage_no} (${r.label}) has no eligible checker other than maker/earlier checker.`);if(Number(r.approver_user_id??0)>0)reserved.push(Number(r.approver_user_id));}
  const caseId=Number(db.transaction(()=>{const cid=Number(db.prepare("INSERT INTO supplier_payment_approval_cases(payment_run_id,amount_snapshot,maker_user_id,submitted_by,status,current_stage_no) VALUES(?,?,?,?,'Pending',?)")
   .run(runId,amount,maker,a.id,Number(rules[0].stage_no)).lastInsertRowid),ins=db.prepare("INSERT INTO supplier_payment_approval_stages(approval_case_id,stage_no,matrix_rule_id,label,threshold_amount,approver_role_id,approver_user_id,status) VALUES(?,?,?,?,?,?,?,'Pending')");
   for(const r of rules)ins.run(cid,Number(r.stage_no),Number(r.id),this.text(r.label),this.money(r.threshold_amount),Number(r.approver_role_id??0)>0?Number(r.approver_role_id):null,Number(r.approver_user_id??0)>0?Number(r.approver_user_id):null);
   db.prepare("UPDATE supplier_payment_runs SET approval_control_required=1,approval_case_id=?,approval_case_status='Pending',maker_user_id=?,approval_submitted_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(cid,maker,runId);
   this.event(cid,runId,Number(rules[0].stage_no),"Submitted",a.id,amount,`${rules.length} stage(s) required.`);return cid;})());
  return {success:true,case:this.caseDetails(caseId,a.id)};
 }
 private static eligibleStage(s:any,a:Actor){return Number(s.approver_user_id??0)>0?Number(s.approver_user_id)===a.id:Number(s.approver_role_id??0)===a.role_id;}
 private static caseRow(id:number){return getDb().prepare(`SELECT c.*,r.run_number,r.status run_status,r.total_proposed,r.total_approved,r.total_executed,r.payment_date,r.created_by
  FROM supplier_payment_approval_cases c JOIN supplier_payment_runs r ON r.id=c.payment_run_id WHERE c.id=?`).get(id) as any;}
 static caseDetails(caseIdv:unknown,actorId:unknown){
  this.ensureSchema();const a=this.actor(actorId),id=this.int(caseIdv),row=this.caseRow(id);if(!row)throw new Error("Payment Approval case not found.");
  const rn=this.rname(),un=this.uname(),stages=getDb().prepare(`SELECT s.*,${rn} approver_role_name,${un} approver_user_name,ua.username decided_by_username
   FROM supplier_payment_approval_stages s LEFT JOIN roles r ON r.id=s.approver_role_id LEFT JOIN users u ON u.id=s.approver_user_id
   LEFT JOIN users ua ON ua.id=s.approver_id WHERE s.approval_case_id=? ORDER BY s.stage_no`).all(id) as any[];
  const current=stages.find((s:any)=>Number(s.stage_no)===Number(row.current_stage_no)&&String(s.status)==="Pending");
  const used=stages.some((s:any)=>String(s.status)==="Approved"&&Number(s.approver_id)===a.id);
  const canReview=Boolean(current)&&a.id!==Number(row.maker_user_id)&&!used&&this.eligibleStage(current,a);
  return {case:row,stages,can_review:canReview,can_withdraw:String(row.status)==="Pending"&&(a.id===Number(row.maker_user_id)||a.id===Number(row.submitted_by)||a.role_id===1)};
 }
 static approve(caseIdv:unknown,input:any,actorId:unknown){
  this.ensureSchema();const a=this.actor(actorId),id=this.int(caseIdv),db=getDb(),row=this.caseRow(id);
  if(!row||String(row.status)!=="Pending")throw new Error("Only a Pending payment approval case can be approved.");
  if(a.id===Number(row.maker_user_id))throw new Error("Maker-Checker control: the Payment Run creator cannot approve their own run.");
  if(Math.abs(this.money(row.total_proposed)-this.money(row.amount_snapshot))>.005)throw new Error("Payment Run amount changed after submission. Withdraw and re-submit.");
  const stage=db.prepare("SELECT * FROM supplier_payment_approval_stages WHERE approval_case_id=? AND stage_no=? AND status='Pending' LIMIT 1").get(id,Number(row.current_stage_no)) as any;
  if(!stage)throw new Error("Current approval stage is not available.");if(!this.eligibleStage(stage,a))throw new Error("Current user is not an eligible checker for this stage.");
  const prior=(db.prepare("SELECT approver_id FROM supplier_payment_approval_stages WHERE approval_case_id=? AND status='Approved' AND approver_id IS NOT NULL").all(id) as any[]).map(x=>Number(x.approver_id));
  if(prior.includes(a.id))throw new Error("Distinct-checker control: the same user cannot approve more than one stage.");
  const future=db.prepare("SELECT COUNT(*) n FROM supplier_payment_approval_stages WHERE approval_case_id=? AND stage_no>? AND status='Pending'").get(id,Number(stage.stage_no)) as any;
  if(Number(future?.n??0)>0){
   const savedStatus=stage.status;stage.status="Approved";
   const futureRows=db.prepare("SELECT * FROM supplier_payment_approval_stages WHERE approval_case_id=? AND stage_no>? AND status='Pending' ORDER BY stage_no").all(id,Number(stage.stage_no)) as any[];
   const taken=[Number(row.maker_user_id),...prior,a.id];let feasible=true;
   for(const f of futureRows){const e=this.eligible(f,Number(row.maker_user_id),taken);if(!e.length){feasible=false;break;}taken.push(Number(e[0].id));}
   stage.status=savedStatus;
   if(!feasible)throw new Error("This checker choice would leave a later approval stage without a distinct eligible checker. Use another eligible checker or update the matrix.");
  }
  const note=this.text(input?.note)||null;
  const next=db.prepare("SELECT * FROM supplier_payment_approval_stages WHERE approval_case_id=? AND stage_no>? AND status='Pending' ORDER BY stage_no LIMIT 1").get(id,Number(stage.stage_no)) as any;
  if(next){
   db.transaction(()=>{db.prepare("UPDATE supplier_payment_approval_stages SET status='Approved',approver_id=?,decision_note=?,decided_at=CURRENT_TIMESTAMP WHERE id=?").run(a.id,note,Number(stage.id));
    db.prepare("UPDATE supplier_payment_approval_cases SET current_stage_no=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(Number(next.stage_no),id);
    this.event(id,Number(row.payment_run_id),Number(stage.stage_no),"Stage Approved",a.id,this.money(row.amount_snapshot),note);})();
   return {success:true,final:false,case:this.caseDetails(id,a.id)};
  }
  db.transaction(()=>{db.prepare("UPDATE supplier_payment_approval_stages SET status='Approved',approver_id=?,decision_note=?,decided_at=CURRENT_TIMESTAMP WHERE id=?").run(a.id,note,Number(stage.id));
   db.prepare("UPDATE supplier_payment_approval_cases SET status='Finalizing',updated_at=CURRENT_TIMESTAMP WHERE id=?").run(id);
   db.prepare("UPDATE supplier_payment_runs SET approval_case_status='Finalizing',updated_at=CURRENT_TIMESTAMP WHERE id=?").run(Number(row.payment_run_id));
   this.event(id,Number(row.payment_run_id),Number(stage.stage_no),"Final Stage Approved",a.id,this.money(row.amount_snapshot),note);})();
  try{
   SupplierPaymentRunService.approveRun(Number(row.payment_run_id),a.id);
   db.transaction(()=>{db.prepare("UPDATE supplier_payment_approval_cases SET status='Approved',finalized_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(id);
    db.prepare("UPDATE supplier_payment_runs SET approval_case_status='Approved',updated_at=CURRENT_TIMESTAMP WHERE id=?").run(Number(row.payment_run_id));
    this.event(id,Number(row.payment_run_id),Number(stage.stage_no),"Final Approved / Treasury Released",a.id,this.money(row.amount_snapshot),"Existing Payment Run approval/reservation completed.");})();
  }catch(e){
   db.transaction(()=>{db.prepare("UPDATE supplier_payment_approval_stages SET status='Pending',approver_id=NULL,decision_note=NULL,decided_at=NULL WHERE id=?").run(Number(stage.id));
    db.prepare("UPDATE supplier_payment_approval_cases SET status='Pending',updated_at=CURRENT_TIMESTAMP WHERE id=?").run(id);
    db.prepare("UPDATE supplier_payment_runs SET approval_case_status='Pending',updated_at=CURRENT_TIMESTAMP WHERE id=?").run(Number(row.payment_run_id));})();throw e;
  }
  return {success:true,final:true,case:this.caseDetails(id,a.id)};
 }
 static reject(caseIdv:unknown,input:any,actorId:unknown){
  this.ensureSchema();const a=this.actor(actorId),id=this.int(caseIdv),db=getDb(),row=this.caseRow(id);
  if(!row||String(row.status)!=="Pending")throw new Error("Only a Pending approval case can be rejected.");
  if(a.id===Number(row.maker_user_id))throw new Error("Maker cannot review their own Payment Run.");
  const stage=db.prepare("SELECT * FROM supplier_payment_approval_stages WHERE approval_case_id=? AND stage_no=? AND status='Pending' LIMIT 1").get(id,Number(row.current_stage_no)) as any;
  if(!stage||!this.eligibleStage(stage,a))throw new Error("Current user is not the eligible checker for this stage.");
  const reason=this.text(input?.reason??input?.note);if(!reason)throw new Error("Rejection reason is required.");
  db.transaction(()=>{db.prepare("UPDATE supplier_payment_approval_stages SET status='Rejected',approver_id=?,decision_note=?,decided_at=CURRENT_TIMESTAMP WHERE id=?").run(a.id,reason,Number(stage.id));
   db.prepare("UPDATE supplier_payment_approval_stages SET status='Cancelled' WHERE approval_case_id=? AND status='Pending' AND id<>?").run(id,Number(stage.id));
   db.prepare("UPDATE supplier_payment_approval_cases SET status='Rejected',rejection_reason=?,finalized_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(reason,id);
   db.prepare("UPDATE supplier_payment_runs SET approval_case_status='Rejected',updated_at=CURRENT_TIMESTAMP WHERE id=?").run(Number(row.payment_run_id));
   this.event(id,Number(row.payment_run_id),Number(stage.stage_no),"Rejected",a.id,this.money(row.amount_snapshot),reason);})();
  return {success:true,case:this.caseDetails(id,a.id)};
 }
 static withdraw(caseIdv:unknown,input:any,actorId:unknown){
  this.ensureSchema();const a=this.actor(actorId),id=this.int(caseIdv),db=getDb(),row=this.caseRow(id);
  if(!row||String(row.status)!=="Pending")throw new Error("Only a Pending approval case can be withdrawn.");
  if(a.id!==Number(row.maker_user_id)&&a.id!==Number(row.submitted_by)&&a.role_id!==1)throw new Error("Only maker, submitter or Super Admin can withdraw.");
  const note=this.text(input?.note)||"Withdrawn before final approval.";
  db.transaction(()=>{db.prepare("UPDATE supplier_payment_approval_stages SET status='Cancelled' WHERE approval_case_id=? AND status='Pending'").run(id);
   db.prepare("UPDATE supplier_payment_approval_cases SET status='Withdrawn',finalized_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(id);
   db.prepare("UPDATE supplier_payment_runs SET approval_case_status='Withdrawn',updated_at=CURRENT_TIMESTAMP WHERE id=?").run(Number(row.payment_run_id));
   this.event(id,Number(row.payment_run_id),Number(row.current_stage_no??0),"Withdrawn",a.id,this.money(row.amount_snapshot),note);})();
  return {success:true};
 }
 static queue(actorId:unknown){
  this.ensureSchema();const a=this.actor(actorId),db=getDb(),rows=db.prepare(`SELECT c.id approval_case_id,c.payment_run_id,c.amount_snapshot,c.maker_user_id,c.status,c.current_stage_no,c.submitted_at,
   r.run_number,r.payment_date,r.status run_status,s.label stage_label,s.approver_role_id,s.approver_user_id,m.username maker_username
   FROM supplier_payment_approval_cases c JOIN supplier_payment_runs r ON r.id=c.payment_run_id
   JOIN supplier_payment_approval_stages s ON s.approval_case_id=c.id AND s.stage_no=c.current_stage_no AND s.status='Pending'
   JOIN users m ON m.id=c.maker_user_id WHERE c.status='Pending' ORDER BY c.submitted_at,c.id`).all() as any[];
  return rows.filter(x=>a.id!==Number(x.maker_user_id)&&(Number(x.approver_user_id??0)>0?Number(x.approver_user_id)===a.id:Number(x.approver_role_id??0)===a.role_id))
   .filter(x=>Number((db.prepare("SELECT COUNT(*) n FROM supplier_payment_approval_stages WHERE approval_case_id=? AND status='Approved' AND approver_id=?").get(Number(x.approval_case_id),a.id) as any)?.n??0)===0);
 }
 static mySubmissions(actorId:unknown){
  this.ensureSchema();const a=this.actor(actorId);return getDb().prepare(`SELECT c.*,r.run_number,r.run_date,r.payment_date,r.status run_status,r.total_proposed,m.username maker_username
   FROM supplier_payment_approval_cases c JOIN supplier_payment_runs r ON r.id=c.payment_run_id JOIN users m ON m.id=c.maker_user_id
   WHERE c.maker_user_id=? OR c.submitted_by=? ORDER BY c.id DESC LIMIT 300`).all(a.id,a.id);
 }
 static history(actorId:unknown){
  this.ensureSchema();this.actor(actorId);return getDb().prepare(`SELECT c.*,r.run_number,r.run_date,r.payment_date,r.status run_status,r.total_proposed,m.username maker_username
   FROM supplier_payment_approval_cases c JOIN supplier_payment_runs r ON r.id=c.payment_run_id JOIN users m ON m.id=c.maker_user_id
   WHERE c.status IN('Approved','Rejected','Withdrawn','Cancelled') ORDER BY COALESCE(c.finalized_at,c.updated_at) DESC,c.id DESC LIMIT 500`).all();
 }
}
export default SupplierPaymentApprovalService;