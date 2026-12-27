import { accountRpcV69 } from './ncs-live-accounts-v69';
type Row = Record<string, unknown>;
const object=(v:unknown):v is Row=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function makeRestartReportV62(deps:{authorized:(r:Request)=>Promise<boolean>;key:()=>string;fetcher?:typeof fetch}) {
 const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie, Authorization'}});
 return async function GET(request:Request) {
  try{if(!await deps.authorized(request))return reply({ok:false,error:'OWNER_AUTH_REQUIRED'},401);}catch{return reply({ok:false,error:'OWNER_AUTH_REQUIRED'},401);}
  const kind=new URL(request.url).searchParams.get('kind')||'business';
  if(!['business','dues','cash','check'].includes(kind))return reply({ok:false,error:'INVALID_REPORT_KIND'},400);
  const key=deps.key().trim();if(!key)return reply({ok:false,error:'SUPABASE_SERVER_KEY_MISSING'},503);
  try {
   if(kind==='dues')return reply(await accountRpcV69('read',{p_kind:'dues'},key,deps.fetcher));
   const headers:Record<string,string>={apikey:key};if(key.startsWith('eyJ'))headers.Authorization=`Bearer ${key}`;
   const response=await(deps.fetcher??fetch)('https://uskpoaszucenqxlzgmcy.supabase.co/rest/v1/rpc/ncs_restart_report_v62',{headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
   if(!response.ok)throw Error('REPORT_READ_FAILED');
   const r:unknown=await response.json();
   if(!object(r)||r.source!=='SUPABASE_RESTART_V62'||!Array.isArray(r.sales)||!r.sales.every(object)||!Array.isArray(r.transactions))throw Error('INVALID_REPORT');
   const common={ok:true,source:r.source,coverageStart:r.coverageStart,historicalReconciliationPending:true};
   if(kind==='business') {
    // V107: read actual Supabase catalog / POS / order / expense tables.
    // The V62 fallback previously returned empty arrays, hiding existing records.
    const origin='https://uskpoaszucenqxlzgmcy.supabase.co/rest/v1/';
    const tableRead=async(table:string,query:string):Promise<Row[] | null>=>{
     try{
      const all:Row[]=[];
      for(let offset=0;offset<5000;offset+=1000){
       const url=origin+table+'?select=*'+query+'&order=created_at.desc&limit=1000&offset='+offset;
       const response=await(deps.fetcher??fetch)(url,{headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
       if(!response.ok)return null;
       const parsed:unknown=await response.json();
       if(!Array.isArray(parsed)||!parsed.every(object))return null;
       all.push(...parsed);
       if(parsed.length<1000)break;
      }
      return all;
     }catch{return null;}
    };
    const readNoOrder=async(table:string,query:string):Promise<Row[] | null>=>{
     try{
      const response=await(deps.fetcher??fetch)(origin+table+'?select=*'+query+'&limit=1000',{headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
      if(!response.ok)return null;
      const parsed:unknown=await response.json();return Array.isArray(parsed)&&parsed.every(object)?parsed:null;
     }catch{return null;}
    };
    const [pos,products,variants,orders,expenses,purchases,cancellations]=await Promise.all([
      tableRead('pos_sales','&created_at=gte.2026-01-01T00:00:00Z'),
      readNoOrder('products',''),readNoOrder('product_variants',''),
      tableRead('orders','&created_at=gte.2026-01-01T00:00:00Z'),
      tableRead('expenses','&created_at=gte.2026-01-01T00:00:00Z'),
      tableRead('purchases','&created_at=gte.2026-01-01T00:00:00Z'),
      readNoOrder('ncs_v95_v60_cancellations','')
    ]);
    const cancelled=new Set((cancellations||[]).map(x=>String(x.invoice_number||'')));
    const combined:Row[]=[];
    const seen=new Set<string>();
    for(const item of [...(pos||[]),...r.sales]){
     if(item.is_deleted===true)continue;
     const inv=String(item.invoice_number||'').trim().toUpperCase();
     const txn=String(item.client_transaction_id||item.transaction_id||'').trim().toUpperCase();
     if(inv&&cancelled.has(String(item.invoice_number)))continue;
     const key=txn?'txn:'+txn:inv?'inv:'+inv:'id:'+String(item.id);
     if(seen.has(key))continue;
     seen.add(key);combined.push(item);
    }
    const missing=[...([['pos_sales',pos],['products',products],['product_variants',variants],['orders',orders],['expenses',expenses],['purchases',purchases]] as const)].filter(([,rows])=>rows===null).map(([name])=>name);
    return reply({...common,source:'SUPABASE_V107_LIVE_BUSINESS',coverageStart:'2026-01-01',
      historicalReconciliationPending:true,neonUnavailable:true,missingFeeds:missing,
      sales:combined,products:products||[],product_variants:variants||[],orders:orders||[],expenses:expenses||[],
      credit_accounts:[],suppliers:[],purchases:purchases||[],cash_bank_transactions:r.transactions,
      exchange_settlements:[],refunds:[],website_visits:[]});
   }
   if(kind==='cash'){const a=await accountRpcV69('read',{p_kind:'cash'},key,deps.fetcher);if(!object(a)||!Array.isArray(a.transactions))throw Error('INVALID_RECEIPTS');return reply({...common,transactions:[...r.transactions,...a.transactions],unallocatedPaidToday:r.unallocatedPaidToday});}
   if(kind==='check')return reply({...common,connected:true,profit:null,profitError:'Historical costs need reconciliation. New bill storage is connected.'});
   return reply({...common,accounts:r.sales.filter(s=>Number(s.due_amount)>0).map(s=>({id:s.id,customer_name:s.customer_name,customer_phone:s.customer_phone,current_balance:s.due_amount,__ncs_legacy_snapshot:false})),transactions:[],reminder_logs:[]});
  }catch{return reply({ok:false,error:'SUPABASE_RESTART_REPORT_UNAVAILABLE'},503);}
 };
}
