/** Fixed-table, read-only recovery reader. Imported by the owner-only server route. */
export type HistoryRowV59 = Record<string, unknown>;
export type HistoryDependenciesV59 = {
  authorized: (request: Request) => Promise<boolean>;
  serviceKey: () => string;
  fetcher?: typeof fetch;
};
const responseHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  Vary: "Cookie, Authorization",
  "X-Content-Type-Options": "nosniff",
};
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: responseHeaders });
const fail = (error: string, status = 503) => reply({ ok: false, error }, status);
const project = "https://uskpoaszucenqxlzgmcy.supabase.co";

async function readAll(
  table: "pos_sales" | "pos_sale_items", saleId: string | null,
  key: string, fetcher: typeof fetch,
): Promise<HistoryRowV59[]> {
  const maximum = table === "pos_sales" ? 10000 : 1000;
  const rows: HistoryRowV59[] = [];
  const seen = new Set<string>();
  let expected: number | null = null;
  for (let page = 0; page < 80; page++) {
    const url = new URL("/rest/v1/rpc/ncs_recovery_sales_history_v59", project);
    url.searchParams.set("p_kind", table === "pos_sales" ? "sales" : "items");
    url.searchParams.set("p_offset", String(rows.length));
    url.searchParams.set("p_limit", "250");
    if (saleId) url.searchParams.set("p_sale_id", saleId);
    const headers: Record<string, string> = {
      apikey: key, Accept: "application/json", "Accept-Profile": "public",
    };
    if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
    const response = await fetcher(url, {
      method: "GET", headers, cache: "no-store", redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("SUPABASE_HISTORY_READ_FAILED");
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("SUPABASE_HISTORY_INVALID_RESPONSE");
    const result = payload as Record<string, unknown>;
    const total = result.total;
    if (typeof total !== "number" || !Number.isSafeInteger(total) || total < 0 || total > maximum || result.source !== "SUPABASE_RECOVERED_OCT12_V59") throw new Error("SUPABASE_HISTORY_COUNT_UNAVAILABLE");
    if (expected !== null && expected !== total) throw new Error("SUPABASE_HISTORY_CHANGED_RETRY_REFRESH");
    expected = total;
    const batch = result.rows;
    if (!Array.isArray(batch) || batch.length > 250 || rows.length + batch.length > total) throw new Error("SUPABASE_HISTORY_INVALID_RESPONSE");
    for (const value of batch) {
      if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("SUPABASE_HISTORY_INVALID_ROW");
      const row = value as HistoryRowV59;
      const id = String(row.id ?? "");
      if (!id || seen.has(id)) throw new Error("SUPABASE_HISTORY_CHANGED_RETRY_REFRESH");
      if (saleId && String(row.sale_id) !== saleId) throw new Error("SUPABASE_HISTORY_INVALID_ROW");
      seen.add(id); rows.push(row);
    }
    if (rows.length === total) return rows;
    if (!batch.length) throw new Error("SUPABASE_HISTORY_INCOMPLETE_RESPONSE");
  }
  throw new Error("SUPABASE_HISTORY_TOO_LARGE");
}

export function makeHistoryHandlerV59(dependencies: HistoryDependenciesV59) {
  return async function GET(request: Request): Promise<Response> {
    if (request.method !== "GET") return fail("METHOD_NOT_ALLOWED", 405);
    try {
      if (!(await dependencies.authorized(request))) return fail("OWNER_LOGIN_REQUIRED", 401);
    } catch { return fail("OWNER_LOGIN_REQUIRED", 401); }
    const url = new URL(request.url);
    const kind = url.searchParams.get("kind") || "sales";
    if (kind !== "sales" && kind !== "items") return fail("INVALID_KIND", 400);
    const id = kind === "items" ? url.searchParams.get("sale") || "" : null;
    if (id !== null && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return fail("INVALID_SALE_ID", 400);
    const key = dependencies.serviceKey().trim();
    if (!key) return fail("SUPABASE_SERVER_KEY_MISSING");
    try {
      const rows = await readAll(kind === "items" ? "pos_sale_items" : "pos_sales", id, key, dependencies.fetcher || fetch);
      if (kind === "items") return reply({ ok: true, source: "SUPABASE_RECOVERED_HISTORY_V59", items: rows, revision: 0 });
      const sales = rows.map(row => ({ ...row,
        __ncs_cloud_snapshot: true, __ncs_cloud_epoch: false,
        __ncs_supabase_recovery: true,
      }));
      return reply({
        ok: true, source: "SUPABASE_RECOVERED_HISTORY_V59", sales,
        counts: { snapshot: sales.length, newOnline: 0 },
        latestAvailableAt: rows[0]?.created_at ?? null,
        historicalReconciliationPending: true, completenessVerified: false,
        warning: "Stored Supabase records only. Missing Neon records and later payment changes have not been reconciled. Recorded dues are not verified current balances.",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      return fail(/^SUPABASE_HISTORY_[A-Z_]+$/.test(message) ? message : "SUPABASE_HISTORY_TEMPORARILY_UNAVAILABLE");
    }
  };
}
