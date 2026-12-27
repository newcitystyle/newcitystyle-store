import 'server-only';
import { ownerSessionValid } from '@/lib/ncs-neon-vercel-owner-session';
import { requireRecoveryAdmin } from '@/lib/ncs-recovery-admin-server';
import { makeRestartReportV62 } from '@/lib/ncs-restart-report-v62';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const GET=makeRestartReportV62({
 authorized:async r=>ownerSessionValid(r)||(/^Bearer\s+\S+$/i.test(r.headers.get('authorization')||'')&&(await requireRecoveryAdmin(r)).ok),
 key:()=>process.env.SUPABASE_SERVICE_ROLE_KEY||process.env.SUPABASE_SERVICE_KEY||'',
});
