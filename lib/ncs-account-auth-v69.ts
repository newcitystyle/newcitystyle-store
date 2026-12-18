import 'server-only';
import { ownerSessionValid } from '@/lib/ncs-neon-vercel-owner-session';
import { requireRecoveryAdmin } from '@/lib/ncs-recovery-admin-server';
export async function accountAuthorizedV69(r:Request){if(ownerSessionValid(r))return true;if(!/^Bearer\s+\S+$/i.test(r.headers.get('authorization')||''))return false;try{return(await requireRecoveryAdmin(r)).ok}catch{return false}}
export function accountKeyV69(){return process.env.SUPABASE_SERVICE_ROLE_KEY||process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_KEY||''}
