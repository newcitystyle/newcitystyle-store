import "server-only";
import { ownerSessionValid } from "@/lib/ncs-neon-vercel-owner-session";
import { requireRecoveryAdmin } from "@/lib/ncs-recovery-admin-server";
import { makeLiveAccountsV69 } from "@/lib/ncs-live-accounts-v69";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function authorized(request: Request): Promise<boolean> {
  if (ownerSessionValid(request)) return true;
  if (!/^Bearer\s+\S+$/i.test(request.headers.get("authorization") || "")) {
    return false;
  }
  try {
    return (await requireRecoveryAdmin(request)).ok;
  } catch {
    return false;
  }
}

function serviceKey(): string {
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_KEY ||
    ""
  );
}

const handler = makeLiveAccountsV69({
  authorized,
  key: serviceKey,
});

export { handler as GET, handler as POST, handler as PATCH };
