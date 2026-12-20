import "server-only";
import { NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ownerSessionValid } from "@/lib/ncs-neon-vercel-owner-session";
import { requireRecoveryAdmin } from "@/lib/ncs-recovery-admin-server";
import { makeHistoryHandlerV59 } from "@/lib/ncs-supabase-history-v59";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const H = {
  "Cache-Control": "private, no-store, max-age=0",
  "Vary": "Cookie, Authorization",
  "X-Content-Type-Options": "nosniff",
};
const output = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: H });
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
type Row = Record<string, unknown>;
const object = (v: unknown): v is Row =>
  !!v && typeof v === "object" && !Array.isArray(v);

async function authorized(req: Request): Promise<boolean> {
  try {
    if (ownerSessionValid(req)) return true;
    if (!/^Bearer\s+\S+$/i.test(req.headers.get("authorization") || "")) return false;
    return (await requireRecoveryAdmin(req)).ok === true;
  } catch {
    return false;
  }
}

function db() {
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_KEY?.trim() ||
    "";
  if (!key) throw new Error("SUPABASE_SERVER_KEY_MISSING");
  return createClient(
    "https://uskpoaszucenqxlzgmcy.supabase.co",
    key,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}

const legacyGET = makeHistoryHandlerV59({
  authorized,
  serviceKey: () =>
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_KEY ||
    "",
});

async function readArchive(c: ReturnType<typeof db>, kind: "sales" | "items", id: string) {
  const { data, error } = await c.rpc("ncs_recovery_sales_history_v59", {
    p_kind: kind,
    p_sale_id: id,
    p_offset: 0,
    p_limit: 250,
  });
  if (error) throw new Error("SUPABASE_ARCHIVE_READ_FAILED");
  if (!object(data) || data.source !== "SUPABASE_RECOVERED_OCT12_V59" ||
      !Array.isArray(data.rows) || typeof data.total !== "number" ||
      data.total !== data.rows.length) {
    throw new Error("SUPABASE_ARCHIVE_DETAIL_INVALID");
  }
  return data.rows as Row[];
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const kind = url.searchParams.get("kind") || "sales";

  // Keep the existing read-only sales/items endpoints unchanged.
  if (kind !== "detail") return legacyGET(req);

  if (!(await authorized(req))) {
    return output({ ok: false, error: "OWNER_LOGIN_REQUIRED" }, 401);
  }

  const id = url.searchParams.get("sale") || "";
  if (!UUID.test(id)) return output({ ok: false, error: "INVALID_SALE_ID" }, 400);

  try {
    const c = db();
    const [sales, items, auditResult] = await Promise.all([
      readArchive(c, "sales", id),
      readArchive(c, "items", id),
      c.rpc("ncs_recovery_v59_list_sale_changes", { p_sale_id: id }),
    ]);

    if (sales.length !== 1 || String(sales[0].id || "").toLowerCase() !== id.toLowerCase()) {
      return output({ ok: false, error: "ARCHIVE_SALE_NOT_FOUND" }, 404);
    }
    if (auditResult.error || !object(auditResult.data) ||
        auditResult.data.ok !== true || !Array.isArray(auditResult.data.changes)) {
      throw new Error("RECOVERY_AUDIT_READ_FAILED");
    }

    const changes = auditResult.data.changes as Row[];
    const sale: Row = { ...sales[0] };
    for (const change of changes) {
      if (change.action === "edit" && object(change.patch)) {
        if (typeof change.patch.customer_name === "string") {
          sale.customer_name = change.patch.customer_name;
        }
        if (typeof change.patch.customer_phone === "string") {
          sale.customer_phone = change.patch.customer_phone;
        }
      }
    }

    const cancelled = changes.some(x => x.action === "delete");
    return output({
      ok: true,
      source: "RECOVERY_V59",
      sale,
      items,
      changes,
      cancelled,
      verifiedStock: false,
      warning: "Recovered archive is immutable. Customer-only edits are audit overlays. Cancellation is pending reconciliation; stock, cash and dues are not changed.",
    });
  } catch (e) {
    console.error("NCS_V59_DETAIL", e instanceof Error ? e.message : "UNKNOWN");
    return output({ ok: false, error: e instanceof Error ? e.message : "ARCHIVE_DETAIL_FAILED" }, 503);
  }
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(req.url).host) {
        return output({ ok: false, error: "SAME_ORIGIN_REQUIRED" }, 403);
      }
    } catch {
      return output({ ok: false, error: "INVALID_ORIGIN" }, 403);
    }
  }

  if (!(await authorized(req))) {
    return output({ ok: false, error: "OWNER_LOGIN_REQUIRED" }, 401);
  }

  let rawBody = "";
  const reader = req.body?.getReader();
  if (!reader) return output({ ok: false, error: "INVALID_JSON" }, 400);

  let byteLength = 0;
  const decoder = new TextDecoder();
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      byteLength += part.value.byteLength;
      if (byteLength > 5000) {
        try { await reader.cancel(); } catch {}
        return output({ ok: false, error: "PAYLOAD_TOO_LARGE" }, 413);
      }
      rawBody += decoder.decode(part.value, { stream: true });
    }
    rawBody += decoder.decode();
  } catch {
    return output({ ok: false, error: "INVALID_JSON" }, 400);
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return output({ ok: false, error: "INVALID_JSON" }, 400);
  }
  if (!object(body)) return output({ ok: false, error: "INVALID_PAYLOAD" }, 400);

  const id = String(body.id || "");
  const requestId = String(body.requestId || "");
  const invoice = String(body.confirmInvoice || "").trim();
  const action = String(body.action || "");

  if (!UUID.test(id) || !UUID.test(requestId) || !invoice || invoice.length > 120) {
    return output({ ok: false, error: "INVALID_SALE_OR_CONFIRMATION" }, 400);
  }

  let patch: Row;
  let rpcAction: "edit" | "delete";

  if (action === "edit_customer") {
    const name = String(body.customerName ?? "").trim();
    const phone = String(body.customerPhone ?? "").trim();
    if (name.length < 2 || name.length > 120 || phone.length > 30 ||
        (phone && !/^[0-9+\-\s()]+$/.test(phone))) {
      return output({ ok: false, error: "INVALID_CUSTOMER_DETAILS" }, 400);
    }
    patch = { customer_name: name, customer_phone: phone };
    rpcAction = "edit";
  } else if (action === "cancel") {
    patch = { cancelled: true, reason: "owner_cancelled_from_v91" };
    rpcAction = "delete";
  } else {
    return output({ ok: false, error: "UNSUPPORTED_V59_ACTION" }, 400);
  }

  try {
    const c = db();

    // Re-read the immutable archive and verify invoice before appending a change.
    const sales = await readArchive(c, "sales", id);
    if (sales.length !== 1 || String(sales[0].id || "").toLowerCase() !== id.toLowerCase()) {
      return output({ ok: false, error: "ARCHIVE_SALE_NOT_FOUND" }, 404);
    }
    if (String(sales[0].invoice_number || "").trim() !== invoice) {
      return output({ ok: false, error: "INVOICE_CONFIRMATION_MISMATCH" }, 409);
    }

    const { data: audit, error: auditError } = await c.rpc(
      "ncs_recovery_v59_list_sale_changes", { p_sale_id: id }
    );
    if (auditError || !object(audit) || audit.ok !== true || !Array.isArray(audit.changes)) {
      throw new Error("RECOVERY_AUDIT_READ_FAILED");
    }

    const prior = audit.changes as Row[];
    if (rpcAction === "delete" && prior.some(x => x.action === "delete")) {
      return output({
        ok: true,
        alreadyRecorded: true,
        cancelled: true,
        archivePreserved: true,
        stockChanged: false,
        financialLedgersChanged: false,
      });
    }

    const { data, error } = await c.rpc("ncs_recovery_v59_append_sale_change", {
      p_sale_id: id,
      p_action: rpcAction,
      p_patch: patch,
      p_request_id: requestId,
      p_actor_label: "owner-session",
    });

    if (error) throw new Error("RECOVERY_CHANGE_APPEND_FAILED");
    if (!object(data) || data.ok !== true || data.archivePreserved !== true ||
        data.stockChanged !== false || data.financialLedgersChanged !== false) {
      throw new Error("RECOVERY_CHANGE_NOT_CONFIRMED");
    }

    return output({
      ...data,
      cancelled: rpcAction === "delete",
      overlayOnly: true,
      message: rpcAction === "delete"
        ? "Cancellation recorded for review. No stock, cash or dues changed."
        : "Customer correction recorded in audit history. Original archive remains unchanged.",
    });
  } catch (e) {
    console.error("NCS_V59_CHANGE", e instanceof Error ? e.message : "UNKNOWN");
    return output({
      ok: false,
      error: e instanceof Error ? e.message : "RECOVERY_CHANGE_FAILED",
      retry: "Refresh the invoice and audit history before retrying.",
    }, 409);
  }
}