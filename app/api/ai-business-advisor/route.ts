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
    `నమోదైన వివరాలు: ఈరోజు అమ్మకాలు ${money(s.todaySales)}, ఈ నెల అమ్మకాలు ${money(s.monthSales)}, గత 30 రోజుల నమోదైన స్థూల లాభం ${money(s.grossProfit30d)}.`,
  ];
  if (s.todayProfit < 0 || s.grossProfit30d < 0) {
    lines.push("నమోదైన లాభం నెగటివ్‌లో ఉంది. కొనుగోలు ధరలు, అమ్మకపు ధరలు, డిస్కౌంట్లను పరిశీలించి ఖర్చులు తగ్గించే మార్గాలను చూడండి.");
  } else if (s.profitMargin30d > 0 && s.profitMargin30d < 15) {
    lines.push(`గత 30 రోజుల నమోదైన లాభ మార్జిన్ ${s.profitMargin30d.toFixed(1)}% మాత్రమే. తక్కువ మార్జిన్ ఉన్న ఉత్పత్తుల ధరలు, డిస్కౌంట్లను పరిశీలించండి.`);
  } else if (s.grossProfit30d > 0) {
    lines.push(`గత 30 రోజుల నమోదైన లాభ మార్జిన్ ${s.profitMargin30d.toFixed(1)}%. మెరుగైన మార్జిన్ ఉన్న ఉత్పత్తులకు ప్రాధాన్యం ఇవ్వండి.`);
  }
  if (s.lowStockProducts > 0) lines.push(`తక్కువ స్టాక్‌గా గుర్తించిన ఉత్పత్తులు ${s.lowStockProducts}. మళ్లీ కొనుగోలు నిర్ణయం తీసుకునే ముందు అమ్మకాల వేగం, మిగిలిన స్టాక్‌ను పరిశీలించండి.`);
  if (s.receivables > 0) lines.push(`కస్టమర్ బకాయిలు ${money(s.receivables)}. గడువు దాటిన బకాయిలకు మర్యాదపూర్వక రిమైండర్లు పంపే ప్రణాళిక చేయండి.`);
  if (s.payables > 0) lines.push(`సప్లయర్ చెల్లించాల్సిన మొత్తం ${money(s.payables)}. గడువు తేదీలు, నగదు ప్రవాహాన్ని బట్టి చెల్లింపులు ప్రణాళిక చేయండి.`);
  if (s.pendingOrders > 0) lines.push(`పెండింగ్ ఆన్‌లైన్ ఆర్డర్లు ${s.pendingOrders}. ఆలస్యం కాకుండా వాటి స్థితిని పరిశీలించండి.`);
  if (s.monthExpenses > s.monthSales && s.monthSales > 0) lines.push("ఈ నెల ఖర్చులు అమ్మకాల కంటే ఎక్కువగా కనిపిస్తున్నాయి. ఖర్చులను విభాగాల వారీగా సమీక్షించండి.");
  if (lines.length === 1) lines.push("రోజువారీ అమ్మకాలు, మార్జిన్లు, స్టాక్ కదలికలను ప్రతి వారం పోల్చండి. ఒక్క రోజు వివరాల ఆధారంగా పెద్ద నిర్ణయాలు తీసుకోకండి.");
  lines.push("ఇవి నమోదైన వివరాల ఆధారంగా ఇచ్చిన సూచనలు మాత్రమే. అంచనాలను నిర్ధారిత వాస్తవాలుగా భావించవద్దు.");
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
              { role: "system", content: "You are the private business advisor for NEW CITY STYLE, an Indian clothing retailer. Reply only in natural Telugu script. Do not use English sentences. Keep product names, standard abbreviations, and currency figures unchanged when necessary. Analyse only the supplied business metrics. Give concise, practical, prioritized suggestions. Never invent facts, claim certainty from incomplete data, or recommend changing bills, stock, payments, dues or accounting records. Do not make financial transactions. Explicitly distinguish registered gross profit from operating profit. Avoid investment advice." },
              { role: "user", content: `QUESTION: ${question}\nREGISTERED BUSINESS SNAPSHOT: ${JSON.stringify(snapshot)}\nReturn the complete answer in Telugu script.` },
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
