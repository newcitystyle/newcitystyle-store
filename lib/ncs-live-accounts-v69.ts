import { ncsV290TrustedDesktopWriteOrigin } from "@/lib/ncs-v290-desktop-write-origin";
type Obj=Record<string,unknown>;
const obj=(x:unknown):x is Obj=>!!x&&typeof x==='object'&&!Array.isArray(x);
const methods=['cash','upi','card','bank'];
const money=(x:unknown,zero=false)=>{const s=String(x??'');if(!/^\d{1,10}(\.\d{1,2})?$/.test(s))throw Error('INVALID_AMOUNT');const n=Number(s);if(!Number.isFinite(n)||(!zero&&n<=0)||n>10000000)throw Error('INVALID_AMOUNT');return n.toFixed(2)};
const ident=(x:unknown)=>{const n=Number(x);if(!Number.isSafeInteger(n)||n<=0)throw Error('INVALID_ACCOUNT');return n};
const uuid=(x:unknown)=>{const s=String(x??'');if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s))throw Error('INVALID_REQUEST_ID');return s};

const ncsV274KeyCandidates = () => {
 const all=[process.env.SUPABASE_SERVICE_ROLE_KEY,process.env.SUPABASE_SECRET_KEY,process.env.SUPABASE_SERVICE_KEY].map(v=>(v||'').trim()).filter(Boolean);
 return [...new Set(all)];
};

// NCS_V274_SERVICE_ROLE_FALLBACK: only server-side configured service keys.
export async function accountRpcV69(name:string,args:Obj,key:string,fetcher:typeof fetch=fetch):Promise<unknown>{
 if(!['read','commit','android','block','reminder'].includes(name))throw Error('INVALID_RPC');
 const candidates=[...new Set([key.trim(),...ncsV274KeyCandidates()].filter(Boolean))];
 if(!candidates.length)throw Error('SUPABASE_SERVER_KEY_MISSING');
 let lastStatus=0;
 for(let i=0;i<candidates.length;i++){
  const candidate=candidates[i];
  const headers:Record<string,string>={apikey:candidate,'Content-Type':'application/json',Accept:'application/json'};
  if(candidate.startsWith('eyJ'))headers.Authorization=`Bearer ${candidate}`;
  const r=await fetcher(`https://uskpoaszucenqxlzgmcy.supabase.co/rest/v1/rpc/ncs_account_${name}_v69`,{method:'POST',headers,body:JSON.stringify(args),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)});
  lastStatus=r.status;
  if(r.ok)return r.json();
  // Retry with a DIFFERENT configured server credential only on authorization failure.
  // Never retry a financial COMMIT after 5xx/network timeout (response may be uncertain).
  if((r.status===401||r.status===403) && i+1<candidates.length)continue;
  throw Error(`ACCOUNT_SERVICE_HTTP_${r.status}`);
 }
 throw Error(`ACCOUNT_SERVICE_HTTP_${lastStatus}`);
}

