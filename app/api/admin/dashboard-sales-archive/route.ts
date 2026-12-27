import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OWNER_EMAIL = "badri.nsv@gmail.com";
const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  Vary: "Authorization",
};

type SalesArchiveRow = {
  id: string;
  invoice_number?: string | null;
  total_amount?: number | string | null;
  created_at?: string | null;
  is_deleted?: boolean | null;
  source?: string | null;
};

export async function GET(request: Request) {
  try {
    const authorization = request.headers.get("authorization") || "";
    const accessToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();

    if (!accessToken) {
      return NextResponse.json(
        { ok: false, error: "Owner authentication is required." },
        { status: 401, headers: NO_STORE_HEADERS },
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return NextResponse.json(
        { ok: false, error: "Sales archive server configuration is incomplete." },
        { status: 500, headers: NO_STORE_HEADERS },
      );
    }

    const authClient = createClient(supabaseUrl, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const { data: authData, error: authError } =
      await authClient.auth.getUser(accessToken);

    if (
      authError ||
      !authData.user ||
      (authData.user.email || "").trim().toLowerCase() !== OWNER_EMAIL
    ) {
      return NextResponse.json(
        { ok: false, error: "This sales archive is restricted to the store owner." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const [archiveResult, v60Result] = await Promise.all([
      adminClient.rpc("ncs_dashboard_three_month_archive_v1"),
      adminClient.rpc("ncs_v91_list_v60"),
    ]);

    if (archiveResult.error) {
      console.error("NCS historical sales archive read failed:", archiveResult.error);
      return NextResponse.json(
        { ok: false, error: "Unable to read the historical sales archive." },
        { status: 502, headers: NO_STORE_HEADERS },
      );
    }

    if (v60Result.error) {
      console.error("NCS V60 sales archive read failed:", v60Result.error);
      return NextResponse.json(
        { ok: false, error: "Unable to read V60 cloud bills." },
        { status: 502, headers: NO_STORE_HEADERS },
      );
    }

    const archiveRows = Array.isArray(archiveResult.data)
      ? (archiveResult.data as SalesArchiveRow[])
      : [];
    const v60Rows = Array.isArray(v60Result.data)
      ? (v60Result.data as SalesArchiveRow[])
      : [];

    return NextResponse.json(
      {
        ok: true,
        archiveRows,
        v60Rows,
        counts: {
          archive: archiveRows.length,
          v60: v60Rows.length,
        },
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    console.error("NCS owner sales archive API failed:", error);
    return NextResponse.json(
      { ok: false, error: "Unable to load owner sales archive data." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
