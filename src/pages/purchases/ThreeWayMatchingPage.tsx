import {useEffect,useMemo,useState} from "react";
import {AddRounded,RefreshRounded} from "@mui/icons-material";
import {Alert,Box,Button,Chip,Dialog,DialogActions,DialogContent,DialogTitle,MenuItem,Paper,Stack,Table,TableBody,TableCell,TableContainer,TableHead,TableRow,TextField,Typography} from "@mui/material";
import DashboardLayout from "../../components/layout/DashboardLayout";
import DashboardHeader from "../dashboard/DashboardHeader";
import DashboardSidebar from "../dashboard/DashboardSidebar";
import ThreeWayMatchingService from "../../services/ThreeWayMatchingService";

/* SPECTRA PO / GRN / SUPPLIER INVOICE THREE-WAY MATCHING V1 */

const today=()=>new Date().toISOString().slice(0,10);
const money=(v:any)=>Number(v??0).toLocaleString("en-BD",{minimumFractionDigits:2,maximumFractionDigits:2});
const qty=(v:any)=>Number(v??0).toLocaleString("en-BD",{maximumFractionDigits:4});
const label=(r:any)=>r?.company_name||r?.supplier_company||r?.name||r?.supplier_name||r?.supplier_code||"";
const empty=()=>({id:null,supplier_id:"",goods_receipt_id:"",invoice_number:"",invoice_date:today(),due_date:"",invoice_total:0,reference:"",notes:"",items:[]});

