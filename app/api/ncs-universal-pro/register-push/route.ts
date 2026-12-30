import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OWNER_EMAIL = "badri.nsv@gmail.com";
const TRUSTED_ORIGIN = "https://www.newcitystyle.store";
const DEVICE_HEADER = "ncs-universal-pro-android";
const NO_STORE = { "Cache-Control": "no-store, max-age=0", Vary: "Authorization, Origin" };

function clean(value: unknown, max = 200) {
  return String(value ?? "").trim().slice(0, max);
}

function clients(token: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anon) throw new Error("Supabase authentication configuration is incomplete.");

  const auth = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const ownerDb = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  return { auth, ownerDb };
}

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function POST(request: NextRequest) {
  try {
    if (request.headers.get("origin") !== TRUSTED_ORIGIN) {
      return json({ ok: false, error: "UNTRUSTED_ORIGIN" }, 403);
    }

    if (request.headers.get("x-ncs-native-owner-device") !== DEVICE_HEADER) {
      return json({ ok: false, error: "UNTRUSTED_DEVICE" }, 403);
    }

    if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
      return json({ ok: false, error: "JSON_REQUIRED" }, 415);
    }

    const token = request.headers.get("authorization")?.match(/^Bearer\\s+(.+)$/i)?.[1]?.trim() ?? "";
    if (token.length < 40 || token.length > 8192) {
      return json({ ok: false, error: "OWNER_AUTH_REQUIRED" }, 401);
    }

    const body = await request.json() as { fcmToken?: unknown; deviceName?: unknown };
    const fcmToken = clean(body.fcmToken, 4096);
    const deviceName = clean(body.deviceName, 120) || "Universal Pro Android";

    if (fcmToken.length < 40 || /\\s/.test(fcmToken)) {
      return json({ ok: false, error: "INVALID_FCM_TOKEN" }, 400);
    }

    const { auth, ownerDb } = clients(token);
    const { data, error } = await auth.auth.getUser(token);
    if (error || !data.user || clean(data.user.email, 320).toLowerCase() !== OWNER_EMAIL) {
      return json({ ok: false, error: "OWNER_AUTH_REQUIRED" }, 401);
    }

    const now = new Date().toISOString();
    const { error: writeError } = await ownerDb.from("owner_push_devices").upsert(
      {
        owner_user_id: data.user.id,
        fcm_token: fcmToken,
        platform: "android",
        device_name: deviceName,
        is_active: true,
        updated_at: now,
      },
      { onConflict: "fcm_token" },
    );

    if (writeError) {
      console.error("NCS_UNIVERSAL_PRO_PUSH_REGISTER_DB_ERROR", {
        code: writeError.code,
        message: writeError.message,
      });
      return json({ ok: false, error: "OWNER_PUSH_REGISTRATION_FAILED" }, 503);
    }

    console.info("NCS_UNIVERSAL_PRO_PUSH_REGISTERED", {
      ownerUserId: data.user.id,
      platform: "android",
    });
    return json({ ok: true, registered: true });
  } catch (error) {
    console.error("NCS_UNIVERSAL_PRO_PUSH_REGISTRATION_UNAVAILABLE", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return json({ ok: false, error: "OWNER_PUSH_REGISTRATION_UNAVAILABLE" }, 503);
  }
}

export async function GET() {
  return json({ ok: true, route: "NCS Universal Pro Owner Push Registration" }, 200);
}
