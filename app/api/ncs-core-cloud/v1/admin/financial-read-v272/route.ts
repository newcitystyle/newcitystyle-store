import "server-only";
import { ownerSessionValid } from "@/lib/ncs-neon-vercel-owner-session";
import { requireRecoveryAdmin } from "@/lib/ncs-recovery-admin-server";
import { accountRpcV69 } from "@/lib/ncs-live-accounts-v69";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store",
  "Vary": "Cookie, Authorization",
  "X-Content-Type-Options": "nosniff",
};

const reply = (value: unknown, status = 200) =>
  Response.json(value, { status, headers });

async function authorized(request: Request): Promise<boolean> {
  if (ownerSessionValid(request)) return true;
  if (!/^Bearer\\s+\\S+$/i.test(request.headers.get("authorization") || "")) {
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
  ).trim();
}

export async function GET(request: Request) {
  if (!(await authorized(request))) {
    return reply({ ok: false, error: "V272_OWNER_AUTH_REQUIRED" }, 401);
  }

  const kind = new URL(request.url).searchParams.get("kind");
  if (kind !== "dues" && kind !== "suppliers") {
    return reply({ ok: false, error: "V272_INVALID_KIND" }, 422);
  }

  const key = serviceKey();
  if (!key) {
    return reply({ ok: false, error: "V272_SUPABASE_SERVER_KEY_MISSING" }, 503);
  }

  try {
    const value = await accountRpcV69("read", { p_kind: kind }, key);
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return reply({ ok: false, error: "V272_INVALID_CLOUD_PAYLOAD" }, 503);
    }
    const result = value as Record<string, unknown>;
    if (result.ok !== true || result.source !== "SUPABASE_ACCOUNTS_V69") {
      return reply({ ok: false, error: "V272_CLOUD_LEDGER_NOT_VERIFIED" }, 503);
    }
    const required = kind === "suppliers"
      ? ["suppliers", "purchases", "payments"]
      : ["accounts", "transactions"];
    if (required.some((field) => !Array.isArray(result[field]))) {
      return reply({ ok: false, error: "V272_INCOMPLETE_CLOUD_LEDGER" }, 503);
    }
    return reply(result);
  } catch (error) {
    console.error(
      "V272_FINANCIAL_READ_FAILED",
      kind,
      error instanceof Error ? error.message : "UNKNOWN",
    );
    return reply({ ok: false, error: "V272_CLOUD_FINANCIAL_READ_FAILED" }, 503);
  }
}
