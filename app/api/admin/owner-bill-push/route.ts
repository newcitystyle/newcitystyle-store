import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OWNER_EMAIL = "badri.nsv@gmail.com";
const NO_STORE = { "Cache-Control": "no-store, max-age=0", Vary: "Authorization" };

type SubscriptionInput = {
  endpoint?: string;
  keys?: { p256dh?: string; auth?: string };
};

function clean(value: unknown, max = 500) {
  return String(value ?? "").trim().slice(0, max);
}

function serverClients() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !anon || !service) throw new Error("Supabase server configuration is incomplete.");
  const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  return { auth, admin };
}

async function ownerContext(request: NextRequest) {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  if (!token) return null;
  const { auth, admin } = serverClients();
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data.user || clean(data.user.email).toLowerCase() !== OWNER_EMAIL) return null;
  return { admin, ownerEmail: OWNER_EMAIL };
}

function getVapid() {
  const publicKey = process.env.NEXT_PUBLIC_NCS_VAPID_PUBLIC_KEY?.trim() || "";
  const privateKey = process.env.NCS_VAPID_PRIVATE_KEY?.trim() || "";
  const subject = process.env.NCS_VAPID_SUBJECT?.trim() || "mailto:badri.nsv@gmail.com";
  if (!publicKey || !privateKey) throw new Error("Owner Web Push keys are not configured.");
  webpush.setVapidDetails(subject, publicKey, privateKey);
}

