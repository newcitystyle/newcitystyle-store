import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ADMIN_EMAIL = "badri.nsv@gmail.com";

function serverClient(key: string) {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    process.env.SUPABASE_URL?.trim();

  if (!url) throw new Error("Supabase URL is not configured.");

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization") || "";
    const accessToken = authorization.startsWith("Bearer ")
      ? authorization.slice(7).trim()
      : "";

    if (!accessToken) {
      return NextResponse.json(
        { ok: false, error: "Admin session is missing. Sign in again." },
        { status: 401 },
      );
    }

    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
    const serviceRoleKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
      process.env.SUPABASE_SERVICE_KEY?.trim();

    if (!anonKey || !serviceRoleKey) {
      return NextResponse.json(
        { ok: false, error: "Supabase server credentials are not configured." },
        { status: 500 },
      );
    }

    const authClient = serverClient(anonKey);
    const { data: userData, error: authError } =
      await authClient.auth.getUser(accessToken);

    if (
      authError ||
      !userData.user ||
      userData.user.email?.trim().toLowerCase() !== ADMIN_EMAIL
    ) {
      return NextResponse.json(
        { ok: false, error: "Only the NEW CITY STYLE administrator can record customer payments." },
        { status: 403 },
      );
    }

    let body: { payment?: Record<string, unknown> };
    try {
      body = (await request.json()) as { payment?: Record<string, unknown> };
    } catch {
      return NextResponse.json(
        { ok: false, error: "Invalid payment request." },
        { status: 400 },
      );
    }

    if (!body.payment || typeof body.payment !== "object") {
      return NextResponse.json(
        { ok: false, error: "Payment details are missing." },
        { status: 400 },
      );
    }

    const adminClient = serverClient(serviceRoleKey);
    const { data, error } = await adminClient.rpc(
      "ncs_account_commit_v69",
      { p: body.payment },
    );

    if (error) {
      console.error("V69 customer payment commit failed:", error);
      return NextResponse.json(
        { ok: false, error: error.message || "Unable to save customer payment." },
        { status: 400 },
      );
    }

    const result = (data || {}) as Record<string, unknown>;
    return NextResponse.json(result, {
      status: result.ok === true ? 200 : 400,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Customer payment API error:", error);
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Unable to save customer payment.",
      },
      { status: 500 },
    );
  }
}
