import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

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

const OWNER_EMAIL = "badri.nsv@gmail.com";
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
  const q = question.toLowerCase();
  const asksSales = /sales|అమ్మక|విక్రయ|revenue/.test(q);
  const asksProfit = /profit|లాభ|margin|మార్జిన్/.test(q);
  const asksStock = /stock|inventory|స్టాక్|సరుకు|కొనుగోలు/.test(q);
  const asksDues = /due|dues|బాకీ|వసూలు|receivable|payable|supplier|సప్లయర్/.test(q);
  const asksOrders = /order|ఆర్డర్/.test(q);
  const asksDailyPlan = /daily business strategy|today.s business action plan|రోజువారీ వ్యాపార ప్రణాళిక|ఈరోజు వ్యాపార ప్రణాళిక/.test(q);
  const lines: string[] = [];
  lines.push(`నమోదైన వివరాలు: ఈరోజు అమ్మకాలు ${money(s.todaySales)}, ఈ నెల అమ్మకాలు ${money(s.monthSales)}, గత 30 రోజుల నమోదైన స్థూల లాభం ${money(s.grossProfit30d)}.`);

  if (asksDailyPlan) {
    lines.push("ఈరోజు వ్యాపార ప్రణాళిక — అందుబాటులో ఉన్న నమోదైన వివరాల ఆధారంగా:");
    const priorities: Array<{ score: number; text: string }> = [];
    if (s.lowStockProducts > 0) priorities.push({ score: 1, text: `స్టాక్: తక్కువ స్టాక్‌గా నమోదైన ${s.lowStockProducts} ఉత్పత్తుల భౌతిక నిల్వను ముందుగా తనిఖీ చేయండి. వేగంగా అమ్ముడయ్యే సైజులు/వేరియంట్లకే ప్రాధాన్యం ఇవ్వండి.` });
    if (s.receivables > 0) priorities.push({ score: 2, text: `కస్టమర్ బాకీలు: ${money(s.receivables)} రావాల్సి ఉంది. పాత బాకీల జాబితా చూసి, మర్యాదపూర్వకంగా చెల్లింపు తేదీ నిర్ధారించండి.` });
    if (s.pendingOrders > 0) priorities.push({ score: 3, text: `ఆన్‌లైన్ ఆర్డర్లు: ${s.pendingOrders} పెండింగ్‌లో ఉన్నాయి. చెల్లింపు, స్టాక్, డెలివరీ వివరాలు పరిశీలించండి.` });
    if (s.payables > 0) priorities.push({ score: 4, text: `సప్లయర్ బాకీలు: ${money(s.payables)} చెల్లించాల్సి ఉంది. గడువు తేదీలు, నగదు లభ్యతను పరిశీలించండి.` });
    if (s.monthExpenses > s.monthSales && s.monthSales > 0) priorities.push({ score: 5, text: "ఖర్చుల తనిఖీ: ఈ నెల నమోదైన ఖర్చులు అమ్మకాల కంటే ఎక్కువగా ఉన్నాయి. ఖర్చుల వర్గాలు, తప్పు లేదా డూప్లికేట్ నమోదులు ఉన్నాయేమో రికార్డులతో తనిఖీ చేయండి." });
    if (s.grossProfit30d > 0 && s.profitMargin30d < 20) priorities.push({ score: 6, text: `లాభ మార్జిన్: గత 30 రోజుల నమోదైన స్థూల లాభ మార్జిన్ ${s.profitMargin30d.toFixed(1)}%. ఎక్కువగా అమ్ముడయ్యే వస్తువుల కొనుగోలు ధర, డిస్కౌంట్ వివరాలను పరిశీలించండి; ధరలను వెంటనే మార్చవద్దు.` });
    if (s.trackedBills > 0) priorities.push({ score: 7, text: `బిల్లుల ధృవీకరణ: డాష్‌బోర్డ్‌లో ${s.trackedBills} బిల్లులు మాత్రమే ట్రాక్ అవుతున్నాయి. ఈరోజు బిల్లుల సంఖ్యను POS/సేల్స్ హిస్టరీతో సరిపోల్చండి.` });
    priorities.push({ score: 8, text: "అమ్మకాల చర్య: గత 7 రోజుల అమ్మకాల జాబితాలో టాప్ ఉత్పత్తులను గుర్తించి, వాటి సైజులు/రంగులు అందుబాటులో ఉన్నాయో తనిఖీ చేసి ప్రదర్శనలో ముందుకు తీసుకురండి." });
    priorities.push({ score: 9, text: "కస్టమర్ చర్య: ఈరోజు వచ్చిన కస్టమర్ల ప్రశ్నలు, కొనుగోలు చేయకుండా వెళ్లిన వారి కారణాలను సిబ్బందితో నమోదు చేసి రేపటి ప్రదర్శన/సేవ మెరుగుపరచండి." });
    priorities.push({ score: 10, text: "రోజు ముగింపు తనిఖీ: నగదు, UPI/కార్డు వసూళ్లు, POS బిల్లుల మొత్తాలను సంబంధిత రికార్డులతో సరిపోల్చండి; తేడా ఉంటే కారణం తెలుసుకునే వరకు లెక్కలు మార్చవద్దు." });
    priorities.push({ score: 11, text: "కస్టమర్ అనుభవం: కొత్త కలెక్షన్, సరైన సైజులు, ధరల ట్యాగులు స్పష్టంగా ఉన్నాయో షోరూమ్‌లో ఒకసారి పరిశీలించండి." });
    priorities.push({ score: 12, text: "రేపటి సిద్ధత: రేపు అవసరమయ్యే సైజులు/వేరియంట్ల జాబితా తయారు చేసి, భౌతిక స్టాక్ ధృవీకరణ తర్వాత మాత్రమే కొనుగోలు అవసరాన్ని నిర్ణయించండి." });
    priorities.sort((a, b) => a.score - b.score).slice(0, 5).forEach((item, index) => lines.push(`${index + 1}. ${item.text}`));
    lines.push("రోజు ముగింపులో అమ్మకాలు, నమోదైన లాభం, వసూళ్లను మళ్లీ సమీక్షించండి. ఇవి సూచనలు మాత్రమే; ఏ లావాదేవీని ఆటోమేటిక్‌గా మార్చవు.");
  }
  if (asksSales) {
    lines.push(`అమ్మకాల పరిశీలన: ఈ నెల అమ్మకాలు ${money(s.monthSales)}. రోజువారీ అమ్మకాల రికార్డులను గత నెలతో పోల్చండి. ఎక్కువగా అమ్ముడైన ఉత్పత్తులు, నెమ్మదిగా కదులుతున్న ఉత్పత్తులను విడిగా గుర్తించి, వేగంగా అమ్ముడయ్యే వాటికి ప్రదర్శన స్థలం ఇవ్వండి.`);
  }
  if (asksProfit) {
    lines.push(`లాభ పరిశీలన: గత 30 రోజుల నమోదైన స్థూల లాభం ${money(s.grossProfit30d)}, మార్జిన్ ${s.profitMargin30d.toFixed(1)}%. ఇది నిర్వహణ లాభం కాదు. తక్కువ మార్జిన్ ఉన్న వస్తువుల కొనుగోలు ధర, డిస్కౌంట్, అమ్మకపు ధరలను బిల్లుల రికార్డులతో ధృవీకరించండి.`);
    if (s.todayProfit < 0 || s.grossProfit30d < 0) lines.push("హెచ్చరిక: నమోదైన లాభం నెగటివ్‌లో ఉంది. ధరలు లేదా ఖర్చులపై మార్పు చేసే ముందు సంబంధిత బిల్లులు, కొనుగోలు ధరలను పరిశీలించండి.");
  }
  if (asksStock) {
    lines.push(`స్టాక్ పరిశీలన: తక్కువ స్టాక్‌గా గుర్తించిన ఉత్పత్తులు ${s.lowStockProducts}. అమ్మకాల వేగం, భౌతిక స్టాక్, సరఫరాదారు లభ్యతను ధృవీకరించిన తర్వాత మాత్రమే కొనుగోలు నిర్ణయం తీసుకోండి.`);
  }
  if (asksDues) {
    lines.push(`బాకీల పరిశీలన: కస్టమర్ల నుంచి రావాల్సింది ${money(s.receivables)}; సప్లయర్లకు చెల్లించాల్సింది ${money(s.payables)}. ముందుగా గడువు దాటిన కస్టమర్ బాకీల జాబితాను పరిశీలించి, సరఫరాదారులతో చెల్లింపు గడువులను నిర్ధారించండి.`);
  }
  if (asksOrders) {
    lines.push(`ఆర్డర్ల పరిశీలన: పెండింగ్ ఆన్‌లైన్ ఆర్డర్లు ${s.pendingOrders}. ప్రతి ఆర్డర్ చెల్లింపు, స్టాక్ లభ్యత, డెలివరీ వివరాలను ధృవీకరించి తదుపరి చర్య నిర్ణయించండి.`);
  }
  if (!asksSales && !asksProfit && !asksStock && !asksDues && !asksOrders) {
    if (s.lowStockProducts > 0) lines.push(`మొదటి ప్రాధాన్యం: తక్కువ స్టాక్‌గా గుర్తించిన ${s.lowStockProducts} ఉత్పత్తులను పరిశీలించండి.`);
    if (s.pendingOrders > 0) lines.push(`రెండవ ప్రాధాన్యం: ${s.pendingOrders} పెండింగ్ ఆన్‌లైన్ ఆర్డర్ల స్థితిని సమీక్షించండి.`);
    if (s.receivables > 0) lines.push(`మూడవ ప్రాధాన్యం: ${money(s.receivables)} కస్టమర్ బాకీల వసూలు ప్రణాళికను రూపొందించండి.`);
    if (s.payables > 0) lines.push(`சப்ளయర్ చెల్లింపులు: ${money(s.payables)}. నగదు ప్రవాహం, గడువు తేదీలను పరిశీలించండి.`);
    if (s.monthExpenses > s.monthSales && s.monthSales > 0) lines.push("ఈ నెల ఖర్చులు అమ్మకాల కంటే ఎక్కువగా కనిపిస్తున్నాయి. ఖర్చుల నమోదును విభాగాల వారీగా పరిశీలించండి.");
  }
  if (lines.length === 1) lines.push("ఈ సమయంలో స్పష్టమైన హెచ్చరిక కనిపించడం లేదు. రోజువారీ అమ్మకాలు, మార్జిన్, స్టాక్ కదలికలను వారానికి ఒకసారి పోల్చండి.");
  lines.push("తదుపరి చిన్న అడుగు: సంబంధిత వివరాల జాబితాను తెరిచి రికార్డులతో సరిపోల్చండి; నిర్ధారణ లేకుండా బిల్లులు లేదా లెక్కల్లో మార్పులు చేయవద్దు.");
  lines.push("ఇవి అందుబాటులో ఉన్న నమోదైన వివరాల ఆధారంగా ఇచ్చిన సూచనలు మాత్రమే; పూర్తి లెక్కల ఆడిట్ కాదు.");
  return lines.join("\n\n");
}

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
    if (!token) return NextResponse.json({ success: false, error: "Admin sign-in required." }, { status: 401 });

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
    if (!supabaseUrl || !anonKey) return NextResponse.json({ success: false, error: "Authentication service is not configured." }, { status: 500 });

    const authClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !authData.user) {
      return NextResponse.json({ success: false, error: "Admin session expired. Please sign in again." }, { status: 401 });
    }
    if ((authData.user.email || "").trim().toLowerCase() !== OWNER_EMAIL) {
      return NextResponse.json({ success: false, error: "This business advisor is restricted to the store owner." }, { status: 403 });
    }

    const contentLength = Number(request.headers.get("content-length") || 0);
    if (Number.isFinite(contentLength) && contentLength > 16_384) {
      return NextResponse.json({ success: false, error: "Business question payload is too large." }, { status: 413 });
    }

    // Enforce the limit on the actual body too; Content-Length can be absent or untrusted.
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 16_384) {
      return NextResponse.json({ success: false, error: "Business question payload is too large." }, { status: 413 });
    }

    let body: { question?: string; snapshot?: unknown };
    try {
      body = JSON.parse(rawBody) as { question?: string; snapshot?: unknown };
    } catch {
      return NextResponse.json({ success: false, error: "Invalid business question request." }, { status: 400 });
    }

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
              { role: "system", content: "You are the private business advisor for NEW CITY STYLE, an Indian clothing retailer. Reply only in natural Telugu script. Do not use English sentences. Keep product names, standard abbreviations, and currency figures unchanged when necessary. Analyse only the supplied business metrics. Answer the exact question first, then give up to three numbered practical actions ordered by urgency. If a metric is unavailable, say so. Keep the answer concise and use clear headings. Never invent facts, claim certainty from incomplete data, or recommend changing bills, stock, payments, dues or accounting records. Do not make financial transactions. Explicitly distinguish registered gross profit from operating profit. Avoid investment advice." },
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
        const asksDailyPlan = /daily business strategy|today.s business action plan|రోజువారీ వ్యాపార ప్రణాళిక|ఈరోజు వ్యాపార ప్రణాళిక/.test(question.toLowerCase());
        const numberedActions = generated?.match(/(?:^|\n)\s*[1-5][.)]\s+/g)?.length || 0;
        const dailyPlanIsComplete = !asksDailyPlan || numberedActions >= 5;
        if (aiResponse.ok && payload.success === true && generated && dailyPlanIsComplete) {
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
