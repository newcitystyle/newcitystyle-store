import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Snapshot = {
  todaySales: number;
  monthSales: number;
  todayProfit: number;
  margin: number;
  grossProfit30d: number;
  profitMargin30d: number;
  receivables: number;
  payables: number;
  lowStockProducts: number;
  pendingOrders: number;
  monthExpenses: number;
  monthPurchases: number;
  trackedBills: number;
};

const MODEL = process.env.CLOUDFLARE_AI_MODEL?.trim() || "@cf/meta/llama-3.1-8b-instruct-fast";

function safeNumber(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.min(parsed, 1_000_000_000_000)) : 0;
}

function safeSignedNumber(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(-1_000_000_000_000, Math.min(parsed, 1_000_000_000_000)) : 0;
}

function normalizeSnapshot(value: unknown): Snapshot {
  const raw = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return {
    todaySales: safeNumber(raw.todaySales),
    monthSales: safeNumber(raw.monthSales),
    todayProfit: safeSignedNumber(raw.todayProfit),
    margin: safeSignedNumber(raw.margin),
    grossProfit30d: safeSignedNumber(raw.grossProfit30d),
    profitMargin30d: safeSignedNumber(raw.profitMargin30d),
    receivables: safeNumber(raw.receivables),
    payables: safeNumber(raw.payables),
    lowStockProducts: safeNumber(raw.lowStockProducts),
    pendingOrders: safeNumber(raw.pendingOrders),
    monthExpenses: safeNumber(raw.monthExpenses),
    monthPurchases: safeNumber(raw.monthPurchases),
    trackedBills: safeNumber(raw.trackedBills),
  };
}

function money(value: number) {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function smartFallback(question: string, s: Snapshot) {
  const lines = [
    `Recorded metrics: today sales ${money(s.todaySales)}, month sales ${money(s.monthSales)}, and recorded gross profit for the last 30 days ${money(s.grossProfit30d)}.`,
  ];
  if (s.todayProfit < 0 || s.grossProfit30d < 0) {
    lines.push("Recorded profit is negative. Review purchase costs, selling prices, and discounts, and identify opportunities to reduce expenses.");
  } else if (s.profitMargin30d > 0 && s.profitMargin30d < 15) {
    lines.push(`The recorded profit margin for the last 30 days is only ${s.profitMargin30d.toFixed(1)}%. Review prices and discounts on low-margin products.`);
  } else if (s.grossProfit30d > 0) {
    lines.push(`The recorded profit margin for the last 30 days is ${s.profitMargin30d.toFixed(1)}%. Prioritize products with stronger margins.`);
  }
  if (s.lowStockProducts > 0) lines.push(`Products flagged as low stock: ${s.lowStockProducts}. Review sales velocity and remaining stock before making replenishment decisions.`);
  if (s.receivables > 0) lines.push(`Customer dues total ${money(s.receivables)}. Plan polite reminders for overdue balances.`);
  if (s.payables > 0) lines.push(`Supplier payables total ${money(s.payables)}. Plan payments based on due dates and cash flow.`);
  if (s.pendingOrders > 0) lines.push(`Pending online orders: ${s.pendingOrders}. Review their status to avoid delays.`);
  if (s.monthExpenses > s.monthSales && s.monthSales > 0) lines.push("This month’s expenses appear higher than sales. Review expenses by category.");
  if (lines.length === 1) lines.push("Compare daily sales, margins, and inventory movement every week. Avoid major decisions based on a single day of data.");
  lines.push("These are suggestions based on recorded metrics only. Do not treat estimates or unknown details as confirmed facts.");
  return lines.join("\n\n");
}

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
    if (!token) return NextResponse.json({ success: false, error: "Admin sign-in required." }, { status: 401 });

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
    if (!supabaseUrl || !anonKey) return NextResponse.json({ success: false, error: "Authentication service is not configured." }, { status: 500 });

    const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!authResponse.ok) return NextResponse.json({ success: false, error: "Admin session expired. Please sign in again." }, { status: 401 });

    const body = await request.json() as { question?: string; snapshot?: unknown };
    const question = String(body.question || "").trim();
    if (question.length < 2 || question.length > 500) return NextResponse.json({ success: false, error: "Question must be between 2 and 500 characters." }, { status: 400 });

    const snapshot = normalizeSnapshot(body.snapshot);
    let answer = "";
    let mode: "ai" | "smart-fallback" = "smart-fallback";
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
    const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();

    if (accountId && apiToken) {
      try {
        const aiResponse = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${MODEL}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${apiToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [
              { role: "system", content: "You are the private business advisor for NEW CITY STYLE, an Indian clothing retailer. Reply in clear, natural English. Analyse only the supplied business metrics. Give concise, practical, prioritized suggestions. Never invent facts, claim certainty from incomplete data, or recommend changing bills, stock, payments, dues or accounting records. Do not make financial transactions. Explicitly distinguish registered gross profit from operating profit. Avoid investment advice." },
              { role: "user", content: `QUESTION: ${question}\nREGISTERED BUSINESS SNAPSHOT: ${JSON.stringify(snapshot)}\nReturn a helpful answer in English.` },
            ],
            max_tokens: 500,
            temperature: 0.2,
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(18000),
        });
        const payload = await aiResponse.json() as { success?: boolean; result?: { response?: string }; errors?: Array<{ message?: string }> };
        const generated = payload.result?.response?.trim();
        if (aiResponse.ok && payload.success === true && generated) {
          answer = generated;
          mode = "ai";
        }
      } catch {
        // Safe local fallback below when the provider is unavailable.
      }
    }

    if (!answer) answer = smartFallback(question, snapshot);
    return NextResponse.json({ success: true, answer, mode, model: mode === "ai" ? MODEL : null }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ success: false, error: "Unable to analyse the business snapshot." }, { status: 500 });
  }
}