export function makeLiveAccountsV69(deps:{authorized:(r:Request)=>Promise<boolean>;key:()=>string;fetcher?:typeof fetch},legacy=false){
 const reply=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie, Authorization','X-Content-Type-Options':'nosniff'}});
 return async(request:Request)=>{
  try{if(!await deps.authorized(request))return reply({ok:false,error:'OWNER_AUTH_REQUIRED'},401)}catch{return reply({ok:false,error:'OWNER_AUTH_REQUIRED'},401)}
  const key=deps.key().trim();if(!key)return reply({ok:false,error:'SUPABASE_SERVER_KEY_MISSING'},503);
  const rpc=(name:string,args:Obj)=>accountRpcV69(name,args,key,deps.fetcher);
  try{
   if(request.method==='GET'){
    const u=new URL(request.url);const kind=legacy?'dues':u.searchParams.get('kind')||'dues';
    if(!['dues','suppliers','cash','nativesuppliers','nativesupplierpayments'].includes(kind))return reply({ok:false,error:'INVALID_KIND'},422);
    let result=await rpc('read',{p_kind:kind});
    if(kind.startsWith('native')){
     if(!Array.isArray(result))throw Error('INVALID_ACCOUNT_RESPONSE');
     const id=u.searchParams.get('id');if(id?.startsWith('eq.'))result=result.filter((x:Obj)=>String(x.id)===id.slice(3));
     const offset=Number(u.searchParams.get('offset')||0),limit=Number(u.searchParams.get('limit')||200);
     if(!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(limit)||limit<1||limit>1000)return reply({ok:false,error:'INVALID_PAGE'},422);
     result=(result as unknown[]).slice(offset,offset+limit);
    }return reply(result);
   }
   if(!['POST','PATCH'].includes(request.method))return reply({ok:false,error:'METHOD_NOT_ALLOWED'},405);
   if(request.headers.get('origin')!==new URL(request.url).origin && !ncsV290TrustedDesktopWriteOrigin(request))return reply({ok:false,error:'ORIGIN_REQUIRED'},403);
   if(!request.headers.get('content-type')?.startsWith('application/json'))return reply({ok:false,error:'JSON_REQUIRED'},415);
   const raw=await request.text();if(new TextEncoder().encode(raw).length>8192)return reply({ok:false,error:'BODY_TOO_LARGE'},413);
   let b:unknown;try{b=JSON.parse(raw)}catch{return reply({ok:false,error:'INVALID_JSON'},422)}if(!obj(b))return reply({ok:false,error:'INVALID_BODY'},422);
   let result:unknown;
   try{
    if(b.kind!==undefined&&!['customer','supplier'].includes(String(b.kind)))throw Error('INVALID_KIND');
    if(request.method==='PATCH'){
     if(typeof b.blocked!=='boolean')throw Error('INVALID_BLOCK_FLAG');result=await rpc('block',{p_id:ident(b.accountId),p_blocked:b.blocked});
    }else if(b.operation==='reminderLog'){
     const message=String(b.message||'');if(message.length>4000)throw Error('MESSAGE_TOO_LONG');result=await rpc('reminder',{p_account:ident(b.accountId),p_request:uuid(b.requestId),p_balance:money(b.balance,true),p_message:message});
    }else if(b.source==='ANDROID_PAYMENT'||(legacy&&b.paymentId)){
     const ext=String(b.paymentId||'');if(!/^[A-Za-z0-9_:-]{8,120}$/.test(ext)||!Number.isFinite(Date.parse(String(b.paymentAt))))throw Error('INVALID_NATIVE_PAYMENT');
     const method=String(b.method||'unallocated').toLowerCase();if(![...methods,'unallocated','bank_transfer'].includes(method))throw Error('INVALID_METHOD');
     result=await rpc('android',{p:{kind:b.kind==='supplier'?'supplier':'customer',paymentId:ext,amount:money(b.amount),paymentAt:b.paymentAt,phone:String(b.phone||''),identityTx:String(b.identityTx||''),cloudId:b.cloudId,method,reference:String(b.reference||''),notes:String(b.notes||'')}});
    }else{
     const kind=b.kind==='supplier'?'supplier':'customer';const method=String(b.method||'').toLowerCase();if(!methods.includes(method))throw Error('INVALID_METHOD');
     const reference=String(b.reference??b.referenceNumber??'').trim(),notes=String(b.notes||'').trim();if(reference.length>200||notes.length>1000)throw Error('TEXT_TOO_LONG');
     if(b.paymentDate!==undefined&&(!/^\d{4}-\d{2}-\d{2}$/.test(String(b.paymentDate))||!Number.isFinite(Date.parse(String(b.paymentDate)+'T12:00:00+05:30'))||new Date(String(b.paymentDate)+'T12:00:00+05:30').toISOString().slice(0,10)!==b.paymentDate))throw Error('INVALID_PAYMENT_DATE');
     result=await rpc('commit',{p:{kind,accountId:ident(b.accountId??b.accountNo),requestId:uuid(b.requestId),amount:money(b.amount),expectedDue:money(b.expectedDue,true),method,reference,notes,...(b.phone?{phone:String(b.phone)}:{}),...(b.paymentDate?{paymentDate:b.paymentDate}:{})}});
    }
   }catch(e){if(e instanceof Error&&/^(INVALID_|TEXT_TOO|MESSAGE_TOO)/.test(e.message))return reply({ok:false,error:e.message},422);throw e}
   if(!obj(result)||result.ok!==true)return reply(result,409);return reply(result);
  }catch(e){const code=e instanceof Error?e.message:'';const http=/^ACCOUNT_SERVICE_HTTP_(401|403)$/.test(code);return reply({ok:false,error:http?'SUPABASE_FINANCIAL_SERVER_KEY_REJECTED':request.method==='GET'?'ACCOUNT_SERVICE_UNAVAILABLE':'ACCOUNT_WRITE_UNCERTAIN_CHECK_LEDGER_BEFORE_RETRY'},http?502:503)}
 };
}