export async function GET(request: NextRequest) {
  try {
    const ctx = await ownerContext(request);
    if (!ctx) return NextResponse.json({ ok: false, error: "Owner authentication required." }, { status: 403, headers: NO_STORE });
    const { count, error } = await ctx.admin.from("ncs_owner_web_push_subscriptions")
      .select("id", { count: "exact", head: true }).eq("owner_email", ctx.ownerEmail).eq("is_active", true);
    if (error) throw error;
    return NextResponse.json({ ok: true, enabled: (count || 0) > 0, devices: count || 0,
      configured: Boolean(process.env.NEXT_PUBLIC_NCS_VAPID_PUBLIC_KEY && process.env.NCS_VAPID_PRIVATE_KEY) }, { headers: NO_STORE });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Unable to read push status." }, { status: 500, headers: NO_STORE });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await ownerContext(request);
    if (!ctx) return NextResponse.json({ ok: false, error: "Owner authentication required." }, { status: 403, headers: NO_STORE });
    const body = await request.json() as { action?: string; subscription?: SubscriptionInput; sale?: Record<string, unknown> };

    if (body.action === "subscribe") {
      const sub = body.subscription;
      const endpoint = clean(sub?.endpoint, 3000);
      const p256dh = clean(sub?.keys?.p256dh, 500);
      const auth = clean(sub?.keys?.auth, 500);
      if (!endpoint.startsWith("https://") || !p256dh || !auth) {
        return NextResponse.json({ ok: false, error: "Invalid browser push subscription." }, { status: 400, headers: NO_STORE });
      }
      const { error } = await ctx.admin.from("ncs_owner_web_push_subscriptions").upsert({
        owner_email: ctx.ownerEmail, endpoint, p256dh, auth,
        user_agent: clean(request.headers.get("user-agent"), 1000),
        platform: clean(body.sale ? "web" : request.headers.get("x-ncs-platform"), 40),
        is_active: true, last_seen_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      }, { onConflict: "endpoint" });
      if (error) throw error;
      return NextResponse.json({ ok: true, enabled: true }, { headers: NO_STORE });
    }

    if (body.action === "test-push") {
      getVapid();
      const { data: devices, error: deviceError } = await ctx.admin.from("ncs_owner_web_push_subscriptions")
        .select("id,endpoint,p256dh,auth").eq("owner_email", ctx.ownerEmail).eq("is_active", true);
      if (deviceError) throw deviceError;
      if (!devices?.length) return NextResponse.json({ ok: true, sent: 0, failed: 0, reason: "No owner phone is subscribed." }, { headers: NO_STORE });

      const testId = `test-${Date.now()}`;
      const payload = JSON.stringify({
        kind: "ncs_owner_bill",
        test: true,
        title: "NEW CITY STYLE • TEST ALERT",
        body: "This is a notification test. No bill was created.",
        url: "/admin/dashboard?owner-push-test=1",
        invoiceNumber: testId,
        customerName: "TEST ALERT — NO BILL CREATED",
        totalAmount: 0,
        paidAmount: 0,
        dueAmount: 0,
        paymentMethod: "TEST",
        items: [],
        createdAt: new Date().toISOString(),
      });
      const results = await Promise.allSettled(devices.map(async (device) => {
        try {
          await webpush.sendNotification(
            { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
            payload,
            { TTL: 60, urgency: "high" },
          );
        } catch (error) {
          const statusCode = (error as { statusCode?: number })?.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            await ctx.admin.from("ncs_owner_web_push_subscriptions")
              .update({ is_active: false, updated_at: new Date().toISOString() }).eq("id", device.id);
          }
          throw error;
        }
      }));
      const sent = results.filter((result) => result.status === "fulfilled").length;
      const failed = results.length - sent;
      console.info("NCS_OWNER_BILL_PUSH_TEST_DELIVERY", { sent, failed, activeDevices: devices.length });
      return NextResponse.json({ ok: true, sent, failed }, { headers: NO_STORE });
    }

    if (body.action !== "bill-created" || !body.sale) {
      return NextResponse.json({ ok: false, error: "Unsupported owner push action." }, { status: 400, headers: NO_STORE });
    }

    const sale = body.sale;
    const saleId = clean(sale.saleId, 100);
    const invoice = clean(sale.invoiceNumber, 100);
    const total = Number(sale.totalAmount);
    if (!saleId || !invoice || !Number.isFinite(total) || total < 0) {
      return NextResponse.json({ ok: false, error: "Confirmed bill identifiers and amount are required." }, { status: 400, headers: NO_STORE });
    }

    const { data: saved, error: saleError } = await ctx.admin.from("pos_sales")
      .select("id,invoice_number,total_amount,is_deleted,sale_status")
      .eq("id", saleId).eq("invoice_number", invoice).maybeSingle();
    if (saleError) throw saleError;
    if (!saved || saved.is_deleted || Math.abs(Number(saved.total_amount || 0) - total) > 0.02) {
      return NextResponse.json({ ok: false, error: "Bill verification failed; notification was not sent." }, { status: 409, headers: NO_STORE });
    }

    getVapid();
    const { data: devices, error: deviceError } = await ctx.admin.from("ncs_owner_web_push_subscriptions")
      .select("id,endpoint,p256dh,auth").eq("owner_email", ctx.ownerEmail).eq("is_active", true);
    if (deviceError) throw deviceError;
    if (!devices?.length) return NextResponse.json({ ok: true, sent: 0, reason: "No owner phone is subscribed." }, { headers: NO_STORE });

    console.info("NCS_OWNER_BILL_PUSH_VERIFIED", {
      invoiceNumber: invoice,
      activeDevices: devices.length,
      saleId,
    });

    const payload = JSON.stringify({
      kind: "ncs_owner_bill",
      title: "NEW CITY STYLE • BILL CONFIRMED",
      body: clean(sale.body, 180) || `${invoice} • ₹${Math.round(total).toLocaleString("en-IN")}`,
      url: "/admin/dashboard?owner-bill=" + encodeURIComponent(invoice),
      invoiceNumber: invoice,
      customerName: clean(sale.customerName, 100) || "Walk-in Customer",
      totalAmount: total,
      paidAmount: Number(sale.paidAmount || 0),
      dueAmount: Number(sale.dueAmount || 0),
      paymentMethod: clean(sale.paymentMethod, 30),
      items: Array.isArray(sale.items) ? sale.items.slice(0, 12) : [],
      profit: sale.profit && typeof sale.profit === "object" ? sale.profit : null,
      createdAt: new Date().toISOString(),
    });
    const results = await Promise.allSettled(devices.map(async (device) => {
      try {
        await webpush.sendNotification({ endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } }, payload, { TTL: 60, urgency: "high" });
      } catch (error) {
        const statusCode = (error as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await ctx.admin.from("ncs_owner_web_push_subscriptions").update({ is_active: false, updated_at: new Date().toISOString() }).eq("id", device.id);
        }
        throw error;
      }
    }));
    const sent = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.length - sent;
    console.info("NCS_OWNER_BILL_PUSH_DELIVERY", {
      invoiceNumber: invoice,
      sent,
      failed,
    });
    return NextResponse.json({ ok: true, sent, failed }, { headers: NO_STORE });
  } catch (error) {
    console.error("NCS owner bill push failed:", error);
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Owner notification failed." }, { status: 500, headers: NO_STORE });
  }
}