export default function ThreeWayMatchingPage(){
    const[busy,setBusy]=useState(false),[error,setError]=useState(""),[msg,setMsg]=useState("");
    const[dash,setDash]=useState<any>({}),[look,setLook]=useState<any>({suppliers:[],grns:[]}),[rows,setRows]=useState<any[]>([]);
    const[status,setStatus]=useState("All"),[search,setSearch]=useState("");
    const[open,setOpen]=useState(false),[form,setForm]=useState<any>(empty()),[ctx,setCtx]=useState<any>(null);

    async function refresh(){
        setBusy(true);setError("");
        try{
            const[d,l,r]=await Promise.all([
                ThreeWayMatchingService.dashboard(),
                ThreeWayMatchingService.lookups(),
                ThreeWayMatchingService.list({status,search})
            ]);
            setDash(d??{});setLook(l??{});setRows(Array.isArray(r)?r:[]);
        }catch(e:any){setError(e?.message??"Could not load Three-Way Matching.");}
        finally{setBusy(false);}
    }

    useEffect(()=>{void refresh();},[status]);

    function ok(v:string){setMsg(v);setError("");window.setTimeout(()=>setMsg(""),3500);}

    async function chooseGrn(grnIdValue:any,currentId:any=form.id){
        const grnId=Number(grnIdValue??0);
        if(grnId<=0){
            setCtx(null);
            setForm((c:any)=>({...c,goods_receipt_id:"",items:[]}));
            return;
        }
        setBusy(true);
        try{
            const c=await ThreeWayMatchingService.grnContext(grnId,Number(currentId??0));
            setCtx(c);
            setForm((old:any)=>({
                ...old,
                goods_receipt_id:String(grnId),
                supplier_id:String(c.header.supplier_id),
                invoice_number:old.invoice_number||c.header.supplier_invoice_number||"",
                items:(c.items??[]).map((r:any)=>({
                    goods_receipt_item_id:Number(r.goods_receipt_item_id),
                    material_code:r.material_code,
                    material_name:r.material_name,
                    description:r.description,
                    available_qty:Number(r.available_qty??0),
                    received_qty:Number(r.received_qty??0),
                    po_unit_price:Number(r.po_unit_price??0),
                    invoiced_qty:0,
                    unit_price:Number(r.po_unit_price??0)
                }))
            }));
        }catch(e:any){setError(e?.message??"Could not load GRN match context.");}
        finally{setBusy(false);}
    }

    async function editInvoice(row:any){
        setBusy(true);setError("");
        try{
            const d=await ThreeWayMatchingService.get(Number(row.id));
            const inv=d.invoice;
            let context:any=null;
            if(inv.goods_receipt_id){
                context=await ThreeWayMatchingService.grnContext(Number(inv.goods_receipt_id),Number(inv.id));
            }
            setCtx(context);
            const stored=new Map<number,any>((d.items??[]).map((x:any)=>[Number(x.goods_receipt_item_id),x]));
            setForm({
                id:Number(inv.id),
                supplier_id:String(inv.supplier_id),
                goods_receipt_id:inv.goods_receipt_id?String(inv.goods_receipt_id):"",
                invoice_number:inv.invoice_number,
                invoice_date:inv.invoice_date,
                due_date:inv.due_date??"",
                invoice_total:Number(inv.invoice_total??0),
                reference:inv.reference??"",
                notes:inv.notes??"",
                items:context?(context.items??[]).map((r:any)=>{
                    const old:any=stored.get(Number(r.goods_receipt_item_id));
                    return {
                        goods_receipt_item_id:Number(r.goods_receipt_item_id),
                        material_code:r.material_code,
                        material_name:r.material_name,
                        description:r.description,
                        available_qty:Number(r.available_qty??0),
                        received_qty:Number(r.received_qty??0),
                        po_unit_price:Number(r.po_unit_price??0),
                        invoiced_qty:Number(old?.invoiced_qty??0),
                        unit_price:Number(old?.unit_price??r.po_unit_price??0)
                    };
                }):[]
            });
            setOpen(true);
        }catch(e:any){setError(e?.message??"Could not open Supplier Invoice.");}
        finally{setBusy(false);}
    }

    const lineTotal=useMemo(()=>(form.items??[]).reduce((s:number,r:any)=>s+Number(r.invoiced_qty??0)*Number(r.unit_price??0),0),[form.items]);

    function updateLine(i:number,k:string,v:any){
        setForm((c:any)=>{
            const a=[...(c.items??[])];
            a[i]={...a[i],[k]:v};
            return {...c,items:a};
        });
    }

    async function save(){
        setBusy(true);setError("");
        try{
            const payload={
                ...form,
                supplier_id:Number(form.supplier_id),
                goods_receipt_id:form.goods_receipt_id?Number(form.goods_receipt_id):null,
                invoice_total:Number(form.invoice_total||lineTotal||0),
                items:(form.items??[]).map((r:any)=>({
                    goods_receipt_item_id:Number(r.goods_receipt_item_id),
                    description:r.description,
                    invoiced_qty:Number(r.invoiced_qty??0),
                    unit_price:Number(r.unit_price??0)
                }))
            };
            await ThreeWayMatchingService.save(payload);
            setOpen(false);setForm(empty());setCtx(null);ok("Supplier Invoice draft saved.");await refresh();
        }catch(e:any){setError(e?.message??"Could not save Supplier Invoice.");}
        finally{setBusy(false);}
    }

    async function submit(row:any){
        if(!confirm(`Submit ${row.invoice_number} for three-way matching?`))return;
        setBusy(true);setError("");
        try{
            const d=await ThreeWayMatchingService.submit(Number(row.id));
            ok(`Three-way match result: ${d.invoice.status}`);await refresh();
        }catch(e:any){setError(e?.message??"Three-way matching failed.");}
        finally{setBusy(false);}
    }

    async function approve(row:any){
        const note=prompt("Approval note for this matching exception:");
        if(!note)return;
        setBusy(true);setError("");
        try{
            await ThreeWayMatchingService.approveException(Number(row.id),note);
            ok("Three-way match exception approved.");await refresh();
        }catch(e:any){setError(e?.message??"Could not approve exception.");}
        finally{setBusy(false);}
    }

    async function cancel(row:any){
        if(!confirm(`Cancel supplier invoice ${row.invoice_number}?`))return;
        setBusy(true);setError("");
        try{
            await ThreeWayMatchingService.cancel(Number(row.id));
            ok("Supplier Invoice cancelled.");await refresh();
        }catch(e:any){setError(e?.message??"Could not cancel Supplier Invoice.");}
        finally{setBusy(false);}
    }

    return <DashboardLayout sidebar={<DashboardSidebar/>} header={<DashboardHeader/>}>
        <Box sx={{pb:5}}>
            <Stack direction={{xs:"column",lg:"row"}} spacing={1.3} justifyContent="space-between">
                <Box>
                    <Typography sx={{color:"#FF7A12",fontSize:11,fontWeight:900}}>PURCHASE CONTROL</Typography>
                    <Typography sx={{fontSize:32,fontWeight:900}}>PO / GRN / Supplier Invoice Three-Way Match</Typography>
                    <Typography sx={{color:"#8FA1B3",fontSize:12,maxWidth:900}}>
                        PO price and quantity are compared with Posted GRN receipts and supplier invoice lines before an invoice becomes payment-ready.
                    </Typography>
                </Box>
                <Stack direction="row" spacing={1}>
                    <Button variant="outlined" startIcon={<RefreshRounded/>} onClick={()=>void refresh()}>Refresh</Button>
                    <Button variant="contained" startIcon={<AddRounded/>} onClick={()=>{setForm(empty());setCtx(null);setOpen(true)}}>New Supplier Invoice</Button>
                </Stack>
            </Stack>

            {error?<Alert severity="error" sx={{mt:1}}>{error}</Alert>:null}
            {msg?<Alert severity="success" sx={{mt:1}}>{msg}</Alert>:null}

            <Box sx={{mt:1.2,display:"grid",gridTemplateColumns:{xs:"1fr",sm:"repeat(5,1fr)"},gap:1}}>
                {[["Unmatched",dash.unmatched??0],["Matched",dash.matched??0],["Exceptions",dash.exceptions??0],["Approved Exceptions",dash.approved_exceptions??0],["Payment Ready",dash.payment_ready??0]].map((x:any)=>
                    <Paper key={x[0]} sx={{p:1.5}}>
                        <Typography sx={{fontSize:10,color:"#8292A2"}}>{x[0]}</Typography>
                        <Typography sx={{fontSize:21,fontWeight:900}}>{x[1]}</Typography>
                    </Paper>
                )}
            </Box>

            <Paper sx={{mt:1.2,p:1}}>
                <Box sx={{display:"grid",gridTemplateColumns:{xs:"1fr",md:"2fr 1fr auto"},gap:1}}>
                    <TextField size="small" label="Search invoice / GRN / PO / supplier" value={search} onChange={e=>setSearch(e.target.value)}/>
                    <TextField select size="small" label="Status" value={status} onChange={e=>setStatus(e.target.value)}>
                        {["All","Draft","Unmatched","Matched","Exception","Approved Exception","Cancelled"].map(x=><MenuItem key={x} value={x}>{x}</MenuItem>)}
                    </TextField>
                    <Button variant="contained" onClick={()=>void refresh()}>Apply</Button>
                </Box>
            </Paper>

            <Paper sx={{mt:1.2,overflow:"hidden"}}>
                <TableContainer>
                    <Table size="small">
                        <TableHead><TableRow>
                            <TableCell>Supplier Invoice</TableCell><TableCell>Supplier</TableCell><TableCell>GRN</TableCell><TableCell>PO</TableCell>
                            <TableCell align="right">Invoice</TableCell><TableCell align="right">Reference</TableCell><TableCell align="right">Variance</TableCell>
                            <TableCell>Status</TableCell><TableCell>Payment</TableCell><TableCell align="right">Actions</TableCell>
                        </TableRow></TableHead>
                        <TableBody>
                            {rows.length?rows.map((r:any)=><TableRow key={r.id} hover>
                                <TableCell><Typography sx={{fontWeight:900,fontSize:12}}>{r.invoice_number}</Typography><Typography sx={{fontSize:10,color:"#8292A2"}}>{r.invoice_date}</Typography></TableCell>
                                <TableCell>{label(r)}</TableCell>
                                <TableCell>{r.grn_number??"Unmatched"}</TableCell>
                                <TableCell>{r.po_number??"-"}</TableCell>
                                <TableCell align="right">BDT {money(r.invoice_total)}</TableCell>
                                <TableCell align="right">BDT {money(r.reference_total)}</TableCell>
                                <TableCell align="right">BDT {money(r.price_variance)}</TableCell>
                                <TableCell><Chip size="small" label={r.status}/></TableCell>
                                <TableCell><Chip size="small" label={r.payment_ready?"Ready":"Hold"}/></TableCell>
                                <TableCell align="right">
                                    {["Draft","Unmatched"].includes(r.status)?<Button size="small" onClick={()=>void editInvoice(r)}>Edit</Button>:null}
                                    {["Draft","Unmatched"].includes(r.status)?<Button size="small" onClick={()=>void submit(r)}>Match</Button>:null}
                                    {r.status==="Exception"?<Button size="small" color="warning" onClick={()=>void approve(r)}>Approve Exception</Button>:null}
                                    {r.status!=="Cancelled"?<Button size="small" color="error" onClick={()=>void cancel(r)}>Cancel</Button>:null}
                                </TableCell>
                            </TableRow>):<TableRow><TableCell colSpan={10} align="center" sx={{py:5,color:"#8292A2"}}>No supplier invoices found.</TableCell></TableRow>}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>

            <Alert severity="info" sx={{mt:1.2}}>
                This V1 is a purchasing control layer only. GRN accounting already recognized Inventory and Supplier AP. Matching does not create a second journal or silently alter AP. Quantity above uninvoiced GRN receipt is blocked; price variance is held as an Exception until explicitly approved.
            </Alert>

            <Dialog open={open} onClose={()=>!busy&&setOpen(false)} fullWidth maxWidth="lg">
                <DialogTitle>Supplier Invoice / Three-Way Match</DialogTitle>
                <DialogContent dividers>
                    <Stack spacing={1}>
                        <Box sx={{display:"grid",gridTemplateColumns:{xs:"1fr",md:"repeat(3,1fr)"},gap:1}}>
                            <TextField select size="small" label="Supplier" value={form.supplier_id} onChange={e=>setForm({...form,supplier_id:e.target.value})} disabled={Boolean(form.goods_receipt_id)}>
                                {(look.suppliers??[]).map((r:any)=><MenuItem key={r.id} value={String(r.id)}>{label(r)}</MenuItem>)}
                            </TextField>
                            <TextField select size="small" label="Posted GRN (optional)" value={form.goods_receipt_id} onChange={e=>void chooseGrn(e.target.value)}>
                                <MenuItem value="">Unmatched Invoice</MenuItem>
                                {(look.grns??[]).map((r:any)=><MenuItem key={r.id} value={String(r.id)}>{r.grn_number} - {r.po_number} - {label(r)}</MenuItem>)}
                            </TextField>
                            <TextField size="small" label="Supplier Invoice Number" value={form.invoice_number} onChange={e=>setForm({...form,invoice_number:e.target.value})}/>
                            <TextField size="small" type="date" label="Invoice Date" value={form.invoice_date} onChange={e=>setForm({...form,invoice_date:e.target.value})} InputLabelProps={{shrink:true}}/>
                            <TextField size="small" type="date" label="Due Date" value={form.due_date} onChange={e=>setForm({...form,due_date:e.target.value})} InputLabelProps={{shrink:true}}/>
                            <TextField size="small" type="number" label="Invoice Total" value={form.invoice_total||lineTotal} onChange={e=>setForm({...form,invoice_total:Number(e.target.value)})}/>
                        </Box>

                        {ctx?<Alert severity="info">
                            GRN {ctx.header.grn_number} / PO {ctx.header.po_number}. Available uninvoiced received value at approved PO price: BDT {money(ctx.available_value)}.
                        </Alert>:null}

                        {ctx?<TableContainer><Table size="small">
                            <TableHead><TableRow>
                                <TableCell>Material</TableCell><TableCell align="right">Received</TableCell><TableCell align="right">Available</TableCell>
                                <TableCell align="right">PO Price</TableCell><TableCell align="right">Invoice Qty</TableCell><TableCell align="right">Invoice Price</TableCell><TableCell align="right">Line Total</TableCell>
                            </TableRow></TableHead>
                            <TableBody>{(form.items??[]).map((r:any,i:number)=><TableRow key={r.goods_receipt_item_id}>
                                <TableCell>{r.material_code} - {r.material_name}</TableCell>
                                <TableCell align="right">{qty(r.received_qty)}</TableCell>
                                <TableCell align="right">{qty(r.available_qty)}</TableCell>
                                <TableCell align="right">BDT {money(r.po_unit_price)}</TableCell>
                                <TableCell align="right"><TextField size="small" type="number" value={r.invoiced_qty} onChange={e=>updateLine(i,"invoiced_qty",Number(e.target.value))} sx={{width:105}}/></TableCell>
                                <TableCell align="right"><TextField size="small" type="number" value={r.unit_price} onChange={e=>updateLine(i,"unit_price",Number(e.target.value))} sx={{width:115}}/></TableCell>
                                <TableCell align="right">BDT {money(Number(r.invoiced_qty??0)*Number(r.unit_price??0))}</TableCell>
                            </TableRow>)}</TableBody>
                        </Table></TableContainer>:null}

                        <TextField size="small" label="Reference" value={form.reference} onChange={e=>setForm({...form,reference:e.target.value})}/>
                        <TextField multiline minRows={2} label="Notes" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/>

                        {!ctx?<Alert severity="warning">
                            This invoice will remain Unmatched until a Posted GRN is linked and matching is submitted.
                        </Alert>:null}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={()=>setOpen(false)}>Close</Button>
                    <Button variant="contained" disabled={busy} onClick={()=>void save()}>Save Draft</Button>
                </DialogActions>
            </Dialog>
        </Box>
    </DashboardLayout>;
}