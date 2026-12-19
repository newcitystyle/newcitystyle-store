import "server-only";
import { NextRequest } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ownerSessionValid } from "@/lib/ncs-neon-vercel-owner-session";
import { requireRecoveryAdmin } from "@/lib/ncs-recovery-admin-server";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const H={"Cache-Control":"private, no-store","Vary":"Cookie, Authorization","X-Content-Type-Options":"nosniff"};
const output=(x:unknown,status=200)=>Response.json(x,{status,headers:H});
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
async function owner(req:NextRequest){
 if(ownerSessionValid(req))return true;
 if(!/^Bearer\s+\S+$/i.test(req.headers.get('authorization')||''))return false;
 try{return (await requireRecoveryAdmin(req)).ok===true;}catch{return false;}
}
function db(){
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()||process.env.SUPABASE_SERVICE_KEY?.trim()||'';
 if(!key)throw Error('SUPABASE_SERVICE_KEY_MISSING');
 return createClient('https://uskpoaszucenqxlzgmcy.supabase.co',key,{auth:{persistSession:false,autoRefreshToken:false}});
}
type Row=Record<string,unknown>;
const object=(x:unknown):x is Row=>!!x&&typeof x==='object'&&!Array.isArray(x);
const fail=(e:unknown)=>e instanceof Error?e.message:'DATABASE_OPERATION_FAILED';
export async function GET(req:NextRequest){
 if(!(await owner(req)))return output({ok:false,error:'OWNER_LOGIN_REQUIRED'},401);
 const u=new URL(req.url),mode=u.searchParams.get('mode')||'list',id=u.searchParams.get('id')||'';
 try{
  const c=db();
  if(mode==='list'){
   const [a,b,recoveryPages]=await Promise.all([
    c.from('pos_sales').select('id,invoice_number,customer_name,customer_phone,payment_method,sale_status,subtotal,bill_discount,tax_amount,round_off,total_amount,paid_amount,due_amount,created_at,updated_at,is_deleted,stock_restored').eq('is_deleted',false).order('created_at',{ascending:false}).limit(1200),
    c.rpc('ncs_v91_list_v60'),
    Promise.all([0,250,500].map(p_offset=>c.rpc('ncs_recovery_sales_history_v59',{
     p_kind:'sales',p_sale_id:null,p_offset,p_limit:250
    }))),
   ]);
   if(a.error||b.error)throw Error(a.error?.message||b.error?.message||'SALES_READ_FAILED');
   const recoveryError=recoveryPages.find(x=>x.error)?.error;
   if(recoveryError)throw Error(recoveryError.message||'RECOVERY_SALES_READ_FAILED');
   const pos=(a.data||[]).map(s=>({...s,source:'VERIFIED_POS_CANDIDATE'}));
   const v60=Array.isArray(b.data)?b.data:[];
   const cancels=await c.from('ncs_v95_v60_cancellations').select('bill_id');
   if(cancels.error)throw Error(cancels.error.message);
   const pendingIds=new Set((cancels.data||[]).map(x=>String(x.bill_id)));
   const activeV60=v60.filter(x=>!pendingIds.has(String(x.id)));
   const recoveryRows=recoveryPages.flatMap(x=>object(x.data)&&Array.isArray(x.data.rows)?x.data.rows:[]);
   const knownIds=new Set([...pos,...activeV60].map(x=>String(x.id||'')));
   const knownInvoices=new Set([...pos,...activeV60].map(x=>String(x.invoice_number||'').trim().toLowerCase()).filter(Boolean));
   const legacy=recoveryRows.filter(x=>{
    const row=object(x)?x:{};
    const rowId=String(row.id||'');
    const invoice=String(row.invoice_number||'').trim().toLowerCase();
    if((rowId&&knownIds.has(rowId))||(invoice&&knownInvoices.has(invoice)))return false;
    if(rowId)knownIds.add(rowId);
    if(invoice)knownInvoices.add(invoice);
    return true;
   }).map(x=>({...x,source:x.__ncs_archive_v59===true?'V59_ARCHIVE':'RECOVERY_CLOUD'}));
   const all=[...pos,...activeV60,...legacy].sort((x,y)=>Date.parse(String(y.created_at||''))-Date.parse(String(x.created_at||'')));
   return output({ok:true,source:'V91_MERGED_POS_V60_RECOVERY',sales:all,
    posRows:pos.length,v60Rows:activeV60.length,recoveryRows:legacy.length,
    pendingV60Cancellations:pendingIds.size,
    complete:false,warning:'Historical records are included where present in the recovery index. Android pending bills and inventory reconciliation are not verified.'});
  }
  if(!UUID.test(id))return output({ok:false,error:'INVALID_SALE_ID'},400);
  if(mode==='detail'){
   const [p,v]=await Promise.all([
    c.from('pos_sales').select('*').eq('id',id).maybeSingle(),
    c.rpc('ncs_v91_v60_details',{p_id:id}),
   ]);
   if(p.error||v.error)throw Error(p.error?.message||v.error?.message||'SALE_DETAIL_UNAVAILABLE');
   if(p.data){
    const [items,verified]=await Promise.all([
     c.from('pos_sale_items').select('id,product_id,variant_id,product_name,size,color,quantity,unit_price,line_total,returned_quantity,tax_percent,tax_amount,discount_amount').eq('sale_id',id).order('id'),
     c.rpc('ncs_v91_is_verified_stock_sale',{p_sale_id:id}),
    ]);
    if(items.error||verified.error)throw Error(items.error?.message||verified.error?.message||'STOCK_VERIFICATION_FAILED');
    return output({ok:true,source:'POS',sale:p.data,items:items.data||[],verifiedStock:verified.data===true,
      warning:verified.data===true?'Only original movement-backed POS stock can be adjusted':'Stock, returns or credit ledgers not verified. Edit/Delete locked.'});
   }
   if(object(v.data)&&v.data.ok===true)return output({ok:true,source:'V60',sale:v.data,
     items:Array.isArray((v.data.payload as Row|undefined)?.items)?(v.data.payload as Row).items:[],verifiedStock:false,
     warning:'V60 bill has no verified cloud stock debit. Editing quantities/deleting could double inventory. Locked until reconciling stock and dues.'});
   const recovery=await c.rpc('ncs_recovery_sales_history_v59',{
    p_kind:'items',p_sale_id:id,p_offset:0,p_limit:250
   });
   if(recovery.error)throw Error(recovery.error.message||'RECOVERY_DETAIL_READ_FAILED');
   if(object(recovery.data)&&Array.isArray(recovery.data.rows)){
    return output({ok:true,source:'RECOVERY',sale:{id},items:recovery.data.rows,
     verifiedStock:false,warning:'Historical invoice details only. Stock, returns and financial ledgers are not verified; edit/delete remain locked.'});
   }
   return output({ok:false,error:'SALE_NOT_FOUND'},404);
  }
  return output({ok:false,error:'INVALID_MODE'},400);
 }catch(e){console.error('NCS_V91_READ',fail(e));return output({ok:false,error:fail(e)},503);}
}
export async function POST(req:NextRequest){
 const origin=req.headers.get('origin');
 if(origin){try{if(new URL(origin).host!==new URL(req.url).host)return output({ok:false,error:'SAME_ORIGIN_REQUIRED'},403)}catch{return output({ok:false,error:'INVALID_ORIGIN'},403)}}
 if(!(await owner(req)))return output({ok:false,error:'OWNER_LOGIN_REQUIRED'},401);
 const length=Number(req.headers.get('content-length')||0);
 if(length>14000)return output({ok:false,error:'PAYLOAD_TOO_LARGE'},413);
 let b:unknown;try{b=await req.json();}catch{return output({ok:false,error:'INVALID_JSON'},400)}
 if(!object(b))return output({ok:false,error:'INVALID_PAYLOAD'},400);
 const id=String(b.id||''),requestId=String(b.requestId||''),expected=String(b.updatedAt||''),action=String(b.action||'');
  if(!UUID.test(id)||!UUID.test(requestId)||((action!=='cancel_v60_pending')&&!Number.isFinite(Date.parse(expected))))return output({ok:false,error:'INVALID_SALE_VERSION_OR_ID'},400);
 // Every mutation is owner-authenticated and bound to the user's visible invoice.
 const invoice=String(b.confirmInvoice||'').trim();
 if(!invoice||invoice.length>120)return output({ok:false,error:'INVOICE_CONFIRMATION_REQUIRED'},400);
 try{
  const c=db();
  if(action==='cancel_v60_pending'){
   const {data:raw,error:ve}=await c.rpc('ncs_v91_v60_details',{p_id:id});
   if(ve)throw Error(ve.message);
   if(!object(raw)||raw.ok!==true)return output({ok:false,error:'V60_BILL_NOT_FOUND'},404);
   if(String(raw.invoice_number)!==invoice)return output({ok:false,error:'INVOICE_CONFIRMATION_MISMATCH'},409);
   const {data:present,error:pe}=await c.from('ncs_v95_v60_cancellations').select('bill_id').eq('bill_id',id).maybeSingle();
   if(pe)throw Error(pe.message);
   if(present)return output({ok:true,pending:true,alreadyRecorded:true,stockRestored:false,financialReversed:false});
   const {error:ie}=await c.from('ncs_v95_v60_cancellations').insert({bill_id:id,invoice_number:invoice,request_id:requestId,status:'PENDING_STOCK_AND_LEDGER_REVIEW',original_bill:raw});
   if(ie)throw Error(ie.message);
   return output({ok:true,pending:true,stockRestored:false,financialReversed:false,scope:'V95_SALES_VIEW_ONLY'});
  }
  const {data:sale,error:se}=await c.from('pos_sales').select('id,invoice_number,is_deleted,updated_at').eq('id',id).maybeSingle();
  if(se)throw Error(se.message);
  if(!sale)return output({ok:false,error:'V60_OR_HISTORICAL_BILL_STOCK_NOT_VERIFIED_ACTION_LOCKED'},409);
  if(String(sale.invoice_number)!==invoice)return output({ok:false,error:'INVOICE_CONFIRMATION_MISMATCH'},409);
  let result:{data:unknown;error:{message:string}|null};
  if(action==='delete'){
   result=await c.rpc('ncs_v91_delete_verified_pos',{p_sale_id:id,p_expected_updated_at:expected,p_request_id:requestId});
  }else if(action==='edit_customer'){
   const name=String(b.customerName||'').trim(),phone=String(b.customerPhone||'');
   if(name.length<2||name.length>120||phone.length>30)return output({ok:false,error:'INVALID_CUSTOMER_DETAILS'},400);
   result=await c.rpc('ncs_v91_edit_customer',{p_sale_id:id,p_expected_updated_at:expected,p_request_id:requestId,p_name:name,p_phone:phone});
  }else if(action==='edit_lines'){
   if(!Array.isArray(b.lines)||b.lines.length<1||b.lines.length>40)return output({ok:false,error:'INVALID_LINES'},400);
   const lines=b.lines.map((x:unknown)=>object(x)?{id:x.id,quantity:x.quantity,unitPrice:x.unitPrice}:null);
   if(lines.includes(null))return output({ok:false,error:'INVALID_LINE_FIELDS'},400);
   result=await c.rpc('ncs_v91_edit_pos_lines',{p_sale_id:id,p_expected_updated_at:expected,p_request_id:requestId,p_lines:lines});
  }else return output({ok:false,error:'UNSUPPORTED_ACTION'},400);
  if(result.error)throw Error(result.error.message);
  if(!object(result.data)||result.data.ok!==true)throw Error('UNCONFIRMED_DATABASE_COMMIT');
  return output(result.data);
 }catch(e){console.error('NCS_V91_MUTATION',fail(e));return output({ok:false,error:fail(e),
   uncertain:false,message:'No automatic retry. Refresh invoice and stock ledger before retry.'},409);}
}
