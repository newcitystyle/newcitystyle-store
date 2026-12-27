"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import NcsAiBusinessAdvisor from "@/components/admin/NcsAiBusinessAdvisor";
import NcsSalesForecastEngine from "@/components/admin/NcsSalesForecastEngine";

type Product = {
  id: string | number;
  name?: string | null;
  product_name?: string | null;
  title?: string | null;
  price?: number | string | null;
  stock?: number | string | null;
  category?: string | null;
  created_at?: string | null;
};

type ProductVariant = {
  id: number;
  product_id: number;
  stock?: number | string | null;
  reserved_stock?: number | string | null;
  is_active?: boolean | null;
};

type OrderItem = {
  name?: string;
  quantity?: number | string;
  price?: number | string;
  item_total?: number | string;
};

type Order = {
  id: string | number;
  created_at?: string | null;
  customer_name?: string | null;
  email?: string | null;
  phone?: string | null;
  total_amount?: number | string | null;
  order_status?: string | null;
  status?: string | null;
  payment_status?: string | null;
  payment_method?: string | null;
  items?: OrderItem[] | string | null;
};

type WebsiteVisit = {
  id: string | number;
  visitor_id?: string | null;
  session_id?: string | null;
  page_path?: string | null;
  source?: string | null;
  medium?: string | null;
  campaign?: string | null;
  device_type?: string | null;
  browser?: string | null;
  event_type?: string | null;
  event_value?: number | string | null;
  visited_at?: string | null;
  metadata?: Record<string, unknown> | null;
};

type V60SalesRow = {
  id: string;
  invoice_number?: string | null;
  total_amount?: number | string | null;
  created_at?: string | null;
  is_deleted?: boolean | null;
  source?: string | null;
};

type PosSale = {
  id: string;
  invoice_number?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  sale_status?: string | null;
  payment_method?: string | null;
  total_amount?: number | string | null;
  paid_amount?: number | string | null;
  due_amount?: number | string | null;
  is_deleted?: boolean | null;
  created_at?: string | null;
};

type Expense = {
  id: string;
  expense_date: string;
  category_name?: string | null;
  amount?: number | string | null;
  payment_method?: string | null;
  is_deleted?: boolean | null;
};

type CreditAccount = {
  id: string;
  customer_name?: string | null;
  customer_phone?: string | null;
  current_balance?: number | string | null;
  next_due_date?: string | null;
  is_active?: boolean | null;
};

type Supplier = {
  id: number;
  supplier_name?: string | null;
  phone?: string | null;
  current_balance?: number | string | null;
  is_active?: boolean | null;
};

type Purchase = {
  id: string;
  purchase_number?: string | null;
  supplier_name?: string | null;
  purchase_date?: string | null;
  total_amount?: number | string | null;
  paid_amount?: number | string | null;
  due_amount?: number | string | null;
  purchase_status?: string | null;
  deleted_at?: string | null;
};

type CashBankTransaction = {
  id: string;
  transaction_date: string;
  account_type?: string | null;
  direction?: "in" | "out" | null;
  amount?: number | string | null;
  is_deleted?: boolean | null;
};

type ExchangeSettlement = {
  id: string;
  sale_id?: string | null;
  returned_value?: number | string | null;
  exchange_value?: number | string | null;
  difference_amount?: number | string | null;
  settlement_direction?: "collect" | "refund" | "even" | string | null;
  settlement_method?: string | null;
  settlement_status?: string | null;
  created_at?: string | null;
};

type PosRefund = {
  id: number | string;
  sale_id?: string | null;
  refund_method?: string | null;
  amount?: number | string | null;
  refund_status?: string | null;
  refunded_at?: string | null;
  created_at?: string | null;
};

type DashboardStats = {
  totalProducts: number;
  totalOrders: number;
  totalCustomers: number;
  websiteRevenue: number;
  pendingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  lowStockProducts: number;
};

type GoogleBusinessStatus = {
  connected: boolean;
  googleApiReady: boolean;
  loading: boolean;
  refreshing: boolean;
  status?: number | null;
  error?: string | null;
  accountCount?: number;
  rating?: number | null;
  totalReviews?: number | null;
};


type AppDownloadDay = {
  key: string;
  label: string;
  downloads: number;
};

type AppDownloadSource = {
  source: string;
  downloads: number;
};

type AppDownloadStats = {
  totalDownloads: number;
  todayDownloads: number;
  uniqueVisitors: number;
  last7DaysDownloads: number;
  daily: AppDownloadDay[];
  sources: AppDownloadSource[];
  loading: boolean;
  refreshing: boolean;
  error?: string | null;
};

const emptyAppDownloadStats: AppDownloadStats = {
  totalDownloads: 0,
  todayDownloads: 0,
  uniqueVisitors: 0,
  last7DaysDownloads: 0,
  daily: [],
  sources: [],
  loading: true,
  refreshing: false,
  error: null,
};


type ProfitVariantSummaryRow = {
  variant_id: number;
  product_id: number;
  current_stock: number | null;
  weighted_purchase_cost: number | null;
  sold_30d: number | null;
  revenue_30d: number | null;
  money_blocked: number | null;
};

type ProfitVariantIdentityRow = {
  id: number;
  product_id: number;
  variant_name?: string | null;
  sku?: string | null;
};

type ProfitProductIdentityRow = {
  id: number;
  sku?: string | null;
};

type TodayOwnerProfitAlertRow = {
  id: number;
  alert_type: "LOW_PROFIT" | "LOSS_SALE" | "BILL_PROFIT_SUMMARY" | string;
  invoice_number?: string | null;
  registered_revenue?: number | string | null;
  registered_purchase_cost?: number | string | null;
  bill_profit?: number | string | null;
  profit_per_unit?: number | string | null;
  margin_percent?: number | string | null;
  final_bill_amount?: number | string | null;
  created_at?: string | null;
};

type VisitorStats = {
  todayVisitors: number;
  sevenDayVisitors: number;
  thirtyDayVisitors: number;
  totalUniqueVisitors: number;
  totalPageViews: number;
};
type TrafficSourceMetric = {
  key: string;
  label: string;
  visitors: number;
  productViews: number;
  addToCarts: number;
  checkouts: number;
  purchases: number;
  revenue: number;
  conversionRate: number;
};

type DeviceMetric = {
  key: string;
  label: string;
  visitors: number;
};

type CampaignMetric = {
  name: string;
  visitors: number;
  purchases: number;
  revenue: number;
};

type TodayTrafficAnalytics = {
  uniqueVisitors: number;
  sessions: number;
  pageViews: number;
  productViews: number;
  addToCarts: number;
  checkouts: number;
  checkoutContinues: number;
  purchases: number;
  purchaseRevenue: number;
  conversionRate: number;
  sourceMetrics: TrafficSourceMetric[];
  deviceMetrics: DeviceMetric[];
  campaigns: CampaignMetric[];
};

function normalizeTrafficSource(value?: string | null) {
  const source = String(value || "")
    .trim()
    .toLowerCase();

  if (!source) return "untracked";

  if (
    source === "facebook" ||
    source === "fb" ||
    source.includes("facebook.com") ||
    source.includes("fb.com")
  ) {
    return "facebook";
  }

  if (
    source === "instagram" ||
    source === "ig" ||
    source.includes("instagram.com")
  ) {
    return "instagram";
  }

  if (
    source === "google" ||
    source.includes("google.")
  ) {
    return "google";
  }

  if (
    source === "x" ||
    source === "twitter" ||
    source.includes("x.com") ||
    source.includes("twitter.com") ||
    source.includes("t.co")
  ) {
    return "x";
  }

  if (
    source === "direct" ||
    source === "(direct)"
  ) {
    return "direct";
  }

  return "other";
}

function trafficSourceLabel(source: string) {
  switch (source) {
    case "facebook":
      return "Facebook";
    case "instagram":
      return "Instagram";
    case "google":
      return "Google";
    case "x":
      return "X / Twitter";
    case "direct":
      return "Direct";
    case "other":
      return "Other";
    default:
      return "Untracked";
  }
}

function normalizeDeviceType(value?: string | null) {
  const device = String(value || "")
    .trim()
    .toLowerCase();

  if (device === "mobile") return "mobile";
  if (device === "tablet") return "tablet";
  if (device === "desktop") return "desktop";
  return "unknown";
}

function isPageViewEvent(visit: WebsiteVisit) {
  const eventType = String(visit.event_type || "")
    .trim()
    .toLowerCase();

  // Old rows were created before event_type existed, so blank = legacy page view.
  return !eventType || eventType === "page_view";
}

function isVisitOnOrAfter(
  visit: WebsiteVisit,
  startDate: Date,
) {
  if (!visit.visited_at) return false;

  const visitDate = new Date(visit.visited_at);

  return (
    !Number.isNaN(visitDate.getTime()) &&
    visitDate >= startDate
  );
}

function uniqueVisitorCountForRows(rows: WebsiteVisit[]) {
  return new Set(
    rows
      .map((row) => String(row.visitor_id || "").trim())
      .filter(Boolean),
  ).size;
}

function uniqueSessionCountForRows(rows: WebsiteVisit[]) {
  return new Set(
    rows
      .map((row) => String(row.session_id || "").trim())
      .filter(Boolean),
  ).size;
}


type SalesPoint = {
  key: string;
  label: string;
  amount: number;
};

const ROYAL_BLUE = "#6D4DFF";
const DEEP_BLUE = "#24114A";
const GOLD = "#D4AF37";
const IVORY = "#F8F4EC";

function toNumber(value: number | string | null | undefined) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatCurrency(value: number, digits = 0) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: digits,
  }).format(value);
}

function getProductName(product: Product) {
  return (
    product.name ||
    product.product_name ||
    product.title ||
    "Untitled Product"
  );
}

function getOrderStatus(order: Order) {
  return order.order_status || order.status || "Pending";
}

function parseOrderItems(order: Order): OrderItem[] {
  if (!order.items) return [];
  if (Array.isArray(order.items)) return order.items;

  try {
    const parsed = JSON.parse(order.items);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatDate(value?: string | null) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function startOfLocalDay(date = new Date()) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    0,
    0,
    0,
    0,
  );
}

function startOfMonth(date = new Date()) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    1,
    0,
    0,
    0,
    0,
  );
}

function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function isSuccessfulSale(sale: PosSale) {
  if (sale.is_deleted === true) {
    return false;
  }

  const status = (sale.sale_status || "completed")
    .trim()
    .toLowerCase();

  return ![
    "cancelled",
    "void",
    "refunded",
    "deleted",
  ].includes(status);
}

function salePaidAmount(sale: PosSale) {
  const total = Math.max(0, toNumber(sale.total_amount));
  const paid = toNumber(sale.paid_amount);
  return Math.max(0, paid || total);
}

function getUniqueVisitorCount(
  visits: WebsiteVisit[],
  startDate?: Date,
) {
  const ids = visits
    .filter((visit) => {
      if (!startDate) return true;
      if (!visit.visited_at) return false;
      const visitDate = new Date(visit.visited_at);
      return (
        !Number.isNaN(visitDate.getTime()) &&
        visitDate >= startDate
      );
    })
    .map((visit) => visit.visitor_id)
    .filter(
      (id): id is string =>
        typeof id === "string" &&
        id.trim().length > 0,
    );

  return new Set(ids).size;
}

export default function AdminDashboardPage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [visits, setVisits] = useState<WebsiteVisit[]>([]);
  const [posSales, setPosSales] = useState<PosSale[]>([]);
  const [v60Sales, setV60Sales] = useState<V60SalesRow[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [creditAccounts, setCreditAccounts] = useState<CreditAccount[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [cashTransactions, setCashTransactions] =
    useState<CashBankTransaction[]>([]);
  const [exchangeSettlements, setExchangeSettlements] =
    useState<ExchangeSettlement[]>([]);
  const [posRefunds, setPosRefunds] = useState<PosRefund[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [liveNow, setLiveNow] = useState(() => new Date());
  const [dataUpdatedAt, setDataUpdatedAt] = useState<Date | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [visitorError, setVisitorError] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [salesRange, setSalesRange] = useState<7 | 14 | 30>(30);
  const [showDashboardDetails, setShowDashboardDetails] = useState(false);
  const [businessWatchTab, setBusinessWatchTab] = useState<
    "dues" | "suppliers" | "stock"
  >("dues");
  const [googleBusiness, setGoogleBusiness] =
    useState<GoogleBusinessStatus>({
      connected: false,
      googleApiReady: false,
      loading: true,
      refreshing: false,
      status: null,
      error: null,
      accountCount: 0,
      rating: null,
      totalReviews: null,
    });


  const [appDownloads, setAppDownloads] =
    useState<AppDownloadStats>(emptyAppDownloadStats);

  const [profitVariantRows, setProfitVariantRows] = useState<ProfitVariantSummaryRow[]>([]);
  const [profitVariantIdentityRows, setProfitVariantIdentityRows] = useState<ProfitVariantIdentityRow[]>([]);
  const [profitProductIdentityRows, setProfitProductIdentityRows] = useState<ProfitProductIdentityRow[]>([]);
  const [profitSummaryLoading, setProfitSummaryLoading] = useState(true);
  const [todayOwnerProfitRows, setTodayOwnerProfitRows] =
    useState<TodayOwnerProfitAlertRow[]>([]);
  const [todayOwnerProfitLoading, setTodayOwnerProfitLoading] =
    useState(true);


  const loadGoogleBusinessStatus = useCallback(
    async (showRefresh = false) => {
      setGoogleBusiness((current) => ({
        ...current,
        loading: showRefresh ? current.loading : true,
        refreshing: showRefresh,
      }));

      try {
        const response = await fetch("/api/google-business/status", {
          method: "GET",
          cache: "no-store",
        });

        const data = await response.json();

        setGoogleBusiness((current) => ({
          ...current,
          connected: Boolean(data?.connected),
          googleApiReady: Boolean(data?.googleApiReady),
          loading: false,
          refreshing: false,
          status: Number.isFinite(Number(data?.status))
            ? Number(data.status)
            : response.status,
          error: typeof data?.error === "string" ? data.error : null,
          accountCount:
            typeof data?.accountCount === "number" ? data.accountCount : 0,
          rating: typeof data?.rating === "number" ? data.rating : null,
          totalReviews:
            typeof data?.totalReviews === "number"
              ? data.totalReviews
              : null,
        }));
      } catch (error) {
        console.error("Unable to load Google Business status:", error);

        setGoogleBusiness((current) => ({
          ...current,
          loading: false,
          refreshing: false,
          error: "Unable to check Google Business connection.",
        }));
      }
    },
    [],
  );

  const loadAppDownloadStats = useCallback(
    async (showRefresh = false) => {
      setAppDownloads((current) => ({
        ...current,
        loading: showRefresh ? current.loading : true,
        refreshing: showRefresh,
        error: null,
      }));

      try {
        const response = await fetch("/api/admin/app-downloads/stats", {
          method: "GET",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data?.ok) {
          throw new Error(
            typeof data?.error === "string"
              ? data.error
              : "Unable to load app download analytics.",
          );
        }

        setAppDownloads({
          totalDownloads: Number(data.totalDownloads || 0),
          todayDownloads: Number(data.todayDownloads || 0),
          uniqueVisitors: Number(data.uniqueVisitors || 0),
          last7DaysDownloads: Number(data.last7DaysDownloads || 0),
          daily: Array.isArray(data.daily) ? data.daily : [],
          sources: Array.isArray(data.sources) ? data.sources : [],
          loading: false,
          refreshing: false,
          error: null,
        });
      } catch (error) {
        console.error("Unable to load app download analytics:", error);

        setAppDownloads((current) => ({
          ...current,
          loading: false,
          refreshing: false,
          error: "Unable to load app download analytics.",
        }));
      }
    },
    [],
  );


  const loadProfitSummary = useCallback(async () => {
    setProfitSummaryLoading(true);

    try {
      const [intelligenceResult, variantIdentityResult, productIdentityResult] =
        await Promise.all([
          supabase
            .from("ncs_variant_intelligence_v2")
            .select(
              "variant_id,product_id,current_stock,weighted_purchase_cost,sold_30d,revenue_30d,money_blocked",
            )
            .limit(1000),
          supabase
            .from("product_variants")
            .select("id,product_id,variant_name,sku")
            .limit(5000),
          supabase
            .from("products")
            .select("id,sku")
            .limit(5000),
        ]);

      if (intelligenceResult.error) throw intelligenceResult.error;
      if (variantIdentityResult.error) throw variantIdentityResult.error;
      if (productIdentityResult.error) throw productIdentityResult.error;

      setProfitVariantRows(
        (intelligenceResult.data || []) as ProfitVariantSummaryRow[],
      );
      setProfitVariantIdentityRows(
        (variantIdentityResult.data || []) as ProfitVariantIdentityRow[],
      );
      setProfitProductIdentityRows(
        (productIdentityResult.data || []) as ProfitProductIdentityRow[],
      );
    } catch (error) {
      console.info("Unable to load Profit Intelligence summary:", error);
      setProfitVariantRows([]);
      setProfitVariantIdentityRows([]);
      setProfitProductIdentityRows([]);
    } finally {
      setProfitSummaryLoading(false);
    }
  }, []);


  const loadTodayOwnerProfit = useCallback(async () => {
    setTodayOwnerProfitLoading(true);

    try {
      const todayIso = startOfLocalDay().toISOString();

      const { data, error } = await supabase
        .from("owner_profit_alerts")
        .select(
          "id,alert_type,invoice_number,registered_revenue,registered_purchase_cost,bill_profit,profit_per_unit,margin_percent,final_bill_amount,created_at",
        )
        .gte("created_at", todayIso)
        .order("created_at", { ascending: false })
        .limit(1000);

      if (error) throw error;

      setTodayOwnerProfitRows(
        (data || []) as TodayOwnerProfitAlertRow[],
      );
    } catch (error) {
      console.info(
        "Unable to load today's owner profit snapshot:",
        error,
      );
      setTodayOwnerProfitRows([]);
    } finally {
      setTodayOwnerProfitLoading(false);
    }
  }, []);

  const loadDashboard = useCallback(
    async (showRefresh = false, silent = false) => {
      if (showRefresh) setRefreshing(true);
      else if (!silent) setLoading(true);

      setErrorMessage("");
      setVisitorError("");

      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw userError;

        if (!user) {
          router.replace("/admin/login");
          return;
        }

        setAdminEmail(user.email || "");

        const [
          productsResult,
          variantsResult,
          ordersResult,
          visitsResult,
          posSalesResult,
          expensesResult,
          creditResult,
          suppliersResult,
          purchasesResult,
          cashTransactionsResult,
          exchangeSettlementsResult,
          posRefundsResult,
        ] = await Promise.all([
          supabase
            .from("products")
            .select("*")
            .order("created_at", { ascending: false }),

          supabase
            .from("product_variants")
            .select(
              "id,product_id,stock,reserved_stock,is_active",
            )
            .eq("is_active", true),

          supabase
            .from("orders")
            .select("*")
            .order("created_at", { ascending: false }),

          supabase
            .from("website_visits")
            .select(
              "id,visitor_id,session_id,page_path,source,medium,campaign,device_type,browser,event_type,event_value,visited_at,metadata",
            )
            .order("visited_at", { ascending: false })
            .limit(10000),

          supabase
            .from("pos_sales")
            .select(
              "id,invoice_number,customer_name,customer_phone,sale_status,payment_method,total_amount,paid_amount,due_amount,is_deleted,created_at",
            )
            .eq("is_deleted", false)
            .order("created_at", { ascending: false })
            .limit(5000),

          supabase
            .from("expenses")
            .select(
              "id,expense_date,category_name,amount,payment_method,is_deleted",
            )
            .eq("is_deleted", false)
            .order("expense_date", { ascending: false })
            .limit(5000),

          supabase.rpc("ncs_account_read_v69", { p_kind: "dues" }),

          supabase
            .from("suppliers")
            .select(
              "id,supplier_name,phone,current_balance,is_active",
            )
            .eq("is_active", true)
            .order("current_balance", { ascending: false }),

          supabase
            .from("purchases")
            .select(
              "id,purchase_number,supplier_name,purchase_date,total_amount,paid_amount,due_amount,purchase_status,deleted_at",
            )
            .is("deleted_at", null)
            .order("purchase_date", { ascending: false })
            .limit(5000),

          supabase
            .from("cash_bank_transactions")
            .select(
              "id,transaction_date,account_type,direction,amount,is_deleted",
            )
            .eq("is_deleted", false)
            .order("transaction_date", { ascending: false })
            .limit(5000),

          supabase
            .from("pos_exchange_settlements")
            .select(
              "id,sale_id,returned_value,exchange_value,difference_amount,settlement_direction,settlement_method,settlement_status,created_at",
            )
            .order("created_at", { ascending: false })
            .limit(5000),

          supabase
            .from("pos_refunds")
            .select(
              "id,sale_id,refund_method,amount,refund_status,refunded_at,created_at",
            )
            .order("created_at", { ascending: false })
            .limit(5000),
        ]);

        // Read historical V60 + desktop archive rows through the owner-verified,
        // read-only server endpoint. Do not call privileged archive RPCs in the browser.
        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData.session?.access_token;
        if (!accessToken) throw new Error("Owner session expired. Please sign in again.");
        const archiveResponse = await fetch("/api/admin/dashboard-sales-archive", {
          method: "GET",
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: "no-store",
        });
        const archivePayload = await archiveResponse.json();
        if (!archiveResponse.ok || archivePayload?.ok !== true) {
          throw new Error(
            typeof archivePayload?.error === "string"
              ? archivePayload.error
              : "Unable to load historical sales archive.",
          );
        }
        const liveV60Rows = Array.isArray(archivePayload.v60Rows)
          ? (archivePayload.v60Rows as V60SalesRow[])
          : [];
        const historicalArchiveRows = Array.isArray(archivePayload.archiveRows)
          ? (archivePayload.archiveRows as V60SalesRow[])
          : [];

        if (productsResult.error) throw productsResult.error;
        if (ordersResult.error) throw ordersResult.error;
        if (posSalesResult.error) throw posSalesResult.error;
        if (expensesResult.error) throw expensesResult.error;
        if (creditResult.error) throw creditResult.error;
        const creditLedger = (creditResult.data || {}) as {
          ok?: boolean;
          error?: string;
          accounts?: CreditAccount[];
        };
        if (creditLedger.ok !== true || !Array.isArray(creditLedger.accounts)) {
          throw new Error(creditLedger.error || "Unable to load the live customer dues ledger.");
        }
        if (suppliersResult.error) throw suppliersResult.error;
        if (purchasesResult.error) throw purchasesResult.error;
        if (cashTransactionsResult.error) {
          console.info(
            "Cash book manual entries are unavailable:",
            cashTransactionsResult.error.message,
          );
        }
        if (exchangeSettlementsResult.error) {
          console.info(
            "Exchange settlements are unavailable:",
            exchangeSettlementsResult.error.message,
          );
        }
        if (posRefundsResult.error) {
          console.info(
            "POS refunds are unavailable:",
            posRefundsResult.error.message,
          );
        }

        setProducts((productsResult.data || []) as Product[]);
        setVariants(
          variantsResult.error
            ? []
            : ((variantsResult.data || []) as ProductVariant[]),
        );
        setOrders((ordersResult.data || []) as Order[]);
        setPosSales((posSalesResult.data || []) as PosSale[]);
        setV60Sales([...liveV60Rows, ...historicalArchiveRows]);
        setExpenses((expensesResult.data || []) as Expense[]);
        setCreditAccounts(creditLedger.accounts);
        setSuppliers((suppliersResult.data || []) as Supplier[]);
        setPurchases((purchasesResult.data || []) as Purchase[]);
        setCashTransactions(
          cashTransactionsResult.error
            ? []
            : ((cashTransactionsResult.data ||
                []) as CashBankTransaction[]),
        );
        setExchangeSettlements(
          exchangeSettlementsResult.error
            ? []
            : ((exchangeSettlementsResult.data ||
                []) as ExchangeSettlement[]),
        );
        setPosRefunds(
          posRefundsResult.error
            ? []
            : ((posRefundsResult.data || []) as PosRefund[]),
        );

        if (visitsResult.error) {
          console.error(
            "Website visitors load error:",
            visitsResult.error,
          );
          setVisitorError(
            "Visitor information could not be loaded. Check website_visits table policies.",
          );
          setVisits([]);
        } else {
          setVisits(
            (visitsResult.data || []) as WebsiteVisit[],
          );
        }
        setDataUpdatedAt(new Date());
      } catch (error) {
        console.error("Admin dashboard load error:", error);
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Unable to load dashboard data.",
        );
      } finally {
        if (!silent) setLoading(false);
        setRefreshing(false);
      }
    },
    [router],
  );

  useEffect(() => {
    void loadDashboard();
    void loadGoogleBusinessStatus();
    void loadAppDownloadStats();
    void loadProfitSummary();
    void loadTodayOwnerProfit();
  }, [
    loadDashboard,
    loadGoogleBusinessStatus,
    loadAppDownloadStats,
    loadProfitSummary,
    loadTodayOwnerProfit,
  ]);

  useEffect(() => {
    // Keep the clock local; do not create Supabase Realtime channels on the free tier.
    const clock = window.setInterval(() => setLiveNow(new Date()), 1000);
    let refreshTimer: number | undefined;
    let lastRefreshAt = 0;
    const requestRefresh = () => {
      if (document.visibilityState !== "visible") return;
      // A single dashboard refresh at most every five minutes.
      const elapsed = Date.now() - lastRefreshAt;
      if (elapsed < 300000) return;
      if (refreshTimer) window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        if (document.visibilityState !== "visible") return;
        lastRefreshAt = Date.now();
        void loadDashboard(false, true);
        void loadProfitSummary();
        void loadTodayOwnerProfit();
      }, 1000);
    };
    const fallbackSync = window.setInterval(requestRefresh, 300000);
    const onVisible = () => requestRefresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(clock);
      window.clearInterval(fallbackSync);
      if (refreshTimer) window.clearTimeout(refreshTimer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [loadDashboard, loadProfitSummary, loadTodayOwnerProfit]);

  const todayStart = startOfLocalDay();
  const monthStart = startOfMonth();
  const sevenDaysStart = new Date(todayStart);
  sevenDaysStart.setDate(sevenDaysStart.getDate() - 6);
  const thirtyDaysStart = new Date(todayStart);
  thirtyDaysStart.setDate(thirtyDaysStart.getDate() - 29);

  const successfulPosSales = useMemo(
    () => posSales.filter(isSuccessfulSale),
    [posSales],
  );

  const business = useMemo(() => {
    const todaySalesRows = successfulPosSales.filter((sale) => {
      if (!sale.created_at) return false;
      const date = new Date(sale.created_at);
      return !Number.isNaN(date.getTime()) && date >= todayStart;
    });

    const monthSalesRows = successfulPosSales.filter((sale) => {
      if (!sale.created_at) return false;
      const date = new Date(sale.created_at);
      return !Number.isNaN(date.getTime()) && date >= monthStart;
    });

    const activeRefunds = posRefunds.filter(
      (row) =>
        (row.refund_status || "completed").trim().toLowerCase() ===
        "completed",
    );

    const todayRefundRows = activeRefunds.filter((row) => {
      const sourceDate = row.refunded_at || row.created_at;
      if (!sourceDate) return false;
      const date = new Date(sourceDate);
      return (
        !Number.isNaN(date.getTime()) &&
        dateKey(date) === dateKey(todayStart)
      );
    });

    const monthRefundRows = activeRefunds.filter((row) => {
      const sourceDate = row.refunded_at || row.created_at;
      if (!sourceDate) return false;
      const date = new Date(sourceDate);
      return !Number.isNaN(date.getTime()) && date >= monthStart;
    });

    const refundTotal = (rows: PosRefund[]) =>
      rows.reduce(
        (sum, row) => sum + Math.max(0, toNumber(row.amount)),
        0,
      );

    const refundByMethod = (rows: PosRefund[], methods: string[]) =>
      rows.reduce((sum, row) => {
        const method = (row.refund_method || "").trim().toLowerCase();
        return methods.includes(method)
          ? sum + Math.max(0, toNumber(row.amount))
          : sum;
      }, 0);

    const activeExchangeSettlements = exchangeSettlements.filter(
      (row) =>
        (row.settlement_status || "completed")
          .trim()
          .toLowerCase() !== "cancelled",
    );

    const todayExchangeRows = activeExchangeSettlements.filter((row) => {
      if (!row.created_at) return false;
      const date = new Date(row.created_at);
      return !Number.isNaN(date.getTime()) && date >= todayStart;
    });

    const monthExchangeRows = activeExchangeSettlements.filter((row) => {
      if (!row.created_at) return false;
      const date = new Date(row.created_at);
      return !Number.isNaN(date.getTime()) && date >= monthStart;
    });

    const exchangeNet = (rows: ExchangeSettlement[]) =>
      rows.reduce((sum, row) => {
        const amount = Math.max(0, toNumber(row.difference_amount));
        const direction = (row.settlement_direction || "")
          .trim()
          .toLowerCase();

        if (direction === "collect") return sum + amount;
        if (direction === "refund") return sum - amount;
        return sum;
      }, 0);

    const exchangeMoneyByMethod = (
      rows: ExchangeSettlement[],
      methods: string[],
    ) =>
      rows.reduce((sum, row) => {
        const method = (row.settlement_method || "")
          .trim()
          .toLowerCase();

        if (!methods.includes(method)) return sum;

        const amount = Math.max(0, toNumber(row.difference_amount));
        const direction = (row.settlement_direction || "")
          .trim()
          .toLowerCase();

        if (direction === "collect") return sum + amount;
        if (direction === "refund") return sum - amount;
        return sum;
      }, 0);

    const todayExpenseRows = expenses.filter((expense) => {
      return expense.expense_date === dateKey(todayStart);
    });

    const monthExpenseRows = expenses.filter((expense) => {
      const date = new Date(`${expense.expense_date}T00:00:00`);
      return !Number.isNaN(date.getTime()) && date >= monthStart;
    });

    const monthPurchaseRows = purchases.filter((purchase) => {
      if (!purchase.purchase_date) return false;
      const date = new Date(`${purchase.purchase_date}T00:00:00`);
      const status = (
        purchase.purchase_status || "completed"
      ).toLowerCase();

      return (
        !Number.isNaN(date.getTime()) &&
        date >= monthStart &&
        !["cancelled", "void"].includes(status)
      );
    });

    const totalReceivable = creditAccounts.reduce(
      (sum, account) =>
        sum + Math.max(0, toNumber(account.current_balance)),
      0,
    );

    const totalPayable = suppliers.reduce(
      (sum, supplier) =>
        sum + Math.max(0, toNumber(supplier.current_balance)),
      0,
    );

    const baseCashSales = monthSalesRows
      .filter(
        (sale) =>
          (sale.payment_method || "").toLowerCase() === "cash",
      )
      .reduce((sum, sale) => sum + salePaidAmount(sale), 0);

    const baseDigitalSales = monthSalesRows
      .filter((sale) =>
        ["upi", "card", "bank", "bank_transfer"].includes(
          (sale.payment_method || "").toLowerCase(),
        ),
      )
      .reduce((sum, sale) => sum + salePaidAmount(sale), 0);

    const cashExchangeMovement = exchangeMoneyByMethod(
      monthExchangeRows,
      ["cash"],
    );

    const digitalExchangeMovement = exchangeMoneyByMethod(
      monthExchangeRows,
      ["upi", "card", "bank", "bank_transfer"],
    );

    const monthCashRefunds = refundByMethod(monthRefundRows, ["cash"]);
    const monthDigitalRefunds = refundByMethod(monthRefundRows, [
      "upi",
      "card",
      "bank",
      "bank_transfer",
    ]);

    const cashSales =
      baseCashSales - monthCashRefunds + cashExchangeMovement;
    const digitalSales =
      baseDigitalSales - monthDigitalRefunds + digitalExchangeMovement;

    const cashExpenses = monthExpenseRows
      .filter(
        (expense) =>
          (expense.payment_method || "").toLowerCase() ===
          "cash",
      )
      .reduce(
        (sum, expense) => sum + toNumber(expense.amount),
        0,
      );

    const digitalExpenses = monthExpenseRows
      .filter((expense) =>
        ["upi", "card", "bank_transfer"].includes(
          (expense.payment_method || "").toLowerCase(),
        ),
      )
      .reduce(
        (sum, expense) => sum + toNumber(expense.amount),
        0,
      );

    const manualCash = cashTransactions
      .filter((transaction) => {
        const date = new Date(
          `${transaction.transaction_date}T00:00:00`,
        );

        return (
          !Number.isNaN(date.getTime()) &&
          date >= monthStart &&
          transaction.account_type === "cash"
        );
      })
      .reduce(
        (sum, transaction) =>
          sum +
          (transaction.direction === "in" ? 1 : -1) *
            toNumber(transaction.amount),
        0,
      );

    const manualDigital = cashTransactions
      .filter((transaction) => {
        const date = new Date(
          `${transaction.transaction_date}T00:00:00`,
        );

        return (
          !Number.isNaN(date.getTime()) &&
          date >= monthStart &&
          ["upi", "card", "bank"].includes(
            transaction.account_type || "",
          )
        );
      })
      .reduce(
        (sum, transaction) =>
          sum +
          (transaction.direction === "in" ? 1 : -1) *
            toNumber(transaction.amount),
        0,
      );

    const normalMonthSales = monthSalesRows.reduce(
      (sum, sale) => sum + toNumber(sale.total_amount),
      0,
    );

    const monthExchangeNet = exchangeNet(monthExchangeRows);
    const todayExchangeNet = exchangeNet(todayExchangeRows);
    const monthRefundTotal = refundTotal(monthRefundRows);
    const todayRefundTotal = refundTotal(todayRefundRows);

    const monthSales =
      normalMonthSales - monthRefundTotal + monthExchangeNet;

    const monthExpenses = monthExpenseRows.reduce(
      (sum, expense) => sum + toNumber(expense.amount),
      0,
    );

    const monthPurchases = monthPurchaseRows.reduce(
      (sum, purchase) =>
        sum + toNumber(purchase.total_amount),
      0,
    );

    return {
      todaySales:
        todaySalesRows.reduce(
          (sum, sale) => sum + toNumber(sale.total_amount),
          0,
        ) -
        todayRefundTotal +
        todayExchangeNet,
      todayBills:
        todaySalesRows.length + todayExchangeRows.length,
      todayExchangeCount: todayExchangeRows.length,
      todayExchangeNet,
      monthSales,
      monthBills:
        monthSalesRows.length + monthExchangeRows.length,
      monthExchangeCount: monthExchangeRows.length,
      monthExchangeNet,
      todayExpenses: todayExpenseRows.reduce(
        (sum, expense) => sum + toNumber(expense.amount),
        0,
      ),
      monthExpenses,
      monthPurchases,
      totalReceivable,
      totalPayable,
      cashBalance:
        cashSales + manualCash - cashExpenses,
      digitalBalance:
        digitalSales + manualDigital - digitalExpenses,
      estimatedOperatingProfit:
        monthSales - monthPurchases - monthExpenses,
    };
  }, [
    cashTransactions,
    creditAccounts,
    exchangeSettlements,
    expenses,
    monthStart,
    purchases,
    posRefunds,
    successfulPosSales,
    suppliers,
    todayStart,
  ]);

  const dashboardStats = useMemo<DashboardStats>(() => {
    const activeRevenue = orders
      .filter(
        (order) =>
          getOrderStatus(order).toLowerCase() !== "cancelled",
      )
      .reduce(
        (sum, order) => sum + toNumber(order.total_amount),
        0,
      );

    const uniqueCustomers = new Set(
      orders
        .map(
          (order) =>
            order.email ||
            order.phone ||
            order.customer_name,
        )
        .filter(Boolean)
        .map(String),
    );

    const stockByProduct = new Map<number, number>();
    variants.forEach((variant) => {
      const available = Math.max(
        0,
        toNumber(variant.stock) -
          toNumber(variant.reserved_stock),
      );
      stockByProduct.set(
        variant.product_id,
        (stockByProduct.get(variant.product_id) || 0) +
          available,
      );
    });

    const lowStock = products.filter((product) => {
      const productId = Number(product.id);
      const stock = stockByProduct.has(productId)
        ? stockByProduct.get(productId) || 0
        : toNumber(product.stock);
      return stock >= 0 && stock <= 5;
    }).length;

    return {
      totalProducts: products.length,
      totalOrders: orders.length,
      totalCustomers: uniqueCustomers.size,
      websiteRevenue: activeRevenue,
      pendingOrders: orders.filter(
        (order) =>
          getOrderStatus(order).toLowerCase() === "pending",
      ).length,
      deliveredOrders: orders.filter(
        (order) =>
          getOrderStatus(order).toLowerCase() === "delivered",
      ).length,
      cancelledOrders: orders.filter(
        (order) =>
          getOrderStatus(order).toLowerCase() ===
          "cancelled",
      ).length,
      lowStockProducts: lowStock,
    };
  }, [orders, products, variants]);

  const visitorStats = useMemo<VisitorStats>(
    () => {
      const pageViewRows = visits.filter(isPageViewEvent);

      return {
        todayVisitors: getUniqueVisitorCount(
          pageViewRows,
          todayStart,
        ),
        sevenDayVisitors: getUniqueVisitorCount(
          pageViewRows,
          sevenDaysStart,
        ),
        thirtyDayVisitors: getUniqueVisitorCount(
          pageViewRows,
          thirtyDaysStart,
        ),
        totalUniqueVisitors: getUniqueVisitorCount(pageViewRows),
        totalPageViews: pageViewRows.length,
      };
    },
    [thirtyDaysStart, todayStart, sevenDaysStart, visits],
  );

  const todayTraffic = useMemo<TodayTrafficAnalytics>(() => {
    const todayRows = visits.filter((visit) =>
      isVisitOnOrAfter(visit, todayStart),
    );

    const pageViewRows = todayRows.filter(isPageViewEvent);
    const productViewRows = todayRows.filter(
      (visit) => visit.event_type === "product_view",
    );
    const addToCartRows = todayRows.filter(
      (visit) => visit.event_type === "add_to_cart",
    );
    const checkoutRows = todayRows.filter(
      (visit) => visit.event_type === "checkout",
    );
    const checkoutContinueRows = todayRows.filter(
      (visit) => visit.event_type === "checkout_continue",
    );
    const purchaseRows = todayRows.filter(
      (visit) => visit.event_type === "purchase",
    );

    const uniqueVisitors =
      uniqueVisitorCountForRows(pageViewRows);

    const sessions =
      uniqueSessionCountForRows(pageViewRows);

    const purchaseRevenue = purchaseRows.reduce(
      (sum, visit) =>
        sum + Math.max(0, toNumber(visit.event_value)),
      0,
    );

    const sourceOrder = [
      "facebook",
      "instagram",
      "google",
      "x",
      "direct",
      "other",
      "untracked",
    ];

    const sourceMetrics = sourceOrder
      .map((sourceKey) => {
        const rowsForSource = (rows: WebsiteVisit[]) =>
          rows.filter(
            (row) =>
              normalizeTrafficSource(row.source) === sourceKey,
          );

        const sourcePageViews = rowsForSource(pageViewRows);
        const sourceProductViews = rowsForSource(productViewRows);
        const sourceAddToCarts = rowsForSource(addToCartRows);
        const sourceCheckouts = rowsForSource(checkoutRows);
        const sourcePurchases = rowsForSource(purchaseRows);

        const visitors =
          uniqueVisitorCountForRows(sourcePageViews);

        const purchases = sourcePurchases.length;

        const revenue = sourcePurchases.reduce(
          (sum, visit) =>
            sum + Math.max(0, toNumber(visit.event_value)),
          0,
        );

        return {
          key: sourceKey,
          label: trafficSourceLabel(sourceKey),
          visitors,
          productViews: sourceProductViews.length,
          addToCarts: sourceAddToCarts.length,
          checkouts: sourceCheckouts.length,
          purchases,
          revenue,
          conversionRate:
            visitors > 0
              ? (purchases / visitors) * 100
              : 0,
        };
      })
      .filter(
        (metric) =>
          metric.visitors > 0 ||
          metric.productViews > 0 ||
          metric.addToCarts > 0 ||
          metric.checkouts > 0 ||
          metric.purchases > 0,
      );

    const deviceOrder = [
      "mobile",
      "desktop",
      "tablet",
      "unknown",
    ];

    const deviceMetrics = deviceOrder
      .map((deviceKey) => {
        const deviceRows = pageViewRows.filter(
          (row) =>
            normalizeDeviceType(row.device_type) === deviceKey,
        );

        return {
          key: deviceKey,
          label:
            deviceKey === "mobile"
              ? "Mobile"
              : deviceKey === "desktop"
                ? "Desktop"
                : deviceKey === "tablet"
                  ? "Tablet"
                  : "Unknown",
          visitors:
            uniqueVisitorCountForRows(deviceRows),
        };
      })
      .filter((metric) => metric.visitors > 0);

    const campaignMap = new Map<
      string,
      {
        visitorIds: Set<string>;
        purchases: number;
        revenue: number;
      }
    >();

    todayRows.forEach((row) => {
      const campaign = String(row.campaign || "").trim();

      if (!campaign) return;

      const current =
        campaignMap.get(campaign) || {
          visitorIds: new Set<string>(),
          purchases: 0,
          revenue: 0,
        };

      if (isPageViewEvent(row)) {
        const visitorId =
          String(row.visitor_id || "").trim();

        if (visitorId) {
          current.visitorIds.add(visitorId);
        }
      }

      if (row.event_type === "purchase") {
        current.purchases += 1;
        current.revenue += Math.max(
          0,
          toNumber(row.event_value),
        );
      }

      campaignMap.set(campaign, current);
    });

    const campaigns = Array.from(campaignMap.entries())
      .map(([name, value]) => ({
        name,
        visitors: value.visitorIds.size,
        purchases: value.purchases,
        revenue: value.revenue,
      }))
      .sort((first, second) => {
        if (second.revenue !== first.revenue) {
          return second.revenue - first.revenue;
        }

        return second.visitors - first.visitors;
      })
      .slice(0, 5);

    return {
      uniqueVisitors,
      sessions,
      pageViews: pageViewRows.length,
      productViews: productViewRows.length,
      addToCarts: addToCartRows.length,
      checkouts: checkoutRows.length,
      checkoutContinues: checkoutContinueRows.length,
      purchases: purchaseRows.length,
      purchaseRevenue,
      conversionRate:
        uniqueVisitors > 0
          ? (purchaseRows.length / uniqueVisitors) * 100
          : 0,
      sourceMetrics,
      deviceMetrics,
      campaigns,
    };
  }, [todayStart, visits]);

  const salesTrend = useMemo<SalesPoint[]>(() => {
    const points: SalesPoint[] = [];

    const activeExchangeSettlements = exchangeSettlements.filter(
      (row) =>
        (row.settlement_status || "completed")
          .trim()
          .toLowerCase() !== "cancelled",
    );

    for (let index = salesRange - 1; index >= 0; index -= 1) {
      const day = new Date(todayStart);
      day.setDate(day.getDate() - index);
      const key = dateKey(day);

      const normalAmount = successfulPosSales
        .filter((sale) => {
          if (!sale.created_at) return false;
          const date = new Date(sale.created_at);
          return (
            !Number.isNaN(date.getTime()) &&
            dateKey(date) === key
          );
        })
        .reduce(
          (sum, sale) => sum + toNumber(sale.total_amount),
          0,
        );

      const refundAmount = posRefunds
        .filter(
          (row) =>
            (row.refund_status || "completed").trim().toLowerCase() ===
            "completed",
        )
        .filter((row) => {
          const sourceDate = row.refunded_at || row.created_at;
          if (!sourceDate) return false;
          const date = new Date(sourceDate);
          return (
            !Number.isNaN(date.getTime()) &&
            dateKey(date) === key
          );
        })
        .reduce(
          (sum, row) => sum + Math.max(0, toNumber(row.amount)),
          0,
        );

      const exchangeAmount = activeExchangeSettlements
        .filter((row) => {
          if (!row.created_at) return false;
          const date = new Date(row.created_at);
          return (
            !Number.isNaN(date.getTime()) &&
            dateKey(date) === key
          );
        })
        .reduce((sum, row) => {
          const amount = Math.max(
            0,
            toNumber(row.difference_amount),
          );
          const direction = (
            row.settlement_direction || ""
          )
            .trim()
            .toLowerCase();

          if (direction === "collect") return sum + amount;
          if (direction === "refund") return sum - amount;
          return sum;
        }, 0);

      points.push({
        key,
        label: day.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
        }),
        amount: normalAmount - refundAmount + exchangeAmount,
      });
    }

    return points;
  }, [
    exchangeSettlements,
    posRefunds,
    salesRange,
    successfulPosSales,
    todayStart,
  ]);

  const trendMax = Math.max(
    1,
    ...salesTrend.map((point) => point.amount),
  );

  const salesTrendSmoothPath = (() => {
    const coords = salesTrend.map((point, index) => ({
      x: 28 + (salesTrend.length <= 1 ? 0 : index * 950 / (salesTrend.length - 1)),
      y: 244 - Math.max(0, point.amount) / trendMax * 204,
    }));
    if (!coords.length) return "";
    if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
    let path = `M ${coords[0].x} ${coords[0].y}`;
    for (let index = 0; index < coords.length - 1; index += 1) {
      const previous = coords[Math.max(0, index - 1)];
      const current = coords[index];
      const next = coords[index + 1];
      const after = coords[Math.min(coords.length - 1, index + 2)];
      path += ` C ${current.x + (next.x - previous.x) / 6} ${current.y + (next.y - previous.y) / 6}, ${next.x - (after.x - current.x) / 6} ${next.y - (after.y - current.y) / 6}, ${next.x} ${next.y}`;
    }
    return path;
  })();


  const threeMonthSales = useMemo(() => {
    const posInvoiceKeys = new Set(successfulPosSales.map((sale) => (sale.invoice_number || "").trim().toLowerCase()).filter(Boolean));
    const supplementalByInvoice = new Map<string, V60SalesRow>();
    const sourcePriority = (source?: string | null) => source === "V60_CLOUD_UNRECONCILED" ? 1 : source === "DESKTOP_SYNC_INBOX" ? 2 : source === "V68_BILLING_ARCHIVE" ? 3 : 4;
    for (const sale of v60Sales) {
      if (sale.is_deleted || !sale.created_at) continue;
      const invoice = (sale.invoice_number || "").trim().toLowerCase();
      if (!invoice || posInvoiceKeys.has(invoice)) continue;
      const current = supplementalByInvoice.get(invoice);
      if (!current || sourcePriority(sale.source) < sourcePriority(current.source)) supplementalByInvoice.set(invoice, sale);
    }
    const supplementalSales = Array.from(supplementalByInvoice.values());
    return [0, 1, 2].map((monthOffset) => {
      const monthDate = new Date(
        todayStart.getFullYear(),
        todayStart.getMonth() - monthOffset,
        1,
      );
      const year = monthDate.getFullYear();
      const monthIndex = monthDate.getMonth();
      const dayCount = new Date(year, monthIndex + 1, 0).getDate();
      const points = Array.from({ length: dayCount }, (_, dayIndex) => {
        const day = new Date(year, monthIndex, dayIndex + 1);
        const key = dateKey(day);
        const sales = successfulPosSales
          .filter((sale) => {
            if (!sale.created_at) return false;
            const date = new Date(sale.created_at);
            return !Number.isNaN(date.getTime()) && dateKey(date) === key;
          })
          .reduce((sum, sale) => sum + toNumber(sale.total_amount), 0);
        const supplementalSalesForDay = supplementalSales
          .filter((sale) => {
            const date = new Date(sale.created_at || "");
            return !Number.isNaN(date.getTime()) && dateKey(date) === key;
          })
          .reduce((sum, sale) => sum + Math.max(0, toNumber(sale.total_amount)), 0);
        const refunds = posRefunds
          .filter((row) => (row.refund_status || "completed").trim().toLowerCase() === "completed")
          .filter((row) => {
            const sourceDate = row.refunded_at || row.created_at;
            if (!sourceDate) return false;
            const date = new Date(sourceDate);
            return !Number.isNaN(date.getTime()) && dateKey(date) === key;
          })
          .reduce((sum, row) => sum + Math.max(0, toNumber(row.amount)), 0);
        const exchanges = exchangeSettlements
          .filter((row) => (row.settlement_status || "completed").trim().toLowerCase() !== "cancelled")
          .filter((row) => {
            if (!row.created_at) return false;
            const date = new Date(row.created_at);
            return !Number.isNaN(date.getTime()) && dateKey(date) === key;
          })
          .reduce((sum, row) => {
            const amount = Math.max(0, toNumber(row.difference_amount));
            const direction = (row.settlement_direction || "").trim().toLowerCase();
            return direction === "collect" ? sum + amount : direction === "refund" ? sum - amount : sum;
          }, 0);
        return { day: dayIndex + 1, amount: sales + supplementalSalesForDay - refunds + exchanges };
      });
      return {
        key: dateKey(monthDate).slice(0, 7),
        label: monthDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
        shortLabel: monthDate.toLocaleDateString("en-IN", { month: "short" }),
        total: points.reduce((sum, point) => sum + point.amount, 0),
        points,
      };
    });
  }, [exchangeSettlements, posRefunds, successfulPosSales, todayStart, v60Sales]);

  const NOVEMBER_2026_IMPORTED_HISTORICAL_TOTAL = 83630;
  const threeMonthMax = Math.max(
    1,
    ...threeMonthSales.flatMap((month) => month.points.map((point) => Math.max(0, point.amount))),
  );
  // Sales intelligence is derived from the dashboard's already-loaded POS rows.
  // It performs no additional Supabase reads and excludes future days in the current month.
  const currentMonthElapsedDays = threeMonthSales[0].points.slice(0, todayStart.getDate());
  const currentMonthActiveDays = currentMonthElapsedDays.filter((point) => point.amount > 0).length;
  const currentMonthAveragePerDay = currentMonthElapsedDays.length
    ? threeMonthSales[0].total / currentMonthElapsedDays.length
    : 0;
  const bestSalesDay = currentMonthElapsedDays.reduce(
    (best, point) => point.amount > best.amount ? point : best,
    { day: 0, amount: 0 },
  );
  const threeMonthSeries = [
    { ...threeMonthSales[0], color: "#2563EB", glow: "rgba(37,99,235,.32)", name: "This month", needsVerification: false },
    {
      ...threeMonthSales[1],
      color: "#D4AF37",
      glow: "rgba(212,175,55,.28)",
      name: "Last month",
      // Owner-confirmed November 2026 sales total: ₹83,630.
      needsVerification: false,
    },
    { ...threeMonthSales[2], color: "#10B981", glow: "rgba(16,185,129,.25)", name: "2 months ago", needsVerification: false },
  ];
  const threeMonthHighlights = threeMonthSeries.map((month) => {
    const eligible = month.key === threeMonthSales[0].key ? month.points.slice(0, todayStart.getDate()) : month.points;
    const best = eligible.reduce((top, point) => point.amount > top.amount ? point : top, { day: 0, amount: 0 });
    return { key: month.key, name: month.name, color: month.color, day: best.day, amount: best.amount };
  });
  const threeMonthPath = (points: { day: number; amount: number }[]) => {
    const coords = points.map((point) => ({
      x: 34 + ((point.day - 1) / 30) * 900,
      y: 232 - (Math.max(0, point.amount) / threeMonthMax) * 190,
    }));
    if (!coords.length) return "";
    if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
    let path = `M ${coords[0].x} ${coords[0].y}`;
    for (let index = 0; index < coords.length - 1; index += 1) {
      const previous = coords[Math.max(0, index - 1)];
      const current = coords[index];
      const next = coords[index + 1];
      const after = coords[Math.min(coords.length - 1, index + 2)];
      const controlOneX = current.x + (next.x - previous.x) / 6;
      const controlOneY = current.y + (next.y - previous.y) / 6;
      const controlTwoX = next.x - (after.x - current.x) / 6;
      const controlTwoY = next.y - (after.y - current.y) / 6;
      path += ` C ${controlOneX} ${controlOneY}, ${controlTwoX} ${controlTwoY}, ${next.x} ${next.y}`;
    }
    return path;
  };


  // Like-for-like comparisons: same clock time today/yesterday and same elapsed month period.
  const comparisonNow = new Date();
  const comparisonYesterdayEnd = new Date(comparisonNow.getTime() - 24 * 60 * 60 * 1000);
  const comparisonYesterdayStart = startOfLocalDay(comparisonYesterdayEnd);
  const comparisonPreviousMonthStart = new Date(comparisonNow.getFullYear(), comparisonNow.getMonth() - 1, 1, 0, 0, 0, 0);
  const comparisonPreviousMonthEnd = new Date(comparisonPreviousMonthStart);
  comparisonPreviousMonthEnd.setDate(Math.min(comparisonNow.getDate(), new Date(comparisonPreviousMonthStart.getFullYear(), comparisonPreviousMonthStart.getMonth() + 1, 0).getDate()));
  comparisonPreviousMonthEnd.setHours(comparisonNow.getHours(), comparisonNow.getMinutes(), comparisonNow.getSeconds(), comparisonNow.getMilliseconds());

  // Use the same invoice-deduplicated V60/archive rows as the three-month chart.
  // This prevents the comparison card from showing only legacy pos_sales rows
  // when historical desktop bills are present in the read-only archive.
  const comparisonPosInvoiceKeys = new Set(
    successfulPosSales
      .map((sale) => (sale.invoice_number || "").trim().toLowerCase())
      .filter(Boolean),
  );
  const comparisonSupplementalByInvoice = new Map<string, V60SalesRow>();
  const comparisonSourcePriority = (source?: string | null) =>
    source === "V60_CLOUD_UNRECONCILED" ? 1
      : source === "DESKTOP_SYNC_INBOX" ? 2
      : source === "V68_BILLING_ARCHIVE" ? 3 : 4;
  for (const sale of v60Sales) {
    if (sale.is_deleted || !sale.created_at) continue;
    const invoice = (sale.invoice_number || "").trim().toLowerCase();
    if (!invoice || comparisonPosInvoiceKeys.has(invoice)) continue;
    const existing = comparisonSupplementalByInvoice.get(invoice);
    if (!existing || comparisonSourcePriority(sale.source) < comparisonSourcePriority(existing.source)) {
      comparisonSupplementalByInvoice.set(invoice, sale);
    }
  }
  const comparisonSupplementalSales = Array.from(comparisonSupplementalByInvoice.values());

  const getNetSalesForPeriod = (from: Date, until: Date) => {
    const inPeriod = (value?: string | null) => {
      if (!value) return false;
      const date = new Date(value);
      return !Number.isNaN(date.getTime()) && date >= from && date < until;
    };
    const posSalesTotal = successfulPosSales
      .filter((sale) => inPeriod(sale.created_at))
      .reduce((sum, sale) => sum + toNumber(sale.total_amount), 0);
    const archivedSalesTotal = comparisonSupplementalSales
      .filter((sale) => inPeriod(sale.created_at))
      .reduce((sum, sale) => sum + Math.max(0, toNumber(sale.total_amount)), 0);
    const sales = posSalesTotal + archivedSalesTotal;
    const refunds = posRefunds.filter((row) => (row.refund_status || "completed").trim().toLowerCase() === "completed").filter((row) => inPeriod(row.refunded_at || row.created_at)).reduce((sum, row) => sum + Math.max(0, toNumber(row.amount)), 0);
    const exchanges = exchangeSettlements.filter((row) => (row.settlement_status || "completed").trim().toLowerCase() !== "cancelled").filter((row) => inPeriod(row.created_at)).reduce((sum, row) => {
      const amount = Math.max(0, toNumber(row.difference_amount));
      const direction = (row.settlement_direction || "").trim().toLowerCase();
      return direction === "collect" ? sum + amount : direction === "refund" ? sum - amount : sum;
    }, 0);
    return sales - refunds + exchanges;
  };

  const todayComparisonSales = getNetSalesForPeriod(todayStart, comparisonNow);
  const yesterdayComparisonSales = getNetSalesForPeriod(comparisonYesterdayStart, comparisonYesterdayEnd);
  const monthComparisonSales = getNetSalesForPeriod(monthStart, comparisonNow);
  const previousMonthComparisonSales = getNetSalesForPeriod(comparisonPreviousMonthStart, comparisonPreviousMonthEnd);

  // Owner confirmed November 2026 full-month sales total at ₹83,630.
  // Display the full-month reference, but do not compare it to a partial current-month period for a growth percentage.
  const previousMonthNeedsVerification = false;
  const previousMonthIsFullMonthReference =
    comparisonPreviousMonthStart.getFullYear() === 2026 &&
    comparisonPreviousMonthStart.getMonth() === 10;
  const verifiedPreviousMonthComparisonSales = previousMonthIsFullMonthReference
    ? null
    : previousMonthComparisonSales;
  const previousMonthDisplayAmount = previousMonthIsFullMonthReference
    ? NOVEMBER_2026_IMPORTED_HISTORICAL_TOTAL
    : previousMonthComparisonSales;
  const percentChange = (current: number, previous: number | null) =>
    previous !== null && previous > 0 ? ((current - previous) / previous) * 100 : null;
  const todaySalesChange = percentChange(todayComparisonSales, yesterdayComparisonSales);
  const monthSalesChange = percentChange(monthComparisonSales, verifiedPreviousMonthComparisonSales);
  const comparisonMax = Math.max(1, todayComparisonSales, yesterdayComparisonSales, monthComparisonSales, verifiedPreviousMonthComparisonSales ?? 0);

  const recentOrders = orders.slice(0, 5);

  const stockByProduct = useMemo(() => {
    const map = new Map<number, number>();
    variants.forEach((variant) => {
      const available = Math.max(
        0,
        toNumber(variant.stock) -
          toNumber(variant.reserved_stock),
      );
      map.set(
        variant.product_id,
        (map.get(variant.product_id) || 0) + available,
      );
    });
    return map;
  }, [variants]);

  const lowStockProducts = useMemo(
    () =>
      products
        .map((product) => ({
          ...product,
          computedStock: stockByProduct.has(Number(product.id))
            ? stockByProduct.get(Number(product.id)) || 0
            : toNumber(product.stock),
        }))
        .filter(
          (product) =>
            product.computedStock >= 0 &&
            product.computedStock <= 5,
        )
        .sort(
          (first, second) =>
            first.computedStock - second.computedStock,
        )
        .slice(0, 6),
    [products, stockByProduct],
  );

  const dueCustomers = creditAccounts
    .filter((account) => toNumber(account.current_balance) > 0)
    .slice(0, 5);

  const dueSuppliers = suppliers
    .filter((supplier) => toNumber(supplier.current_balance) > 0)
    .slice(0, 5);

  const popularPages = useMemo(() => {
    const counts = new Map<string, number>();

    visits
      .filter(isPageViewEvent)
      .forEach((visit) => {
        const path = visit.page_path?.trim() || "/";
        counts.set(path, (counts.get(path) || 0) + 1);
      });

    return Array.from(counts.entries())
      .map(([pagePath, count]) => ({ pagePath, count }))
      .sort((first, second) => second.count - first.count)
      .slice(0, 5);
  }, [visits]);

  const dashboardProfitSummary = useMemo(() => {
    const quickVariantIds = new Set(
      profitVariantIdentityRows
        .filter((row) => {
          const name = String(row.variant_name || "").trim().toLowerCase();
          const sku = String(row.sku || "").trim().toUpperCase();
          return name === "quick item" || sku.startsWith("QUICK-");
        })
        .map((row) => Number(row.id)),
    );

    const quickProductIds = new Set<number>();

    profitVariantIdentityRows.forEach((row) => {
      const name = String(row.variant_name || "").trim().toLowerCase();
      const sku = String(row.sku || "").trim().toUpperCase();

      if (name === "quick item" || sku.startsWith("QUICK-")) {
        quickProductIds.add(Number(row.product_id));
      }
    });

    profitProductIdentityRows.forEach((row) => {
      const sku = String(row.sku || "").trim().toUpperCase();
      if (sku.startsWith("QUICK-")) quickProductIds.add(Number(row.id));
    });

    return profitVariantRows
      .filter(
        (row) =>
          !quickVariantIds.has(Number(row.variant_id)) &&
          !quickProductIds.has(Number(row.product_id)) &&
          toNumber(row.weighted_purchase_cost) > 0,
      )
      .reduce(
        (summary, row) => {
          const sold = Math.max(0, toNumber(row.sold_30d));
          const revenue = Math.max(0, toNumber(row.revenue_30d));
          const purchaseCost =
            Math.max(0, toNumber(row.weighted_purchase_cost)) * sold;

          summary.revenue += revenue;
          summary.profit += revenue - purchaseCost;
          summary.blocked += Math.max(0, toNumber(row.money_blocked));
          summary.stockInvestment +=
            Math.max(0, toNumber(row.current_stock)) *
            Math.max(0, toNumber(row.weighted_purchase_cost));

          return summary;
        },
        {
          revenue: 0,
          profit: 0,
          blocked: 0,
          stockInvestment: 0,
        },
      );
  }, [
    profitProductIdentityRows,
    profitVariantIdentityRows,
    profitVariantRows,
  ]);

  // Best-selling product intelligence from existing 30-day variant rows; no new database reads.
  const bestSellingProducts = useMemo(() => {
    const names = new Map(products.map((product) => [Number(product.id), getProductName(product)]));
    const grouped = new Map<number, { productId: number; name: string; sold: number; revenue: number; cost: number }>();
    profitVariantRows.forEach((row) => {
      const productId = Number(row.product_id);
      if (!Number.isFinite(productId)) return;
      const sold = Math.max(0, toNumber(row.sold_30d));
      const revenue = Math.max(0, toNumber(row.revenue_30d));
      const cost = Math.max(0, toNumber(row.weighted_purchase_cost)) * sold;
      const current = grouped.get(productId) || { productId, name: names.get(productId) || "Product", sold: 0, revenue: 0, cost: 0 };
      current.sold += sold;
      current.revenue += revenue;
      current.cost += cost;
      grouped.set(productId, current);
    });
    const ranked = Array.from(grouped.values()).filter((row) => row.sold > 0).sort((a, b) => b.sold - a.sold);
    const totalUnits = ranked.reduce((sum, row) => sum + row.sold, 0);
    const totalRevenue = ranked.reduce((sum, row) => sum + row.revenue, 0);
    return {
      top: ranked.slice(0, 5).map((row) => ({ ...row, share: totalUnits > 0 ? row.sold / totalUnits * 100 : 0, profit: row.revenue - row.cost })),
      totalUnits,
      totalRevenue,
      trackedProducts: ranked.length,
    };
  }, [products, profitVariantRows]);

  // Slow-moving stock watch: uses existing 30-day variant intelligence only.
  const slowMovingStock = useMemo(() => {
    const names = new Map(products.map((product) => [Number(product.id), getProductName(product)]));
    const grouped = new Map<number, { productId: number; name: string; stock: number; sold: number; investment: number }>();
    profitVariantRows.forEach((row) => {
      const productId = Number(row.product_id);
      if (!Number.isFinite(productId)) return;
      const stock = Math.max(0, toNumber(row.current_stock));
      const sold = Math.max(0, toNumber(row.sold_30d));
      const cost = Math.max(0, toNumber(row.weighted_purchase_cost));
      const current = grouped.get(productId) || { productId, name: names.get(productId) || "Product", stock: 0, sold: 0, investment: 0 };
      current.stock += stock;
      current.sold += sold;
      current.investment += stock * cost;
      grouped.set(productId, current);
    });
    return Array.from(grouped.values())
      .filter((row) => row.stock > 0 && row.sold <= 2)
      .sort((a, b) => b.investment - a.investment || b.stock - a.stock)
      .slice(0, 6);
  }, [products, profitVariantRows]);

  // Smart Stock Prediction: derived only from the already-loaded 30-day variant intelligence.
  // Estimates are advisory and never write to inventory.
  const smartStockPredictions = useMemo(() => {
    const productNames = new Map(products.map((product) => [Number(product.id), getProductName(product)]));
    const variantNames = new Map(profitVariantIdentityRows.map((row) => [Number(row.id), row.variant_name || row.sku || "Variant"]));
    return profitVariantRows
      .map((row) => {
        const stock = Math.max(0, toNumber(row.current_stock));
        const sold30d = Math.max(0, toNumber(row.sold_30d));
        const dailySales = sold30d / 30;
        const daysCover = dailySales > 0 ? stock / dailySales : null;
        const needed14d = Math.ceil(dailySales * 14);
        const suggestedQty = Math.max(0, needed14d - stock);
        const risk = stock <= 0 && sold30d > 0 ? "OUT OF STOCK" : daysCover !== null && daysCover <= 7 ? "URGENT" : daysCover !== null && daysCover <= 14 ? "REORDER SOON" : "";
        return {
          key: String(row.variant_id),
          product: productNames.get(Number(row.product_id)) || "Product",
          variant: variantNames.get(Number(row.variant_id)) || "Variant",
          stock,
          sold30d,
          daysCover,
          suggestedQty,
          risk,
        };
      })
      .filter((row) => row.risk)
      .sort((a, b) => (a.daysCover ?? 0) - (b.daysCover ?? 0))
      .slice(0, 8);
  }, [products, profitVariantIdentityRows, profitVariantRows]);

  // Customer Intelligence is calculated from POS rows already loaded by the dashboard.
  // It adds no database reads and does not change customer accounts or dues.
  const customerIntelligence = useMemo(() => {
    const customers = new Map<string, { name: string; phone: string; bills: number; spend: number; lastPurchase: number }>();
    successfulPosSales.forEach((sale) => {
      const phone = String(sale.customer_phone || "").replace(/\\D/g, "");
      const name = String(sale.customer_name || "").trim();
      const key = phone || name.toLowerCase();
      if (!key) return;
      const current = customers.get(key) || { name: name || "Customer", phone, bills: 0, spend: 0, lastPurchase: 0 };
      const stamp = sale.created_at ? new Date(sale.created_at).getTime() : 0;
      current.bills += 1;
      current.spend += Math.max(0, toNumber(sale.total_amount));
      current.lastPurchase = Math.max(current.lastPurchase, Number.isFinite(stamp) ? stamp : 0);
      if (!current.name && name) current.name = name;
      customers.set(key, current);
    });
    const ranked = Array.from(customers.values()).sort((a, b) => b.spend - a.spend);
    const repeat = ranked.filter((customer) => customer.bills >= 2).length;
    const totalSpend = ranked.reduce((sum, customer) => sum + customer.spend, 0);
    return {
      total: ranked.length,
      repeat,
      repeatRate: ranked.length ? (repeat / ranked.length) * 100 : 0,
      averageSpend: ranked.length ? totalSpend / ranked.length : 0,
      top: ranked.slice(0, 6),
    };
  }, [successfulPosSales]);

  // Customer retention signals derived from the existing customer intelligence aggregation.
  const customerRetentionIntelligence = useMemo(() => {
    const now = Date.now();
    const recentCutoff = now - 30 * 24 * 60 * 60 * 1000;
    const allCustomers = new Map<string, { name: string; phone: string; bills: number; spend: number; lastPurchase: number }>();
    successfulPosSales.forEach((sale) => {
      const phone = String(sale.customer_phone || "").replace(/\\D/g, "");
      const name = String(sale.customer_name || "").trim();
      const key = phone || name.toLowerCase();
      if (!key) return;
      const current = allCustomers.get(key) || { name: name || "Customer", phone, bills: 0, spend: 0, lastPurchase: 0 };
      const stamp = sale.created_at ? new Date(sale.created_at).getTime() : 0;
      current.bills += 1;
      current.spend += Math.max(0, toNumber(sale.total_amount));
      current.lastPurchase = Math.max(current.lastPurchase, Number.isFinite(stamp) ? stamp : 0);
      allCustomers.set(key, current);
    });
    const rows = Array.from(allCustomers.values());
    const recentlyActive = rows.filter((row) => row.lastPurchase >= recentCutoff);
    const dormant = rows.filter((row) => row.lastPurchase > 0 && row.lastPurchase < recentCutoff).sort((a, b) => b.spend - a.spend);
    return {
      recentCount: recentlyActive.length,
      repeatCount: rows.filter((row) => row.bills >= 2).length,
      oneTimeCount: rows.filter((row) => row.bills === 1).length,
      dormantCount: dormant.length,
      reactivation: dormant.slice(0, 5),
      total: rows.length,
    };
  }, [successfulPosSales]);

  // Sales Growth Intelligence: weekday patterns from POS rows already loaded in memory.
  // No extra Supabase reads; recommendations are advisory and do not create promotions.
  const salesGrowthIntelligence = useMemo(() => {
    const labels = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const now = new Date();
    const since = new Date(now);
    since.setDate(since.getDate() - 29);
    since.setHours(0, 0, 0, 0);
    const buckets = labels.map((label) => ({ label, sales: 0, bills: 0, occurrences: 0 }));
    for (let cursor = new Date(since); cursor <= now; cursor.setDate(cursor.getDate() + 1)) {
      buckets[cursor.getDay()].occurrences += 1;
    }
    successfulPosSales.forEach((sale) => {
      if (!sale.created_at) return;
      const date = new Date(sale.created_at);
      if (Number.isNaN(date.getTime()) || date < since || date > now) return;
      const bucket = buckets[date.getDay()];
      bucket.sales += Math.max(0, toNumber(sale.total_amount));
      bucket.bills += 1;
    });
    const active = buckets.filter((day) => day.bills > 0);
    const best = active.reduce((top, day) => day.sales > top.sales ? day : top, active[0] || { label: "—", sales: 0, bills: 0 });
    const weakest = active.reduce((low, day) => day.sales < low.sales ? day : low, active[0] || { label: "—", sales: 0, bills: 0 });
    const totalSales = buckets.reduce((sum, day) => sum + day.sales, 0);
    const totalBills = buckets.reduce((sum, day) => sum + day.bills, 0);
    const days = buckets.map((day) => ({ ...day, averagePerOccurrence: day.occurrences ? day.sales / day.occurrences : 0 }));
    return { days, best, weakest, totalSales, totalBills, activeDays: active.length };
  }, [successfulPosSales]);

  // Owner Command Center: prioritize work from data already loaded by this dashboard.
  // No extra database reads and no automatic financial, stock, or order mutations.
  const ownerCommandCenter = useMemo(() => {
    const customerDueTotal = creditAccounts.reduce((sum, account) => sum + Math.max(0, toNumber(account.current_balance)), 0);
    const supplierDueTotal = suppliers.reduce((sum, supplier) => sum + Math.max(0, toNumber(supplier.current_balance)), 0);
    const urgentStockCount = smartStockPredictions.filter((item) => item.risk === "OUT OF STOCK" || item.risk === "URGENT").length;
    const actions = [
      { key: "stock", title: "Review urgent stock", detail: urgentStockCount ? urgentStockCount + " variants need immediate attention" : "No urgent stock alerts in tracked data", count: urgentStockCount, href: "/admin/stock-intelligence", priority: urgentStockCount ? 1 : 5 },
      { key: "orders", title: "Process online orders", detail: "Pending orders awaiting review", count: Math.max(0, dashboardStats.pendingOrders), href: "/admin/orders", priority: dashboardStats.pendingOrders ? 2 : 5 },
      { key: "customers", title: "Follow up customer dues", detail: formatCurrency(customerDueTotal) + " outstanding across " + creditAccounts.filter((a) => toNumber(a.current_balance) > 0).length + " accounts", count: creditAccounts.filter((a) => toNumber(a.current_balance) > 0).length, href: "/admin/customer-dues", priority: customerDueTotal > 0 ? 3 : 5 },
      { key: "suppliers", title: "Review supplier payables", detail: formatCurrency(supplierDueTotal) + " outstanding across " + suppliers.filter((s) => toNumber(s.current_balance) > 0).length + " suppliers", count: suppliers.filter((s) => toNumber(s.current_balance) > 0).length, href: "/admin/suppliers", priority: supplierDueTotal > 0 ? 4 : 5 },
    ];
    return actions.sort((a, b) => a.priority - b.priority);
  }, [creditAccounts, dashboardStats.pendingOrders, smartStockPredictions, suppliers]);

  const profitRevenue30d = dashboardProfitSummary.revenue;
  const grossProfit30d = dashboardProfitSummary.profit;
  const profitMargin30d =
    profitRevenue30d > 0 ? (grossProfit30d / profitRevenue30d) * 100 : 0;
  const blockedMoney = dashboardProfitSummary.blocked;
  const stockInvestment = dashboardProfitSummary.stockInvestment;

  const todayOwnerProfit = useMemo(() => {
    const billRows = todayOwnerProfitRows.filter(
      (row) => row.alert_type === "BILL_PROFIT_SUMMARY",
    );

    const registeredRevenue = billRows.reduce(
      (sum, row) =>
        sum + Math.max(0, toNumber(row.registered_revenue)),
      0,
    );

    const purchaseCost = billRows.reduce(
      (sum, row) =>
        sum + Math.max(0, toNumber(row.registered_purchase_cost)),
      0,
    );

    const actualProfit = billRows.reduce(
      (sum, row) =>
        sum +
        toNumber(
          row.bill_profit != null
            ? row.bill_profit
            : row.profit_per_unit,
        ),
      0,
    );

    const trackedBillValue = billRows.reduce(
      (sum, row) =>
        sum + Math.max(0, toNumber(row.final_bill_amount)),
      0,
    );

    const lowProfitAlerts = todayOwnerProfitRows.filter(
      (row) => row.alert_type === "LOW_PROFIT",
    ).length;

    const lossAlerts = todayOwnerProfitRows.filter(
      (row) => row.alert_type === "LOSS_SALE",
    ).length;

    return {
      trackedBills: billRows.length,
      trackedBillValue,
      registeredRevenue,
      purchaseCost,
      actualProfit,
      margin:
        registeredRevenue > 0
          ? (actualProfit / registeredRevenue) * 100
          : 0,
      lowProfitAlerts,
      lossAlerts,
    };
  }, [todayOwnerProfitRows]);

  async function handleLogout() {
    try {
      await supabase.auth.signOut({ scope: "local" });
      localStorage.clear();
      sessionStorage.clear();
      window.location.replace("/admin/login");
    } catch (error) {
      console.error("Admin logout error:", error);
      alert("Unable to logout. Please try again.");
    }
  }

  if (loading) {
    return (
      <main className="loadingPage">
        <div className="loadingLogo">NCS</div>
        <div className="loader" />
        <h2>Opening Business Command Centre...</h2>
        <p>
          Loading POS, accounts, inventory, orders and website
          analytics.
        </p>

        <style jsx>{`
          .loadingPage {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 24px;
            background:
              radial-gradient(
                circle at 20% 10%,
                rgba(212, 175, 55, 0.18),
                transparent 28%
              ),
              ${IVORY};
            color: ${ROYAL_BLUE};
            font-family: Poppins, Inter, Arial, sans-serif;
            text-align: center;
          }

          .loadingLogo {
            width: 80px;
            height: 80px;
            display: grid;
            place-items: center;
            border: 2px solid ${GOLD};
            border-radius: 24px;
            background: ${ROYAL_BLUE};
            color: ${GOLD};
            font-size: 22px;
            font-weight: 950;
          }

          .loader {
            width: 46px;
            height: 46px;
            margin-top: 24px;
            border: 4px solid #e4e7ec;
            border-top-color: ${ROYAL_BLUE};
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
          }

          h2 {
            margin: 18px 0 0;
          }

          p {
            margin: 8px 0 0;
            color: #667085;
            font-size: 13px;
          }

          @keyframes spin {
            to {
              transform: rotate(360deg);
            }
          }
  
        @media (max-width: 1380px) {
          .quickActionGrid {
            grid-template-columns: repeat(4, minmax(0, 1fr));
          }
        }

        @media (max-width: 1200px) {
          .todayProfitGrid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 760px) {
          .todayProfitHeader {
            align-items: stretch;
            flex-direction: column;
          }

          .todayProfitOpenButton {
            width: 100%;
            box-sizing: border-box;
          }

          .todayProfitGrid {
            grid-template-columns: 1fr 1fr;
          }

          .profitDashboardGrid {
            grid-template-columns: 1fr;
          }

          .profitHeader {
            align-items: stretch !important;
            flex-direction: column;
          }

          .profitOpenButton {
            width: 100%;
          }
        }



      `}</style>
      </main>
    );
  }

  return (
    <main
      className={`dashboardPage ncsAdvancedDashboard ${
        showDashboardDetails ? "showAdvancedDetails" : ""
      }`}
    >
      <header className="ncsOwnerHeader">
        <div className="ncsBrandLockup">
          <div className="ncsBrandMark">NCS</div>
          <div><span>NEW CITY STYLE</span><strong>STORE MANAGEMENT</strong></div>
        </div>
        <div className="ncsHeaderStatus"><i /> LIVE BUSINESS DATA <span>•</span> {adminEmail || "Administrator"}</div>
        <div className="ncsLiveTicker" aria-live="off">
          <span className="ncsLiveBadge"><i /> LIVE</span>
          <strong>{liveNow.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true })}</strong>
          <span className="ncsLiveSales">TODAY SALES <b>{formatCurrency(business.todaySales)}</b></span>
          <small>{dataUpdatedAt ? "Synced " + dataUpdatedAt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }) : "Syncing business data..."}</small>
        </div>
        <div className="ncsHeaderActions">
          <button type="button" className={refreshing ? "refreshButton refreshing" : "refreshButton"} onClick={() => { void loadDashboard(true); void loadGoogleBusinessStatus(true); void loadAppDownloadStats(true); void loadProfitSummary(); void loadTodayOwnerProfit(); }} disabled={refreshing}>{refreshing ? "Refreshing…" : "↻ Refresh"}</button>
          <Link href="/admin/pos" className="newBillButton">＋ Create Bill</Link>
          <button type="button" className="detailsToggleButton" onClick={() => setShowDashboardDetails((current) => !current)} aria-expanded={showDashboardDetails}>{showDashboardDetails ? "Less detail" : "Full detail"}</button>
          <button type="button" className="ncsLogoutButton" onClick={handleLogout}>Sign out</button>
        </div>
      </header>

      <section className="ncsWelcomePanel ncsAiCommandCenter">
      <NcsAiBusinessAdvisor
        snapshot={{
          // Feed the advisor the same invoice-deduplicated POS + archive net-sales
          // totals shown in Business Growth & Comparisons.
          todaySales: todayComparisonSales,
          monthSales: monthComparisonSales,
          todayProfit: todayOwnerProfit.actualProfit,
          margin: todayOwnerProfit.margin,
          grossProfit30d,
          profitMargin30d,
          receivables: business.totalReceivable,
          payables: business.totalPayable,
          lowStockProducts: dashboardStats.lowStockProducts,
          pendingOrders: dashboardStats.pendingOrders,
          monthExpenses: business.monthExpenses,
          monthPurchases: business.monthPurchases,
          trackedBills: todayOwnerProfit.trackedBills,
        }}
      />
      </section>

      <section aria-label="Three month sales intelligence" style={{ margin: "0 0 18px", padding: "22px clamp(14px,2vw,26px) 18px", border: "1px solid #d7e2f2", borderRadius: 22, background: "linear-gradient(135deg,#ffffff 0%,#f4f8ff 52%,#fffaf0 100%)", boxShadow: "0 16px 38px rgba(15,38,82,.10)", overflow: "hidden" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div><div style={{ color: "#b18a25", fontSize: 10, fontWeight: 900, letterSpacing: 1.6 }}>NEW CITY STYLE • OWNER INTELLIGENCE</div><strong style={{ display: "block", color: "#102d60", fontSize: "clamp(19px,2vw,25px)", marginTop: 4 }}>3-Month Sales Performance</strong><div style={{ color: "#64748b", fontSize: 11, marginTop: 4 }}>Liquid smooth daily sales flow • three-month comparison</div></div>
          <span style={{ padding: "8px 12px", borderRadius: 20, background: "#e9f8f1", color: "#087c62", fontSize: 10, fontWeight: 900 }}>● LIVE SALES DATA</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 10, marginTop: 17 }}>
          {threeMonthSeries.map((month, index) => <div key={month.key} style={{ minWidth: 0, padding: "12px 14px", border: "1px solid #e1e9f4", borderRadius: 14, background: "rgba(255,255,255,.88)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, color: "#64748b", fontSize: 10, fontWeight: 850 }}><i style={{ width: 9, height: 9, flex: "0 0 auto", borderRadius: 10, background: month.color, boxShadow: "0 0 0 4px " + month.glow }} />{month.label}</div>
            <strong style={{ display: "block", color: "#102d60", fontSize: "clamp(16px,1.7vw,23px)", letterSpacing: -.5, marginTop: 6, overflowWrap: "anywhere" }}>{formatCurrency(month.needsVerification ? NOVEMBER_2026_IMPORTED_HISTORICAL_TOTAL : month.total)}</strong>
            <span style={{ display: "block", color: "#8491a5", fontSize: 9, marginTop: 3 }}>{month.key === "2026-11" ? "Owner-confirmed November sales" : "Best day: " + (threeMonthHighlights[index].day ? "Day " + threeMonthHighlights[index].day + " · " + formatCurrency(threeMonthHighlights[index].amount) : "—")}</span>
          </div>)}
        </div>
        <div style={{ marginTop: 16, padding: "14px 10px 8px", border: "1px solid #e3eaf4", borderRadius: 17, background: "linear-gradient(180deg,#fbfdff,#ffffff)", minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", padding: "0 8px 5px" }}><strong style={{ color: "#263b5e", fontSize: 11 }}>DAILY SALES COMPARISON</strong><span style={{ color: "#94a3b8", fontSize: 9 }}>₹ INR · Day of month</span></div>
          <svg viewBox="0 0 1000 330" role="img" aria-label="Combined smooth daily sales graph for the last three months" style={{ display: "block", width: "100%", height: "clamp(230px,32vw,365px)", overflow: "visible" }}>
            <defs>
              <linearGradient id="ncsSalesBlueFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#2563eb" stopOpacity=".16" /><stop offset="100%" stopColor="#2563eb" stopOpacity="0" /></linearGradient>
              <linearGradient id="ncsSalesGoldFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#d4af37" stopOpacity=".13" /><stop offset="100%" stopColor="#d4af37" stopOpacity="0" /></linearGradient>
              <linearGradient id="ncsSalesGreenFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity=".13" /><stop offset="100%" stopColor="#10b981" stopOpacity="0" /></linearGradient>
              <linearGradient id="ncsSalesRedFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#ef4444" stopOpacity=".17" /><stop offset="100%" stopColor="#ef4444" stopOpacity="0" /></linearGradient>
            </defs>
            {[0,1,2,3,4].map((tick) => { const y = 28 + tick * 62; const value = threeMonthMax * (4 - tick) / 4; return <g key={tick}><line x1="66" x2="970" y1={y} y2={y} stroke="#e8eef6" strokeDasharray="4 7" /><text x="56" y={y+4} textAnchor="end" fill="#8491a5" fontSize="11">{value >= 1000 ? "₹" + (value/1000).toFixed(0) + "k" : "₹" + Math.round(value)}</text></g>; })}
            {[1,5,10,15,20,25,31].map((day) => <g key={day}><line x1={74+((day-1)/30)*880} x2={74+((day-1)/30)*880} y1="28" y2="276" stroke="#f0f3f8" strokeDasharray="2 8" /><text x={74+((day-1)/30)*880} y="302" textAnchor="middle" fill="#8491a5" fontSize="11">{day}</text></g>)}
            {threeMonthSeries.map((month,index) => {
              const coords = month.points.map(point => ({ x: 74 + ((point.day-1)/30)*880, y: 276 - (Math.max(0,point.amount)/threeMonthMax)*248 }));
              let path = "";
              if (coords.length) {
                path = "M " + coords[0].x + " " + coords[0].y;
                for (let i=0;i<coords.length-1;i++) {
                  const p0=coords[Math.max(0,i-1)],p1=coords[i],p2=coords[i+1],p3=coords[Math.min(coords.length-1,i+2)];
                  path += " C " + (p1.x+(p2.x-p0.x)/6) + " " + (p1.y+(p2.y-p0.y)/6) + ", " + (p2.x-(p3.x-p1.x)/6) + " " + (p2.y-(p3.y-p1.y)/6) + ", " + p2.x + " " + p2.y;
                }
              }
              const fillPath = path ? path + " L " + coords[coords.length-1].x + " 276 L " + coords[0].x + " 276 Z" : "";
              const lowest = month.total === Math.min(...threeMonthSeries.map(m=>m.total));
              const stroke = month.key === "2026-11" || lowest ? "#ef4444" : month.color;
              const fill = month.key === "2026-11" || lowest ? "url(#ncsSalesRedFill)" : index===0 ? "url(#ncsSalesBlueFill)" : index===1 ? "url(#ncsSalesGoldFill)" : "url(#ncsSalesGreenFill)";
              return <g key={month.key}>
                <path d={fillPath} fill={fill} />
                <path d={path} fill="none" stroke={stroke} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" style={{ filter: "drop-shadow(0 3px 5px " + (lowest ? "rgba(239,68,68,.22)" : month.glow) + ")" }} />
                <title>{month.label} · {formatCurrency(month.total)}{lowest ? " · Lowest month" : ""}</title>
              </g>;
            })}
            <line x1="66" x2="970" y1="276" y2="276" stroke="#cbd5e1" strokeWidth="1.2" />
          </svg>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "12px 25px", flexWrap: "wrap", padding: "3px 8px 8px" }}>
            {threeMonthSeries.map(month => { const lowest = month.total === Math.min(...threeMonthSeries.map(m=>m.total)); return <span key={month.key} style={{ display: "inline-flex", alignItems: "center", gap: 7, color: "#52627b", fontSize: 10, fontWeight: 800 }}><i style={{ width: 23, height: 4, borderRadius: 4, background: month.key === "2026-11" || lowest ? "#ef4444" : month.color }} />{month.label}{month.key === "2026-11" ? " · November sales" : lowest ? " · Lowest" : ""}</span>; })}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginTop: 12, padding: "10px 12px", borderRadius: 12, background: "#edf3fb", color: "#52627a", fontSize: 10 }}>
          <span>Silky smooth curves without daily dots. The lowest-sales month is highlighted in red.</span><span style={{ fontWeight: 850, color: "#102d60" }}>No bill, stock or dues changes</span>
        </div>
      </section>

      <NcsSalesForecastEngine
        points={threeMonthSales[0].points}
        elapsedDays={todayStart.getDate()}
        monthDays={new Date(todayStart.getFullYear(), todayStart.getMonth() + 1, 0).getDate()}
        monthLabel={threeMonthSales[0].label}
      />

      <section className="panel" style={{ marginBottom: 22, padding: 24, borderRadius: 22, background: "linear-gradient(135deg, #ffffff 0%, #f3f6ff 58%, #fffaf0 100%)", border: "1px solid #e4e9f5" }}>
        <div className="sectionHeader" style={{ marginBottom: 18 }}>
          <div><span style={{ color: "#6D4DFF", fontWeight: 800, letterSpacing: 1.2 }}>OWNER BUSINESS INTELLIGENCE</span><h2 style={{ marginTop: 5 }}>Business Growth & Comparisons</h2><p style={{ margin: "5px 0 0", color: "#64748b", fontSize: 13 }}>POS net sales • same-time comparisons • India local time</p></div>
          <span style={{ fontSize: 12, color: "#64748b" }}>Updated {comparisonNow.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14 }}>
          {[
            { title: "TODAY • SO FAR", current: todayComparisonSales, previous: yesterdayComparisonSales, change: todaySalesChange, previousLabel: "Yesterday same time" },
            { title: "MONTH TO DATE", current: monthComparisonSales, previous: previousMonthDisplayAmount, change: monthSalesChange, previousLabel: previousMonthIsFullMonthReference ? "November 2026 full-month sales" : "Previous month same period" },
          ].map((item) => <div key={item.title} style={{ background: "#fff", border: "1px solid #e7eaf2", borderRadius: 16, padding: 17, boxShadow: "0 8px 24px rgba(31,45,80,.05)" }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: "#64748b", letterSpacing: 1 }}>{item.title}</div><div style={{ fontSize: 25, fontWeight: 900, color: "#172554", margin: "7px 0 3px" }}>{formatCurrency(item.current)}</div><div style={{ fontSize: 12, color: "#64748b" }}>{item.previousLabel}: {item.previous === null ? "Under verification" : formatCurrency(item.previous)}</div>
            <div style={{ marginTop: 12, display: "inline-flex", alignItems: "center", gap: 6, borderRadius: 999, padding: "5px 10px", background: item.change === null ? "#f1f5f9" : item.change >= 0 ? "#e8f8ef" : "#fff0f0", color: item.change === null ? "#64748b" : item.change >= 0 ? "#15803d" : "#b91c1c", fontSize: 12, fontWeight: 800 }}>{item.change === null ? (previousMonthIsFullMonthReference && item.title === "MONTH TO DATE" ? "November full-month reference · percentage not like-for-like" : "No previous sales to compare") : (item.change >= 0 ? "▲ " : "▼ ") + Math.abs(item.change).toFixed(1) + "% " + (item.change >= 0 ? "up" : "down")}</div>
          </div>)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 20, marginTop: 20 }}>
          {[
            { title: "Today vs Yesterday", left: "Yesterday", right: "Today", a: yesterdayComparisonSales, b: todayComparisonSales },
            { title: "Previous Month vs This Month", left: previousMonthIsFullMonthReference ? "November 2026 • full month" : "Previous month", right: "This month", a: previousMonthDisplayAmount, b: monthComparisonSales },
          ].map((chart) => <div key={chart.title} style={{ background: "#fff", border: "1px solid #e7eaf2", borderRadius: 16, padding: 16 }}>
            <strong style={{ color: "#172554", fontSize: 14 }}>{chart.title}</strong>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, alignItems: "end", height: 142, marginTop: 14, borderBottom: "1px solid #e2e8f0", padding: "0 8px" }}>
              {[{ label: chart.left, value: chart.a, color: "#9aa8c7" }, { label: chart.right, value: chart.b, color: "#6D4DFF" }].map((bar) => <div key={bar.label} style={{ display: "flex", flexDirection: "column", justifyContent: "end", alignItems: "center", height: "100%", gap: 5 }}>
                <b style={{ fontSize: 11, color: "#334155" }}>{bar.value === null ? "Under verification" : formatCurrency(bar.value)}</b><div title={bar.value === null ? bar.label + ": under verification" : bar.label + ": " + formatCurrency(bar.value)} style={{ width: "min(72px, 70%)", height: bar.value === null ? "0%" : Math.max(4, (Math.max(0, bar.value) / comparisonMax) * 88) + "%", minHeight: bar.value === null ? 0 : 4, borderRadius: "9px 9px 2px 2px", background: bar.color, transition: "height .35s ease" }} /><span style={{ fontSize: 11, color: "#64748b", whiteSpace: "nowrap" }}>{bar.label}</span>
              </div>)}
            </div>
          </div>)}
        </div>
        <div style={{ marginTop: 14, padding: 18, border: "1px solid #dbe5f3", borderRadius: 16, background: "linear-gradient(135deg,#f4f8ff,#fffdf5)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <div><strong style={{ color: "#102d60", fontSize: 14 }}>Sales Intelligence</strong><div style={{ color: "#64748b", fontSize: 10, marginTop: 3 }}>Insights calculated from recorded POS sales already loaded on this dashboard</div></div>
            <span style={{ padding: "6px 10px", borderRadius: 99, background: "#e8f1ff", color: "#174a9b", fontSize: 9, fontWeight: 900 }}>NO EXTRA DATABASE QUERIES</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10, marginTop: 13 }}>
            {[
              { label: "AVERAGE NET SALES / DAY", value: formatCurrency(currentMonthAveragePerDay), note: "Current month elapsed days" },
              { label: "BEST SALES DAY", value: bestSalesDay.day ? formatCurrency(bestSalesDay.amount) : "—", note: bestSalesDay.day ? "Day " + bestSalesDay.day + " of this month" : "No recorded sales yet" },
              { label: "ACTIVE SALES DAYS", value: String(currentMonthActiveDays), note: "Days with positive net sales" },
              { label: "MONTH-TO-DATE CHANGE", value: previousMonthNeedsVerification ? "Pending" : monthSalesChange === null ? "—" : (monthSalesChange >= 0 ? "+" : "−") + Math.abs(monthSalesChange).toFixed(1) + "%", note: previousMonthNeedsVerification ? "November sales data is under verification" : "Vs same elapsed period last month" },
            ].map((item) => <div key={item.label} style={{ padding: "12px 13px", borderRadius: 12, border: "1px solid #e4eaf4", background: "#fff", minWidth: 0 }}>
              <span style={{ display: "block", color: "#718096", fontSize: 9, fontWeight: 900, letterSpacing: .6 }}>{item.label}</span>
              <strong style={{ display: "block", marginTop: 7, color: "#102d60", fontSize: 18, fontWeight: 900, overflowWrap: "anywhere" }}>{item.value}</strong>
              <small style={{ display: "block", marginTop: 4, color: "#7b8799", fontSize: 9 }}>{item.note}</small>
            </div>)}
          </div>
        </div>
        <p style={{ margin: "14px 0 0", color: "#64748b", fontSize: 11 }}>Completed POS bills minus completed refunds, plus exchange settlement differences. Today and month figures are compared only up to the same elapsed time. No forecast or estimated sales are included.</p>
      </section>

      <section className="ncsModuleSection" aria-label="Store management modules">
        <div className="ncsSectionHeading"><div><span className="ncsEyebrow">WORKSPACE</span><h2>Manage your business</h2><p>Open a workspace to continue your daily operations.</p></div><span className="ncsSectionNote">6 KEY WORKSPACES</span></div>
        <div className="ncsModuleGrid">
          <Link href="/admin/pos" className="ncsModuleCard moduleSales"><span className="ncsModuleIcon">₹</span><span className="ncsModuleText"><small>01 · TRANSACTIONS</small><strong>Sales & Billing</strong><em>{formatCurrency(business.todaySales)} sales today</em></span><b>↗</b></Link>
          <Link href="/admin/stock-intelligence" className="ncsModuleCard moduleStock"><span className="ncsModuleIcon">▦</span><span className="ncsModuleText"><small>02 · INVENTORY</small><strong>Stock Control</strong><em>{dashboardStats.lowStockProducts} low-stock alerts</em></span><b>↗</b></Link>
          <Link href="/admin/customer-dues" className="ncsModuleCard moduleCustomers"><span className="ncsModuleIcon">◎</span><span className="ncsModuleText"><small>03 · RECEIVABLES</small><strong>Customer Accounts</strong><em>{formatCurrency(business.totalReceivable)} outstanding</em></span><b>↗</b></Link>
          <Link href="/admin/cash-bank-book" className="ncsModuleCard moduleFinance"><span className="ncsModuleIcon">▤</span><span className="ncsModuleText"><small>04 · FINANCE</small><strong>Cash & Bank</strong><em>{formatCurrency(business.cashBalance + business.digitalBalance)} available balance</em></span><b>↗</b></Link>
          <Link href="/admin/profit-intelligence" className="ncsModuleCard moduleProfit"><span className="ncsModuleIcon">↗</span><span className="ncsModuleText"><small>05 · PERFORMANCE</small><strong>Profit Intelligence</strong><em>{formatCurrency(todayOwnerProfit.actualProfit)} tracked profit</em></span><b>↗</b></Link>
          <Link href="/admin/analytics/visitors" className="ncsModuleCard moduleOnline"><span className="ncsModuleIcon">◇</span><span className="ncsModuleText"><small>06 · E-COMMERCE</small><strong>Online Store</strong><em>{todayTraffic.uniqueVisitors} visitors today</em></span><b>↗</b></Link>
        </div>
      </section>

      <style jsx global>{`
        /* ============================================================
           NCS MATRIX DASHBOARD 1.0 • SPATIAL BUSINESS CONTROL FIELD
           Existing business logic and every existing dashboard section
           remain intact; this layer only adds a spatial navigation surface
           and unifies motion/depth language.
           ============================================================ */
        .ncsWelcomePanel.ncsAiCommandCenter {
          display:block!important;
          padding:0!important;
          overflow:visible!important;
          background:transparent!important;
          border:0!important;
          box-shadow:none!important;
        }
        .ncsWelcomePanel.ncsAiCommandCenter > section {
          margin:0!important;
          width:100%!important;
          border-radius:24px!important;
          box-shadow:0 18px 42px rgba(10,46,115,.14)!important;
        }
        .ncsLiveTicker { display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:10px;padding:8px 12px;margin:0 8px;border:1px solid rgba(212,175,55,.32);border-radius:14px;background:linear-gradient(135deg,rgba(8,35,82,.94),rgba(17,76,111,.94));color:#fff;box-shadow:0 7px 18px rgba(7,29,69,.12);font-variant-numeric:tabular-nums; }
        .ncsLiveTicker > strong {font-size:13px;letter-spacing:.3px;white-space:nowrap}
        .ncsLiveBadge {display:inline-flex;align-items:center;gap:5px;color:#b8f5d2;font-size:9px;font-weight:900;letter-spacing:.8px}
        .ncsLiveBadge i {width:7px;height:7px;border-radius:50%;background:#32d583;box-shadow:0 0 0 4px rgba(50,213,131,.13);animation:ncsLiveBlink 1.8s ease-in-out infinite}
        .ncsLiveSales {font-size:9px;color:#d7e5ff;white-space:nowrap}
        .ncsLiveSales b {margin-left:4px;color:#f6d778;font-size:12px}
        .ncsLiveTicker small {font-size:9px;color:#c3d5f5;white-space:nowrap}
        @keyframes ncsLiveBlink {50%{opacity:.45;box-shadow:0 0 0 6px rgba(50,213,131,.04)}}
        @media(max-width:760px){.ncsLiveTicker{width:100%;margin:8px 0}}

        /* Final KPI cleanup: remove inherited decorative rails and text markers */
        .dashboardPage .executivePulseMetric,
        .dashboardPage .executivePulseMetric.profit,
        .dashboardPage .executivePulseMetric.money,
        .dashboardPage .executivePulseMetric.receivable,
        .dashboardPage .executivePulseMetric.payable,
        .dashboardPage .executivePulseMetric.orders {
          border-left:1px solid rgba(212,175,55,.30) !important;
          outline:0 !important;
          box-shadow:0 10px 24px rgba(10,35,82,.10) !important;
          background:linear-gradient(145deg,#12366f 0%,#1b5885 100%) !important;
          padding-left:18px !important;
        }
        .dashboardPage .executivePulseMetric::before,
        .dashboardPage .executivePulseMetric::after,
        .dashboardPage .executivePulseMetric span::before,
        .dashboardPage .executivePulseMetric span::after,
        .dashboardPage .executivePulseMetric strong::before,
        .dashboardPage .executivePulseMetric strong::after,
        .dashboardPage .executivePulseMetric small::before,
        .dashboardPage .executivePulseMetric small::after {
          content:none !important;display:none !important;border:0 !important;
          box-shadow:none !important;animation:none !important;
        }
        .dashboardPage .executivePulseMetric span,
        .dashboardPage .executivePulseMetric strong,
        .dashboardPage .executivePulseMetric small {
          display:block !important;border:0 !important;border-left:0 !important;
          padding-left:0 !important;box-shadow:none !important;
          background:transparent !important;
        }
        .dashboardPage .executivePulseMetric span {color:#f6d778 !important;font-size:9px !important}
        .dashboardPage .executivePulseMetric strong {color:#fff !important;font-size:clamp(20px,1.7vw,25px) !important}
        .dashboardPage .executivePulseMetric.profit strong {color:#a8f2d0 !important}
        .dashboardPage .executivePulseMetric small {color:rgba(255,255,255,.78) !important;font-size:9px !important}
        .dashboardPage.ncsAdvancedDashboard {
          --mx-ink:#1b1732;
          --mx-violet:#6d4dff;
          --mx-cyan:#18bed1;
          --mx-pink:#e950a5;
          --mx-gold:#e6b93d;
          --mx-green:#00a67a;
          position:relative;
          background:transparent !important;
        }

        /* NCS OWNER COMMAND DECK — premium dark signal header */
        .dashboardPage .hero {
          position:relative;
          min-height:168px;
          display:flex;
          align-items:center !important;
          overflow:hidden;
          padding:24px 28px !important;
          border:1px solid rgba(230,185,61,.30) !important;
          border-radius:26px !important;
          background:
            radial-gradient(circle at 82% 10%,rgba(24,190,209,.24),transparent 24%),
            radial-gradient(circle at 13% 118%,rgba(233,80,165,.22),transparent 34%),
            radial-gradient(circle at 58% -35%,rgba(109,77,255,.28),transparent 38%),
            linear-gradient(118deg,#121026 0%,#251647 37%,#183d59 70%,#0b4d4a 100%) !important;
          color:#fff !important;
          box-shadow:
            0 24px 60px rgba(25,20,58,.22),
            inset 0 1px 0 rgba(255,255,255,.11),
            inset 0 -1px 0 rgba(230,185,61,.08) !important;
          isolation:isolate;
        }

        .dashboardPage .hero::before {
          content:"";
          position:absolute;
          left:22px;
          right:22px;
          top:0;
          height:2px;
          pointer-events:none;
          background:linear-gradient(90deg,transparent,rgba(230,185,61,.88),rgba(24,190,209,.76),transparent);
          box-shadow:0 0 22px rgba(230,185,61,.18);
          z-index:1;
        }

        .dashboardPage .hero::after {
          content:"";
          position:absolute;
          inset:0;
          pointer-events:none;
          background:
            linear-gradient(rgba(255,255,255,.032) 1px,transparent 1px),
            linear-gradient(90deg,rgba(255,255,255,.032) 1px,transparent 1px),
            linear-gradient(105deg,transparent 0 62%,rgba(255,255,255,.035) 62% 63%,transparent 63% 100%);
          background-size:30px 30px,30px 30px,100% 100%;
          mask-image:linear-gradient(90deg,rgba(0,0,0,.88),rgba(0,0,0,.48) 66%,transparent 96%);
          z-index:0;
        }

        .dashboardPage .hero > * { position:relative; z-index:2; }

        .dashboardPage .hero > div:not(.heroMotion):not(.heroActions) {
          max-width:730px;
          padding-left:2px;
        }

        .dashboardPage .hero > div:not(.heroMotion):not(.heroActions) > span {
          display:inline-flex;
          align-items:center;
          min-height:25px;
          padding:0 10px;
          border:1px solid rgba(230,185,61,.28);
          border-radius:999px;
          background:rgba(230,185,61,.09);
          color:#f6d66f !important;
          box-shadow:inset 0 1px 0 rgba(255,255,255,.06);
          letter-spacing:1.15px !important;
        }

        .dashboardPage .hero h1 {
          margin-top:10px !important;
          color:#fff !important;
          font-size:clamp(31px,3.5vw,46px) !important;
          line-height:1.02 !important;
          letter-spacing:-1.45px !important;
          text-shadow:0 7px 28px rgba(3,8,28,.28);
        }

        .dashboardPage .hero p {
          max-width:700px;
          margin-top:9px !important;
          color:rgba(255,255,255,.78) !important;
          font-size:10px !important;
          line-height:1.6 !important;
        }

        .dashboardPage .hero small {
          margin-top:9px !important;
          color:rgba(255,255,255,.52) !important;
          font-size:8px !important;
        }

        .dashboardPage .heroMotion {
          opacity:.82;
        }

        .dashboardPage .heroRupee {
          color:rgba(246,214,111,.12) !important;
          filter:drop-shadow(0 0 24px rgba(230,185,61,.12));
        }

        .dashboardPage .heroShopExit {
          opacity:.78;
          transform:scale(.91);
          transform-origin:right bottom;
        }

        .dashboardPage .heroActions {
          flex:0 0 auto;
          display:flex;
          align-items:center;
          gap:7px;
          padding:7px;
          border:1px solid rgba(255,255,255,.12);
          border-radius:17px;
          background:rgba(9,12,35,.24);
          box-shadow:
            0 12px 34px rgba(5,7,28,.18),
            inset 0 1px 0 rgba(255,255,255,.07);
          backdrop-filter:blur(16px);
        }

        .dashboardPage .heroActions button,
        .dashboardPage .heroActions a {
          min-height:42px !important;
          border-radius:11px !important;
        }

        .dashboardPage .heroActions button {
          border-color:rgba(255,255,255,.17) !important;
          background:rgba(255,255,255,.075) !important;
          color:#fff !important;
          box-shadow:inset 0 1px 0 rgba(255,255,255,.04);
        }

        .dashboardPage .heroActions button:hover {
          background:rgba(255,255,255,.13) !important;
          border-color:rgba(255,255,255,.24) !important;
        }

        .dashboardPage .heroActions a {
          border:1px solid rgba(246,214,111,.88) !important;
          background:linear-gradient(135deg,#ffe58c,#f2b643) !important;
          color:#211539 !important;
          box-shadow:0 9px 24px rgba(242,182,67,.24) !important;
        }

        .dashboardPage .heroActions .detailsToggleButton {
          border-color:rgba(24,190,209,.28) !important;
          background:rgba(24,190,209,.10) !important;
        }

        .dashboardPage .heroActions button:last-child {
          border-color:rgba(233,80,165,.24) !important;
          background:rgba(233,80,165,.09) !important;
        }

        @media (max-width:1180px) {
          .dashboardPage .hero {
            align-items:flex-start !important;
            flex-direction:column;
            gap:18px;
          }

          .dashboardPage .heroActions {
            width:100%;
            justify-content:flex-start;
          }

          .dashboardPage .heroShopExit {
            opacity:.36;
          }
        }

        .ncsMatrixField {
          order:1;
          position:relative;
          min-height:330px;
          margin:18px 0;
          overflow:hidden;
          border:1px solid rgba(255,255,255,.14);
          border-radius:28px;
          background:
            radial-gradient(circle at 50% 47%,rgba(109,77,255,.31),transparent 24%),
            radial-gradient(circle at 15% 18%,rgba(233,80,165,.18),transparent 23%),
            radial-gradient(circle at 87% 80%,rgba(24,190,209,.17),transparent 25%),
            linear-gradient(145deg,#17122f 0%,#25194f 48%,#173c56 100%);
          box-shadow:
            0 28px 70px rgba(29,20,73,.20),
            inset 0 1px 0 rgba(255,255,255,.09);
          color:#fff;
          isolation:isolate;
        }

        .ncsMatrixBackdrop {
          position:absolute;
          inset:0;
          z-index:-1;
          overflow:hidden;
          pointer-events:none;
          background:
            linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),
            linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);
          background-size:28px 28px;
        }

        .ncsMatrixRing,
        .ncsMatrixAxis {
          position:absolute;
          left:50%;
          top:56%;
          transform:translate(-50%,-50%);
          pointer-events:none;
        }

        .ncsMatrixRing {
          border:1px solid rgba(184,174,255,.20);
          border-radius:50%;
          box-shadow:0 0 44px rgba(109,77,255,.08) inset;
        }
        .ncsMatrixRingOne { width:300px; height:300px; animation:ncsMatrixBreath 6s ease-in-out infinite; }
        .ncsMatrixRingTwo { width:430px; height:190px; opacity:.55; }
        .ncsMatrixAxisX { width:72%; height:1px; background:linear-gradient(90deg,transparent,rgba(255,255,255,.16),transparent); }
        .ncsMatrixAxisY { width:1px; height:72%; background:linear-gradient(transparent,rgba(255,255,255,.13),transparent); }

        .ncsMatrixHeader {
          position:relative;
          z-index:3;
          display:flex;
          align-items:flex-start;
          justify-content:space-between;
          gap:16px;
          padding:18px 20px 0;
        }
        .ncsMatrixHeader > div { display:grid; gap:3px; }
        .ncsMatrixHeader span {
          color:#8cecff;
          font-size:8px;
          font-weight:950;
          letter-spacing:1.35px;
        }
        .ncsMatrixHeader strong { font-size:18px; letter-spacing:-.35px; }
        .ncsMatrixHeader small { color:rgba(255,255,255,.55); font-size:9px; font-weight:700; }

        .ncsMatrixStage {
          position:relative;
          z-index:2;
          width:min(920px,calc(100% - 34px));
          height:255px;
          margin:0 auto;
        }

        .ncsMatrixCore {
          position:absolute;
          left:50%;
          top:51%;
          width:166px;
          height:166px;
          transform:translate(-50%,-50%);
          display:flex;
          flex-direction:column;
          align-items:center;
          justify-content:center;
          border:1px solid rgba(255,255,255,.28);
          border-radius:50%;
          background:
            radial-gradient(circle at 50% 36%,rgba(255,255,255,.15),transparent 31%),
            linear-gradient(145deg,rgba(109,77,255,.78),rgba(31,27,78,.96) 58%,rgba(24,190,209,.43));
          box-shadow:
            0 0 0 10px rgba(109,77,255,.06),
            0 0 0 22px rgba(109,77,255,.035),
            0 24px 55px rgba(7,5,35,.42),
            inset 0 1px 0 rgba(255,255,255,.24);
          text-align:center;
        }
        .ncsMatrixCorePulse {
          position:absolute;
          inset:-9px;
          border:1px solid rgba(102,238,255,.28);
          border-radius:50%;
          animation:ncsMatrixPulse 2.8s ease-out infinite;
        }
        .ncsMatrixCore small { color:#a9f2ff; font-size:7px; font-weight:950; letter-spacing:1.5px; }
        .ncsMatrixCore strong { margin-top:5px; font-size:25px; font-weight:950; letter-spacing:-1px; }
        .ncsMatrixCore p { margin:5px 0 0; color:rgba(255,255,255,.62); font-size:7px; font-weight:850; letter-spacing:.75px; }
        .ncsMatrixCoreStatus { margin-top:10px; display:flex; align-items:center; gap:5px; color:#aef8cf; font-size:7px; font-weight:950; letter-spacing:1px; }
        .ncsMatrixCoreStatus i { width:7px; height:7px; border-radius:50%; background:#45e69c; box-shadow:0 0 12px #45e69c; }

        .ncsMatrixNode {
          position:absolute;
          width:220px;
          min-height:72px;
          display:grid;
          grid-template-columns:42px minmax(0,1fr);
          align-items:center;
          gap:10px;
          padding:11px 13px;
          border:1px solid rgba(255,255,255,.15);
          border-radius:18px;
          background:rgba(255,255,255,.075);
          box-shadow:
            0 14px 28px rgba(7,6,31,.18),
            inset 0 1px 0 rgba(255,255,255,.08);
          color:#fff !important;
          text-decoration:none !important;
          backdrop-filter:blur(15px);
          transition:transform .22s ease,border-color .22s ease,background .22s ease,box-shadow .22s ease;
        }
        .ncsMatrixNode:hover {
          transform:translateY(-4px) scale(1.015);
          border-color:rgba(255,255,255,.36);
          background:rgba(255,255,255,.12);
          box-shadow:0 20px 40px rgba(7,6,31,.28),inset 0 1px 0 rgba(255,255,255,.13);
        }
        .ncsMatrixNodeIcon {
          width:42px;
          height:42px;
          display:grid;
          place-items:center;
          border:1px solid rgba(255,255,255,.18);
          border-radius:14px;
          background:var(--node,rgba(109,77,255,.6));
          color:#fff;
          font-size:18px;
          font-weight:950;
          box-shadow:0 8px 20px color-mix(in srgb,var(--node,#6d4dff) 26%,transparent);
        }
        .ncsMatrixNode > div { min-width:0; display:grid; gap:2px; }
        .ncsMatrixNode small { color:rgba(255,255,255,.48); font-size:6.5px; font-weight:950; letter-spacing:1px; }
        .ncsMatrixNode strong { overflow:hidden; color:#fff; font-size:10px; font-weight:950; text-overflow:ellipsis; white-space:nowrap; }
        .ncsMatrixNode b { overflow:hidden; color:rgba(255,255,255,.70); font-size:7px; font-weight:750; text-overflow:ellipsis; white-space:nowrap; }

        .ncsMatrixNodeSales { --node:#6d4dff; left:1%; top:17%; }
        .ncsMatrixNodeStock { --node:#00a67a; left:3%; bottom:8%; }
        .ncsMatrixNodeCustomer { --node:#e950a5; left:50%; bottom:-1%; transform:translateX(-50%); }
        .ncsMatrixNodeCustomer:hover { transform:translateX(-50%) translateY(-4px) scale(1.015); }
        .ncsMatrixNodeFinance { --node:#f29b30; right:1%; top:17%; }
        .ncsMatrixNodeProfit { --node:#18bed1; right:3%; bottom:8%; }
        .ncsMatrixNodeWeb { --node:#5c6bc0; left:50%; top:-2%; transform:translateX(-50%); }
        .ncsMatrixNodeWeb:hover { transform:translateX(-50%) translateY(-4px) scale(1.015); }

        .dashboardPage .executivePulseStrip {
          border:1px solid rgba(109,77,255,.14) !important;
          border-radius:22px !important;
          background:rgba(255,255,255,.74) !important;
          box-shadow:0 14px 40px rgba(40,31,88,.07) !important;
          backdrop-filter:blur(14px);
        }

        .dashboardPage .primaryKpis > *,
        .dashboardPage .panel,
        .dashboardPage .todayOwnerProfitPanel,
        .dashboardPage .profitIntelligencePanel,
        .dashboardPage .googleBusinessPanel,
        .dashboardPage .quickActionsPanel,
        .dashboardPage .visitorSummaryPanel {
          border-color:rgba(92,76,151,.12) !important;
          box-shadow:
            0 14px 38px rgba(38,29,81,.065),
            inset 0 1px 0 rgba(255,255,255,.85) !important;
        }

        .dashboardPage .primaryKpis > * {
          transition:transform .22s ease,box-shadow .22s ease,border-color .22s ease;
        }
        .dashboardPage .primaryKpis > *:hover {
          transform:translateY(-4px);
          border-color:rgba(109,77,255,.24) !important;
          box-shadow:0 20px 45px rgba(50,37,102,.11) !important;
        }

        @keyframes ncsMatrixBreath {
          0%,100% { transform:translate(-50%,-50%) scale(.97); opacity:.45; }
          50% { transform:translate(-50%,-50%) scale(1.04); opacity:.82; }
        }
        @keyframes ncsMatrixPulse {
          0% { transform:scale(.92); opacity:.65; }
          75%,100% { transform:scale(1.16); opacity:0; }
        }

        @media (max-width:1100px) {
          .ncsMatrixField { min-height:auto; padding-bottom:18px; }
          .ncsMatrixStage {
            width:auto;
            height:auto;
            display:grid;
            grid-template-columns:repeat(3,minmax(0,1fr));
            gap:10px;
            margin:14px;
          }
          .ncsMatrixCore {
            position:relative;
            left:auto;
            top:auto;
            width:auto;
            height:auto;
            min-height:92px;
            transform:none;
            border-radius:20px;
            grid-column:2;
            grid-row:1 / span 2;
          }
          .ncsMatrixNode,
          .ncsMatrixNodeSales,
          .ncsMatrixNodeStock,
          .ncsMatrixNodeCustomer,
          .ncsMatrixNodeFinance,
          .ncsMatrixNodeProfit,
          .ncsMatrixNodeWeb {
            position:relative;
            left:auto;
            right:auto;
            top:auto;
            bottom:auto;
            width:auto;
            transform:none;
          }
          .ncsMatrixNode:hover,
          .ncsMatrixNodeCustomer:hover,
          .ncsMatrixNodeWeb:hover { transform:translateY(-3px); }
        }

        @media (max-width:720px) {
          .ncsMatrixHeader { flex-direction:column; }
          .ncsMatrixStage { grid-template-columns:1fr; }
          .ncsMatrixCore { grid-column:auto; grid-row:auto; min-height:110px; }
          .ncsMatrixNode { min-height:66px; }
        }

      `}</style>

      



      {errorMessage && (
        <div className="message errorMessage">
          {errorMessage}
        </div>
      )}

      {visitorError && (
        <div className="message warningMessage">
          {visitorError}
        </div>
      )}

      

      

      

      <section className="profitIntelligencePanel">
        <div className="profitGlow" aria-hidden="true" />
        <div className="sectionHeader profitHeader">
          <div>
            <span>PROFIT INTELLIGENCE</span>
            <h2>Know What Is Actually Making Money</h2>
            <p className="profitSubtitle">
              Profit uses only registered stock: actual sold value minus purchase cost. MRP and Quick Items are excluded.
            </p>
          </div>

          <Link
            href="/admin/profit-intelligence"
            className="profitOpenButton"
          >
            Open Profit Intelligence →
          </Link>
        </div>

        {profitSummaryLoading ? (
          <div className="profitLoading">
            Reading live profit intelligence...
          </div>
        ) : (
          <div className="profitDashboardGrid">
            <div className="profitMetricCard">
              <span>30 DAY REVENUE</span>
              <strong>{formatCurrency(profitRevenue30d)}</strong>
              <small>Actual registered-stock sales • Quick Items excluded</small>
            </div>

            <div className="profitMetricCard highlight">
              <span>GROSS PROFIT</span>
              <strong>{formatCurrency(grossProfit30d)}</strong>
              <small>Actual sold value minus purchase cost</small>
            </div>

            <div className="profitMetricCard">
              <span>GROSS MARGIN</span>
              <strong>{profitMargin30d.toFixed(1)}%</strong>
              <small>Profit efficiency across tracked sales</small>
            </div>

            <div className="profitMetricCard warning">
              <span>MONEY BLOCKED</span>
              <strong>{formatCurrency(blockedMoney)}</strong>
              <small>Capital sitting in slow / dead stock</small>
            </div>

            <div className="profitMetricCard">
              <span>STOCK INVESTMENT</span>
              <strong>{formatCurrency(stockInvestment)}</strong>
              <small>Total inventory investment currently tracked</small>
            </div>
          </div>
        )}
      </section>

            <details style={{ margin: "0 0 22px", border: "1px solid #dce5f2", borderRadius: 18, background: "#fff", overflow: "hidden" }}>
        <summary style={{ cursor: "pointer", listStyle: "none", padding: "17px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, background: "linear-gradient(110deg,#0a2e73,#164d78)", color: "#fff" }}>
          <span><strong style={{ display: "block", fontSize: 15 }}>Advanced Business Intelligence</strong><small style={{ display: "block", marginTop: 4, color: "#dce8f7", fontSize: 11 }}>Stock prediction • customer insights • sales growth • product performance</small></span>
          <span style={{ color: "#f1d98b", fontSize: 11, fontWeight: 900 }}>OPEN INSIGHTS ↓</span>
        </summary>
        <div style={{ padding: "16px 16px 2px" }}>
<section className="panel" style={{ marginBottom: 22, padding: 22, borderRadius: 20, background: "linear-gradient(135deg,#f0f7ff,#fffdf5)", border: "1px solid #dce7f5" }}>
        <div className="sectionHeader" style={{ marginBottom: 8 }}>
          <div><span style={{ color: "#0a2e73", fontWeight: 900, letterSpacing: 1 }}>SMART STOCK PREDICTION</span><h2 style={{ marginTop: 5 }}>Reorder Before You Run Out</h2><p style={{ margin: "5px 0 0", color: "#64748b", fontSize: 12 }}>Based on current stock and recorded sales over the last 30 days. Advisory only — no stock changes.</p></div>
          <span style={{ padding: "6px 10px", borderRadius: 99, background: "#e8f1ff", color: "#174a9b", fontSize: 9, fontWeight: 900 }}>NO EXTRA DATABASE QUERIES</span>
        </div>
        {profitSummaryLoading ? <p style={{ color: "#64748b", fontSize: 12 }}>Preparing stock predictions…</p> : smartStockPredictions.length === 0 ? <p style={{ color: "#64748b", fontSize: 12 }}>No urgent reorder signals in the tracked 30-day stock data.</p> : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 10, marginTop: 14 }}>
          {smartStockPredictions.map((item) => <div key={item.key} style={{ padding: 14, borderRadius: 13, background: "#fff", border: "1px solid #e2e8f0", minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}><strong style={{ color: "#172554", fontSize: 13 }}>{item.product}</strong><span style={{ color: item.risk === "OUT OF STOCK" || item.risk === "URGENT" ? "#b91c1c" : "#a16207", fontSize: 9, fontWeight: 900 }}>{item.risk}</span></div>
            <div style={{ color: "#64748b", fontSize: 11, marginTop: 4 }}>{item.variant}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
              <div><small style={{ color: "#64748b", fontSize: 9 }}>AVAILABLE STOCK</small><strong style={{ display: "block", color: "#102d60", fontSize: 19 }}>{item.stock}</strong></div>
              <div><small style={{ color: "#64748b", fontSize: 9 }}>30-DAY SOLD</small><strong style={{ display: "block", color: "#102d60", fontSize: 19 }}>{item.sold30d}</strong></div>
              <div><small style={{ color: "#64748b", fontSize: 9 }}>EST. DAYS LEFT</small><strong style={{ display: "block", color: "#102d60", fontSize: 16 }}>{item.daysCover === null ? "No recent sales" : item.daysCover.toFixed(1) + " days"}</strong></div>
              <div><small style={{ color: "#64748b", fontSize: 9 }}>SUGGESTED TOP-UP</small><strong style={{ display: "block", color: "#087c62", fontSize: 16 }}>{item.suggestedQty} units</strong></div>
            </div>
          </div>)}
        </div>}
        <p style={{ margin: "12px 0 0", color: "#64748b", fontSize: 10 }}>Planning estimate: average 30-day sales pace × 14 days, less current stock. Confirm supplier availability and actual shelf stock before purchasing.</p>
      </section>

      <section className="panel" style={{ marginBottom: 22, padding: 22, borderRadius: 20, background: "linear-gradient(135deg,#f4f7ff,#fffaf0)", border: "1px solid #dce5f2" }}>
        <div className="sectionHeader" style={{ marginBottom: 14 }}>
          <div><span style={{ color: "#0a2e73", fontWeight: 900, letterSpacing: 1 }}>CUSTOMER INTELLIGENCE</span><h2 style={{ marginTop: 5 }}>Understand Your Best Customers</h2><p style={{ margin: "5px 0 0", color: "#64748b", fontSize: 12 }}>Insights from recorded POS bills already loaded on this dashboard.</p></div>
          <span style={{ padding: "6px 10px", borderRadius: 99, background: "#e8f1ff", color: "#174a9b", fontSize: 9, fontWeight: 900 }}>NO EXTRA DATABASE QUERIES</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10 }}>
          {[
            { label: "IDENTIFIED CUSTOMERS", value: customerIntelligence.total.toLocaleString("en-IN") },
            { label: "REPEAT CUSTOMERS", value: customerIntelligence.repeat.toLocaleString("en-IN") },
            { label: "REPEAT CUSTOMER RATE", value: customerIntelligence.repeatRate.toFixed(1) + "%" },
            { label: "AVG. SPEND / CUSTOMER", value: formatCurrency(customerIntelligence.averageSpend) },
          ].map((metric) => <div key={metric.label} style={{ padding: 13, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}><span style={{ color: "#718096", fontSize: 9, fontWeight: 900 }}>{metric.label}</span><strong style={{ display: "block", color: "#102d60", fontSize: 20, marginTop: 6 }}>{metric.value}</strong></div>)}
        </div>
        <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 9 }}>
          {customerIntelligence.top.map((customer, index) => <div key={customer.phone || customer.name + index} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: 12, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}>
            <div style={{ minWidth: 0 }}><strong style={{ display: "block", color: "#172554", fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{index + 1}. {customer.name}</strong><small style={{ color: "#64748b", fontSize: 10 }}>{customer.bills} bills • {customer.phone ? "Phone recorded" : "Name match"}</small></div>
            <strong style={{ color: "#087c62", fontSize: 13, whiteSpace: "nowrap" }}>{formatCurrency(customer.spend)}</strong>
          </div>)}
        </div>
        <p style={{ margin: "12px 0 0", color: "#64748b", fontSize: 10 }}>Customer matching uses phone number when available, otherwise customer name. Figures reflect loaded, successful POS bills only; anonymous bills are excluded.</p>
      </section>

      <section className="panel" style={{ marginBottom: 22, padding: 22, borderRadius: 20, background: "linear-gradient(135deg,#0a2e73,#173f80 58%,#263b59)", color: "#fff", boxShadow: "0 14px 36px rgba(10,46,115,.16)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap" }}>
          <div>
            <span style={{ color: "#e8c96a", fontSize: 10, fontWeight: 900, letterSpacing: 1.5 }}>NEW CITY STYLE • OWNER COMMAND CENTER</span>
            <h2 style={{ margin: "7px 0 4px", fontSize: 23 }}>Your priority action plan</h2>
            <p style={{ margin: 0, color: "#dbe6f7", fontSize: 12 }}>A single view of what deserves attention next. Review each item before taking action.</p>
          </div>
          <span style={{ padding: "7px 11px", borderRadius: 99, background: "rgba(255,255,255,.12)", color: "#f8e7aa", fontSize: 9, fontWeight: 900 }}>NO EXTRA DATABASE QUERIES</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(205px,1fr))", gap: 10, marginTop: 18 }}>
          {ownerCommandCenter.map((item, index) => <div key={item.key} style={{ padding: 14, borderRadius: 13, background: "rgba(255,255,255,.97)", color: "#172554", border: "1px solid rgba(255,255,255,.45)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <span style={{ color: "#a17b20", fontSize: 9, fontWeight: 900 }}>PRIORITY {index + 1}</span>
              <strong style={{ color: item.count > 0 ? "#b45309" : "#087c62", fontSize: 19 }}>{item.count}</strong>
            </div>
            <h3 style={{ margin: "9px 0 5px", fontSize: 14 }}>{item.title}</h3>
            <p style={{ minHeight: 32, margin: 0, color: "#64748b", fontSize: 11 }}>{item.detail}</p>
            <Link href={item.href} style={{ display: "inline-block", marginTop: 12, color: "#0a2e73", fontSize: 11, fontWeight: 900 }}>Review workspace →</Link>
          </div>)}
        </div>
        <p style={{ margin: "13px 0 0", color: "#dbe6f7", fontSize: 10 }}>Planning guidance only. Counts and balances come from data already loaded on this dashboard; no bills, payments, dues, stock, or orders are changed automatically.</p>
      </section>

      <section className="panel" style={{ marginBottom: 22, padding: 22, borderRadius: 20, background: "linear-gradient(135deg,#fff,#f4f7ff)", border: "1px solid #dce5f2" }}>
        <div className="sectionHeader" style={{ marginBottom: 14 }}>
          <div>
            <span style={{ color: "#0a2e73", fontWeight: 900, letterSpacing: 1 }}>SALES GROWTH INTELLIGENCE</span>
            <h2 style={{ marginTop: 5 }}>Find Your Strongest Sales Days</h2>
            <p style={{ margin: "5px 0 0", color: "#64748b", fontSize: 12 }}>Weekday pattern from the last 30 days of successful POS bills already loaded.</p>
          </div>
          <span style={{ padding: "6px 10px", borderRadius: 99, background: "#e8f1ff", color: "#174a9b", fontSize: 9, fontWeight: 900 }}>NO EXTRA DATABASE QUERIES</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10 }}>
          <div style={{ padding: 13, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}><span style={{ color: "#64748b", fontSize: 9, fontWeight: 900 }}>30-DAY POS SALES</span><strong style={{ display: "block", marginTop: 6, color: "#102d60", fontSize: 19 }}>{formatCurrency(salesGrowthIntelligence.totalSales)}</strong></div>
          <div style={{ padding: 13, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}><span style={{ color: "#64748b", fontSize: 9, fontWeight: 900 }}>RECORDED BILLS</span><strong style={{ display: "block", marginTop: 6, color: "#102d60", fontSize: 19 }}>{salesGrowthIntelligence.totalBills}</strong></div>
          <div style={{ padding: 13, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}><span style={{ color: "#64748b", fontSize: 9, fontWeight: 900 }}>STRONGEST WEEKDAY</span><strong style={{ display: "block", marginTop: 6, color: "#087c62", fontSize: 19 }}>{salesGrowthIntelligence.best.label}</strong><small style={{ color: "#64748b" }}>{formatCurrency(salesGrowthIntelligence.best.sales)} recorded</small></div>
          <div style={{ padding: 13, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}><span style={{ color: "#64748b", fontSize: 9, fontWeight: 900 }}>LOWEST RECORDED WEEKDAY</span><strong style={{ display: "block", marginTop: 6, color: "#a16207", fontSize: 19 }}>{salesGrowthIntelligence.weakest.label}</strong><small style={{ color: "#64748b" }}>{formatCurrency(salesGrowthIntelligence.weakest.sales)} recorded</small></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(125px,1fr))", gap: 8, marginTop: 13 }}>
          {salesGrowthIntelligence.days.map((day) => <div key={day.label} style={{ padding: 10, borderRadius: 10, background: "#fff", border: "1px solid #e2e8f0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 5, color: "#475569", fontSize: 10, fontWeight: 800 }}><span>{day.label.slice(0, 3)}</span><span>{day.occurrences} days</span></div>
            <strong style={{ display: "block", marginTop: 6, color: "#102d60", fontSize: 13 }}>{formatCurrency(day.sales)}</strong>
            <small style={{ display: "block", marginTop: 3, color: "#64748b", fontSize: 9 }}>{day.bills} bills • Avg {formatCurrency(day.averagePerOccurrence)} / day</small>
            <div style={{ height: 5, marginTop: 7, borderRadius: 9, background: "#e8edf5", overflow: "hidden" }}><div style={{ height: "100%", width: (salesGrowthIntelligence.best.sales > 0 ? Math.max(0, day.sales / salesGrowthIntelligence.best.sales * 100) : 0) + "%", background: "#0a2e73", borderRadius: 9 }} /></div>
          </div>)}
        </div>
        <p style={{ margin: "12px 0 0", color: "#64748b", fontSize: 10 }}>Action idea: test a small product display or customer reminder on a weaker weekday, then compare the next 30 days. Each weekday shows its total across the last 30 days and its average per occurrence (for example, average per Sunday). This is a historical average, not a forecast.</p>
      </section>

      <section className="panel" style={{ marginBottom: 22, padding: 22, borderRadius: 20, background: "linear-gradient(135deg,#fff,#f7f9ff)", border: "1px solid #dce5f2" }}>
        <div className="sectionHeader" style={{ marginBottom: 14 }}>
          <div>
            <span style={{ color: "#0a2e73", fontWeight: 900, letterSpacing: 1 }}>BEST-SELLING PRODUCTS INTELLIGENCE</span>
            <h2 style={{ marginTop: 5 }}>What Customers Are Buying</h2>
            <p style={{ margin: "5px 0 0", color: "#64748b", fontSize: 12 }}>Top products ranked by recorded units sold in the last 30 days.</p>
          </div>
          <span style={{ padding: "6px 10px", borderRadius: 99, background: "#e8f1ff", color: "#174a9b", fontSize: 9, fontWeight: 900 }}>EXISTING DATA ONLY</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10, marginBottom: 13 }}>
          <div style={{ padding: 13, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}><span style={{ color: "#64748b", fontSize: 9, fontWeight: 900 }}>TRACKED PRODUCTS SOLD</span><strong style={{ display: "block", marginTop: 6, color: "#102d60", fontSize: 19 }}>{bestSellingProducts.trackedProducts}</strong></div>
          <div style={{ padding: 13, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}><span style={{ color: "#64748b", fontSize: 9, fontWeight: 900 }}>UNITS SOLD • 30 DAYS</span><strong style={{ display: "block", marginTop: 6, color: "#102d60", fontSize: 19 }}>{bestSellingProducts.totalUnits.toLocaleString("en-IN")}</strong></div>
          <div style={{ padding: 13, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}><span style={{ color: "#64748b", fontSize: 9, fontWeight: 900 }}>TRACKED REVENUE</span><strong style={{ display: "block", marginTop: 6, color: "#102d60", fontSize: 19 }}>{formatCurrency(bestSellingProducts.totalRevenue)}</strong></div>
        </div>
        {bestSellingProducts.top.length ? <div style={{ display: "grid", gap: 8 }}>
          {bestSellingProducts.top.map((product, index) => <div key={product.productId} style={{ display: "grid", gridTemplateColumns: "30px minmax(0,1fr) auto", alignItems: "center", gap: 10, padding: 11, borderRadius: 11, background: "#fff", border: "1px solid #e2e8f0" }}>
            <strong style={{ color: "#a17b20", fontSize: 15 }}>#{index + 1}</strong>
            <div style={{ minWidth: 0 }}><strong style={{ display: "block", color: "#102d60", fontSize: 12 }}>{product.name}</strong><span style={{ color: "#64748b", fontSize: 10 }}>{product.sold.toLocaleString("en-IN")} units • {product.share.toFixed(1)}% of tracked units</span><div style={{ height: 4, marginTop: 6, borderRadius: 8, background: "#e8edf5", overflow: "hidden" }}><div style={{ height: "100%", width: product.share + "%", background: "#0a2e73" }} /></div></div>
            <div style={{ textAlign: "right" }}><strong style={{ color: "#087c62", fontSize: 12 }}>{formatCurrency(product.revenue)}</strong><small style={{ display: "block", color: "#64748b", fontSize: 9 }}>Tracked gross profit {formatCurrency(product.profit)}</small></div>
          </div>)}
        </div> : <p style={{ color: "#64748b", fontSize: 12 }}>No product-level sales rows are available in the currently loaded intelligence data.</p>}
        <p style={{ margin: "12px 0 0", color: "#64748b", fontSize: 10 }}>Ranking uses tracked 30-day variant intelligence grouped by product. Revenue and gross profit include only rows with available purchase-cost tracking; use this as a guide, not a complete audited product ledger.</p>
      </section>

      <section className="panel" style={{ marginBottom: 22, padding: 22, borderRadius: 20, background: "linear-gradient(135deg,#fffdf7,#fff)", border: "1px solid #eadfbf" }}>
        <div className="sectionHeader" style={{ marginBottom: 14 }}>
          <div>
            <span style={{ color: "#9a6a12", fontWeight: 900, letterSpacing: 1 }}>SLOW-MOVING STOCK WATCH</span>
            <h2 style={{ marginTop: 5 }}>Stock That Needs Attention</h2>
            <p style={{ margin: "5px 0 0", color: "#64748b", fontSize: 12 }}>Products with available stock but 0–2 tracked units sold in the last 30 days.</p>
          </div>
          <span style={{ padding: "6px 10px", borderRadius: 99, background: "#fff3d6", color: "#8a5b0b", fontSize: 9, fontWeight: 900 }}>ADVISORY ONLY</span>
        </div>
        {slowMovingStock.length ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 9 }}>
          {slowMovingStock.map((item) => <div key={item.productId} style={{ padding: 13, borderRadius: 12, background: "#fff", border: "1px solid #eee3c8" }}>
            <strong style={{ display: "block", color: "#102d60", fontSize: 12 }}>{item.name}</strong>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginTop: 10 }}><span style={{ color: "#64748b", fontSize: 10 }}>Available stock</span><strong style={{ color: "#a16207", fontSize: 12 }}>{item.stock.toLocaleString("en-IN")}</strong></div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginTop: 5 }}><span style={{ color: "#64748b", fontSize: 10 }}>Sold in 30 days</span><strong style={{ color: "#102d60", fontSize: 12 }}>{item.sold.toLocaleString("en-IN")}</strong></div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginTop: 5 }}><span style={{ color: "#64748b", fontSize: 10 }}>Tracked stock investment</span><strong style={{ color: "#087c62", fontSize: 12 }}>{formatCurrency(item.investment)}</strong></div>
          </div>)}
        </div> : <p style={{ color: "#64748b", fontSize: 12 }}>No slow-moving products found in the currently tracked 30-day data.</p>}
        <p style={{ margin: "12px 0 0", color: "#64748b", fontSize: 10 }}>Review sizes, display placement and product photos before planning a promotion. This is a signal from tracked sales rows, not proof that stock is unsellable; no automatic discount or stock change is made.</p>
      </section>

      <section className="panel" style={{ marginBottom: 22, padding: 22, borderRadius: 20, background: "linear-gradient(135deg,#f5faff,#fff)", border: "1px solid #dce5f2" }}>
        <div className="sectionHeader" style={{ marginBottom: 14 }}>
          <div>
            <span style={{ color: "#0a2e73", fontWeight: 900, letterSpacing: 1 }}>CUSTOMER RETENTION INTELLIGENCE</span>
            <h2 style={{ marginTop: 5 }}>Bring Customers Back</h2>
            <p style={{ margin: "5px 0 0", color: "#64748b", fontSize: 12 }}>Customer activity patterns from successful POS bills already loaded.</p>
          </div>
          <span style={{ padding: "6px 10px", borderRadius: 99, background: "#e8f1ff", color: "#174a9b", fontSize: 9, fontWeight: 900 }}>NO EXTRA DATABASE QUERIES</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10 }}>
          <div style={{ padding: 13, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}><span style={{ color: "#64748b", fontSize: 9, fontWeight: 900 }}>BOUGHT IN LAST 30 DAYS</span><strong style={{ display: "block", marginTop: 6, color: "#087c62", fontSize: 20 }}>{customerRetentionIntelligence.recentCount}</strong></div>
          <div style={{ padding: 13, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}><span style={{ color: "#64748b", fontSize: 9, fontWeight: 900 }}>REPEAT CUSTOMERS</span><strong style={{ display: "block", marginTop: 6, color: "#102d60", fontSize: 20 }}>{customerRetentionIntelligence.repeatCount}</strong></div>
          <div style={{ padding: 13, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}><span style={{ color: "#64748b", fontSize: 9, fontWeight: 900 }}>ONE-TIME CUSTOMERS</span><strong style={{ display: "block", marginTop: 6, color: "#102d60", fontSize: 20 }}>{customerRetentionIntelligence.oneTimeCount}</strong></div>
          <div style={{ padding: 13, borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}><span style={{ color: "#64748b", fontSize: 9, fontWeight: 900 }}>NO PURCHASE IN 30+ DAYS</span><strong style={{ display: "block", marginTop: 6, color: "#a16207", fontSize: 20 }}>{customerRetentionIntelligence.dormantCount}</strong></div>
        </div>
        <h3 style={{ margin: "16px 0 8px", color: "#102d60", fontSize: 13 }}>Suggested customer follow-up list</h3>
        {customerRetentionIntelligence.reactivation.length ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 8 }}>
          {customerRetentionIntelligence.reactivation.map((customer, index) => <div key={(customer.phone || customer.name) + index} style={{ padding: 11, borderRadius: 10, background: "#fff", border: "1px solid #e2e8f0" }}>
            <strong style={{ display: "block", color: "#102d60", fontSize: 11 }}>{customer.name}</strong>
            <span style={{ display: "block", marginTop: 4, color: "#64748b", fontSize: 10 }}>{customer.bills} bills • Last recorded purchase {new Date(customer.lastPurchase).toLocaleDateString("en-IN")}</span>
            <strong style={{ display: "block", marginTop: 5, color: "#087c62", fontSize: 11 }}>{formatCurrency(customer.spend)} lifetime in loaded POS data</strong>
          </div>)}
        </div> : <p style={{ color: "#64748b", fontSize: 12 }}>No identified customers with a recorded purchase older than 30 days in the loaded POS data.</p>}
        <p style={{ margin: "12px 0 0", color: "#64748b", fontSize: 10 }}>Phone number is used to match customers where available, otherwise name. This list is based only on identified customers and loaded successful POS bills; it does not send messages or modify customer records.</p>
      </section>

              </div>
      </details>

<section className="googleBusinessPanel">
        <div className="sectionHeader">
          <div>
            <span>GOOGLE BUSINESS</span>
            <h2>Google Business Profile</h2>
            <p className="googleBusinessSubtitle">
              Official Google profile connection, API access and review readiness.
            </p>
          </div>

          {googleBusiness.connected ? (
            <button
              type="button"
              className="googleRefreshButton"
              onClick={() => void loadGoogleBusinessStatus(true)}
              disabled={googleBusiness.refreshing}
            >
              {googleBusiness.refreshing ? "Refreshing..." : "↻ Refresh Google"}
            </button>
          ) : (
            <a
              href="/api/google-business/connect"
              className="googleConnectButton"
            >
              Connect Google
            </a>
          )}
        </div>

        {googleBusiness.loading ? (
          <div className="googleBusinessLoading">
            Checking Google Business connection...
          </div>
        ) : (
          <>
            <div className="googleBusinessGrid">
              <GoogleBusinessMetric
                label="Connection"
                value={googleBusiness.connected ? "Connected" : "Not Connected"}
                tone={googleBusiness.connected ? "success" : "danger"}
                icon={googleBusiness.connected ? "✅" : "🔌"}
              />

              <GoogleBusinessMetric
                label="API Access"
                value={
                  googleBusiness.googleApiReady
                    ? "Ready"
                    : googleBusiness.connected &&
                        (googleBusiness.status === 429 ||
                          googleBusiness.status === 403)
                      ? "Pending Approval"
                      : googleBusiness.connected
                        ? "Waiting"
                        : "Not Connected"
                }
                tone={
                  googleBusiness.googleApiReady
                    ? "success"
                    : googleBusiness.connected
                      ? "warning"
                      : "danger"
                }
                icon={googleBusiness.googleApiReady ? "🟢" : "🟡"}
              />

              <GoogleBusinessMetric
                label="Google Rating"
                value={
                  googleBusiness.rating != null
                    ? `${googleBusiness.rating.toFixed(1)} ★`
                    : "Waiting for API"
                }
                tone={googleBusiness.rating != null ? "gold" : "neutral"}
                icon="⭐"
              />

              <GoogleBusinessMetric
                label="Google Reviews"
                value={
                  googleBusiness.totalReviews != null
                    ? googleBusiness.totalReviews
                    : "Waiting for API"
                }
                tone={
                  googleBusiness.totalReviews != null ? "gold" : "neutral"
                }
                icon="💬"
              />

              {googleBusiness.googleApiReady &&
                googleBusiness.accountCount !== undefined && (
                  <GoogleBusinessMetric
                    label="Google Accounts"
                    value={googleBusiness.accountCount}
                    tone="neutral"
                    icon="🏪"
                  />
                )}
            </div>

            {googleBusiness.error && (
              <div
                className={
                  googleBusiness.connected &&
                  (googleBusiness.status === 429 ||
                    googleBusiness.status === 403)
                    ? "googleBusinessMessage warning"
                    : "googleBusinessMessage error"
                }
              >
                {googleBusiness.connected &&
                (googleBusiness.status === 429 ||
                  googleBusiness.status === 403)
                  ? "Google connection is complete. Business Profile API access is waiting for Google approval. Live rating and reviews will appear here after access becomes available."
                  : googleBusiness.error}
              </div>
            )}
          </>
        )}
      </section>

      <section className="quickActionsPanel">
        <div className="sectionHeader">
          <div>
            <span>FAST OPERATIONS</span>
            <h2>Retail Quick Actions</h2>
          </div>
        </div>

        <div className="quickActionGrid">
          <QuickAction
            href="/admin/pos"
            icon="🧾"
            title="New Bill"
            text="Open the premium billing counter"
          />
          <QuickAction
            href="/admin/purchases"
            icon="📥"
            title="Add Purchase"
            text="Receive supplier stock"
          />
          <QuickAction
            href="/admin/barcodes"
            icon="🏷️"
            title="Print Barcode"
            text="Open barcode label studio"
          />
          <QuickAction
            href="/admin/expenses"
            icon="💸"
            title="Add Expense"
            text="Record a daily business expense"
          />
          <QuickAction
            href="/admin/party-ledgers"
            icon="📒"
            title="Receive Customer Due"
            text="Open customer receivable ledger"
          />
          <QuickAction
            href="/admin/party-ledgers"
            icon="🚚"
            title="Pay Supplier"
            text="Open supplier payable ledger"
          />
          <QuickAction
            href="/admin/cash-bank-book"
            icon="🏦"
            title="Cash & Bank"
            text="Review daily money movement"
          />
          <QuickAction
            href="/admin/business-action-center"
            icon="🚦"
            title="Action Center"
            text="See the owner priority queue"
          />
        </div>
      </section>

      

      <section className="analyticsGrid ncsAlertsOnly">
        <article className="panel alertPanel">
          <div className="sectionHeader">
            <div>
              <span>ATTENTION REQUIRED</span>
              <h2>Business Alerts</h2>
            </div>
          </div>

          <div className="alertList">
            <AlertRow
              icon="⚠️"
              title="Low Stock Products"
              value={dashboardStats.lowStockProducts}
              href="/admin/barcodes"
              tone="amber"
            />
            <AlertRow
              icon="💰"
              title="Customers with Dues"
              value={
                creditAccounts.filter(
                  (account) =>
                    toNumber(account.current_balance) > 0,
                ).length
              }
              href="/admin/party-ledgers"
              tone="red"
            />
            <AlertRow
              icon="🚚"
              title="Suppliers Payable"
              value={
                suppliers.filter(
                  (supplier) =>
                    toNumber(supplier.current_balance) > 0,
                ).length
              }
              href="/admin/party-ledgers"
              tone="blue"
            />
            <AlertRow
              icon="📦"
              title="Pending Online Orders"
              value={dashboardStats.pendingOrders}
              href="/admin/orders"
              tone="green"
            />
          </div>
        </article>
      </section>

      <section className="panel businessWatchPanel">
        <div className="sectionHeader businessWatchHeader">
          <div>
            <span>LIVE BUSINESS WATCH</span>
            <h2>Priority Ledgers & Stock</h2>
          </div>
          <div className="businessWatchTabs" role="tablist" aria-label="Business watch">
            <button type="button" className={businessWatchTab === "dues" ? "active" : ""} onClick={() => setBusinessWatchTab("dues")}>Customer Dues <b>{dueCustomers.length}</b></button>
            <button type="button" className={businessWatchTab === "suppliers" ? "active" : ""} onClick={() => setBusinessWatchTab("suppliers")}>Suppliers <b>{dueSuppliers.length}</b></button>
            <button type="button" className={businessWatchTab === "stock" ? "active" : ""} onClick={() => setBusinessWatchTab("stock")}>Low Stock <b>{lowStockProducts.length}</b></button>
          </div>
        </div>

        <div className="businessWatchList">
          {businessWatchTab === "dues" && (dueCustomers.length === 0 ? (
            <EmptyState icon="✅" title="No Customer Dues" text="All customer balances are clear." />
          ) : dueCustomers.map((account) => (
            <div className="compactRow" key={account.id}>
              <div className="rowIcon">👤</div><div className="rowMain"><strong>{account.customer_name || "Customer"}</strong><span>{account.customer_phone || "No mobile"}</span></div>
              <div className="rowAmount danger">{formatCurrency(toNumber(account.current_balance))}<small>Due {account.next_due_date || "not set"}</small></div>
            </div>
          )))}
          {businessWatchTab === "suppliers" && (dueSuppliers.length === 0 ? (
            <EmptyState icon="✅" title="No Supplier Payables" text="All supplier balances are clear." />
          ) : dueSuppliers.map((supplier) => (
            <div className="compactRow" key={supplier.id}>
              <div className="rowIcon">🚚</div><div className="rowMain"><strong>{supplier.supplier_name || "Supplier"}</strong><span>{supplier.phone || "No mobile"}</span></div>
              <div className="rowAmount warning">{formatCurrency(toNumber(supplier.current_balance))}</div>
            </div>
          )))}
          {businessWatchTab === "stock" && (lowStockProducts.length === 0 ? (
            <EmptyState icon="✅" title="Stock Looks Good" text="No low-stock products found." />
          ) : lowStockProducts.map((product) => (
            <div className="compactRow" key={String(product.id)}>
              <div className="rowIcon">🛍️</div><div className="rowMain"><strong>{getProductName(product)}</strong><span>{product.category || "Fashion Product"}</span></div>
              <div className={product.computedStock === 0 ? "stockPill out" : "stockPill low"}>{product.computedStock === 0 ? "Out" : `${product.computedStock} left`}</div>
            </div>
          )))}
        </div>
      </section>

      <section className="detailGrid">
        <article className="panel">
          <div className="sectionHeader">
            <div>
              <span>RECEIVABLE WATCH</span>
              <h2>Customer Dues</h2>
            </div>
            <Link href="/admin/party-ledgers">View All</Link>
          </div>

          <div className="compactList">
            {dueCustomers.length === 0 ? (
              <EmptyState
                icon="✅"
                title="No Customer Dues"
                text="All customer balances are clear."
              />
            ) : (
              dueCustomers.map((account) => (
                <div className="compactRow" key={account.id}>
                  <div className="rowIcon">👤</div>
                  <div className="rowMain">
                    <strong>
                      {account.customer_name || "Customer"}
                    </strong>
                    <span>
                      {account.customer_phone || "No mobile"}
                    </span>
                  </div>
                  <div className="rowAmount danger">
                    {formatCurrency(
                      toNumber(account.current_balance),
                    )}
                    <small>
                      Due {account.next_due_date || "not set"}
                    </small>
                  </div>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="panel">
          <div className="sectionHeader">
            <div>
              <span>PAYABLE WATCH</span>
              <h2>Supplier Balances</h2>
            </div>
            <Link href="/admin/party-ledgers">View All</Link>
          </div>

          <div className="compactList">
            {dueSuppliers.length === 0 ? (
              <EmptyState
                icon="✅"
                title="No Supplier Payables"
                text="All supplier balances are clear."
              />
            ) : (
              dueSuppliers.map((supplier) => (
                <div className="compactRow" key={supplier.id}>
                  <div className="rowIcon">🚚</div>
                  <div className="rowMain">
                    <strong>
                      {supplier.supplier_name || "Supplier"}
                    </strong>
                    <span>{supplier.phone || "No mobile"}</span>
                  </div>
                  <div className="rowAmount warning">
                    {formatCurrency(
                      toNumber(supplier.current_balance),
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="panel">
          <div className="sectionHeader">
            <div>
              <span>INVENTORY WATCH</span>
              <h2>Low Stock Products</h2>
            </div>
            <Link href="/admin/barcodes">Manage</Link>
          </div>

          <div className="compactList">
            {lowStockProducts.length === 0 ? (
              <EmptyState
                icon="✅"
                title="Stock Looks Good"
                text="No low-stock products found."
              />
            ) : (
              lowStockProducts.map((product) => (
                <div
                  className="compactRow"
                  key={String(product.id)}
                >
                  <div className="rowIcon">🛍️</div>
                  <div className="rowMain">
                    <strong>{getProductName(product)}</strong>
                    <span>
                      {product.category || "Fashion Product"}
                    </span>
                  </div>
                  <div
                    className={
                      product.computedStock === 0
                        ? "stockPill out"
                        : "stockPill low"
                    }
                  >
                    {product.computedStock === 0
                      ? "Out"
                      : `${product.computedStock} left`}
                  </div>
                </div>
              ))
            )}
          </div>
        </article>
      </section>

      <section className="commerceGrid">
        <article
          className={`panel recentOrdersPanel ${
            recentOrders.length === 0 ? "emptyCompact" : ""
          }`}
        >
          <div className="sectionHeader">
            <div>
              <span>ONLINE STORE</span>
              <h2>Recent Orders</h2>
            </div>
            <Link href="/admin/orders">View All</Link>
          </div>

          <div className="compactList">
            {recentOrders.length === 0 ? (
              <EmptyState
                icon="📦"
                title="No Orders Yet"
                text="New online orders will appear here."
              />
            ) : (
              recentOrders.map((order) => {
                const status = getOrderStatus(order);
                const items = parseOrderItems(order);

                return (
                  <div
                    className="compactRow"
                    key={String(order.id)}
                  >
                    <div className="rowIcon">#</div>
                    <div className="rowMain">
                      <strong>Order #{order.id}</strong>
                      <span>
                        {order.customer_name || "Customer"} •{" "}
                        {items.length} item
                        {items.length === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="rowAmount">
                      {formatCurrency(
                        toNumber(order.total_amount),
                      )}
                      <small>{status}</small>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </article>

        <article className="panel visitorSummaryPanel">
          <div className="visitorSummaryGlow" aria-hidden="true" />

          <div className="visitorSummaryCopy">
            <span>WEBSITE VISITORS • TODAY</span>
            <h2>Visitor Intelligence</h2>
            <p>
              Track traffic sources, devices, campaigns, product views,
              carts, checkouts and purchases on the dedicated analytics page.
            </p>
          </div>

          <div className="visitorSummaryMetrics">
            <div>
              <span>REAL VISITORS</span>
              <strong>{todayTraffic.uniqueVisitors}</strong>
              <small>{todayTraffic.sessions} session(s)</small>
            </div>

            <div>
              <span>PURCHASES</span>
              <strong>{todayTraffic.purchases}</strong>
              <small>{formatCurrency(todayTraffic.purchaseRevenue)}</small>
            </div>

            <div>
              <span>CONVERSION</span>
              <strong>{todayTraffic.conversionRate.toFixed(1)}%</strong>
              <small>Purchases ÷ visitors</small>
            </div>
          </div>

          <Link
            href="/admin/analytics/visitors"
            className="visitorAnalyticsButton"
          >
            Open Visitor Analytics →
          </Link>
        </article>
      </section>

      <section className="executiveSectionLabel">
        <div>
          <span>STORE • FINANCE • ONLINE</span>
          <h2>Executive Business Summary</h2>
        </div>
        <small>High-level operating position at a glance</small>
      </section>

      <section className="catalogueKpis">
        <MiniKpi
          label="Total Products"
          value={String(dashboardStats.totalProducts)}
          note="Website catalogue"
        />
        <MiniKpi
          label="Online Orders"
          value={String(dashboardStats.totalOrders)}
          note={`${dashboardStats.pendingOrders} pending`}
        />
        <MiniKpi
          label="Online Customers"
          value={String(dashboardStats.totalCustomers)}
          note="Unique customer records"
        />
        <MiniKpi
          label="Online Revenue"
          value={formatCurrency(
            dashboardStats.websiteRevenue,
          )}
          note="Excluding cancelled orders"
        />
        <MiniKpi
          label="Delivered"
          value={String(dashboardStats.deliveredOrders)}
          note="Completed deliveries"
        />
        <MiniKpi
          label="Cancelled"
          value={String(dashboardStats.cancelledOrders)}
          note="Cancelled online orders"
        />
      </section>

      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        :global(.ncsSidebarLink.active),
        :global(.ncsSidebarItem.active),
        :global(.ncsAdminNavLink.active),
        :global(.ncsSidebarLink[aria-current="page"]),
        :global(.ncsSidebarItem[aria-current="page"]),
        :global(.ncsAdminNavLink[aria-current="page"]) {
          position: relative;
          overflow: hidden;
          isolation: isolate;
        }

        :global(.ncsSidebarLink.active)::after,
        :global(.ncsSidebarItem.active)::after,
        :global(.ncsAdminNavLink.active)::after,
        :global(.ncsSidebarLink[aria-current="page"])::after,
        :global(.ncsSidebarItem[aria-current="page"])::after,
        :global(.ncsAdminNavLink[aria-current="page"])::after {
          content: "";
          position: absolute;
          z-index: -1;
          top: -25%;
          left: -55%;
          width: 34%;
          height: 150%;
          background:
            linear-gradient(
              90deg,
              transparent,
              rgba(255, 255, 255, 0.56),
              rgba(255, 245, 184, 0.72),
              transparent
            );
          transform: rotate(16deg);
          animation: selectedMenuGoldShine 3.2s ease-in-out infinite;
        }

        :global(.ncsSidebarLink.active),
        :global(.ncsSidebarItem.active),
        :global(.ncsAdminNavLink.active),
        :global(.ncsSidebarLink[aria-current="page"]),
        :global(.ncsSidebarItem[aria-current="page"]),
        :global(.ncsAdminNavLink[aria-current="page"]) {
          animation: selectedMenuGoldGlow 2.4s ease-in-out infinite;
        }

        .dashboardPage {
          min-height: 100vh;
          padding: 24px;
          background:
            radial-gradient(
              circle at 5% 0%,
              rgba(212, 175, 55, 0.14),
              transparent 25%
            ),
            linear-gradient(180deg, ${IVORY}, #ffffff);
          color: #243044;
          font-family: Poppins, Inter, Arial, sans-serif;
        }

        .hero {
          position: relative;
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 24px;
          padding: 25px 26px;
          overflow: hidden;
          border: 1px solid rgba(212, 175, 55, 0.38);
          border-radius: 23px;
          background:
            radial-gradient(
              circle at 92% 0%,
              rgba(212, 175, 55, 0.28),
              transparent 33%
            ),
            linear-gradient(
              135deg,
              ${DEEP_BLUE},
              ${ROYAL_BLUE} 60%,
              #174da4
            );
          color: #ffffff;
          box-shadow: 0 20px 48px rgba(3, 21, 63, 0.2);
        }

        .hero > div:not(.heroMotion) {
          position: relative;
          z-index: 2;
        }

        .heroMotion {
          position: absolute;
          z-index: 1;
          inset: 0;
          overflow: hidden;
          pointer-events: none;
        }

        .heroSweep {
          position: absolute;
          top: -35%;
          left: -35%;
          width: 28%;
          height: 170%;
          background:
            linear-gradient(
              90deg,
              transparent,
              rgba(255, 255, 255, 0.22),
              rgba(212, 175, 55, 0.25),
              transparent
            );
          transform: rotate(17deg);
          animation: heroSweep 7.5s ease-in-out infinite;
        }

        .heroOrb {
          position: absolute;
          border-radius: 50%;
          background:
            radial-gradient(
              circle,
              rgba(212, 175, 55, 0.3),
              rgba(212, 175, 55, 0.05) 55%,
              transparent 72%
            );
          filter: blur(2px);
          animation: heroOrbFloat 6.8s ease-in-out infinite;
        }

        .heroOrbOne {
          width: 190px;
          height: 190px;
          right: 12%;
          top: -90px;
        }

        .heroOrbTwo {
          width: 120px;
          height: 120px;
          right: 35%;
          bottom: -70px;
          animation-delay: -2.8s;
        }

        .heroRupee {
          position: absolute;
          right: 30%;
          top: 20px;
          color: rgba(212, 175, 55, 0.16);
          font-size: 88px;
          font-weight: 950;
          animation: heroRupeeFloat 5.8s ease-in-out infinite;
        }

        .heroShopExit {
          position: absolute;
          right: 255px;
          bottom: 10px;
          width: 310px;
          height: 108px;
          overflow: hidden;
          pointer-events: none;
        }

        .heroShopDoor {
          position: absolute;
          right: 4px;
          bottom: 0;
          width: 76px;
          height: 92px;
          border: 1px solid rgba(212, 175, 55, 0.74);
          border-radius: 16px 16px 5px 5px;
          background:
            linear-gradient(
              180deg,
              rgba(255, 255, 255, 0.15),
              rgba(2, 11, 36, 0.8)
            );
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.18),
            0 12px 24px rgba(2, 11, 36, 0.24);
        }

        .heroShopDoor span {
          position: absolute;
          top: 10px;
          left: 50%;
          transform: translateX(-50%);
          color: ${GOLD};
          font-size: 12px;
          font-weight: 950;
          letter-spacing: 1px;
        }

        .heroShopDoor i {
          position: absolute;
          left: 12px;
          right: 12px;
          bottom: 10px;
          height: 58px;
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 7px 7px 2px 2px;
          background:
            linear-gradient(
              90deg,
              rgba(255, 255, 255, 0.09),
              rgba(212, 175, 55, 0.11)
            );
        }

        .heroShopCustomer {
          position: absolute;
          z-index: 3;
          right: 28px;
          bottom: 6px;
          width: 34px;
          height: 67px;
          opacity: 0;
          filter: drop-shadow(0 8px 9px rgba(2, 11, 36, 0.32));
          animation: heroCustomerExit 12s linear infinite;
        }

        .heroShopCustomer.customerB {
          animation-delay: -4s;
        }

        .heroShopCustomer.customerC {
          animation-delay: -8s;
        }

        .heroCustomerHead {
          position: absolute;
          top: 0;
          left: 10px;
          width: 15px;
          height: 15px;
          border: 2px solid rgba(255, 255, 255, 0.88);
          border-radius: 50%;
          background: #f0c07d;
        }

        .heroCustomerBody {
          position: absolute;
          left: 6px;
          bottom: 0;
          width: 23px;
          height: 45px;
          border: 2px solid rgba(255, 255, 255, 0.82);
          border-radius: 12px 12px 7px 7px;
          background:
            linear-gradient(
              180deg,
              rgba(255, 255, 255, 0.93),
              rgba(212, 175, 55, 0.75)
            );
        }

        .customerB .heroCustomerHead {
          background: #86d7ff;
        }

        .customerC .heroCustomerHead {
          background: #85dda7;
        }

        .heroCustomerBag {
          position: absolute;
          right: -13px;
          bottom: 4px;
          width: 24px;
          height: 28px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(255, 255, 255, 0.76);
          border-radius: 4px 4px 7px 7px;
          font-size: 5px;
          font-weight: 950;
          letter-spacing: 0.4px;
          box-shadow: 0 7px 12px rgba(2, 11, 36, 0.28);
          animation: heroBagSwing 1.2s ease-in-out infinite;
        }

        .heroCustomerBag::before {
          content: "";
          position: absolute;
          left: 5px;
          top: -7px;
          width: 11px;
          height: 8px;
          border: 2px solid currentColor;
          border-bottom: 0;
          border-radius: 7px 7px 0 0;
        }

        .heroCustomerBag.bagBlue {
          background: linear-gradient(145deg, #7c4dff, #5a39d6, #38206f);
          color: #f3d66f;
        }

        .heroCustomerBag.bagGold {
          background: linear-gradient(145deg, #f6df86, #d4af37, #b8890b);
          color: #38206f;
        }

        .hero span,
        .sectionHeader > div > span {
          color: ${GOLD};
          font-size: 9px;
          font-weight: 950;
          letter-spacing: 1px;
        }

        .hero h1 {
          margin: 5px 0 0;
          font-size: clamp(29px, 4vw, 43px);
          line-height: 1.08;
        }

        .hero p {
          max-width: 740px;
          margin: 7px 0 0;
          color: rgba(255, 255, 255, 0.75);
          font-size: 10px;
          line-height: 1.6;
        }

        .hero small {
          display: block;
          margin-top: 9px;
          color: rgba(255, 255, 255, 0.53);
          font-size: 8px;
        }

        .heroActions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .heroActions button,
        .heroActions a {
          min-height: 41px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0 14px;
          border-radius: 10px;
          font: inherit;
          font-size: 9px;
          font-weight: 900;
          text-decoration: none;
          cursor: pointer;
        }

        .refreshButton.refreshing {
          animation: refreshPulse 1s ease-in-out infinite;
        }

        .refreshButton.refreshing::first-letter {
          display: inline-block;
          animation: refreshSpin 0.8s linear infinite;
        }

        :global(.newBillButton) {
          position: relative;
          overflow: hidden;
          animation: newBillGlow 2.4s ease-in-out infinite;
        }

        :global(.newBillButton)::after {
          content: "";
          position: absolute;
          top: -20%;
          left: -55%;
          width: 32%;
          height: 140%;
          background: rgba(255, 255, 255, 0.48);
          transform: rotate(18deg);
          animation: newBillShine 3.5s ease-in-out infinite;
        }

        .heroActions button {
          border: 1px solid rgba(255, 255, 255, 0.25);
          background: rgba(255, 255, 255, 0.09);
          color: #ffffff;
        }

        .heroActions a {
          border: 1px solid ${GOLD};
          background: ${GOLD};
          color: ${ROYAL_BLUE};
        }

        .message {
          margin-top: 12px;
          padding: 11px 13px;
          border-radius: 10px;
          font-size: 10px;
          font-weight: 800;
        }

        .errorMessage {
          background: #fef3f2;
          color: #b42318;
        }

        .warningMessage {
          background: #fffaeb;
          color: #93370d;
        }

        .primaryKpis {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
          margin-top: 15px;
        }

        .secondaryKpis,
        .catalogueKpis {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          gap: 9px;
          margin-top: 10px;
        }

        .quickActionsPanel,
        .panel {
          margin-top: 14px;
          border: 1px solid rgba(10, 46, 115, 0.1);
          border-radius: 19px;
          background: #ffffff;
          box-shadow: 0 12px 30px rgba(10, 46, 115, 0.07);
        }


        .todayOwnerProfitPanel {
          position: relative;
          overflow: hidden;
          margin-top: 14px;
          padding: 18px;
          border: 1px solid rgba(212, 175, 55, 0.52);
          border-radius: 20px;
          background:
            radial-gradient(
              circle at 90% -10%,
              rgba(212, 175, 55, 0.22),
              transparent 30%
            ),
            linear-gradient(135deg, #ffffff, #fbfcff);
          box-shadow: 0 14px 34px rgba(3, 21, 63, 0.08);
        }

        .todayProfitGlow {
          position: absolute;
          width: 190px;
          height: 190px;
          right: -70px;
          top: -110px;
          border-radius: 50%;
          background: rgba(212, 175, 55, 0.12);
          pointer-events: none;
          animation: profitPulse 4s ease-in-out infinite;
        }

        .todayProfitHeader {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding-bottom: 13px;
          border-bottom: 1px solid rgba(10, 46, 115, 0.08);
        }

        .todayProfitHeader span {
          color: ${GOLD};
          font-size: 8px;
          font-weight: 950;
          letter-spacing: 0.85px;
        }

        .todayProfitHeader h2 {
          margin: 3px 0 2px;
          color: ${ROYAL_BLUE};
          font-size: 18px;
        }

        .todayProfitHeader p {
          max-width: 720px;
          margin: 0;
          color: #667085;
          font-size: 9px;
          line-height: 1.55;
        }

        .todayProfitOpenButton {
          min-height: 38px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 auto;
          padding: 0 13px;
          border: 1px solid rgba(212, 175, 55, 0.72);
          border-radius: 10px;
          background: ${ROYAL_BLUE};
          color: #fff;
          text-decoration: none;
          font-size: 9px;
          font-weight: 900;
          transition:
            transform 0.2s ease,
            box-shadow 0.2s ease;
        }

        .todayProfitOpenButton:hover {
          transform: translateY(-1px);
          box-shadow: 0 8px 18px rgba(10, 46, 115, 0.16);
        }

        .todayProfitLoading {
          padding: 24px 2px 6px;
          color: #667085;
          font-size: 10px;
          font-weight: 750;
        }

        .todayProfitGrid {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 9px;
          margin-top: 13px;
        }

        .todayProfitMetric {
          min-width: 0;
          min-height: 104px;
          padding: 13px;
          border: 1px solid rgba(10, 46, 115, 0.09);
          border-radius: 14px;
          background: #fff;
          box-shadow: 0 7px 18px rgba(3, 21, 63, 0.04);
        }

        .todayProfitMetric.heroMetric {
          background: linear-gradient(135deg, #24114a, #5a39d6);
          border-color: rgba(212, 175, 55, 0.48);
        }

        .todayProfitMetric span {
          display: block;
          color: #667085;
          font-size: 7px;
          font-weight: 950;
          letter-spacing: 0.55px;
        }

        .todayProfitMetric strong {
          display: block;
          margin-top: 9px;
          color: ${ROYAL_BLUE};
          font-size: 18px;
          line-height: 1.25;
        }

        .todayProfitMetric strong.positive {
          color: #80f2bd;
        }

        .todayProfitMetric strong.negative {
          color: #ffb4ad;
        }

        .todayProfitMetric small {
          display: block;
          margin-top: 7px;
          color: #98a2b3;
          font-size: 7px;
          line-height: 1.45;
        }

        .todayProfitMetric.heroMetric span {
          color: ${GOLD};
        }

        .todayProfitMetric.heroMetric small {
          color: rgba(255, 255, 255, 0.66);
        }

        .todayProfitMetric.warning {
          background: #fffaeb;
        }

        .todayProfitMetric.warning strong {
          color: #b54708;
        }

        .todayProfitMetric.danger {
          background: #fef3f2;
        }

        .todayProfitMetric.danger strong {
          color: #b42318;
        }

        .profitIntelligencePanel {
          position: relative;
          overflow: hidden;
          margin-top: 18px;
          border: 1px solid rgba(212, 175, 55, 0.48);
          border-radius: 22px;
          background:
            radial-gradient(circle at 92% 0%, rgba(212, 175, 55, 0.22), transparent 28%),
            linear-gradient(135deg, #24114a, #5a39d6 68%, #174da4);
          box-shadow: 0 18px 42px rgba(3, 21, 63, 0.18);
          color: #fff;
        }

        .profitGlow {
          position: absolute;
          width: 240px;
          height: 240px;
          right: -90px;
          top: -130px;
          border-radius: 50%;
          background: rgba(244, 216, 91, 0.18);
          filter: blur(3px);
          pointer-events: none;
          animation: profitPulse 4s ease-in-out infinite;
        }

        .profitHeader {
          position: relative;
          z-index: 1;
          border-bottom-color: rgba(255, 255, 255, 0.12) !important;
        }

        .profitHeader span {
          color: #f4d85b !important;
        }

        .profitHeader h2 {
          color: #fff !important;
        }

        .profitSubtitle {
          max-width: 760px;
          margin: 6px 0 0;
          color: rgba(255, 255, 255, 0.68);
          font-size: 11px;
          line-height: 1.55;
        }

        .profitOpenButton {
          min-height: 40px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0 15px;
          border: 1px solid rgba(212, 175, 55, 0.72);
          border-radius: 11px;
          background: linear-gradient(
            135deg,
            rgba(212, 175, 55, 0.16),
            rgba(255, 255, 255, 0.06)
          );
          color: #f7dc79 !important;
          font-size: 10px;
          font-weight: 950;
          text-decoration: none !important;
          transition: transform 0.18s ease, box-shadow 0.18s ease;
        }

        .profitOpenButton:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.2);
        }

        .profitDashboardGrid {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 10px;
          padding: 16px;
        }

        .profitMetricCard {
          min-height: 116px;
          padding: 15px;
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 15px;
          background: rgba(255, 255, 255, 0.07);
          backdrop-filter: blur(8px);
          transition: transform 0.18s ease, border-color 0.18s ease;
        }

        .profitMetricCard:hover {
          transform: translateY(-3px);
          border-color: rgba(244, 216, 91, 0.52);
        }

        .profitMetricCard.highlight {
          border-color: rgba(212, 175, 55, 0.46);
          background: linear-gradient(
            145deg,
            rgba(212, 175, 55, 0.17),
            rgba(255, 255, 255, 0.07)
          );
        }

        .profitMetricCard.warning {
          border-color: rgba(255, 165, 112, 0.36);
        }

        .profitMetricCard span,
        .profitMetricCard strong,
        .profitMetricCard small {
          display: block;
        }

        .profitMetricCard span {
          color: #f1d26a;
          font-size: 8px;
          font-weight: 950;
          letter-spacing: 0.55px;
        }

        .profitMetricCard strong {
          margin-top: 10px;
          color: #fff;
          font-size: 20px;
          line-height: 1;
        }

        .profitMetricCard small {
          margin-top: 9px;
          color: rgba(255, 255, 255, 0.62);
          font-size: 8px;
          line-height: 1.45;
        }

        .profitLoading {
          position: relative;
          z-index: 1;
          padding: 25px 18px;
          color: rgba(255, 255, 255, 0.7);
          font-size: 11px;
          font-weight: 800;
        }

        @keyframes profitPulse {
          0%, 100% { transform: scale(1); opacity: 0.65; }
          50% { transform: scale(1.12); opacity: 1; }
        }

        .appDownloadsPanel {
          margin-top: 18px;
          margin-bottom: 18px;
          padding: 22px;
          border: 1.5px solid rgba(109, 77, 255, 0.18);
          border-radius: 20px;
          background:
            radial-gradient(circle at 100% 0%, rgba(22, 184, 212, 0.12), transparent 28%),
            radial-gradient(circle at 0% 100%, rgba(109, 77, 255, 0.10), transparent 30%),
            linear-gradient(135deg, #f8f6ff 0%, #ffffff 48%, #f1fcff 100%);
          box-shadow: 0 14px 34px rgba(36, 17, 74, 0.08);
        }

        .appDownloadsSubtitle {
          margin: 5px 0 0;
          color: #667085;
          font-size: 12px;
          line-height: 1.5;
        }

        .appDownloadsRefreshButton {
          min-height: 40px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0 14px;
          border: 1px solid rgba(109, 77, 255, 0.35);
          border-radius: 10px;
          background: #f8f6ff;
          color: #5f46d7;
          font-size: 11px;
          font-weight: 900;
          cursor: pointer;
        }

        .appDownloadsRefreshButton:disabled {
          cursor: not-allowed;
          opacity: 0.65;
        }

        .appDownloadsLoading {
          padding: 28px 10px;
          color: #667085;
          font-size: 13px;
          font-weight: 800;
          text-align: center;
        }

        .appDownloadsMetricGrid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
          gap: 12px;
          margin-top: 18px;
        }

        .appDownloadMetric {
          min-height: 112px;
          padding: 16px;
          border: 1px solid rgba(148, 163, 184, 0.22);
          border-radius: 15px;
          background: rgba(255, 255, 255, 0.90);
          box-shadow: 0 8px 22px rgba(36, 17, 74, 0.05);
        }

        .appDownloadMetric.primary {
          background: linear-gradient(135deg, #4f35c9 0%, #6d4dff 60%, #16b8d4 135%);
          border-color: transparent;
          color: #ffffff;
        }

        .appDownloadMetric.success {
          background: linear-gradient(135deg, #edfdf7, #ffffff);
          border-color: rgba(16, 185, 129, 0.25);
        }

        .appDownloadMetric.warning {
          background: linear-gradient(135deg, #fff8e9, #ffffff);
          border-color: rgba(245, 158, 11, 0.25);
        }

        .appDownloadMetric > span {
          display: block;
          color: #687084;
          font-size: 8px;
          font-weight: 950;
          letter-spacing: 0.65px;
        }

        .appDownloadMetric.primary > span {
          color: rgba(255, 255, 255, 0.82);
        }

        .appDownloadMetric > strong {
          display: block;
          margin-top: 10px;
          color: #293247;
          font-size: 28px;
          line-height: 1;
        }

        .appDownloadMetric.primary > strong {
          color: #ffffff;
        }

        .appDownloadMetric > small {
          display: block;
          margin-top: 9px;
          color: #8a91a0;
          font-size: 9px;
          font-weight: 700;
          line-height: 1.45;
        }

        .appDownloadMetric.primary > small {
          color: rgba(255, 255, 255, 0.72);
        }

        .appDownloadsDetailGrid {
          display: grid;
          grid-template-columns: minmax(0, 1.7fr) minmax(260px, 0.8fr);
          gap: 14px;
          margin-top: 14px;
        }

        .appDownloadsTrendCard,
        .appDownloadsSourceCard {
          padding: 16px;
          border: 1px solid rgba(148, 163, 184, 0.20);
          border-radius: 15px;
          background: rgba(255, 255, 255, 0.86);
        }

        .appDownloadsCardHeader {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 14px;
          margin-bottom: 14px;
        }

        .appDownloadsCardHeader span {
          display: block;
          color: #665a89;
          font-size: 8px;
          font-weight: 950;
          letter-spacing: 0.7px;
        }

        .appDownloadsCardHeader strong {
          display: block;
          margin-top: 3px;
          color: #293247;
          font-size: 15px;
        }

        .appDownloadsCardHeader small {
          color: #818898;
          font-size: 9px;
          font-weight: 800;
        }

        .appDownloadsBars {
          min-height: 154px;
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 8px;
        }

        .appDownloadsBarItem {
          min-width: 0;
          flex: 1;
          text-align: center;
        }

        .appDownloadsBarItem > strong {
          display: block;
          margin-bottom: 5px;
          color: #4e3db0;
          font-size: 10px;
        }

        .appDownloadsBarTrack {
          height: 120px;
          display: flex;
          align-items: flex-end;
          justify-content: center;
        }

        .appDownloadsBar {
          width: min(100%, 30px);
          border-radius: 8px 8px 4px 4px;
          background: linear-gradient(180deg, #6d4dff 0%, #16b8d4 100%);
          box-shadow: 0 5px 13px rgba(109, 77, 255, 0.22);
          transition: height 0.35s ease;
        }

        .appDownloadsBarItem > span {
          display: block;
          margin-top: 6px;
          color: #7c8494;
          font-size: 8px;
          font-weight: 850;
        }

        .appDownloadsSourceList {
          display: grid;
          gap: 8px;
        }

        .appDownloadsSourceRow {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          min-height: 38px;
          padding: 8px 10px;
          border: 1px solid rgba(148, 163, 184, 0.18);
          border-radius: 9px;
          background: #f8fafc;
        }

        .appDownloadsSourceRow span {
          overflow: hidden;
          color: #697184;
          font-size: 10px;
          font-weight: 800;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .appDownloadsSourceRow strong {
          color: #4f35c9;
          font-size: 12px;
        }

        .appDownloadsEmpty {
          padding: 26px 10px;
          color: #9198a6;
          font-size: 11px;
          font-weight: 800;
          text-align: center;
        }

        .appDownloadsMessage {
          margin-top: 14px;
          padding: 12px 13px;
          border-radius: 11px;
          font-size: 12px;
          font-weight: 750;
          line-height: 1.55;
        }

        .appDownloadsMessage.error {
          border: 1px solid #fca5a5;
          background: #fff7f7;
          color: #b91c1c;
        }

        @media (max-width: 840px) {
          .appDownloadsDetailGrid {
            grid-template-columns: 1fr;
          }
        }

        .googleBusinessPanel {
          margin-top: 18px;
          margin-bottom: 18px;
          padding: 22px;
          border: 1px solid rgba(212, 175, 55, 0.36);
          border-radius: 20px;
          background: #ffffff;
          box-shadow: 0 14px 34px rgba(3, 21, 63, 0.08);
        }

        .googleBusinessSubtitle {
          margin: 5px 0 0;
          color: #667085;
          font-size: 12px;
          line-height: 1.5;
        }

        .googleBusinessGrid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
          gap: 12px;
          margin-top: 18px;
        }

        .googleBusinessLoading {
          padding: 28px 10px;
          color: #667085;
          font-size: 13px;
          font-weight: 800;
          text-align: center;
        }

        .googleConnectButton,
        .googleRefreshButton {
          min-height: 40px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0 14px;
          border-radius: 10px;
          font-size: 11px;
          font-weight: 900;
          text-decoration: none;
          cursor: pointer;
        }

        .googleConnectButton {
          border: 1px solid #5a39d6;
          background: #5a39d6;
          color: #ffffff !important;
        }

        .googleRefreshButton {
          border: 1px solid #d4af37;
          background: #fffdf5;
          color: #5a39d6;
        }

        .googleRefreshButton:disabled {
          cursor: not-allowed;
          opacity: 0.65;
        }

        .googleBusinessMessage {
          margin-top: 14px;
          padding: 12px 13px;
          border-radius: 11px;
          font-size: 12px;
          font-weight: 750;
          line-height: 1.55;
        }

        .googleBusinessMessage.warning {
          border: 1px solid #fde68a;
          background: #fffbeb;
          color: #92400e;
        }

        .googleBusinessMessage.error {
          border: 1px solid #fca5a5;
          background: #fff7f7;
          color: #b91c1c;
        }

        .quickActionsPanel {
          padding: 17px;
        }

        .sectionHeader {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          padding: 17px 18px;
          border-bottom: 1px solid #edf0f4;
        }

        .quickActionsPanel .sectionHeader {
          padding: 0 0 13px;
        }

        .sectionHeader h2 {
          margin: 4px 0 0;
          color: ${ROYAL_BLUE};
          font-size: 18px;
        }

        .sectionHeader a,
        .sectionHeader > span {
          color: ${ROYAL_BLUE};
          font-size: 9px;
          font-weight: 900;
          text-decoration: none;
        }

        .sectionHeader select {
          min-height: 34px;
          padding: 0 9px;
          border: 1px solid #dce2eb;
          border-radius: 9px;
          background: #ffffff;
          color: ${ROYAL_BLUE};
          font: inherit;
          font-size: 8px;
          font-weight: 850;
        }

        .quickActionGrid {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 9px;
        }

        .quickActionGrid :global(.quickAction):nth-child(1) {
          background: linear-gradient(135deg, #175f9e, #183d74) !important;
        }

        .quickActionGrid :global(.quickAction):nth-child(2) {
          background: linear-gradient(135deg, #168f87, #14665f) !important;
        }

        .quickActionGrid :global(.quickAction):nth-child(3) {
          background: linear-gradient(135deg, #d8872f, #a6523d) !important;
        }

        .quickActionGrid :global(.quickAction):nth-child(4) {
          background: linear-gradient(135deg, #6750c7, #44318f) !important;
        }

        .quickActionGrid :global(.quickAction):nth-child(5) {
          background: linear-gradient(135deg, #c96867, #95404f) !important;
        }

        .quickActionGrid :global(.quickAction):nth-child(6) {
          background: linear-gradient(135deg, #2d7f95, #315f80) !important;
        }

        .quickActionGrid :global(.quickAction):nth-child(7) {
          background: linear-gradient(135deg, #ad8530, #66511f) !important;
        }

        .quickActionsPanel,
        .panel {
          border: 1px solid rgba(31, 58, 105, 0.08);
          box-shadow:
            0 12px 30px rgba(31, 58, 105, 0.07),
            inset 0 1px 0 rgba(255, 255, 255, 0.72);
        }

        .quickActionsPanel {
          background: linear-gradient(135deg, #fffefa 0%, #f7fbff 100%);
        }

        .detailGrid .panel:nth-child(1) {
          background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
        }

        .detailGrid .panel:nth-child(2) {
          background: linear-gradient(180deg, #fffefa 0%, #fffaf0 100%);
        }

        .detailGrid .panel:nth-child(3) {
          background: linear-gradient(180deg, #ffffff 0%, #f5fbf9 100%);
        }

        .alertPanel {
          background: linear-gradient(180deg, #fffdf9 0%, #fff7f4 100%) !important;
        }

        .compactRow {
          transition:
            transform 0.18s ease,
            box-shadow 0.18s ease,
            border-color 0.18s ease;
        }

        .compactRow:hover {
          transform: translateY(-1px);
          border-color: rgba(91, 63, 194, 0.18);
          box-shadow: 0 7px 16px rgba(31, 58, 105, 0.07);
        }

        .analyticsGrid {
          display: grid;
          grid-template-columns: minmax(0, 1.65fr) minmax(270px, 0.75fr);
          gap: 14px;
        }

        .detailGrid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 14px;
        }

        .commerceGrid {
          display: grid;
          grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
          gap: 14px;
        }

        .panel {
          overflow: hidden;
        }

        .trendChart {
          height: 245px;
          display: flex;
          align-items: stretch;
          gap: 5px;
          padding: 18px 14px 12px;
          overflow: hidden;
          background:
            linear-gradient(
              to bottom,
              rgba(91, 63, 194, 0.06) 1px,
              transparent 1px
            ),
            linear-gradient(180deg, #fffefa 0%, #f8fbff 100%);
          background-size: 100% 25%, 100% 100%;
        }

        .trendChartMonth {
          gap: 3px;
          padding-left: 10px;
          padding-right: 10px;
        }

        .trendColumn {
          min-width: 0;
          flex: 1 1 0;
          position: relative;
          display: grid;
          grid-template-rows: 25px minmax(0, 1fr) 18px;
          align-items: end;
          gap: 4px;
          text-align: center;
        }

        .trendChartMonth .trendColumn {
          grid-template-rows: minmax(0, 1fr) 17px;
        }

        .trendValue {
          overflow: hidden;
          color: #5b3fc2;
          font-size: 6.2px;
          font-weight: 900;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .trendTrack {
          position: relative;
          width: 100%;
          height: 100%;
          display: flex;
          align-items: flex-end;
          overflow: hidden;
          border-radius: 6px 6px 2px 2px;
          background: rgba(91, 63, 194, 0.045);
          box-shadow: inset 0 0 0 1px rgba(91, 63, 194, 0.035);
        }

        .trendBar {
          width: 100%;
          min-height: 3px;
          border-radius: 6px 6px 2px 2px;
          background: linear-gradient(
            180deg,
            #6fd0d2 0%,
            #6d66d9 45%,
            #5b3fc2 100%
          );
          box-shadow: 0 3px 8px rgba(91, 63, 194, 0.14);
          animation: chartRise 0.65s ease both;
        }

        .trendColumn.today .trendTrack {
          background: rgba(212, 175, 55, 0.12);
          box-shadow:
            inset 0 0 0 1px rgba(212, 175, 55, 0.26),
            0 0 0 2px rgba(212, 175, 55, 0.07);
        }

        .trendColumn.today .trendBar {
          background: linear-gradient(
            180deg,
            #ffe995 0%,
            #d4af37 55%,
            #9b7412 100%
          );
          box-shadow: 0 4px 11px rgba(212, 175, 55, 0.24);
        }

        .trendDay {
          color: #7b8491;
          font-size: 6.4px;
          font-weight: 800;
          white-space: nowrap;
        }

        .trendChartMonth .trendDay {
          font-size: 6px;
        }

        .trendColumn.today .trendDay {
          color: #9a7516;
          font-weight: 950;
        }

        .trendTodayDot {
          position: absolute;
          left: 50%;
          bottom: 1px;
          width: 4px;
          height: 4px;
          transform: translateX(-50%);
          border-radius: 50%;
          background: #d4af37;
          box-shadow: 0 0 0 2px rgba(212, 175, 55, 0.16);
        }

        .alertList,
        .compactList {
          display: grid;
          gap: 7px;
          padding: 11px;
          background: #f8fafc;
        }

        .compactList {
          max-height: 390px;
          overflow: auto;
        }

        .compactRow {
          display: flex;
          align-items: center;
          gap: 10px;
          min-height: 62px;
          padding: 10px;
          border: 1px solid #e4e7ec;
          border-radius: 11px;
          background: #ffffff;
        }

        .rowIcon {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          flex-shrink: 0;
          border-radius: 11px;
          background: #eef4ff;
          color: ${ROYAL_BLUE};
          font-size: 16px;
          font-weight: 950;
        }

        .rowMain {
          min-width: 0;
          flex: 1;
        }

        .rowMain strong,
        .rowMain span,
        .rowAmount,
        .rowAmount small {
          display: block;
        }

        .rowMain strong {
          overflow: hidden;
          color: ${ROYAL_BLUE};
          font-size: 9px;
          font-weight: 900;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .rowMain span {
          margin-top: 3px;
          overflow: hidden;
          color: #7b8491;
          font-size: 7px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .rowAmount {
          flex-shrink: 0;
          color: ${ROYAL_BLUE};
          font-size: 9px;
          font-weight: 950;
          text-align: right;
        }

        .rowAmount.danger {
          color: #b42318;
        }

        .rowAmount.warning {
          color: #b54708;
        }

        .rowAmount small {
          margin-top: 3px;
          color: #98a2b3;
          font-size: 6.5px;
          font-weight: 700;
        }

        .stockPill {
          flex-shrink: 0;
          padding: 6px 8px;
          border-radius: 999px;
          font-size: 7px;
          font-weight: 900;
        }

        .stockPill.low {
          background: #fffaeb;
          color: #b54708;
        }

        .stockPill.out {
          background: #fef3f2;
          color: #b42318;
        }

        .liveBadge {
          padding: 6px 9px;
          border-radius: 999px;
          background: #ecfdf3;
          color: #067647 !important;
        }

        .visitorMetrics {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 7px;
          padding: 11px;
        }

        .popularPages {
          display: grid;
          gap: 6px;
          padding: 0 11px 11px;
        }

        .popularPages > div {
          display: grid;
          grid-template-columns: 26px minmax(0, 1fr) auto;
          align-items: center;
          gap: 8px;
          padding: 8px;
          border: 1px solid #e4e7ec;
          border-radius: 9px;
        }

        .popularPages b {
          width: 25px;
          height: 25px;
          display: grid;
          place-items: center;
          border-radius: 7px;
          background: ${ROYAL_BLUE};
          color: ${GOLD};
          font-size: 7px;
        }

        .popularPages span {
          overflow: hidden;
          color: #667085;
          font-size: 8px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .popularPages strong {
          color: ${ROYAL_BLUE};
          font-size: 9px;
        }

        @keyframes chartRise {
          from {
            height: 0;
            opacity: 0.2;
          }
        }

        @keyframes heroCustomerExit {
          0% {
            right: 26px;
            opacity: 0;
            transform: translateY(2px) scale(0.88);
          }

          8% {
            opacity: 1;
          }

          24% {
            right: 72px;
            opacity: 1;
            transform: translateY(0) scale(1);
          }

          45% {
            right: 142px;
            opacity: 1;
          }

          72% {
            right: 230px;
            opacity: 1;
            transform: translateY(-2px) scale(0.98);
          }

          100% {
            right: 324px;
            opacity: 0;
            transform: translateY(-4px) scale(0.9);
          }
        }

        @keyframes heroBagSwing {
          0%,
          100% {
            transform: rotate(-5deg) translateY(0);
          }

          50% {
            transform: rotate(6deg) translateY(-2px);
          }
        }

        @keyframes selectedMenuGoldShine {
          0%,
          58% {
            left: -55%;
          }

          82%,
          100% {
            left: 135%;
          }
        }

        @keyframes selectedMenuGoldGlow {
          0%,
          100% {
            box-shadow:
              inset 0 0 0 1px rgba(212, 175, 55, 0.18),
              0 7px 18px rgba(212, 175, 55, 0.12);
          }

          50% {
            box-shadow:
              inset 0 0 0 1px rgba(255, 239, 159, 0.44),
              0 10px 26px rgba(212, 175, 55, 0.26);
          }
        }

        @keyframes heroSweep {
          0%,
          18% {
            left: -38%;
            opacity: 0;
          }

          36% {
            opacity: 1;
          }

          64%,
          100% {
            left: 125%;
            opacity: 0;
          }
        }

        @keyframes heroOrbFloat {
          0%,
          100% {
            transform: translateY(0) scale(1);
          }

          50% {
            transform: translateY(12px) scale(1.06);
          }
        }

        @keyframes heroRupeeFloat {
          0%,
          100% {
            transform: translateY(0) rotate(-7deg);
          }

          50% {
            transform: translateY(12px) rotate(4deg);
          }
        }

        @keyframes refreshPulse {
          0%,
          100% {
            box-shadow: 0 0 0 0 rgba(255, 255, 255, 0);
          }

          50% {
            box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.12);
          }
        }

        @keyframes newBillGlow {
          0%,
          100% {
            box-shadow: 0 7px 18px rgba(212, 175, 55, 0.18);
          }

          50% {
            box-shadow: 0 10px 28px rgba(212, 175, 55, 0.34);
          }
        }

        @keyframes newBillShine {
          0%,
          58% {
            left: -55%;
          }

          82%,
          100% {
            left: 135%;
          }
        }

        @keyframes kpiMoneyRise {
          0% {
            transform: translateY(0) rotate(-7deg);
            opacity: 0;
          }

          16% {
            opacity: 1;
          }

          100% {
            transform: translateY(-150px) rotate(14deg);
            opacity: 0;
          }
        }

        @keyframes kpiPulseRing {
          0% {
            opacity: 0.38;
            transform: scale(0.55);
          }

          100% {
            opacity: 0;
            transform: scale(1.75);
          }
        }

        @keyframes miniCoinStack {
          0%,
          100% {
            transform: translateY(0);
          }

          50% {
            transform: translateY(-4px);
          }
        }

        @keyframes miniDigitalWave {
          0% {
            opacity: 0.46;
            transform: scale(0.45);
          }

          100% {
            opacity: 0;
            transform: scale(1.7);
          }
        }

        @keyframes miniSymbolFloat {
          0%,
          100% {
            transform: translateY(0);
          }

          50% {
            transform: translateY(5px);
          }
        }

        @keyframes lossGlow {
          0%,
          100% {
            box-shadow: 0 0 0 rgba(244, 67, 54, 0);
          }

          50% {
            box-shadow: 0 0 18px rgba(244, 67, 54, 0.2);
          }
        }

        @keyframes profitGlow {
          0%,
          100% {
            box-shadow: 0 0 0 rgba(18, 183, 106, 0);
          }

          50% {
            box-shadow: 0 0 18px rgba(18, 183, 106, 0.2);
          }
        }

        @keyframes alertSoftPulse {
          0%,
          100% {
            transform: translateX(0);
            box-shadow: 0 0 0 rgba(10, 46, 115, 0);
          }

          50% {
            transform: translateX(2px);
            box-shadow: 0 7px 16px rgba(10, 46, 115, 0.08);
          }
        }

        @keyframes quickIconFloat {
          0%,
          100% {
            transform: translateY(0) scale(1);
          }

          50% {
            transform: translateY(-3px) scale(1.06);
          }
        }

        @keyframes quickIconGlow {
          0%,
          100% {
            opacity: 0.45;
            transform: scale(0.82);
          }

          50% {
            opacity: 1;
            transform: scale(1.16);
          }
        }

        @keyframes quickIconRing {
          0% {
            opacity: 0.48;
            transform: scale(0.72);
          }

          100% {
            opacity: 0;
            transform: scale(1.38);
          }
        }

        @keyframes quickIconPop {
          0% {
            transform: scale(1);
          }

          45% {
            transform: scale(1.24) rotate(-6deg);
          }

          100% {
            transform: scale(1.08);
          }
        }

        @media (max-width: 1250px) {
          .primaryKpis {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .secondaryKpis,
          .catalogueKpis,
          .quickActionGrid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }

          .detailGrid {
            grid-template-columns: 1fr 1fr;
          }

          .detailGrid .panel:last-child {
            grid-column: 1 / -1;
          }
        }

        @media (max-width: 950px) {
          .hero {
            align-items: stretch;
            flex-direction: column;
          }

          .analyticsGrid,
          .commerceGrid {
            grid-template-columns: 1fr;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .heroSweep,
          .heroOrb,
          .heroRupee,
          .businessKpiMotion span,
          .businessKpiPulse,
          .miniMotion i,
          .miniSymbol,
          :global(.newBillButton),
          :global(.alertRow.activeAlert),
          .quickActionIcon b,
          .quickActionIconGlow,
          .quickActionIconRing {
            animation: none !important;
          }
        }


        /* =========================================================
           PREMIUM DASHBOARD V2 — OWNER EXECUTIVE VIEW
           Pure presentation upgrade. Existing data/routes stay intact.
           ========================================================= */

        .dashboardPage {
          position: relative;
          background:
            radial-gradient(
              circle at 0% 0%,
              rgba(212, 175, 55, 0.18),
              transparent 25%
            ),
            radial-gradient(
              circle at 100% 18%,
              rgba(10, 46, 115, 0.10),
              transparent 24%
            ),
            linear-gradient(
              180deg,
              #f7f2e7 0%,
              #fbfaf6 42%,
              #ffffff 100%
            );
        }

        .dashboardPage::before {
          content: "";
          position: fixed;
          inset: 0;
          pointer-events: none;
          opacity: 0.28;
          background-image:
            linear-gradient(
              rgba(10, 46, 115, 0.028) 1px,
              transparent 1px
            ),
            linear-gradient(
              90deg,
              rgba(10, 46, 115, 0.028) 1px,
              transparent 1px
            );
          background-size: 32px 32px;
          mask-image:
            linear-gradient(
              to bottom,
              rgba(0, 0, 0, 0.55),
              transparent 72%
            );
        }

        .hero {
          min-height: 190px;
          padding: 30px 32px;
          border-radius: 28px;
          border: 1px solid rgba(244, 220, 129, 0.48);
          box-shadow:
            0 28px 70px rgba(3, 21, 63, 0.24),
            inset 0 1px 0 rgba(255, 255, 255, 0.10);
        }

        .hero::after {
          content: "";
          position: absolute;
          inset: 1px;
          pointer-events: none;
          border-radius: 27px;
          border: 1px solid rgba(255, 255, 255, 0.06);
        }

        .hero > div:not(.heroMotion) {
          position: relative;
          z-index: 3;
        }

        .hero h1 {
          max-width: 780px;
          font-size: clamp(30px, 4vw, 48px);
          line-height: 1.04;
          letter-spacing: -1.6px;
        }

        .hero p {
          max-width: 780px;
          color: rgba(255, 255, 255, 0.76);
          font-size: 12px;
        }

        .heroActions {
          align-self: center;
          padding: 7px;
          border: 1px solid rgba(255, 255, 255, 0.10);
          border-radius: 16px;
          background: rgba(255, 255, 255, 0.055);
          backdrop-filter: blur(16px);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
        }

        .heroActions button,
        :global(.newBillButton) {
          min-height: 42px;
          border-radius: 11px !important;
        }

        .executivePulseStrip {
          position: relative;
          z-index: 4;
          display: grid;
          grid-template-columns:
            minmax(260px, 1.65fr)
            repeat(4, minmax(150px, 1fr));
          gap: 10px;
          margin: -20px 18px 24px;
          padding: 10px;
          border: 1px solid rgba(212, 175, 55, 0.34);
          border-radius: 20px;
          background:
            linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.94),
              rgba(255, 251, 239, 0.92)
            );
          backdrop-filter: blur(18px);
          box-shadow:
            0 20px 45px rgba(3, 21, 63, 0.14),
            inset 0 1px 0 #ffffff;
        }

        .executivePulseLead,
        .executivePulseMetric {
          position: relative;
          min-width: 0;
          min-height: 93px;
          overflow: hidden;
          padding: 14px 15px;
          border-radius: 14px;
        }

        .executivePulseLead {
          display: flex;
          flex-direction: column;
          justify-content: center;
          border: 1px solid rgba(212, 175, 55, 0.30);
          background:
            radial-gradient(
              circle at 100% 0%,
              rgba(212, 175, 55, 0.22),
              transparent 42%
            ),
            linear-gradient(
              135deg,
              #24114a,
              #5a39d6
            );
          color: #ffffff;
        }

        .executivePulseLead span,
        .executivePulseMetric span {
          color: #d4af37;
          font-size: 7px;
          font-weight: 950;
          letter-spacing: 1px;
        }

        .executivePulseLead strong {
          margin-top: 6px;
          font-size: 15px;
          line-height: 1.25;
        }

        .executivePulseLead small {
          margin-top: 6px;
          color: rgba(255, 255, 255, 0.60);
          font-size: 7px;
          line-height: 1.45;
        }

        .executivePulseMetric {
          display: flex;
          flex-direction: column;
          justify-content: center;
          border: 1px solid rgba(10, 46, 115, 0.08);
          background:
            linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.98),
              rgba(248, 250, 255, 0.96)
            );
          box-shadow:
            inset 0 1px 0 #ffffff,
            0 8px 20px rgba(10, 46, 115, 0.055);
        }

        .executivePulseMetric::before,
        .executivePulseMetric::after {
          content: none !important;
          display: none !important;
          animation: none !important;
        }

        .executivePulseMetric {
          min-height: 112px;
          padding: 17px 18px;
          border-radius: 16px;
          border: 1px solid rgba(212,175,55,.30);
          background: linear-gradient(145deg,#12366f 0%,#1b5885 100%);
          box-shadow: 0 10px 25px rgba(10,35,82,.12);
          transition: transform .2s ease, box-shadow .2s ease;
        }
        .executivePulseMetric:hover {
          transform: translateY(-3px);
          box-shadow: 0 16px 32px rgba(10,35,82,.17);
        }
        .executivePulseMetric span { color:#f6d778; font-size:9px; letter-spacing:.8px; }
        .executivePulseMetric strong { color:#fff; font-size:clamp(20px,1.7vw,25px); }
        .executivePulseMetric small { color:rgba(255,255,255,.78); font-size:9px; line-height:1.4; }
        .executivePulseMetric.profit strong { color:#a8f2d0; }

        .executivePulseMetric.attention.active {
          border-color: rgba(240, 68, 56, 0.22);
          background:
            linear-gradient(
              145deg,
              #fffdf9,
              #fff7f4
            );
        }

        .executivePulseMetric strong {
          position: relative;
          z-index: 2;
          margin-top: 7px;
          overflow: hidden;
          color: #5a39d6;
          font-size: 18px;
          font-weight: 950;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .executivePulseMetric small {
          position: relative;
          z-index: 2;
          margin-top: 5px;
          color: #7b8494;
          font-size: 6.5px;
        }

        .primaryKpis {
          gap: 12px;
          margin-bottom: 18px;
        }

        :global(.businessKpi) {
          min-height: 136px !important;
          border-radius: 20px !important;
          box-shadow:
            0 16px 34px rgba(3, 21, 63, 0.16) !important;
          transition:
            transform 0.24s ease,
            box-shadow 0.24s ease,
            border-color 0.24s ease;
        }

        :global(.businessKpi:hover) {
          transform: translateY(-3px);
          border-color: rgba(255, 229, 140, 0.60) !important;
          box-shadow:
            0 22px 44px rgba(3, 21, 63, 0.22) !important;
        }

        .todayOwnerProfitPanel {
          padding: 22px;
          border: 1px solid rgba(212, 175, 55, 0.42);
          border-radius: 24px;
          background:
            radial-gradient(
              circle at 0% 0%,
              rgba(212, 175, 55, 0.16),
              transparent 29%
            ),
            linear-gradient(
              135deg,
              #ffffff 0%,
              #fbf8ee 60%,
              #f7f9fe 100%
            );
          box-shadow:
            0 18px 46px rgba(3, 21, 63, 0.10);
        }

        .todayProfitHeader {
          padding-bottom: 16px;
          border-bottom: 1px solid rgba(10, 46, 115, 0.08);
        }

        .todayProfitHeader h2 {
          font-size: clamp(24px, 3vw, 34px);
          letter-spacing: -0.8px;
        }

        .todayProfitGrid {
          gap: 10px;
          margin-top: 16px;
        }

        .todayProfitMetric {
          min-height: 112px;
          padding: 15px;
          border-radius: 16px;
          border: 1px solid rgba(10, 46, 115, 0.08);
          background:
            linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.96),
              rgba(247, 249, 253, 0.96)
            );
          box-shadow: 0 9px 24px rgba(10, 46, 115, 0.055);
        }

        .todayProfitMetric.heroMetric {
          color: #ffffff;
          border-color: rgba(212, 175, 55, 0.52);
          background:
            radial-gradient(
              circle at 100% 0%,
              rgba(212, 175, 55, 0.22),
              transparent 44%
            ),
            linear-gradient(
              135deg,
              #24114a,
              #5a39d6
            );
          box-shadow: 0 18px 38px rgba(3, 21, 63, 0.20);
        }

        .secondaryKpis {
          gap: 10px;
        }

        :global(.miniKpi) {
          min-height: 96px !important;
          border-radius: 16px !important;
          border-color: rgba(212, 175, 55, 0.30) !important;
          box-shadow: 0 10px 26px rgba(3, 21, 63, 0.11);
          transition:
            transform 0.22s ease,
            box-shadow 0.22s ease;
        }

        :global(.miniKpi:hover) {
          transform: translateY(-2px);
          box-shadow: 0 15px 32px rgba(3, 21, 63, 0.17);
        }

        .googleBusinessPanel,
        .quickActionsPanel,
        .panel {
          border: 1px solid rgba(10, 46, 115, 0.075);
          border-radius: 22px;
          background:
            linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.98),
              rgba(252, 250, 244, 0.98)
            );
          box-shadow:
            0 14px 36px rgba(3, 21, 63, 0.075);
        }

        /* Keep Profit Intelligence as a dark executive panel.
           The previous V2 override made the background white while
           the original text remained white, which hid the content. */
        .profitIntelligencePanel {
          border: 1px solid rgba(212, 175, 55, 0.48);
          border-radius: 22px;
          background:
            radial-gradient(
              circle at 92% 0%,
              rgba(212, 175, 55, 0.22),
              transparent 28%
            ),
            linear-gradient(
              135deg,
              #24114a,
              #5a39d6 68%,
              #174da4
            );
          box-shadow:
            0 18px 42px rgba(3, 21, 63, 0.18);
          color: #ffffff;
        }

        .profitIntelligencePanel .sectionHeader h2,
        .profitIntelligencePanel .profitHeader h2 {
          color: #ffffff !important;
        }

        .profitIntelligencePanel .profitSubtitle {
          color: rgba(255, 255, 255, 0.70) !important;
        }

        .profitIntelligencePanel .profitMetricCard {
          border-color: rgba(255, 255, 255, 0.14);
          background: rgba(255, 255, 255, 0.075);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
        }

        .profitIntelligencePanel .profitMetricCard.highlight {
          border-color: rgba(212, 175, 55, 0.56);
          background:
            linear-gradient(
              145deg,
              rgba(212, 175, 55, 0.18),
              rgba(255, 255, 255, 0.07)
            );
        }

        .profitIntelligencePanel .profitMetricCard span {
          color: #f1d26a !important;
        }

        .profitIntelligencePanel .profitMetricCard strong {
          color: #ffffff !important;
        }

        .profitIntelligencePanel .profitMetricCard small {
          color: rgba(255, 255, 255, 0.64) !important;
        }

        .googleBusinessPanel {
          color: #5a39d6;
          background:
            radial-gradient(
              circle at 100% 0%,
              rgba(212, 175, 55, 0.07),
              transparent 31%
            ),
            linear-gradient(
              145deg,
              #ffffff,
              #fbfcff
            );
        }

        .googleBusinessPanel .sectionHeader h2 {
          color: #5a39d6 !important;
        }

        .googleBusinessPanel .googleBusinessSubtitle {
          color: #667085 !important;
        }

        .sectionHeader {
          align-items: center;
          margin-bottom: 16px;
        }

        .sectionHeader > div > span {
          letter-spacing: 1.1px;
        }

        .sectionHeader h2 {
          margin-top: 4px;
          color: #5a39d6;
          font-size: 20px;
          letter-spacing: -0.35px;
        }

        .quickActionsPanel {
          position: relative;
          overflow: hidden;
          padding: 18px;
          border-color: rgba(212, 175, 55, 0.30);
        }

        .quickActionsPanel::before {
          content: "";
          position: absolute;
          right: -80px;
          top: -110px;
          width: 240px;
          height: 240px;
          border-radius: 50%;
          background:
            radial-gradient(
              circle,
              rgba(212, 175, 55, 0.12),
              transparent 66%
            );
          pointer-events: none;
        }

        .quickActionGrid {
          grid-template-columns: repeat(7, minmax(0, 1fr));
          gap: 8px;
        }

        :global(.quickAction) {
          min-height: 118px !important;
          border-radius: 16px !important;
          border-color: rgba(212, 175, 55, 0.30) !important;
          box-shadow:
            0 10px 25px rgba(3, 21, 63, 0.13);
          transition:
            transform 0.22s ease,
            box-shadow 0.22s ease,
            border-color 0.22s ease !important;
        }

        :global(.quickAction:hover) {
          transform: translateY(-4px) scale(1.01);
          border-color: rgba(255, 229, 140, 0.72) !important;
          box-shadow:
            0 18px 34px rgba(3, 21, 63, 0.20);
        }

        .analyticsGrid {
          grid-template-columns:
            minmax(0, 1.8fr)
            minmax(300px, 0.8fr);
          gap: 18px;
        }

        .salesTrendPanel {
          position: relative;
          overflow: hidden;
          background:
            radial-gradient(
              circle at 0% 0%,
              rgba(212, 175, 55, 0.09),
              transparent 32%
            ),
            linear-gradient(
              145deg,
              #ffffff,
              #fafbff
            );
        }

        .salesTrendPanel::after {
          content: "";
          position: absolute;
          left: 22px;
          right: 22px;
          bottom: 28px;
          height: 1px;
          background:
            linear-gradient(
              90deg,
              transparent,
              rgba(10, 46, 115, 0.12),
              transparent
            );
          pointer-events: none;
        }

        .trendChart {
          height: 300px;
          gap: 8px;
          padding: 18px 12px 2px;
          border-radius: 16px;
          background:
            linear-gradient(
              180deg,
              rgba(10, 46, 115, 0.025),
              rgba(255, 255, 255, 0)
            );
        }

        .trendColumn {
          min-width: 0;
          transition: transform 0.2s ease;
        }

        .trendColumn:hover {
          transform: translateY(-3px);
        }

        .trendColumn:hover .trendValue {
          color: #5a39d6;
          transform: scale(1.04);
        }

        .trendTrack {
          border: 1px solid rgba(10, 46, 115, 0.055);
          background:
            linear-gradient(
              180deg,
              rgba(10, 46, 115, 0.035),
              rgba(10, 46, 115, 0.01)
            );
        }

        .trendBar {
          position: relative;
          overflow: hidden;
          background:
            linear-gradient(
              180deg,
              #f5dc82 0%,
              #d4af37 36%,
              #5a39d6 100%
            );
          box-shadow:
            0 8px 18px rgba(10, 46, 115, 0.16),
            inset 0 1px 0 rgba(255, 255, 255, 0.45);
        }

        .trendBar::after {
          content: "";
          position: absolute;
          inset: 0;
          background:
            linear-gradient(
              110deg,
              transparent 25%,
              rgba(255, 255, 255, 0.52) 45%,
              transparent 65%
            );
          transform: translateX(-130%);
          animation: premiumBarShine 3.8s ease-in-out infinite;
        }

        .alertPanel {
          background:
            radial-gradient(
              circle at 100% 0%,
              rgba(240, 68, 56, 0.07),
              transparent 30%
            ),
            linear-gradient(
              145deg,
              #ffffff,
              #fffaf8
            );
        }

        .alertList {
          gap: 9px;
        }

        :global(.alertRow) {
          border-radius: 14px !important;
          box-shadow: 0 7px 18px rgba(3, 21, 63, 0.045);
          transition:
            transform 0.2s ease,
            box-shadow 0.2s ease !important;
        }

        :global(.alertRow:hover) {
          transform: translateX(3px);
          box-shadow: 0 10px 22px rgba(3, 21, 63, 0.08);
        }

        .detailGrid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          align-items: stretch;
          gap: 14px;
        }

        .detailGrid > .panel {
          height: 100%;
          min-height: 310px;
        }

        .compactList {
          height: 100%;
          align-content: start;
        }

        .compactRow {
          min-height: 61px;
          border-radius: 13px;
          border: 1px solid rgba(10, 46, 115, 0.075);
          background:
            linear-gradient(
              145deg,
              #ffffff,
              #fbfcff
            );
          box-shadow: 0 5px 14px rgba(3, 21, 63, 0.035);
          transition:
            transform 0.18s ease,
            border-color 0.18s ease,
            box-shadow 0.18s ease;
        }

        .compactRow:hover {
          transform: translateY(-1px);
          border-color: rgba(212, 175, 55, 0.32);
          box-shadow: 0 9px 20px rgba(3, 21, 63, 0.065);
        }

        .commerceGrid {
          grid-template-columns:
            minmax(0, 0.82fr)
            minmax(0, 1.18fr);
          align-items: stretch;
          gap: 16px;
        }

        .recentOrdersPanel.emptyCompact {
          min-height: 0;
        }

        .recentOrdersPanel.emptyCompact :global(.emptyState) {
          min-height: 132px !important;
          padding: 18px !important;
        }

        .commerceGrid > .panel:last-child {
          background:
            radial-gradient(
              circle at 100% 0%,
              rgba(212, 175, 55, 0.09),
              transparent 31%
            ),
            linear-gradient(
              145deg,
              #ffffff,
              #fafcff
            );
        }

        .visitorMetrics {
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 7px;
        }

        :global(.visitorMetric) {
          min-height: 76px;
          display: flex !important;
          flex-direction: column;
          justify-content: center;
          border: 1px solid rgba(212, 175, 55, 0.28);
          border-radius: 14px !important;
          box-shadow: 0 9px 22px rgba(3, 21, 63, 0.10);
        }

        .popularPages > div {
          border-radius: 11px;
          transition:
            background 0.18s ease,
            transform 0.18s ease;
        }

        .popularPages > div:hover {
          background: rgba(212, 175, 55, 0.07);
          transform: translateX(2px);
        }

        .executiveSectionLabel {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 20px;
          margin: 26px 2px 11px;
          padding: 0 3px;
        }

        .executiveSectionLabel span {
          color: #d4af37;
          font-size: 7px;
          font-weight: 950;
          letter-spacing: 1.3px;
        }

        .executiveSectionLabel h2 {
          margin: 3px 0 0;
          color: #5a39d6;
          font-size: 18px;
          letter-spacing: -0.35px;
        }

        .executiveSectionLabel small {
          color: #7b8494;
          font-size: 8px;
        }

        .catalogueKpis {
          gap: 9px;
          padding: 10px;
          border: 1px solid rgba(212, 175, 55, 0.20);
          border-radius: 20px;
          background:
            linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.82),
              rgba(255, 251, 239, 0.78)
            );
          box-shadow: 0 13px 32px rgba(3, 21, 63, 0.055);
        }

        @keyframes premiumBarShine {
          0%,
          58% {
            transform: translateX(-130%);
          }

          78%,
          100% {
            transform: translateX(130%);
          }
        }

        @media (max-width: 1350px) {
          .executivePulseStrip {
            grid-template-columns:
              minmax(240px, 1.6fr)
              repeat(2, minmax(150px, 1fr));
          }

          .executivePulseLead {
            grid-row: span 2;
          }

          .quickActionGrid {
            grid-template-columns: repeat(4, minmax(0, 1fr));
          }
        }

        @media (max-width: 980px) {
          .executivePulseStrip {
            margin: 14px 0 22px;
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .executivePulseLead {
            grid-column: 1 / -1;
            grid-row: auto;
          }

          .quickActionGrid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .detailGrid {
            grid-template-columns: 1fr;
          }

          .detailGrid > .panel {
            min-height: 0;
          }

          .commerceGrid {
            grid-template-columns: 1fr;
          }

          .visitorMetrics {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 720px) {
          .dashboardPage {
            padding: 12px 8px 30px;
          }

          .hero {
            min-height: auto;
            padding: 20px;
            border-radius: 22px;
          }

          .hero h1 {
            font-size: 30px;
            letter-spacing: -1px;
          }

          .executivePulseStrip {
            grid-template-columns: 1fr;
            margin: 12px 0 20px;
            padding: 8px;
            border-radius: 16px;
          }

          .executivePulseLead {
            grid-column: auto;
          }

          .executivePulseLead,
          .executivePulseMetric {
            min-height: 82px;
          }

          .executiveSectionLabel {
            align-items: flex-start;
            flex-direction: column;
            gap: 5px;
          }

          .heroOrbTwo,
          .heroRupee,
          .heroShopExit {
            display: none;
          }

          .businessKpiMotion span:nth-child(n + 2) {
            display: none;
          }

          .heroActions {
            display: grid;
            grid-template-columns: 1fr;
          }

          .primaryKpis,
          .secondaryKpis,
          .catalogueKpis,
          .quickActionGrid,
          .detailGrid {
            grid-template-columns: 1fr;
          }

          .detailGrid .panel:last-child {
            grid-column: auto;
          }


          .visitorMetrics {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .trafficHeroMetrics,
          .trafficInsightGrid,
          .trafficLowerGrid {
            grid-template-columns: 1fr;
          }

          .sourcePerformanceRow {
            grid-template-columns: minmax(0, 1fr) repeat(2, auto);
          }

          .sourceMiniMetric:nth-of-type(3),
          .sourceMiniMetric.revenue,
          .sourceConversion {
            display: none;
          }

          .trendChart {
            height: 250px;
          }
        }


        .visitorSummaryPanel {
          position: relative;
          grid-column: 1 / -1;
          overflow: hidden;
          display: grid;
          grid-template-columns: minmax(250px, 1.25fr) minmax(360px, 1fr) auto;
          align-items: center;
          gap: 16px;
          padding: 16px 18px;
          background:
            radial-gradient(
              circle at 86% 18%,
              rgba(109, 77, 255, 0.11),
              transparent 25%
            ),
            linear-gradient(135deg, #ffffff, #faf8ff);
        }

        .visitorSummaryGlow {
          position: absolute;
          right: -40px;
          bottom: -75px;
          width: 180px;
          height: 180px;
          border-radius: 50%;
          background: rgba(212, 175, 55, 0.08);
          pointer-events: none;
        }

        .visitorSummaryCopy,
        .visitorSummaryMetrics,
        .visitorAnalyticsButton {
          position: relative;
          z-index: 1;
        }

        .visitorSummaryCopy > span {
          color: #6d4dff;
          font-size: 6.5px;
          font-weight: 950;
          letter-spacing: 0.55px;
        }

        .visitorSummaryCopy h2 {
          margin: 4px 0 0;
          color: #2e3547;
          font-size: 15px;
        }

        .visitorSummaryCopy p {
          max-width: 520px;
          margin: 5px 0 0;
          color: #7f8594;
          font-size: 7px;
          line-height: 1.5;
        }

        .visitorSummaryMetrics {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 7px;
        }

        .visitorSummaryMetrics > div {
          min-width: 0;
          padding: 9px 10px;
          border: 1px solid #ebe7f2;
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.84);
          text-align: center;
        }

        .visitorSummaryMetrics span,
        .visitorSummaryMetrics strong,
        .visitorSummaryMetrics small {
          display: block;
        }

        .visitorSummaryMetrics span {
          color: #837a96;
          font-size: 5.5px;
          font-weight: 900;
          letter-spacing: 0.35px;
        }

        .visitorSummaryMetrics strong {
          margin-top: 3px;
          color: #323a4c;
          font-size: 13px;
        }

        .visitorSummaryMetrics small {
          margin-top: 2px;
          color: #8c92a0;
          font-size: 5.7px;
        }

        .visitorAnalyticsButton {
          min-height: 38px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0 13px;
          border: 1px solid #6d4dff;
          border-radius: 10px;
          background: linear-gradient(135deg, #6d4dff, #806df1);
          color: #ffffff;
          font-size: 7.5px;
          font-weight: 900;
          text-decoration: none;
          white-space: nowrap;
          box-shadow: 0 8px 20px rgba(109, 77, 255, 0.18);
        }

        @media (max-width: 1050px) {
          .visitorSummaryPanel {
            grid-template-columns: 1fr;
          }

          .visitorAnalyticsButton {
            width: 100%;
          }
        }

        @media (max-width: 620px) {
          .visitorSummaryMetrics {
            grid-template-columns: 1fr 1fr;
          }

          .visitorSummaryMetrics > :last-child {
            grid-column: 1 / -1;
          }
        }

        .trafficIntelligencePanel {
          grid-column: 1 / -1;
          overflow: hidden;
          background:
            radial-gradient(
              circle at 100% 0%,
              rgba(109, 77, 255, 0.10),
              transparent 28%
            ),
            linear-gradient(180deg, #ffffff 0%, #fbfaff 100%);
        }

        .trafficHeader {
          align-items: flex-start;
        }

        .trafficHeader p {
          max-width: 720px;
          margin: 6px 0 0;
          color: #7a8190;
          font-size: 8px;
          line-height: 1.55;
        }

        .trafficHeroMetrics {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 8px;
          padding: 11px;
        }

        .trafficHeroMetric {
          position: relative;
          min-width: 0;
          overflow: hidden;
          padding: 12px;
          border: 1px solid rgba(109, 77, 255, 0.12);
          border-radius: 12px;
          background: linear-gradient(145deg, #f5f2ff, #ffffff);
        }

        .trafficHeroMetric::after {
          position: absolute;
          right: -12px;
          bottom: -20px;
          width: 52px;
          height: 52px;
          border-radius: 50%;
          background: rgba(109, 77, 255, 0.08);
          content: "";
        }

        .trafficHeroMetric.cart {
          background: linear-gradient(145deg, #fff8ed, #ffffff);
        }

        .trafficHeroMetric.checkout {
          background: linear-gradient(145deg, #eef8ff, #ffffff);
        }

        .trafficHeroMetric.purchase {
          background: linear-gradient(145deg, #eefbf5, #ffffff);
        }

        .trafficHeroMetric.conversion {
          background: linear-gradient(145deg, #fff2f8, #ffffff);
        }

        .trafficHeroMetric > span {
          display: block;
          color: #665a89;
          font-size: 6.5px;
          font-weight: 950;
          letter-spacing: 0.45px;
        }

        .trafficHeroMetric > strong {
          position: relative;
          z-index: 1;
          display: block;
          margin-top: 4px;
          color: #293247;
          font-size: 18px;
          font-weight: 950;
        }

        .trafficHeroMetric > small {
          position: relative;
          z-index: 1;
          display: block;
          margin-top: 3px;
          color: #7a8190;
          font-size: 6.5px;
          line-height: 1.35;
        }

        .trafficInsightGrid {
          display: grid;
          grid-template-columns: minmax(0, 1.45fr) minmax(260px, 0.55fr);
          gap: 10px;
          padding: 0 11px 10px;
        }

        .trafficLowerGrid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
          padding: 0 11px 11px;
        }

        .trafficInsightCard {
          min-width: 0;
          padding: 11px;
          border: 1px solid #e8e5f1;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.92);
          box-shadow: 0 8px 22px rgba(42, 35, 74, 0.045);
        }

        .trafficSubHeader span {
          color: #665a89;
          font-size: 6.5px;
          font-weight: 950;
          letter-spacing: 0.45px;
        }

        .trafficSubHeader h3 {
          margin: 3px 0 0;
          color: #293247;
          font-size: 11px;
        }

        .sourcePerformanceList {
          display: grid;
          gap: 6px;
          margin-top: 10px;
        }

        .sourcePerformanceRow {
          display: grid;
          grid-template-columns:
            minmax(120px, 1.35fr)
            repeat(3, minmax(42px, 0.52fr))
            minmax(76px, 0.8fr)
            minmax(62px, 0.62fr);
          align-items: center;
          gap: 7px;
          padding: 8px;
          border: 1px solid #eceaf2;
          border-radius: 10px;
          background: #fcfbfe;
        }

        .sourceIdentity {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }

        .sourceIdentity .sourceDot {
          width: 9px;
          height: 9px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #7b68ee;
          box-shadow: 0 0 0 4px rgba(123, 104, 238, 0.10);
        }

        .source-facebook .sourceDot {
          background: #5076b8;
        }

        .source-instagram .sourceDot {
          background: #b65f8d;
        }

        .source-google .sourceDot {
          background: #5c8d72;
        }

        .source-x .sourceDot {
          background: #4e5565;
        }

        .source-direct .sourceDot {
          background: #9b7b4f;
        }

        .sourceIdentity strong,
        .sourceIdentity small {
          display: block;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .sourceIdentity strong {
          color: #2f3545;
          font-size: 8px;
          font-weight: 900;
        }

        .sourceIdentity small {
          margin-top: 2px;
          color: #8a90a0;
          font-size: 6px;
        }

        .sourceMiniMetric {
          text-align: center;
        }

        .sourceMiniMetric span,
        .sourceMiniMetric strong {
          display: block;
        }

        .sourceMiniMetric span {
          color: #8a90a0;
          font-size: 5.8px;
        }

        .sourceMiniMetric strong {
          margin-top: 2px;
          color: #3a4254;
          font-size: 8px;
        }

        .sourceMiniMetric.revenue strong {
          color: #4f806f;
        }

        .sourceConversion {
          text-align: right;
        }

        .sourceConversion strong,
        .sourceConversion span {
          display: block;
        }

        .sourceConversion strong {
          color: #6d4dff;
          font-size: 9px;
        }

        .sourceConversion span {
          margin-top: 2px;
          color: #8a90a0;
          font-size: 5.5px;
        }

        .deviceMixList {
          display: grid;
          gap: 10px;
          margin-top: 12px;
        }

        .deviceMixTop {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .deviceMixTop strong {
          color: #354052;
          font-size: 8px;
        }

        .deviceMixTop span {
          color: #7a8190;
          font-size: 6.5px;
        }

        .deviceMixBar {
          height: 7px;
          margin-top: 5px;
          overflow: hidden;
          border-radius: 999px;
          background: #eeecf4;
        }

        .deviceMixBar span {
          display: block;
          height: 100%;
          border-radius: inherit;
          background: linear-gradient(90deg, #7b68ee, #9b8cf3);
        }

        .device-desktop .deviceMixBar span {
          background: linear-gradient(90deg, #5c8d72, #85b79f);
        }

        .device-tablet .deviceMixBar span {
          background: linear-gradient(90deg, #b98254, #d9ad84);
        }

        .historicalVisitorStrip {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 6px;
          margin-top: 13px;
        }

        .historicalVisitorStrip > div {
          padding: 8px 5px;
          border-radius: 9px;
          background: #f7f5fb;
          text-align: center;
        }

        .historicalVisitorStrip span,
        .historicalVisitorStrip strong {
          display: block;
        }

        .historicalVisitorStrip span {
          color: #8a819f;
          font-size: 5.5px;
          font-weight: 850;
        }

        .historicalVisitorStrip strong {
          margin-top: 3px;
          color: #384053;
          font-size: 10px;
        }

        .conversionFunnel {
          display: grid;
          gap: 8px;
          margin-top: 12px;
        }

        .funnelStep > div:first-child {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .funnelStep span {
          color: #72798a;
          font-size: 7px;
        }

        .funnelStep strong {
          color: #31394a;
          font-size: 8px;
        }

        .funnelTrack {
          height: 7px;
          margin-top: 4px;
          overflow: hidden;
          border-radius: 999px;
          background: #eeecf4;
        }

        .funnelTrack span {
          display: block;
          height: 100%;
          border-radius: inherit;
          background: #7b68ee;
        }

        .funnelStep.product .funnelTrack span {
          background: #60869a;
        }

        .funnelStep.cart .funnelTrack span {
          background: #b18457;
        }

        .funnelStep.checkout .funnelTrack span {
          background: #9a6688;
        }

        .funnelStep.purchase .funnelTrack span {
          background: #578471;
        }

        .campaignList {
          display: grid;
          gap: 6px;
          margin-top: 10px;
        }

        .campaignRow {
          display: grid;
          grid-template-columns: 24px minmax(0, 1fr) auto;
          align-items: center;
          gap: 7px;
          padding: 8px;
          border: 1px solid #eceaf2;
          border-radius: 9px;
          background: #fcfbfe;
        }

        .campaignRow > b {
          width: 23px;
          height: 23px;
          display: grid;
          place-items: center;
          border-radius: 7px;
          background: #f0edff;
          color: #6d4dff;
          font-size: 6.5px;
        }

        .campaignRow div {
          min-width: 0;
        }

        .campaignRow div strong,
        .campaignRow div span {
          display: block;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .campaignRow div strong {
          color: #374052;
          font-size: 7.5px;
        }

        .campaignRow div span {
          margin-top: 2px;
          color: #8a90a0;
          font-size: 5.8px;
        }

        .campaignRevenue {
          color: #4f806f;
          font-size: 7.5px;
        }

        .trafficPopularPages {
          margin-top: 8px;
          padding: 0;
        }

        .analyticsEmpty {
          margin-top: 10px;
          padding: 12px;
          border: 1px dashed #d9d5e6;
          border-radius: 9px;
          background: #faf9fc;
          color: #858b99;
          font-size: 7px;
          line-height: 1.5;
          text-align: center;
        }

        @media (max-width: 1150px) {
          .trafficHeroMetrics {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }

          .trafficInsightGrid {
            grid-template-columns: 1fr;
          }

          .trafficLowerGrid {
            grid-template-columns: 1fr 1fr;
          }

          .trafficLowerGrid > :last-child {
            grid-column: 1 / -1;
          }
        }

        @media (max-width: 760px) {
          .trafficHeroMetrics {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .trafficLowerGrid {
            grid-template-columns: 1fr;
          }

          .trafficLowerGrid > :last-child {
            grid-column: auto;
          }

          .sourcePerformanceRow {
            grid-template-columns: minmax(0, 1fr) repeat(2, auto);
          }

          .sourceMiniMetric:nth-of-type(3),
          .sourceMiniMetric.revenue,
          .sourceConversion {
            display: none;
          }
        }

        /* ============================================================
           NCS ADVANCED DASHBOARD — COMPACT OWNER COMMAND CENTRE
           Existing data, links and calculations remain unchanged.
           ============================================================ */

        .ncsAdvancedDashboard {
          display: flex;
          flex-direction: column;
          gap: 14px;
          width: 100%;
          max-width: 1680px;
          margin: 0 auto;
          padding: 16px 18px 30px;
        }

        .ncsAdvancedDashboard .hero {
          order: 1;
          min-height: 148px;
          padding: 22px 28px;
          border-radius: 24px;
        }

        .ncsAdvancedDashboard .hero h1 {
          margin: 7px 0 5px;
          font-size: clamp(30px, 3.2vw, 48px);
          line-height: 1;
        }

        .ncsAdvancedDashboard .hero p {
          max-width: 760px;
          margin: 0 0 8px;
        }

        .ncsAdvancedDashboard .heroMotion {
          opacity: 0.48;
        }

        .ncsAdvancedDashboard .heroActions {
          gap: 8px;
          padding: 8px;
          border-radius: 18px;
        }

        .ncsAdvancedDashboard .heroActions button,
        .ncsAdvancedDashboard .heroActions a {
          min-height: 42px;
          padding: 0 14px;
          border-radius: 12px;
          white-space: nowrap;
        }

        .ncsAdvancedDashboard .detailsToggleButton {
          border: 1px solid rgba(255, 255, 255, 0.28);
          background: rgba(255, 255, 255, 0.12);
          color: #ffffff;
          font-weight: 900;
        }

        .ncsAdvancedDashboard .executivePulseStrip {
          order: 2;
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 10px;
          padding: 0;
          border: 0;
          background: transparent;
          box-shadow: none;
        }

        .ncsAdvancedDashboard .executivePulseLead,
        .ncsAdvancedDashboard .executivePulseMetric.attention {
          display: none;
        }

        .ncsAdvancedDashboard .executivePulseMetric {
          min-width: 0;
          min-height: 104px;
          padding: 14px;
          border: 1px solid rgba(111, 83, 210, 0.14);
          border-radius: 17px;
          background: #ffffff;
          box-shadow: 0 10px 26px rgba(50, 39, 95, 0.08);
        }

        .ncsAdvancedDashboard .executivePulseMetric strong {
          margin-top: 7px;
          font-size: clamp(19px, 1.6vw, 27px);
        }

        .ncsAdvancedDashboard .executivePulseMetric small {
          margin-top: 5px;
        }

        .ncsAdvancedDashboard .quickActionsPanel {
          order: 3;
          padding: 16px 18px;
          border-radius: 22px;
        }

        .ncsAdvancedDashboard .quickActionsPanel .sectionHeader {
          margin-bottom: 12px;
        }

        .ncsAdvancedDashboard .quickActionGrid {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .ncsAdvancedDashboard .quickAction {
          flex: 1 1 150px;
          min-height: 54px;
          padding: 9px 12px;
          border: 1px solid rgba(91, 65, 190, 0.14) !important;
          border-radius: 14px;
          background: #ffffff !important;
          color: #352568 !important;
          display: flex;
          align-items: center;
          gap: 9px;
          box-shadow: none !important;
        }

        .ncsAdvancedDashboard .quickActionIcon {
          width: 34px;
          height: 34px;
          margin: 0;
          flex: 0 0 34px;
        }

        .ncsAdvancedDashboard .quickAction p {
          display: none;
        }

        .ncsAdvancedDashboard .analyticsGrid {
          order: 4;
          grid-template-columns: minmax(0, 1.7fr) minmax(280px, 0.65fr);
          gap: 12px;
        }

        .ncsAdvancedDashboard .analyticsGrid .panel {
          min-height: 338px;
          border-radius: 22px;
        }

        .ncsAdvancedDashboard .salesTrendPanel {
          overflow: hidden;
          background:
            radial-gradient(circle at 88% 12%, rgba(218, 170, 51, 0.15), transparent 25%),
            linear-gradient(145deg, #17102d 0%, #241250 52%, #132541 100%) !important;
          border-color: rgba(229, 191, 83, 0.3) !important;
        }

        .ncsAdvancedDashboard .salesTrendPanel .sectionHeader span {
          color: #e8be47 !important;
        }

        .ncsAdvancedDashboard .salesTrendPanel .sectionHeader h2 {
          color: #ffffff !important;
        }

        .ncsAdvancedDashboard .salesTrendPanel select {
          color: #f6e6a7;
          background: rgba(255, 255, 255, 0.08);
          border-color: rgba(232, 190, 71, 0.35);
        }

        .ncsAdvancedDashboard .salesCandleStage {
          position: relative;
          height: 250px;
          padding: 10px 10px 26px;
          border-radius: 18px;
          overflow: hidden;
          background: rgba(6, 9, 26, 0.34);
        }

        .ncsAdvancedDashboard .candleGrid {
          position: absolute;
          inset: 10px 10px 30px;
          opacity: 0.22;
          background-image:
            linear-gradient(rgba(255,255,255,.18) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,.12) 1px, transparent 1px);
          background-size: 100% 25%, 8.333% 100%;
        }

        .ncsAdvancedDashboard .salesCandles {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: flex-end;
          gap: clamp(3px, .55vw, 8px);
          height: 205px;
        }

        .ncsAdvancedDashboard .salesCandle {
          flex: 1 1 0;
          min-width: 5px;
          height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          align-items: center;
          opacity: 0;
          transform: translateY(24px) scaleY(.75);
          animation: candleRise .65s cubic-bezier(.2,.8,.2,1) forwards, candleFloat 3.2s ease-in-out infinite 1s;
        }

        .ncsAdvancedDashboard .salesCandle strong {
          display: none;
          position: absolute;
          bottom: calc(100% + 6px);
          padding: 5px 7px;
          border-radius: 8px;
          background: #ffffff;
          color: #251744;
          font-size: 9px;
          white-space: nowrap;
          box-shadow: 0 8px 20px rgba(0,0,0,.3);
        }

        .ncsAdvancedDashboard .salesCandle:hover strong { display: block; }

        .ncsAdvancedDashboard .candlePlot {
          position: relative;
          width: 100%;
          max-width: 18px;
          height: 165px;
          display: flex;
          align-items: flex-end;
          justify-content: center;
        }

        .ncsAdvancedDashboard .candleWick {
          position: absolute;
          bottom: 0;
          width: 2px;
          border-radius: 4px;
          background: currentColor;
          opacity: .85;
        }

        .ncsAdvancedDashboard .candleBody {
          position: absolute;
          bottom: 5%;
          width: 72%;
          min-height: 10px;
          border: 1px solid rgba(255,255,255,.55);
          border-radius: 4px;
          background: currentColor;
          box-shadow: 0 0 14px currentColor;
        }

        .ncsAdvancedDashboard .salesCandle.green { color: #25d89b; }
        .ncsAdvancedDashboard .salesCandle.red { color: #ff5268; }
        .ncsAdvancedDashboard .salesCandle.gold { color: #f5c84b; }

        .ncsAdvancedDashboard .salesCandle span {
          margin-top: 6px;
          color: rgba(255,255,255,.66);
          font-size: 8px;
          font-weight: 800;
        }

        .ncsAdvancedDashboard .candleLegend {
          position: absolute;
          z-index: 2;
          right: 14px;
          bottom: 6px;
          display: flex;
          gap: 12px;
          color: rgba(255,255,255,.72);
          font-size: 9px;
          font-weight: 800;
        }

        .ncsAdvancedDashboard .candleLegend span { display: flex; align-items: center; gap: 4px; }
        .ncsAdvancedDashboard .candleLegend i { width: 7px; height: 7px; border-radius: 50%; }
        .ncsAdvancedDashboard .candleLegend i.green { background: #25d89b; box-shadow: 0 0 8px #25d89b; }
        .ncsAdvancedDashboard .candleLegend i.red { background: #ff5268; box-shadow: 0 0 8px #ff5268; }
        .ncsAdvancedDashboard .candleLegend i.gold { background: #f5c84b; box-shadow: 0 0 8px #f5c84b; }

        @keyframes candleRise {
          to { opacity: 1; transform: translateY(0) scaleY(1); }
        }

        @keyframes candleFloat {
          0%, 100% { filter: brightness(1); }
          50% { filter: brightness(1.22); }
        }

        @media (prefers-reduced-motion: reduce) {
          .ncsAdvancedDashboard .salesCandle { animation: none; opacity: 1; transform: none; }
        }

        .ncsAdvancedDashboard .alertList {
          gap: 8px;
        }

        .ncsAdvancedDashboard .detailGrid {
          order: 5;
          display: none;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
        }

        .ncsAdvancedDashboard.showAdvancedDetails .detailGrid {
          display: grid;
        }

        .ncsAdvancedDashboard .businessWatchPanel {
          order: 5;
          padding: 18px;
          border-radius: 22px;
          min-width: 0;
        }

        .ncsAdvancedDashboard .businessWatchHeader {
          align-items: flex-end;
          gap: 14px;
        }

        .ncsAdvancedDashboard .businessWatchTabs {
          display: flex;
          gap: 6px;
          padding: 5px;
          border-radius: 14px;
          background: #f1eefb;
        }

        .ncsAdvancedDashboard .businessWatchTabs button {
          border: 0;
          border-radius: 10px;
          padding: 9px 12px;
          background: transparent;
          color: #6f668a;
          font: inherit;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }

        .ncsAdvancedDashboard .businessWatchTabs button.active {
          color: #ffffff;
          background: #633fe4;
          box-shadow: 0 7px 16px rgba(99, 63, 228, 0.24);
        }

        .ncsAdvancedDashboard .businessWatchTabs b {
          margin-left: 5px;
        }

        .ncsAdvancedDashboard .businessWatchList {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;
          max-height: 255px;
          overflow-y: auto;
          margin-top: 14px;
          padding-right: 3px;
        }

        .ncsAdvancedDashboard .detailGrid > .panel {
          min-height: 390px;
          max-height: 440px;
          overflow: hidden;
          border-radius: 22px;
        }

        .ncsAdvancedDashboard .detailGrid .compactList {
          max-height: 330px;
          overflow-y: auto;
          padding-right: 4px;
        }

        .ncsAdvancedDashboard .compactRow {
          min-height: 68px;
          padding: 10px 12px;
        }

        .ncsAdvancedDashboard .commerceGrid {
          order: 6;
          grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
          gap: 12px;
        }

        .ncsAdvancedDashboard .commerceGrid > .panel {
          min-width: 0;
          min-height: 188px;
          border-radius: 22px;
        }

        .ncsAdvancedDashboard .recentOrdersPanel.emptyCompact .emptyState {
          width: 100%;
          min-height: 105px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
        }

        .ncsAdvancedDashboard .visitorSummaryPanel {
          grid-template-columns: minmax(220px, 1fr) minmax(360px, 1.2fr) auto;
        }

        .ncsAdvancedDashboard .profitIntelligencePanel {
          order: 7;
          min-height: auto;
          border-radius: 22px;
        }

        .ncsAdvancedDashboard .profitDashboardGrid {
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 10px;
        }

        .ncsAdvancedDashboard .profitMetricCard {
          min-height: 116px;
          padding: 14px;
        }

        .ncsAdvancedDashboard .primaryKpis,
        .ncsAdvancedDashboard .todayOwnerProfitPanel,
        .ncsAdvancedDashboard .secondaryKpis,
        .ncsAdvancedDashboard .googleBusinessPanel,
        .ncsAdvancedDashboard .executiveSectionLabel,
        .ncsAdvancedDashboard .catalogueKpis {
          display: none;
        }

        .ncsAdvancedDashboard.showAdvancedDetails .primaryKpis,
        .ncsAdvancedDashboard.showAdvancedDetails .todayOwnerProfitPanel,
        .ncsAdvancedDashboard.showAdvancedDetails .secondaryKpis,
        .ncsAdvancedDashboard.showAdvancedDetails .googleBusinessPanel,
        .ncsAdvancedDashboard.showAdvancedDetails .executiveSectionLabel,
        .ncsAdvancedDashboard.showAdvancedDetails .catalogueKpis {
          display: grid;
        }

        .ncsAdvancedDashboard.showAdvancedDetails .executiveSectionLabel {
          display: flex;
        }

        .ncsAdvancedDashboard.showAdvancedDetails .executivePulseLead,
        .ncsAdvancedDashboard.showAdvancedDetails .executivePulseMetric.attention {
          display: flex;
        }

        .ncsAdvancedDashboard.showAdvancedDetails .executivePulseStrip {
          grid-template-columns: repeat(4, minmax(0, 1fr));
        }

        .ncsAdvancedDashboard.showAdvancedDetails .executivePulseLead {
          grid-column: span 2;
        }

        .ncsAdvancedDashboard .primaryKpis { order: 8; }
        .ncsAdvancedDashboard .todayOwnerProfitPanel { order: 9; }
        .ncsAdvancedDashboard .secondaryKpis { order: 10; }
        .ncsAdvancedDashboard .googleBusinessPanel { order: 11; }
        .ncsAdvancedDashboard .executiveSectionLabel { order: 12; }
        .ncsAdvancedDashboard .catalogueKpis { order: 13; }

        @media (max-width: 1280px) {
          .ncsAdvancedDashboard .executivePulseStrip {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }

          .ncsAdvancedDashboard .quickActionGrid {
            grid-template-columns: repeat(4, minmax(0, 1fr));
          }

          .ncsAdvancedDashboard .profitDashboardGrid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 900px) {
          .ncsAdvancedDashboard {
            padding: 12px;
          }

          .ncsAdvancedDashboard .hero {
            padding: 18px;
          }

          .ncsAdvancedDashboard .heroActions {
            position: relative;
            inset: auto;
            margin-top: 14px;
          }

          .ncsAdvancedDashboard .executivePulseStrip,
          .ncsAdvancedDashboard .detailGrid,
          .ncsAdvancedDashboard .analyticsGrid,
          .ncsAdvancedDashboard .commerceGrid {
            grid-template-columns: 1fr;
          }

          .ncsAdvancedDashboard .businessWatchHeader {
            align-items: stretch;
            flex-direction: column;
          }

          .ncsAdvancedDashboard .businessWatchTabs {
            overflow-x: auto;
          }

          .ncsAdvancedDashboard .businessWatchTabs button {
            flex: 1 0 auto;
          }

          .ncsAdvancedDashboard .businessWatchList {
            grid-template-columns: 1fr;
          }

          .ncsAdvancedDashboard .visitorSummaryPanel {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 620px) {
          .ncsAdvancedDashboard .executivePulseStrip,
          .ncsAdvancedDashboard .quickActionGrid,
          .ncsAdvancedDashboard .profitDashboardGrid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .ncsAdvancedDashboard .heroActions {
            display: grid;
            grid-template-columns: 1fr 1fr;
          }

          .ncsAdvancedDashboard .heroActions button,
          .ncsAdvancedDashboard .heroActions a {
            width: 100%;
          }
        }

        /* NCS COLORFUL BUSINESS INTELLIGENCE — replaces the dark space theme */
                .dashboardPage.ncsAdvancedDashboard {
                  isolation:isolate !important; color:#172554 !important; min-height:100vh !important;
                  background:
                    radial-gradient(ellipse at 8% 0%,rgba(255,107,157,.17),transparent 28%),
                    radial-gradient(ellipse at 92% 12%,rgba(48,167,255,.18),transparent 30%),
                    radial-gradient(ellipse at 55% 100%,rgba(255,193,79,.16),transparent 35%),
                    linear-gradient(135deg,#f6f7ff 0%,#eef7ff 48%,#fff7ed 100%) !important;
                }
                .dashboardPage.ncsAdvancedDashboard:before { display:none !important; }
                .dashboardPage.ncsAdvancedDashboard .hero {
                  min-height:210px !important; border:0 !important; border-radius:28px !important;
                  background:linear-gradient(112deg,#173cba 0%,#6353e8 42%,#a33bd0 72%,#ed648f 100%) !important;
                  box-shadow:0 24px 55px rgba(83,76,202,.25),inset 0 1px rgba(255,255,255,.3) !important;
                }
                .dashboardPage.ncsAdvancedDashboard .hero h1 { color:#fff !important;text-shadow:0 2px 12px rgba(24,20,80,.2) !important; }
                .dashboardPage.ncsAdvancedDashboard .hero p,
                .dashboardPage.ncsAdvancedDashboard .hero small { color:#f1edff !important; }
                .dashboardPage.ncsAdvancedDashboard .hero>div>span { color:#ffe58c !important; }
                .dashboardPage.ncsAdvancedDashboard .heroActions button,
                .dashboardPage.ncsAdvancedDashboard .heroActions a {
                  color:#fff !important;background:rgba(255,255,255,.17) !important;
                  border:1px solid rgba(255,255,255,.38) !important;backdrop-filter:blur(10px);
                }
                .dashboardPage.ncsAdvancedDashboard .heroActions .newBillButton {
                  color:#34245f !important;background:linear-gradient(135deg,#ffe58c,#ffc857) !important;
                  box-shadow:0 8px 22px rgba(45,27,90,.2) !important;
                }
                .dashboardPage.ncsAdvancedDashboard .ncsMatrixField {
                  min-height:330px !important;border:0 !important;border-radius:26px !important;
                  background:
                    radial-gradient(circle at 15% 18%,rgba(255,255,255,.24),transparent 24%),
                    linear-gradient(125deg,#087fba 0%,#4262d5 38%,#8250c8 72%,#c34d9d 100%) !important;
                  box-shadow:0 22px 48px rgba(69,83,181,.2) !important;
                }
                .dashboardPage.ncsAdvancedDashboard .ncsMatrixBackdrop { opacity:.08 !important; }
                .dashboardPage.ncsAdvancedDashboard .ncsMatrixRing { border-color:rgba(255,255,255,.22) !important; }
                .dashboardPage.ncsAdvancedDashboard .ncsMatrixHeader strong {color:#fff !important;}
                .dashboardPage.ncsAdvancedDashboard .ncsMatrixHeader span {color:#ffe58c !important;}
                .dashboardPage.ncsAdvancedDashboard .ncsMatrixHeader small {color:#f0edff !important;}
                .dashboardPage.ncsAdvancedDashboard .ncsMatrixCore {
                  border:2px solid rgba(255,255,255,.65) !important;
                  background:linear-gradient(145deg,#ffbd59,#ff7c86 48%,#8b54d6) !important;
                  box-shadow:0 0 0 9px rgba(255,255,255,.13),0 20px 45px rgba(31,25,100,.3) !important;
                }
                .dashboardPage.ncsAdvancedDashboard .ncsMatrixNode {
                  border:1px solid rgba(255,255,255,.42) !important;
                  background:rgba(255,255,255,.18) !important;backdrop-filter:blur(16px);
                  box-shadow:0 12px 28px rgba(35,30,105,.2) !important;
                }
                .dashboardPage.ncsAdvancedDashboard .ncsMatrixNode strong {color:#fff !important;}
                .dashboardPage.ncsAdvancedDashboard .ncsMatrixNode b {color:#f4efff !important;}
                .dashboardPage.ncsAdvancedDashboard .ncsMatrixNode small {color:#ffe58c !important;}
                .dashboardPage.ncsAdvancedDashboard .executivePulseStrip {
                  border:1px solid #e4e8ff !important;border-radius:22px !important;
                  background:linear-gradient(110deg,#fff 0%,#f2f5ff 55%,#fff5fa 100%) !important;
                  box-shadow:0 14px 36px rgba(69,78,155,.10) !important;
                }
                .dashboardPage.ncsAdvancedDashboard .executivePulseLead,
                .dashboardPage.ncsAdvancedDashboard .executivePulseMetric {
                  border-color:#e8eafd !important;
                }
                .dashboardPage.ncsAdvancedDashboard .executivePulseLead>span,
                .dashboardPage.ncsAdvancedDashboard .executivePulseMetric>span {color:#7654c8 !important;}
                .dashboardPage.ncsAdvancedDashboard .executivePulseLead>strong,
                .dashboardPage.ncsAdvancedDashboard .executivePulseMetric>strong {color:#172554 !important;}
                .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.profit>strong {color:#07966d !important;}
                .dashboardPage.ncsAdvancedDashboard .executivePulseMetric small {color:#71809d !important;}
                .dashboardPage.ncsAdvancedDashboard .primaryKpis>*,
                .dashboardPage.ncsAdvancedDashboard .panel,
                .dashboardPage.ncsAdvancedDashboard .todayOwnerProfitPanel,
                .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel,
                .dashboardPage.ncsAdvancedDashboard .googleBusinessPanel,
                .dashboardPage.ncsAdvancedDashboard .quickActionsPanel,
                .dashboardPage.ncsAdvancedDashboard .visitorSummaryPanel {
                  color:#172554 !important;border:1px solid #e5e9fa !important;border-radius:20px !important;
                  background:linear-gradient(155deg,#fff 0%,#f9faff 100%) !important;
                  box-shadow:0 12px 32px rgba(67,78,150,.09) !important;
                }
                .dashboardPage.ncsAdvancedDashboard .primaryKpis>* {position:relative;overflow:hidden;transition:transform .2s ease,box-shadow .2s ease !important;}
                .dashboardPage.ncsAdvancedDashboard .primaryKpis>*:after {
                  content:"";position:absolute;left:0;top:0;bottom:0;width:5px;
                  background:linear-gradient(180deg,#3e69e8,#a64ed0) !important;
                }
                .dashboardPage.ncsAdvancedDashboard .primaryKpis>*:nth-child(4n+2):after {background:linear-gradient(180deg,#00a98c,#61d6b1) !important;}
                .dashboardPage.ncsAdvancedDashboard .primaryKpis>*:nth-child(4n+3):after {background:linear-gradient(180deg,#f09b36,#ffd36b) !important;}
                .dashboardPage.ncsAdvancedDashboard .primaryKpis>*:nth-child(4n):after {background:linear-gradient(180deg,#e75c91,#ff9fbc) !important;}
                .dashboardPage.ncsAdvancedDashboard .primaryKpis>*:hover {transform:translateY(-4px) !important;box-shadow:0 20px 38px rgba(67,78,150,.15) !important;}
                .dashboardPage.ncsAdvancedDashboard .primaryKpis strong,
                .dashboardPage.ncsAdvancedDashboard .primaryKpis b {color:#18264d !important;}
                .dashboardPage.ncsAdvancedDashboard .primaryKpis span,
                .dashboardPage.ncsAdvancedDashboard .primaryKpis small {color:#71809d !important;}
                .dashboardPage.ncsAdvancedDashboard .sectionHeader h2,
                .dashboardPage.ncsAdvancedDashboard .todayProfitHeader h2 {color:#172554 !important;}
                .dashboardPage.ncsAdvancedDashboard .sectionHeader span,
                .dashboardPage.ncsAdvancedDashboard .todayProfitHeader span {color:#7654c8 !important;}
                .dashboardPage.ncsAdvancedDashboard .sectionHeader p,
                .dashboardPage.ncsAdvancedDashboard .todayProfitHeader p {color:#71809d !important;}
                .dashboardPage.ncsAdvancedDashboard .compactRow,
                .dashboardPage.ncsAdvancedDashboard .profitMetricCard,
                .dashboardPage.ncsAdvancedDashboard .todayProfitMetric,
                .dashboardPage.ncsAdvancedDashboard .miniKpi {
                  background:linear-gradient(135deg,#f4f6ff,#fff) !important;
                  border:1px solid #e5e9fa !important;color:#172554 !important;border-radius:14px !important;
                }
                .dashboardPage.ncsAdvancedDashboard .compactRow strong,
                .dashboardPage.ncsAdvancedDashboard .profitMetricCard strong,
                .dashboardPage.ncsAdvancedDashboard .todayProfitMetric strong,
                .dashboardPage.ncsAdvancedDashboard .miniKpi strong {color:#172554 !important;}
                .dashboardPage.ncsAdvancedDashboard .compactRow span,
                .dashboardPage.ncsAdvancedDashboard .compactRow small,
                .dashboardPage.ncsAdvancedDashboard .profitMetricCard small,
                .dashboardPage.ncsAdvancedDashboard .todayProfitMetric small {color:#71809d !important;}
                .dashboardPage.ncsAdvancedDashboard .trendChart,
                .dashboardPage.ncsAdvancedDashboard .salesCandleStage {background:linear-gradient(145deg,#eef2ff,#fdf2f8) !important;border:1px solid #e5e9fa !important;border-radius:16px !important;}
                .dashboardPage.ncsAdvancedDashboard .trendValue,
                .dashboardPage.ncsAdvancedDashboard .trendColumn span {color:#4b5b82 !important;}
                .dashboardPage.ncsAdvancedDashboard .todayProfitMetric span,
                .dashboardPage.ncsAdvancedDashboard .profitMetricCard span {color:#7654c8 !important;}
                .dashboardPage.ncsAdvancedDashboard a {color:#4b59d8 !important;}
                .dashboardPage.ncsAdvancedDashboard .panel a,
                .dashboardPage.ncsAdvancedDashboard .sectionHeader a {color:#6948c7 !important;}
                .dashboardPage.ncsAdvancedDashboard select {
                  background:#fff !important;color:#172554 !important;border:1px solid #dce2f5 !important;
                  border-radius:10px !important;padding:9px 12px !important;
                }
                .dashboardPage.ncsAdvancedDashboard button {cursor:pointer;}
                .dashboardPage.ncsAdvancedDashboard .error,
                .dashboardPage.ncsAdvancedDashboard [role="alert"] {color:#c2415d !important;}
                @media(max-width:1000px) {
                  .dashboardPage.ncsAdvancedDashboard .executivePulseStrip {grid-template-columns:repeat(2,minmax(0,1fr)) !important;}
                  .dashboardPage.ncsAdvancedDashboard .primaryKpis {grid-template-columns:repeat(2,minmax(0,1fr)) !important;}
                }
                @media(max-width:680px) {
                  .dashboardPage.ncsAdvancedDashboard .hero {min-height:0 !important;}
                  .dashboardPage.ncsAdvancedDashboard .ncsMatrixField {min-height:0 !important;}
                }
      `}</style>
    </main>
  );
}

type BusinessKpiProps = {
  icon: string;
  label: string;
  value: string;
  note: string;
  tone: "blue" | "gold" | "green" | "red";
};

function GoogleBusinessMetric({
  label,
  value,
  icon,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  icon: string;
  tone?: "success" | "warning" | "danger" | "gold" | "neutral";
}) {
  const toneStyles = {
    success: {
      background: "#F0FDF4",
      border: "#BBF7D0",
      color: "#166534",
    },
    warning: {
      background: "#FFFBEB",
      border: "#FDE68A",
      color: "#92400E",
    },
    danger: {
      background: "#FFF7F7",
      border: "#FCA5A5",
      color: "#B91C1C",
    },
    gold: {
      background: "#FFFDF5",
      border: "rgba(212,175,55,0.55)",
      color: "#8A6A00",
    },
    neutral: {
      background: "#F8FAFC",
      border: "#E5E7EB",
      color: "#5A39D6",
    },
  } as const;

  const selectedTone = toneStyles[tone];

  return (
    <div
      style={{
        minHeight: "104px",
        padding: "15px",
        border: `1px solid ${selectedTone.border}`,
        borderRadius: "14px",
        background: selectedTone.background,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          marginBottom: "11px",
          color: "#667085",
          fontSize: "11px",
          fontWeight: 850,
        }}
      >
        <span style={{ fontSize: "17px" }}>{icon}</span>
        <span>{label}</span>
      </div>

      <strong
        style={{
          display: "block",
          color: selectedTone.color,
          fontSize: "18px",
          lineHeight: 1.3,
        }}
      >
        {value}
      </strong>
    </div>
  );
}

function BusinessKpi({
  icon,
  label,
  value,
  note,
  tone,
}: BusinessKpiProps) {
  return (
    <article className={`businessKpi ${tone}`}>
      <div className="businessKpiIcon" aria-hidden="true">{icon}</div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{note}</small>
      </div>

      <style jsx>{`
        .businessKpi {
          position: relative;
          min-width: 0;
          min-height: 124px;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
          gap: 7px;
          overflow: hidden;
          padding: 17px;
          border: 1px solid rgba(212, 175, 55, 0.3);
          border-radius: 18px;
          color: #ffffff;
          box-shadow: 0 12px 28px rgba(3, 21, 63, 0.14);
          animation: none;
        }

        .businessKpi {
          min-height: 132px;
          border-radius: 18px;
          background: linear-gradient(145deg,#12366f 0%,#1a5684 100%);
          border: 1px solid rgba(212,175,55,.34);
          box-shadow: 0 10px 25px rgba(10,35,82,.12);
          transition: transform .2s ease, box-shadow .2s ease;
        }
        .businessKpi:hover { transform: translateY(-3px); box-shadow: 0 16px 32px rgba(10,35,82,.17); }
        .businessKpiIcon { background: rgba(255,255,255,.12); border-color: rgba(212,175,55,.5); }
        .businessKpi small { font-size: 10px; line-height: 1.45; color: rgba(255,255,255,.78); }
        .businessKpi strong { font-size: clamp(20px,1.8vw,25px); letter-spacing: -.4px; }
        .businessKpi.blue {
          background:
            radial-gradient(circle at 88% 5%, rgba(255,255,255,.22), transparent 28%),
            linear-gradient(135deg, #6D4DFF 0%, #8B5CF6 52%, #16B8D4 100%);
        }

        .businessKpi.gold {
          background:
            radial-gradient(circle at 88% 5%, rgba(255,255,255,.22), transparent 28%),
            linear-gradient(135deg, #F29B30 0%, #F6B85D 48%, #E950A5 100%);
        }

        .businessKpi.green {
          background:
            radial-gradient(circle at 88% 5%, rgba(255,255,255,.22), transparent 28%),
            linear-gradient(135deg, #00A67A 0%, #24BE91 52%, #16B8D4 100%);
        }

        .businessKpi.red {
          background:
            radial-gradient(circle at 88% 5%, rgba(255,255,255,.22), transparent 28%),
            linear-gradient(135deg, #E950A5 0%, #FF6B6B 52%, #F29B30 100%);
        }

        .businessKpiMotion,
        .businessKpiPulse { display: none !important; }

        .businessKpi > div:not(.businessKpiMotion):not(.businessKpiPulse) {
          position: relative;
          z-index: 2;
        }

        .businessKpi::after { content: none !important; display: none !important; }

        .businessKpi::before,
        .businessKpi::after {
          content: none !important;
          display: none !important;
          animation: none !important;
        }

        .businessKpiIcon {
          display: none !important;
          width: 46px;
          height: 46px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(212, 175, 55, 0.55);
          border-radius: 14px;
          background: rgba(255, 255, 255, 0.09);
          color: ${GOLD};
          font-size: 19px;
          font-weight: 950;
        }

        .businessKpi > div:last-of-type {
          position: relative;
          z-index: 2;
          width: 100%;
          min-width: 0;
        }

        span,
        strong,
        small {
          display: block;
        }

        span {
          width: auto;
          padding: 0;
          border: 0;
          border-radius: 0;
          background: transparent;
          color: #ffffff;
          font-size: 10px;
          font-weight: 950;
          letter-spacing: 0.8px;
          text-transform: uppercase;
          text-shadow: 0 1px 4px rgba(0,0,0,.14);
        }

        strong {
          margin-top: 6px;
          overflow: hidden;
          color: #ffffff;
          font-size: clamp(22px, 2vw, 28px);
          font-weight: 950;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        small {
          margin-top: 5px;
          color: rgba(255, 255, 255, 0.64);
          font-size: 10px;
        }

        @keyframes cardEnter {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
        }
      `}</style>
    </article>
  );
}

type MiniKpiProps = {
  label: string;
  value: string;
  note: string;
  motion?: "cash" | "digital" | "expense" | "purchase" | "profit" | "loss";
};

function MiniKpi({
  label,
  value,
  note,
  motion,
}: MiniKpiProps) {
  return (
    <article className={`miniKpi ${motion || ""}`}>
      <div className="miniMotion" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>

      <div className="miniSymbol" aria-hidden="true">
        {motion === "cash"
          ? "₹"
          : motion === "digital"
            ? "◈"
            : motion === "expense"
              ? "↓"
              : motion === "purchase"
                ? "▣"
                : motion === "profit"
                  ? "↗"
                  : motion === "loss"
                    ? "↘"
                    : ""}
      </div>

      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>

      <style jsx>{`
        .miniKpi {
          position: relative;
          min-width: 0;
          overflow: hidden;
          min-height: 91px;
          padding: 13px;
          border: 1px solid rgba(212, 175, 55, 0.23);
          border-radius: 14px;
          background: linear-gradient(
            135deg,
            #FFFFFF,
            #F6F3FF
          );
          color: #ffffff;
        }

        .miniKpi > span,
        .miniKpi > strong,
        .miniKpi > small {
          position: relative;
          z-index: 2;
        }

        .miniMotion {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }

        .miniMotion i {
          position: absolute;
          right: 18px;
          bottom: 13px;
          width: 30px;
          height: 8px;
          border: 1px solid rgba(255, 255, 255, 0.28);
          border-radius: 50%;
          background: linear-gradient(180deg, #ffe58c, ${GOLD});
          opacity: 0;
        }

        .miniKpi.cash .miniMotion i {
          opacity: 0.5;
          animation: miniCoinStack 2.5s ease-in-out infinite;
        }

        .miniKpi.cash .miniMotion i:nth-child(2) {
          bottom: 20px;
          animation-delay: 0.18s;
        }

        .miniKpi.cash .miniMotion i:nth-child(3) {
          bottom: 27px;
          animation-delay: 0.36s;
        }

        .miniKpi.digital .miniMotion i {
          right: 24px;
          bottom: 20px;
          width: 18px;
          height: 18px;
          border: 2px solid rgba(212, 175, 55, 0.4);
          border-radius: 50%;
          background: transparent;
          opacity: 1;
          animation: miniDigitalWave 2.4s ease-out infinite;
        }

        .miniKpi.digital .miniMotion i:nth-child(2) {
          animation-delay: 0.8s;
        }

        .miniKpi.digital .miniMotion i:nth-child(3) {
          animation-delay: 1.6s;
        }

        .miniKpi.loss {
          animation: lossGlow 2.6s ease-in-out infinite;
        }

        .miniKpi.profit {
          animation: profitGlow 2.6s ease-in-out infinite;
        }

        .miniSymbol {
          position: absolute;
          z-index: 1;
          right: 12px;
          top: 12px;
          color: rgba(101, 84, 146, 0.16);
          font-size: 28px;
          font-weight: 950;
          animation: miniSymbolFloat 3.6s ease-in-out infinite;
        }

        span,
        strong,
        small {
          display: block;
        }

        span {
          color: #665A89;
          font-size: 7px;
          font-weight: 950;
          text-transform: uppercase;
          letter-spacing: 0.35px;
        }

        strong {
          margin-top: 6px;
          overflow: hidden;
          color: #273042;
          font-size: 15px;
          font-weight: 950;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        small {
          margin-top: 5px;
          color: #7A8190;
          font-size: 6.5px;
        }
      `}</style>
    </article>
  );
}

type QuickActionProps = {
  href: string;
  icon: string;
  title: string;
  text: string;
};

function QuickAction({
  href,
  icon,
  title,
  text,
}: QuickActionProps) {
  return (
    <Link href={href} className="quickAction">
      <div className="quickActionIcon">
        <span className="quickActionIconGlow" aria-hidden="true" />
        <span className="quickActionIconRing" aria-hidden="true" />
        <b>{icon}</b>
      </div>
      <strong>{title}</strong>
      <span>{text}</span>

      <style jsx>{`
        :global(.quickAction) {
          position: relative;
          min-height: 112px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          padding: 13px;
          border: 1px solid rgba(212, 175, 55, 0.22);
          border-radius: 13px;
          background: linear-gradient(
            135deg,
            ${ROYAL_BLUE},
            ${DEEP_BLUE}
          );
          text-decoration: none;
          transition:
            transform 0.2s ease,
            box-shadow 0.2s ease;
        }

        :global(.quickAction)::after {
          content: "";
          position: absolute;
          top: -30%;
          left: -60%;
          width: 34%;
          height: 170%;
          background:
            linear-gradient(
              90deg,
              transparent,
              rgba(255, 255, 255, 0.2),
              transparent
            );
          transform: rotate(18deg);
          transition: left 0.55s ease;
        }

        :global(.quickAction:hover)::after {
          left: 130%;
        }

        :global(.quickAction:hover) .quickActionIcon {
          transform: translateY(-4px) rotate(-3deg) scale(1.05);
          border-color: rgba(212, 175, 55, 0.82);
          box-shadow:
            0 10px 22px rgba(212, 175, 55, 0.24),
            inset 0 1px 0 rgba(255, 255, 255, 0.18);
        }

        :global(.quickAction:hover) .quickActionIcon b {
          animation: quickIconPop 0.55s ease both;
        }

        :global(.quickAction:hover) {
          transform: translateY(-3px);
          box-shadow: 0 13px 25px rgba(3, 21, 63, 0.18);
        }

        .quickActionIcon {
          position: relative;
          width: 40px;
          height: 40px;
          display: grid;
          place-items: center;
          overflow: hidden;
          border: 1px solid rgba(212, 175, 55, 0.48);
          border-radius: 12px;
          background:
            radial-gradient(
              circle at 30% 25%,
              rgba(255, 255, 255, 0.18),
              transparent 48%
            ),
            rgba(255, 255, 255, 0.08);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.12),
            0 7px 16px rgba(2, 11, 36, 0.18);
          transition:
            transform 0.22s ease,
            box-shadow 0.22s ease,
            border-color 0.22s ease;
        }

        .quickActionIcon b {
          position: relative;
          z-index: 3;
          font-size: 16px;
          line-height: 1;
          animation: quickIconFloat 2.8s ease-in-out infinite;
        }

        .quickActionIconGlow {
          position: absolute;
          z-index: 1;
          width: 26px;
          height: 26px;
          border-radius: 50%;
          background:
            radial-gradient(
              circle,
              rgba(212, 175, 55, 0.42),
              rgba(212, 175, 55, 0.08) 58%,
              transparent 72%
            );
          animation: quickIconGlow 2.2s ease-in-out infinite;
        }

        .quickActionIconRing {
          position: absolute;
          z-index: 2;
          inset: 5px;
          border: 1px solid rgba(212, 175, 55, 0.42);
          border-radius: 50%;
          animation: quickIconRing 2.6s ease-out infinite;
        }

        :global(.quickAction:nth-child(2)) .quickActionIcon b {
          animation-delay: -0.35s;
        }

        :global(.quickAction:nth-child(3)) .quickActionIcon b {
          animation-delay: -0.7s;
        }

        :global(.quickAction:nth-child(4)) .quickActionIcon b {
          animation-delay: -1.05s;
        }

        :global(.quickAction:nth-child(5)) .quickActionIcon b {
          animation-delay: -1.4s;
        }

        :global(.quickAction:nth-child(6)) .quickActionIcon b {
          animation-delay: -1.75s;
        }

        strong {
          margin-top: 10px;
          color: #ffffff;
          font-size: 9px;
          font-weight: 900;
        }

        span {
          margin-top: 4px;
          color: rgba(255, 255, 255, 0.62);
          font-size: 7px;
          line-height: 1.4;
        }
      `}</style>
    </Link>
  );
}

type AlertRowProps = {
  icon: string;
  title: string;
  value: number;
  href: string;
  tone: "amber" | "red" | "blue" | "green";
};

function AlertRow({
  icon,
  title,
  value,
  href,
  tone,
}: AlertRowProps) {
  return (
    <Link
      href={href}
      className={`alertRow ${tone} ${value > 0 ? "activeAlert" : ""}`}
    >
      <div>{icon}</div>
      <span>{title}</span>
      <strong>{value}</strong>

      <style jsx>{`
        :global(.alertRow) {
          min-height: 58px;
          display: grid;
          grid-template-columns: 38px minmax(0, 1fr) auto;
          align-items: center;
          gap: 9px;
          padding: 9px;
          border: 1px solid #e4e7ec;
          border-left-width: 4px;
          border-radius: 11px;
          background: #ffffff;
          text-decoration: none;
        }

        :global(.alertRow.amber) {
          border-left-color: #f79009;
        }

        :global(.alertRow.red) {
          border-left-color: #f04438;
        }

        :global(.alertRow.blue) {
          border-left-color: #2e90fa;
        }

        :global(.alertRow.green) {
          border-left-color: #12b76a;
        }

        :global(.alertRow.activeAlert) {
          animation: alertSoftPulse 2.8s ease-in-out infinite;
        }

        div {
          width: 36px;
          height: 36px;
          display: grid;
          place-items: center;
          border-radius: 10px;
          background: #eef4ff;
          font-size: 15px;
        }

        span {
          color: ${ROYAL_BLUE};
          font-size: 9px;
          font-weight: 850;
        }

        strong {
          min-width: 29px;
          height: 29px;
          display: grid;
          place-items: center;
          border-radius: 9px;
          background: ${ROYAL_BLUE};
          color: ${GOLD};
          font-size: 10px;
        }

        /* Active dashboard KPI cards: readable high-contrast owner view */
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric {
          background:linear-gradient(145deg,#12366f 0%,#1b5885 100%) !important;
          border:1px solid rgba(212,175,55,.30) !important;
          border-left:1px solid rgba(212,175,55,.30) !important;
          border-radius:18px !important;
          box-shadow:0 10px 24px rgba(10,35,82,.10) !important;
          padding:18px !important;
        }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric::before,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric::after,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric *::before,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric *::after {
          content:none !important;display:none !important;animation:none !important;
        }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric span {
          color:#f8dc83 !important;background:transparent !important;border:0 !important;padding:0 !important;
        }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric strong {
          color:#fff !important;background:transparent !important;border:0 !important;padding:0 !important;font-weight:950 !important;
        }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.profit strong {color:#8ff0c5 !important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric small {
          color:rgba(255,255,255,.86) !important;background:transparent !important;border:0 !important;padding:0 !important;
        }
      `}</style>
    </Link>
  );
}

type VisitorMetricProps = {
  label: string;
  value: number;
};

function VisitorMetric({
  label,
  value,
}: VisitorMetricProps) {
  return (
    <div className="visitorMetric">
      <span>{label}</span>
      <strong>{value}</strong>

      <style jsx>{`
        .visitorMetric {
          min-width: 0;
          padding: 10px;
          border-radius: 11px;
          background: linear-gradient(
            135deg,
            ${ROYAL_BLUE},
            ${DEEP_BLUE}
          );
          color: #ffffff;
          text-align: center;
        }

        span,
        strong {
          display: block;
        }

        span {
          color: ${GOLD};
          font-size: 6.5px;
          font-weight: 900;
        }

        strong {
          margin-top: 5px;
          font-size: 17px;
          font-weight: 950;
        }

        /* NCS SPACE-STATION COMMAND DECK — VISUAL ONLY */
        .dashboardPage.ncsAdvancedDashboard{min-height:100vh!important;padding:24px!important;gap:18px!important;color:#eaf3ff!important;background:radial-gradient(ellipse at 12% 0%,rgba(24,105,210,.30),transparent 34%),radial-gradient(ellipse at 90% 8%,rgba(212,175,55,.13),transparent 28%),linear-gradient(145deg,#030b19 0%,#071a33 48%,#061326 100%)!important}
        .dashboardPage.ncsAdvancedDashboard .hero{min-height:245px!important;overflow:hidden!important;border:1px solid rgba(212,175,55,.48)!important;border-radius:25px!important;background:radial-gradient(circle at 82% 25%,rgba(30,130,235,.38),transparent 30%),linear-gradient(115deg,#06152d 0%,#0a2d58 58%,#102d50 100%)!important;box-shadow:0 24px 70px rgba(0,0,0,.42),inset 0 1px rgba(255,255,255,.10)!important}
        .dashboardPage.ncsAdvancedDashboard .hero::after{color:rgba(212,175,55,.07)!important}
        .dashboardPage.ncsAdvancedDashboard .hero h1{color:#fff!important;font-size:clamp(30px,4vw,46px)!important;letter-spacing:-1.4px!important}
        .dashboardPage.ncsAdvancedDashboard .hero p{color:#b7cbe5!important}.dashboardPage.ncsAdvancedDashboard .hero small{color:#8da9ca!important}.dashboardPage.ncsAdvancedDashboard .hero>div>span{color:#f1ce70!important}
        .dashboardPage.ncsAdvancedDashboard .refreshButton{background:rgba(20,54,91,.72)!important;border:1px solid rgba(126,177,232,.36)!important;color:#eaf3ff!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseStrip{background:linear-gradient(145deg,rgba(15,39,69,.97),rgba(7,23,44,.98))!important;border:1px solid rgba(115,166,225,.28)!important;border-radius:22px!important;box-shadow:0 18px 46px rgba(0,0,0,.30)!important;color:#eaf3ff!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseLead{background:linear-gradient(135deg,#0c3970,#1267a8 60%,#0b8b9b)!important;border:1px solid rgba(212,175,55,.38)!important;color:#fff!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseLead span,.dashboardPage.ncsAdvancedDashboard .executivePulseLead strong,.dashboardPage.ncsAdvancedDashboard .executivePulseLead small{color:#fff!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric{background:linear-gradient(145deg,#112d4d,#0a1d35)!important;border:1px solid rgba(115,166,225,.25)!important;box-shadow:0 9px 24px rgba(0,0,0,.22)!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric span,.dashboardPage.ncsAdvancedDashboard .executivePulseMetric strong{color:#f0cc69!important}.dashboardPage.ncsAdvancedDashboard .executivePulseMetric small{color:#a9bfd9!important}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis{gap:15px!important}
        .dashboardPage.ncsAdvancedDashboard .businessKpi{min-height:132px!important;border-radius:20px!important;border:1px solid rgba(212,175,55,.30)!important;box-shadow:0 15px 36px rgba(0,0,0,.30)!important}
        .dashboardPage.ncsAdvancedDashboard .businessKpi.blue{background:linear-gradient(135deg,#0c3970,#1267a8 58%,#087f91)!important}.dashboardPage.ncsAdvancedDashboard .businessKpi.gold{background:linear-gradient(135deg,#805719,#b8872e 60%,#594016)!important}.dashboardPage.ncsAdvancedDashboard .businessKpi.green{background:linear-gradient(135deg,#075448,#087c70 60%,#0b4c60)!important}.dashboardPage.ncsAdvancedDashboard .businessKpi *{color:#fff!important}
        .dashboardPage.ncsAdvancedDashboard .panel,.dashboardPage.ncsAdvancedDashboard .sectionHeader,.dashboardPage.ncsAdvancedDashboard .ncsMatrixField{background:linear-gradient(145deg,rgba(15,39,69,.97),rgba(7,22,42,.98))!important;border:1px solid rgba(115,166,225,.25)!important;border-radius:20px!important;box-shadow:0 16px 38px rgba(0,0,0,.27)!important;color:#eaf3ff!important}
        .dashboardPage.ncsAdvancedDashboard h2,.dashboardPage.ncsAdvancedDashboard h3,.dashboardPage.ncsAdvancedDashboard h4,.dashboardPage.ncsAdvancedDashboard .sectionTitle{color:#f2d47d!important}
        .dashboardPage.ncsAdvancedDashboard p,.dashboardPage.ncsAdvancedDashboard small,.dashboardPage.ncsAdvancedDashboard label{color:#a9bfd9!important}
        .dashboardPage.ncsAdvancedDashboard a{color:#8fd8f2!important}.dashboardPage.ncsAdvancedDashboard .panel a,.dashboardPage.ncsAdvancedDashboard .sectionHeader a{color:#f0ce70!important}
        .dashboardPage.ncsAdvancedDashboard table{color:#dceaff!important}.dashboardPage.ncsAdvancedDashboard th{background:#14385f!important;color:#f2d47d!important}.dashboardPage.ncsAdvancedDashboard td{border-color:rgba(125,169,218,.18)!important;color:#c8d8ec!important}
        .dashboardPage.ncsAdvancedDashboard input,.dashboardPage.ncsAdvancedDashboard select{background:#081d36!important;color:#edf5ff!important;border:1px solid rgba(125,169,218,.34)!important}
        .dashboardPage.ncsAdvancedDashboard .emptyState{color:#b5c9e2!important}
        @media(max-width:680px){.dashboardPage.ncsAdvancedDashboard{padding:10px!important;gap:12px!important}.dashboardPage.ncsAdvancedDashboard .hero{padding:22px 17px!important;min-height:0!important}}


        /* NCS OWNER WORKSPACE — new retail-first information architecture */
        .dashboardPage.ncsAdvancedDashboard{max-width:none!important;width:100%!important;margin:0!important;padding:24px clamp(14px,2.2vw,34px)!important;gap:22px!important;background:#f3f5fa!important;color:#18243b!important;font-family:Inter,Arial,sans-serif!important}
        .ncsOwnerHeader{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:14px 18px;background:#fff;border:1px solid #e4e9f2;border-radius:16px;box-shadow:0 5px 18px rgba(20,42,82,.045)}
        .ncsBrandLockup{display:flex;align-items:center;gap:11px;min-width:190px}.ncsBrandMark{width:42px;height:42px;display:grid;place-items:center;border-radius:12px;background:#0a2e73;color:#d4af37;font-weight:950;font-size:14px;letter-spacing:-.5px}.ncsBrandLockup>div:last-child{display:grid;gap:3px}.ncsBrandLockup span{font-size:12px;font-weight:950;letter-spacing:1.1px;color:#0a2e73}.ncsBrandLockup strong{font-size:9px;letter-spacing:1.4px;color:#8792a5}
        .ncsHeaderStatus{display:flex;align-items:center;gap:8px;color:#68758b;font-size:10px;font-weight:800;letter-spacing:.6px}.ncsHeaderStatus i{width:8px;height:8px;border-radius:50%;background:#12a66a;box-shadow:0 0 0 4px #e2f7ec}.ncsHeaderActions{display:flex;align-items:center;gap:8px}.ncsHeaderActions button,.ncsHeaderActions a{min-height:38px;padding:0 13px;border-radius:9px;font-size:11px;font-weight:800;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}.ncsHeaderActions .refreshButton,.ncsHeaderActions .detailsToggleButton{background:#f4f6fb;color:#31415d;border:1px solid #e4e9f2}.ncsHeaderActions .newBillButton{background:#0a2e73;color:#fff;border:1px solid #0a2e73;box-shadow:0 5px 12px rgba(10,46,115,.16)}.ncsHeaderActions .ncsLogoutButton{background:#fff;color:#a04455;border:1px solid #f0dfe3}
        .ncsWelcomePanel{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 260px;align-items:center;min-height:220px;overflow:hidden;padding:30px 36px;border-radius:20px;background:linear-gradient(112deg,#092b68 0%,#0a3d91 56%,#236e9d 100%);box-shadow:0 16px 36px rgba(10,46,115,.16);color:#fff}
        .ncsWelcomePanel:after{content:"";position:absolute;width:440px;height:440px;right:90px;top:-300px;border:1px solid rgba(212,175,55,.30);border-radius:50%;box-shadow:0 0 0 32px rgba(255,255,255,.025),0 0 0 70px rgba(255,255,255,.02);pointer-events:none}
        .ncsWelcomeCopy{position:relative;z-index:1}.ncsEyebrow{display:block;color:#d4af37;font-size:9px;font-weight:950;letter-spacing:1.8px}.ncsWelcomeCopy h1{margin:10px 0 8px;color:#fff;font-size:clamp(28px,3vw,42px);font-weight:900;letter-spacing:-1.4px;line-height:1.05}.ncsWelcomeCopy p{margin:0;color:#d7e4f7;font-size:13px;max-width:620px}.ncsWelcomeFacts{display:flex;flex-wrap:wrap;gap:10px;margin-top:24px}.ncsWelcomeFacts span{min-width:145px;display:grid;gap:5px;padding:10px 13px;border:1px solid rgba(255,255,255,.17);border-radius:10px;background:rgba(255,255,255,.09)}.ncsWelcomeFacts b{font-size:9px;color:#c4d6ed;font-weight:700}.ncsWelcomeFacts strong{font-size:16px;color:#fff;font-weight:900;font-variant-numeric:tabular-nums}
        .ncsWelcomeAccent{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:13px;min-height:155px}.ncsAccentRing{position:absolute;width:155px;height:155px;border:1px solid rgba(212,175,55,.55);border-radius:50%;box-shadow:0 0 0 13px rgba(255,255,255,.035),0 0 0 27px rgba(255,255,255,.025)}.ncsAccentCore{width:92px;height:92px;display:grid;place-items:center;border:1px solid rgba(212,175,55,.8);border-radius:25px;background:linear-gradient(145deg,#174b91,#071f50);box-shadow:0 15px 30px rgba(0,0,0,.22);color:#e5c66b;font-size:25px;font-weight:950;letter-spacing:-1px}.ncsWelcomeAccent>span{font-size:8px;letter-spacing:1.5px;color:#d8e5f5;font-weight:850}
        .ncsModuleSection{display:grid;gap:14px}.ncsSectionHeading{display:flex;align-items:end;justify-content:space-between;gap:14px}.ncsSectionHeading h2{margin:5px 0 3px;color:#172b4d;font-size:22px;font-weight:900;letter-spacing:-.6px}.ncsSectionHeading p{margin:0;color:#7b879a;font-size:11px}.ncsSectionNote{padding:7px 10px;border:1px solid #e1e7f1;border-radius:8px;background:#fff;color:#7a879b;font-size:9px;font-weight:850;letter-spacing:1px}
        .ncsModuleGrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.ncsModuleCard{display:flex;align-items:center;gap:13px;min-width:0;min-height:90px;padding:15px 16px;border:1px solid #e4e9f2;border-radius:14px;background:#fff;text-decoration:none!important;box-shadow:0 4px 14px rgba(20,42,82,.035);transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}.ncsModuleCard:hover{transform:translateY(-3px);border-color:#c7d3e8;box-shadow:0 12px 24px rgba(20,42,82,.09)}.ncsModuleIcon{width:44px;height:44px;flex:0 0 44px;display:grid;place-items:center;border-radius:12px;background:#edf2ff;color:#2453a5;font-size:20px;font-weight:900}.ncsModuleText{display:grid;gap:3px;min-width:0}.ncsModuleText small{font-size:8px;letter-spacing:1px;font-weight:950;color:#8a96a9}.ncsModuleText strong{font-size:14px;font-weight:850;color:#1b2d4c}.ncsModuleText em{font-size:10px;font-style:normal;color:#718099;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ncsModuleCard>b{margin-left:auto;color:#a4afc0;font-size:17px}.moduleStock .ncsModuleIcon{background:#e8f7ef;color:#13865c}.moduleCustomers .ncsModuleIcon{background:#fff0f5;color:#c44b80}.moduleFinance .ncsModuleIcon{background:#fff5e5;color:#b77b1c}.moduleProfit .ncsModuleIcon{background:#e7f7f8;color:#087e8b}.moduleOnline .ncsModuleIcon{background:#f0edff;color:#7352bd}
        .dashboardPage.ncsAdvancedDashboard .executivePulseStrip{margin:0!important;border:1px solid #e3e9f2!important;border-radius:15px!important;background:#fff!important;box-shadow:0 4px 15px rgba(20,42,82,.04)!important}.dashboardPage.ncsAdvancedDashboard .executivePulseLead,.dashboardPage.ncsAdvancedDashboard .executivePulseMetric{border-radius:0!important;box-shadow:none!important;border:0!important;border-right:1px solid #edf0f5!important;background:#fff!important;padding:16px!important}.dashboardPage.ncsAdvancedDashboard .executivePulseLead{background:#0a2e73!important}.dashboardPage.ncsAdvancedDashboard .executivePulseLead span,.dashboardPage.ncsAdvancedDashboard .executivePulseLead strong,.dashboardPage.ncsAdvancedDashboard .executivePulseLead small{color:#fff!important}.dashboardPage.ncsAdvancedDashboard .executivePulseMetric span{color:#7b62bd!important}.dashboardPage.ncsAdvancedDashboard .executivePulseMetric strong{color:#172b4d!important}.dashboardPage.ncsAdvancedDashboard .primaryKpis{gap:12px!important}.dashboardPage.ncsAdvancedDashboard :global(.businessKpi){min-height:118px!important;border-radius:15px!important;box-shadow:0 8px 20px rgba(20,42,82,.09)!important}.dashboardPage.ncsAdvancedDashboard .panel,.dashboardPage.ncsAdvancedDashboard .todayOwnerProfitPanel,.dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel,.dashboardPage.ncsAdvancedDashboard .googleBusinessPanel,.dashboardPage.ncsAdvancedDashboard .quickActionsPanel,.dashboardPage.ncsAdvancedDashboard .visitorSummaryPanel{border:1px solid #e3e9f2!important;border-radius:15px!important;background:#fff!important;box-shadow:0 5px 18px rgba(20,42,82,.045)!important;color:#1b2d4c!important}.dashboardPage.ncsAdvancedDashboard .sectionHeader h2,.dashboardPage.ncsAdvancedDashboard .todayProfitHeader h2{color:#172b4d!important}.dashboardPage.ncsAdvancedDashboard .sectionHeader span,.dashboardPage.ncsAdvancedDashboard .todayProfitHeader span{color:#9a751d!important}.dashboardPage.ncsAdvancedDashboard .compactRow,.dashboardPage.ncsAdvancedDashboard .miniKpi,.dashboardPage.ncsAdvancedDashboard .todayProfitMetric,.dashboardPage.ncsAdvancedDashboard .profitMetricCard{border:1px solid #e9edf4!important;border-radius:10px!important;background:#f8f9fc!important;color:#1b2d4c!important}.dashboardPage.ncsAdvancedDashboard .compactRow strong,.dashboardPage.ncsAdvancedDashboard .miniKpi strong,.dashboardPage.ncsAdvancedDashboard .todayProfitMetric strong{color:#1b2d4c!important}.dashboardPage.ncsAdvancedDashboard .trendChart,.dashboardPage.ncsAdvancedDashboard .salesCandleStage{background:#f7f9fd!important;border:1px solid #e8edf5!important;border-radius:12px!important}
        @media(max-width:1050px){.ncsOwnerHeader{flex-wrap:wrap}.ncsHeaderStatus{order:3;width:100%}.ncsModuleGrid{grid-template-columns:repeat(2,minmax(0,1fr))}.ncsWelcomePanel{grid-template-columns:minmax(0,1fr) 190px}}
        @media(max-width:680px){.dashboardPage.ncsAdvancedDashboard{padding:11px!important;gap:15px!important}.ncsOwnerHeader{padding:12px;gap:10px}.ncsBrandLockup{min-width:0}.ncsHeaderActions{width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.ncsHeaderActions button,.ncsHeaderActions a{width:100%;box-sizing:border-box}.ncsWelcomePanel{grid-template-columns:1fr;padding:22px 18px;min-height:0}.ncsWelcomeAccent{display:none}.ncsWelcomeCopy h1{font-size:29px}.ncsWelcomeFacts{gap:7px}.ncsWelcomeFacts span{flex:1;min-width:110px}.ncsWelcomeFacts strong{font-size:14px}.ncsSectionHeading h2{font-size:19px}.ncsModuleGrid{grid-template-columns:1fr;gap:8px}.ncsModuleCard{min-height:76px;padding:12px}.dashboardPage.ncsAdvancedDashboard .executivePulseStrip{grid-template-columns:repeat(2,minmax(0,1fr))!important}.dashboardPage.ncsAdvancedDashboard .primaryKpis{grid-template-columns:repeat(2,minmax(0,1fr))!important}.dashboardPage.ncsAdvancedDashboard .analyticsGrid,.dashboardPage.ncsAdvancedDashboard .detailGrid,.dashboardPage.ncsAdvancedDashboard .commerceGrid{grid-template-columns:1fr!important}}
        /* Final contrast override for the six dashboard headline metrics */
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.profit,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.money,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.receivable,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.payable,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.orders {
          background:linear-gradient(145deg,#12366f 0%,#1b5885 100%) !important;
          border:1px solid rgba(212,175,55,.30) !important;
          border-left:1px solid rgba(212,175,55,.30) !important;
          box-shadow:0 10px 24px rgba(10,35,82,.10) !important;
          padding-left:18px !important;
        }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric::before,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric::after,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric *::before,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric *::after {
          content:none !important;display:none !important;
          background-image:none !important;box-shadow:none !important;
        }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric span {
          color:#f8dc83 !important;background:transparent !important;
          border:0 !important;padding:0 !important;text-shadow:none !important;
        }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric strong {
          color:#ffffff !important;background:transparent !important;
          border:0 !important;padding:0 !important;text-shadow:0 1px 2px rgba(0,0,0,.15) !important;
          font-weight:950 !important;
        }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.profit strong {
          color:#8ff0c5 !important;
        }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric small {
          color:rgba(255,255,255,.84) !important;background:transparent !important;
          border:0 !important;padding:0 !important;
        }
      `}
</style>
    </div>
  );
}

type EmptyStateProps = {
  icon: string;
  title: string;
  text: string;
};

function EmptyState({
  icon,
  title,
  text,
}: EmptyStateProps) {
  return (
    <div className="emptyState">
      <div>{icon}</div>
      <strong>{title}</strong>
      <p>{text}</p>

      <style jsx>{`
        .emptyState {
          min-height: 190px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 24px;
          text-align: center;
        }

        div {
          width: 52px;
          height: 52px;
          display: grid;
          place-items: center;
          border-radius: 15px;
          background: #eef4ff;
          font-size: 22px;
        }

        strong {
          margin-top: 12px;
          color: ${ROYAL_BLUE};
          font-size: 13px;
        }

        p {
          margin: 6px 0 0;
          color: #667085;
          font-size: 9px;
        }

        /* ============================================================
           NCS ADMIN DASHBOARD — INTERNATIONAL COLORFUL FINAL PASS
           VISUAL-ONLY OVERRIDES. DATA / ROUTES / LOGIC UNCHANGED.
           ============================================================ */
        .dashboardPage{background:radial-gradient(circle at 0% 0%,rgba(109,77,255,.12),transparent 25%),radial-gradient(circle at 100% 12%,rgba(22,184,212,.11),transparent 25%),radial-gradient(circle at 50% 100%,rgba(242,155,48,.09),transparent 28%),linear-gradient(180deg,#f8f9fd 0%,#f2f5fa 46%,#eef2f7 100%)!important;color:#172033!important}
        .hero{border:1px solid rgba(255,255,255,.20)!important;border-radius:28px!important;background:radial-gradient(circle at 90% -10%,rgba(255,255,255,.18),transparent 32%),radial-gradient(circle at 15% 120%,rgba(233,80,165,.26),transparent 33%),linear-gradient(125deg,#24114a 0%,#5a39d6 36%,#0a75ad 70%,#00a67a 100%)!important;box-shadow:0 26px 62px rgba(40,31,93,.24)!important}
        .hero::after{content:"NCS";position:absolute;right:28px;top:-25px;z-index:0;color:rgba(255,255,255,.055);font-size:130px;line-height:1;font-weight:1000;letter-spacing:-9px;pointer-events:none}.hero>div:not(.heroMotion){position:relative;z-index:2}.hero>div>span{color:#ffe58c!important}.hero h1{font-size:34px!important;letter-spacing:-1.3px!important}.hero p{color:rgba(255,255,255,.76)!important;max-width:720px}.hero small{color:rgba(255,255,255,.58)!important}
        .refreshButton{border:1px solid rgba(255,255,255,.26)!important;background:rgba(255,255,255,.12)!important;color:#fff!important;backdrop-filter:blur(10px)}:global(.newBillButton){border:0!important;background:linear-gradient(135deg,#ffe58c,#f29b30)!important;color:#24114a!important;box-shadow:0 10px 22px rgba(242,155,48,.28)!important}.heroActions>button:last-child{border-color:rgba(255,107,107,.42)!important;background:rgba(255,107,107,.14)!important;color:#fff!important}
        .executivePulseStrip{border:1px solid rgba(109,77,255,.13)!important;border-radius:24px!important;background:rgba(255,255,255,.94)!important;box-shadow:0 20px 48px rgba(35,43,73,.12)!important}.executivePulseLead,.executivePulseMetric{border-radius:18px!important;border:1px solid rgba(23,32,51,.07)!important;box-shadow:0 8px 18px rgba(23,32,51,.05)}.executivePulseLead{background:radial-gradient(circle at 90% 0%,rgba(255,255,255,.16),transparent 30%),linear-gradient(135deg,#5a39d6,#6d4dff 52%,#8b5cf6)!important;color:#fff!important}.executivePulseLead span,.executivePulseLead strong,.executivePulseLead small{color:#fff!important}.executivePulseMetric{background:#fff!important}
        .executivePulseMetric:nth-child(2){background:linear-gradient(135deg,#f1efff,#fff)!important;border-color:rgba(109,77,255,.18)!important}.executivePulseMetric.profit{background:linear-gradient(135deg,#eafaf5,#fff)!important;border-color:rgba(0,166,122,.18)!important}.executivePulseMetric.money{background:linear-gradient(135deg,#eafaff,#fff)!important;border-color:rgba(22,184,212,.18)!important}.executivePulseMetric.attention{background:linear-gradient(135deg,#fff7ea,#fff)!important;border-color:rgba(242,155,48,.18)!important}.executivePulseMetric.attention.active{background:linear-gradient(135deg,#fff0f0,#fff7f7)!important;border-color:rgba(255,107,107,.25)!important}
        .executivePulseMetric:nth-child(2) span,.executivePulseMetric:nth-child(2) strong{color:#6d4dff!important}.executivePulseMetric.profit span,.executivePulseMetric.profit strong{color:#00a67a!important}.executivePulseMetric.money span,.executivePulseMetric.money strong{color:#16b8d4!important}.executivePulseMetric.attention span,.executivePulseMetric.attention strong{color:#f29b30!important}.executivePulseMetric.attention.active span,.executivePulseMetric.attention.active strong{color:#e55050!important}
        .primaryKpis{gap:14px!important}.businessKpi{min-height:130px!important;border-radius:22px!important;border:1px solid rgba(255,255,255,.36)!important;box-shadow:0 17px 38px rgba(23,32,51,.14)!important}.businessKpi.blue{background:radial-gradient(circle at 95% 0%,rgba(255,255,255,.18),transparent 34%),linear-gradient(135deg,#5a39d6,#6d4dff 52%,#16b8d4)!important}.businessKpi.gold{background:radial-gradient(circle at 95% 0%,rgba(255,255,255,.18),transparent 34%),linear-gradient(135deg,#f29b30,#d97706 55%,#e950a5)!important}.businessKpi.green{background:radial-gradient(circle at 95% 0%,rgba(255,255,255,.18),transparent 34%),linear-gradient(135deg,#00a67a,#18b88c 52%,#16b8d4)!important}.businessKpi.red{background:radial-gradient(circle at 95% 0%,rgba(255,255,255,.18),transparent 34%),linear-gradient(135deg,#e950a5,#ff6b6b 55%,#f29b30)!important}.businessKpiIcon{border-color:rgba(255,255,255,.34)!important;background:rgba(255,255,255,.15)!important}
        .todayOwnerProfitPanel{border:1px solid rgba(109,77,255,.15)!important;border-radius:24px!important;background:radial-gradient(circle at 90% -10%,rgba(109,77,255,.13),transparent 28%),radial-gradient(circle at 5% 110%,rgba(22,184,212,.08),transparent 30%),linear-gradient(135deg,#fff,#faf9ff 58%,#f3fbfd)!important;box-shadow:0 16px 38px rgba(54,45,108,.09)!important}.todayProfitHeader span{color:#6d4dff!important}.todayProfitOpenButton{border:0!important;background:linear-gradient(135deg,#6d4dff,#16b8d4)!important;color:#fff!important;box-shadow:0 8px 19px rgba(109,77,255,.20)!important}
        .todayProfitMetric{border-radius:18px!important;background:#fff!important;box-shadow:0 8px 20px rgba(23,32,51,.05)}.todayProfitMetric:nth-child(6n+1){background:linear-gradient(135deg,#f1efff,#fff)!important;border-color:rgba(109,77,255,.18)!important}.todayProfitMetric:nth-child(6n+2){background:linear-gradient(135deg,#eafaf5,#fff)!important;border-color:rgba(0,166,122,.18)!important}.todayProfitMetric:nth-child(6n+3){background:linear-gradient(135deg,#eafaff,#fff)!important;border-color:rgba(22,184,212,.18)!important}.todayProfitMetric:nth-child(6n+4){background:linear-gradient(135deg,#fff7ea,#fff)!important;border-color:rgba(242,155,48,.18)!important}.todayProfitMetric:nth-child(6n+5){background:linear-gradient(135deg,#fff0f7,#fff)!important;border-color:rgba(233,80,165,.18)!important}.todayProfitMetric:nth-child(6n+6){background:linear-gradient(135deg,#f1f2ff,#fff)!important;border-color:rgba(92,107,192,.18)!important}
        .profitIntelligencePanel{border:1px solid rgba(255,255,255,.18)!important;border-radius:26px!important;background:radial-gradient(circle at 92% 0%,rgba(255,255,255,.15),transparent 29%),radial-gradient(circle at 0% 110%,rgba(233,80,165,.22),transparent 32%),linear-gradient(135deg,#24114a,#5a39d6 45%,#0a75ad 76%,#00a67a)!important;box-shadow:0 22px 52px rgba(40,31,93,.22)!important}.profitMetricCard{border-radius:18px!important;border-color:rgba(255,255,255,.18)!important;background:rgba(255,255,255,.10)!important;backdrop-filter:blur(10px)}.profitMetricCard.highlight{background:rgba(0,166,122,.17)!important;border-color:rgba(82,235,184,.26)!important}.profitMetricCard.warning{background:rgba(242,155,48,.17)!important;border-color:rgba(255,211,120,.28)!important}.profitOpenButton{border:1px solid rgba(255,255,255,.24)!important;background:rgba(255,255,255,.12)!important;color:#fff!important}
        :global(.miniKpi){border-radius:18px!important;border:1px solid rgba(23,32,51,.08)!important;background:#fff!important;box-shadow:0 9px 22px rgba(23,32,51,.055)!important}.secondaryKpis :global(.miniKpi:nth-child(6n+1)),.catalogueKpis :global(.miniKpi:nth-child(6n+1)){background:linear-gradient(135deg,#f1efff,#fff)!important;border-color:rgba(109,77,255,.18)!important}.secondaryKpis :global(.miniKpi:nth-child(6n+2)),.catalogueKpis :global(.miniKpi:nth-child(6n+2)){background:linear-gradient(135deg,#eafaf5,#fff)!important;border-color:rgba(0,166,122,.18)!important}.secondaryKpis :global(.miniKpi:nth-child(6n+3)),.catalogueKpis :global(.miniKpi:nth-child(6n+3)){background:linear-gradient(135deg,#fff0f7,#fff)!important;border-color:rgba(233,80,165,.18)!important}.secondaryKpis :global(.miniKpi:nth-child(6n+4)),.catalogueKpis :global(.miniKpi:nth-child(6n+4)){background:linear-gradient(135deg,#fff7ea,#fff)!important;border-color:rgba(242,155,48,.18)!important}.secondaryKpis :global(.miniKpi:nth-child(6n+5)),.catalogueKpis :global(.miniKpi:nth-child(6n+5)){background:linear-gradient(135deg,#eafaff,#fff)!important;border-color:rgba(22,184,212,.18)!important}.secondaryKpis :global(.miniKpi:nth-child(6n+6)),.catalogueKpis :global(.miniKpi:nth-child(6n+6)){background:linear-gradient(135deg,#f1f2ff,#fff)!important;border-color:rgba(92,107,192,.18)!important}
        .quickActionsPanel,.panel,.googleBusinessPanel{border:1px solid rgba(23,32,51,.075)!important;border-radius:23px!important;background:rgba(255,255,255,.97)!important;box-shadow:0 14px 34px rgba(23,32,51,.07)!important}.quickActionsPanel{background:radial-gradient(circle at 0% 0%,rgba(109,77,255,.09),transparent 28%),linear-gradient(135deg,#fff,#f8f7ff)!important}.sectionHeader{background:linear-gradient(90deg,#fff,#fafbfe)!important;border-bottom-color:rgba(23,32,51,.07)!important}.sectionHeader span{color:#6d4dff!important}.sectionHeader h2{color:#172033!important}
        .quickAction{border:1px solid rgba(23,32,51,.08)!important;border-radius:18px!important;background:#fff!important;box-shadow:0 8px 18px rgba(23,32,51,.045)!important}.quickAction:nth-child(8n+1){background:linear-gradient(135deg,#f1efff,#fff)!important;border-color:rgba(109,77,255,.18)!important}.quickAction:nth-child(8n+2){background:linear-gradient(135deg,#eafaf5,#fff)!important;border-color:rgba(0,166,122,.18)!important}.quickAction:nth-child(8n+3){background:linear-gradient(135deg,#fff0f7,#fff)!important;border-color:rgba(233,80,165,.18)!important}.quickAction:nth-child(8n+4){background:linear-gradient(135deg,#fff7ea,#fff)!important;border-color:rgba(242,155,48,.18)!important}.quickAction:nth-child(8n+5){background:linear-gradient(135deg,#eafaff,#fff)!important;border-color:rgba(22,184,212,.18)!important}.quickAction:nth-child(8n+6){background:linear-gradient(135deg,#f1f2ff,#fff)!important;border-color:rgba(92,107,192,.18)!important}.quickAction:nth-child(8n+7){background:linear-gradient(135deg,#fff2f2,#fff)!important;border-color:rgba(255,107,107,.18)!important}.quickAction:nth-child(8n+8){background:linear-gradient(135deg,#effaf7,#fff)!important;border-color:rgba(0,166,122,.18)!important}
        .quickAction:nth-child(8n+1) .quickActionIcon{background:linear-gradient(135deg,#6d4dff,#8b5cf6)!important}.quickAction:nth-child(8n+2) .quickActionIcon{background:linear-gradient(135deg,#00a67a,#26bf92)!important}.quickAction:nth-child(8n+3) .quickActionIcon{background:linear-gradient(135deg,#e950a5,#f47fc2)!important}.quickAction:nth-child(8n+4) .quickActionIcon{background:linear-gradient(135deg,#f29b30,#f6b85d)!important}.quickAction:nth-child(8n+5) .quickActionIcon{background:linear-gradient(135deg,#16b8d4,#36c7df)!important}.quickAction:nth-child(8n+6) .quickActionIcon{background:linear-gradient(135deg,#5c6bc0,#7987dc)!important}.quickAction:nth-child(8n+7) .quickActionIcon{background:linear-gradient(135deg,#ff6b6b,#f59898)!important}.quickAction:nth-child(8n+8) .quickActionIcon{background:linear-gradient(135deg,#00a67a,#16b8d4)!important}.quickActionIcon{color:#fff!important;border-color:rgba(255,255,255,.34)!important;box-shadow:0 8px 18px rgba(23,32,51,.10)}
        .salesTrendPanel{background:radial-gradient(circle at 100% 0%,rgba(22,184,212,.08),transparent 28%),#fff!important}.trendChart{border-radius:16px;background:linear-gradient(to bottom,rgba(109,77,255,.055) 1px,transparent 1px),linear-gradient(180deg,#fbfaff,#f5fbfd)!important;background-size:100% 25%,100% 100%!important}.trendTrack{background:#edf1f7!important}.trendBar{background:linear-gradient(180deg,#6d4dff,#16b8d4 62%,#00a67a)!important;box-shadow:0 5px 14px rgba(109,77,255,.18)}.trendValue{color:#6d4dff!important}
        .compactRow{border-radius:15px!important;border-color:rgba(23,32,51,.075)!important;background:#fff!important}.compactList .compactRow:nth-child(6n+1){background:linear-gradient(90deg,#f3efff,#fff)!important}.compactList .compactRow:nth-child(6n+2){background:linear-gradient(90deg,#eafaf5,#fff)!important}.compactList .compactRow:nth-child(6n+3){background:linear-gradient(90deg,#fff0f7,#fff)!important}.compactList .compactRow:nth-child(6n+4){background:linear-gradient(90deg,#fff7ea,#fff)!important}.compactList .compactRow:nth-child(6n+5){background:linear-gradient(90deg,#eafaff,#fff)!important}.compactList .compactRow:nth-child(6n+6){background:linear-gradient(90deg,#f1f2ff,#fff)!important}.compactList .compactRow:nth-child(6n+1) .rowIcon{background:#6d4dff!important;color:#fff!important}.compactList .compactRow:nth-child(6n+2) .rowIcon{background:#00a67a!important;color:#fff!important}.compactList .compactRow:nth-child(6n+3) .rowIcon{background:#e950a5!important;color:#fff!important}.compactList .compactRow:nth-child(6n+4) .rowIcon{background:#f29b30!important;color:#fff!important}.compactList .compactRow:nth-child(6n+5) .rowIcon{background:#16b8d4!important;color:#fff!important}.compactList .compactRow:nth-child(6n+6) .rowIcon{background:#5c6bc0!important;color:#fff!important}.rowMain strong{color:#172033!important}
        .visitorMetric{border-radius:15px!important;box-shadow:0 8px 18px rgba(23,32,51,.08)}.visitorMetrics .visitorMetric:nth-child(5n+1){background:linear-gradient(135deg,#6d4dff,#8b5cf6)!important}.visitorMetrics .visitorMetric:nth-child(5n+2){background:linear-gradient(135deg,#00a67a,#26bf92)!important}.visitorMetrics .visitorMetric:nth-child(5n+3){background:linear-gradient(135deg,#e950a5,#f47fc2)!important}.visitorMetrics .visitorMetric:nth-child(5n+4){background:linear-gradient(135deg,#f29b30,#f6b85d)!important}.visitorMetrics .visitorMetric:nth-child(5n+5){background:linear-gradient(135deg,#16b8d4,#36c7df)!important}.visitorMetric span,.visitorMetric strong{color:#fff!important}
        .googleBusinessPanel{background:radial-gradient(circle at 100% 0%,rgba(66,133,244,.08),transparent 30%),linear-gradient(135deg,#fff,#f8fbff)!important;border-color:rgba(66,133,244,.13)!important}.googleConnectButton{background:linear-gradient(135deg,#4285f4,#34a853)!important;color:#fff!important;border:0!important}.googleRefreshButton{background:#f1efff!important;color:#6d4dff!important;border-color:rgba(109,77,255,.20)!important}
        .message{border-radius:16px!important;box-shadow:0 10px 26px rgba(23,32,51,.08)!important}.errorMessage{background:linear-gradient(135deg,#fff0f0,#fff8f8)!important;border-color:rgba(255,107,107,.22)!important}.warningMessage{background:linear-gradient(135deg,#fff7ea,#fffdf7)!important;border-color:rgba(242,155,48,.22)!important}
        @media(max-width:760px){.dashboardPage{padding:10px!important}.hero{border-radius:22px!important;padding:18px 16px!important}.hero::after{font-size:70px;top:-5px;right:8px}.hero h1{font-size:27px!important}.executivePulseStrip{margin:-10px 7px 16px!important;border-radius:20px!important}.businessKpi{border-radius:18px!important}.todayOwnerProfitPanel,.profitIntelligencePanel,.quickActionsPanel,.panel,.googleBusinessPanel{border-radius:20px!important}}


        /* ============================================================
           DASHBOARD FINAL V2 — STRONG VISIBLE COLOR PASS
           ============================================================ */

        .dashboardPage .hero {
          background:
            radial-gradient(circle at 92% 0%,rgba(255,255,255,.20),transparent 32%),
            radial-gradient(circle at 10% 120%,rgba(233,80,165,.32),transparent 35%),
            linear-gradient(120deg,#301269 0%,#6d4dff 35%,#168eb8 69%,#00a67a 100%) !important;
        }

        .dashboardPage .executivePulseStrip {
          background:
            radial-gradient(circle at 0% 0%,rgba(109,77,255,.10),transparent 24%),
            radial-gradient(circle at 100% 100%,rgba(242,155,48,.10),transparent 25%),
            rgba(255,255,255,.96) !important;
        }

        .dashboardPage .executivePulseLead {
          background:linear-gradient(135deg,#5a39d6,#8b5cf6)!important;
        }

        .dashboardPage .executivePulseMetric:nth-child(2) {
          background:linear-gradient(135deg,#eadfff,#f7f1ff)!important;
        }

        .dashboardPage .executivePulseMetric.profit {
          background:linear-gradient(135deg,#d9f8eb,#f2fff9)!important;
        }

        .dashboardPage .executivePulseMetric.money {
          background:linear-gradient(135deg,#d9f6fc,#f2fdff)!important;
        }

        .dashboardPage .executivePulseMetric.attention {
          background:linear-gradient(135deg,#fff0cf,#fff9eb)!important;
        }

        .dashboardPage .executivePulseMetric.attention.active {
          background:linear-gradient(135deg,#ffe0e7,#fff2f5)!important;
        }

        .dashboardPage .businessKpi.blue {
          background:linear-gradient(135deg,#5031d2,#6d4dff 50%,#16b8d4)!important;
        }

        .dashboardPage .businessKpi.gold {
          background:linear-gradient(135deg,#d87908,#f29b30 52%,#e950a5)!important;
        }

        .dashboardPage .businessKpi.green {
          background:linear-gradient(135deg,#008864,#00a67a 50%,#16b8d4)!important;
        }

        .dashboardPage .businessKpi.red {
          background:linear-gradient(135deg,#ba357f,#e950a5 48%,#ff6b6b)!important;
        }

        .dashboardPage .businessKpi {
          border-color:rgba(255,255,255,.55)!important;
          box-shadow:0 18px 38px rgba(29,29,70,.18)!important;
        }

        .dashboardPage .businessKpiIcon {
          width:50px!important;
          height:50px!important;
          border:1px solid rgba(255,255,255,.50)!important;
          background:rgba(255,255,255,.17)!important;
          color:#fff7c7!important;
        }

        .dashboardPage .businessKpi > div > span,
        .dashboardPage .businessKpi > div > strong,
        .dashboardPage .businessKpi > div > small {
          color:#fff!important;
        }

        .dashboardPage .todayOwnerProfitPanel {
          background:
            radial-gradient(circle at 92% -5%,rgba(233,80,165,.14),transparent 27%),
            radial-gradient(circle at 0% 110%,rgba(22,184,212,.13),transparent 30%),
            linear-gradient(135deg,#f8f3ff 0%,#fff 42%,#edfbff 100%)!important;
          border-color:rgba(109,77,255,.22)!important;
        }

        .dashboardPage .todayProfitMetric:nth-child(6n+1) {
          background:linear-gradient(135deg,#eadfff,#faf7ff)!important;
        }
        .dashboardPage .todayProfitMetric:nth-child(6n+2) {
          background:linear-gradient(135deg,#d8f8eb,#f4fff9)!important;
        }
        .dashboardPage .todayProfitMetric:nth-child(6n+3) {
          background:linear-gradient(135deg,#d9f6fc,#f2fdff)!important;
        }
        .dashboardPage .todayProfitMetric:nth-child(6n+4) {
          background:linear-gradient(135deg,#ffedc8,#fff8eb)!important;
        }
        .dashboardPage .todayProfitMetric:nth-child(6n+5) {
          background:linear-gradient(135deg,#ffddeb,#fff4f8)!important;
        }
        .dashboardPage .todayProfitMetric:nth-child(6n+6) {
          background:linear-gradient(135deg,#e4e8ff,#f7f8ff)!important;
        }

        .dashboardPage .todayProfitMetric:nth-child(6n+1) span,
        .dashboardPage .todayProfitMetric:nth-child(6n+1) strong {color:#6d4dff!important}
        .dashboardPage .todayProfitMetric:nth-child(6n+2) span,
        .dashboardPage .todayProfitMetric:nth-child(6n+2) strong {color:#00a67a!important}
        .dashboardPage .todayProfitMetric:nth-child(6n+3) span,
        .dashboardPage .todayProfitMetric:nth-child(6n+3) strong {color:#16a9c2!important}
        .dashboardPage .todayProfitMetric:nth-child(6n+4) span,
        .dashboardPage .todayProfitMetric:nth-child(6n+4) strong {color:#d97c0c!important}
        .dashboardPage .todayProfitMetric:nth-child(6n+5) span,
        .dashboardPage .todayProfitMetric:nth-child(6n+5) strong {color:#d63f91!important}
        .dashboardPage .todayProfitMetric:nth-child(6n+6) span,
        .dashboardPage .todayProfitMetric:nth-child(6n+6) strong {color:#5c6bc0!important}

        .dashboardPage .profitIntelligencePanel {
          background:
            radial-gradient(circle at 95% 0%,rgba(255,255,255,.19),transparent 28%),
            radial-gradient(circle at 0% 110%,rgba(255,105,180,.28),transparent 32%),
            linear-gradient(125deg,#321269,#6d4dff 37%,#117da9 70%,#00a67a)!important;
        }

        .dashboardPage .quickActionsPanel {
          background:
            radial-gradient(circle at 0% 0%,rgba(109,77,255,.13),transparent 26%),
            radial-gradient(circle at 100% 100%,rgba(22,184,212,.11),transparent 27%),
            #fff!important;
        }

        .dashboardPage .quickAction {
          border-width:1.5px!important;
        }

        .dashboardPage .quickAction:nth-child(8n+1){background:#eee9ff!important;border-color:#b9a9ff!important}
        .dashboardPage .quickAction:nth-child(8n+2){background:#e2f8ef!important;border-color:#8cddc2!important}
        .dashboardPage .quickAction:nth-child(8n+3){background:#ffe6f1!important;border-color:#f3a2ca!important}
        .dashboardPage .quickAction:nth-child(8n+4){background:#fff0d5!important;border-color:#f4c06e!important}
        .dashboardPage .quickAction:nth-child(8n+5){background:#e2f8fd!important;border-color:#91dcea!important}
        .dashboardPage .quickAction:nth-child(8n+6){background:#e8ebff!important;border-color:#aeb7ef!important}
        .dashboardPage .quickAction:nth-child(8n+7){background:#ffe4e4!important;border-color:#f4a4a4!important}
        .dashboardPage .quickAction:nth-child(8n+8){background:#e1f7ee!important;border-color:#8bd8bd!important}

        .dashboardPage .trendBar {
          background:linear-gradient(180deg,#8b5cf6 0%,#6d4dff 35%,#16b8d4 70%,#00a67a 100%)!important;
        }

        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+1){background:linear-gradient(135deg,#5031d2,#8b5cf6)!important}
        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+2){background:linear-gradient(135deg,#008864,#00bd8a)!important}
        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+3){background:linear-gradient(135deg,#c63b87,#ef65af)!important}
        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+4){background:linear-gradient(135deg,#d67b0d,#ffae45)!important}
        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+5){background:linear-gradient(135deg,#079db9,#29c8e1)!important}

        .dashboardPage .panel {
          border-color:rgba(109,77,255,.12)!important;
        }

        .dashboardPage .compactList .compactRow:nth-child(6n+1){box-shadow:inset 4px 0 #6d4dff!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+2){box-shadow:inset 4px 0 #00a67a!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+3){box-shadow:inset 4px 0 #e950a5!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+4){box-shadow:inset 4px 0 #f29b30!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+5){box-shadow:inset 4px 0 #16b8d4!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+6){box-shadow:inset 4px 0 #5c6bc0!important}


        /* ============================================================
           DASHBOARD FINAL V3 — ACTUAL CHILD COMPONENT COLOR FIX
           Styled-JSX child components require :global selectors.
           ============================================================ */

        /* HERO — visibly multicolor, not navy-only */
        .dashboardPage .hero {
          background:
            radial-gradient(circle at 84% -8%, rgba(255,229,140,.32), transparent 26%),
            radial-gradient(circle at 8% 108%, rgba(233,80,165,.42), transparent 34%),
            linear-gradient(118deg,#321269 0%,#6d4dff 32%,#a244b1 49%,#168fb7 72%,#00a67a 100%) !important;
          border-color:rgba(255,255,255,.42) !important;
        }

        .dashboardPage .heroMotion span:nth-child(1) {
          background:#ffe58c !important;
        }
        .dashboardPage .heroMotion span:nth-child(2) {
          background:#ff80c5 !important;
        }
        .dashboardPage .heroMotion span:nth-child(3) {
          background:#5ee7ff !important;
        }

        /* PRIMARY KPI CARDS are BusinessKpi child components.
           Use GLOBAL so the page-level redesign actually reaches them. */
        .dashboardPage :global(.businessKpi) {
          min-height:142px !important;
          border-radius:24px !important;
          border:1px solid rgba(255,255,255,.55) !important;
          box-shadow:0 20px 42px rgba(29,29,70,.20) !important;
          overflow:hidden !important;
        }

        .dashboardPage :global(.businessKpi.blue) {
          background:
            radial-gradient(circle at 88% 5%,rgba(255,255,255,.24),transparent 27%),
            linear-gradient(135deg,#5834dc 0%,#6d4dff 50%,#16b8d4 100%) !important;
        }

        .dashboardPage :global(.businessKpi.gold) {
          background:
            radial-gradient(circle at 88% 5%,rgba(255,255,255,.24),transparent 27%),
            linear-gradient(135deg,#d77408 0%,#f29b30 48%,#e950a5 100%) !important;
        }

        .dashboardPage :global(.businessKpi.green) {
          background:
            radial-gradient(circle at 88% 5%,rgba(255,255,255,.22),transparent 27%),
            linear-gradient(135deg,#00845f 0%,#00a67a 50%,#16b8d4 100%) !important;
        }

        .dashboardPage :global(.businessKpi.red) {
          background:
            radial-gradient(circle at 88% 5%,rgba(255,255,255,.22),transparent 27%),
            linear-gradient(135deg,#b9327c 0%,#e950a5 50%,#ff6b6b 100%) !important;
        }

        .dashboardPage :global(.businessKpi::after) {
          background:
            radial-gradient(circle at 80% 15%,rgba(255,255,255,.16),transparent 32%) !important;
          opacity:1 !important;
        }

        .dashboardPage :global(.businessKpiMotion span) {
          opacity:.20 !important;
          background:#fff !important;
        }

        .dashboardPage :global(.businessKpiPulse) {
          border-color:rgba(255,255,255,.22) !important;
          opacity:.48 !important;
        }

        .dashboardPage :global(.businessKpiIcon) {
          width:52px !important;
          height:52px !important;
          border:1px solid rgba(255,255,255,.58) !important;
          background:rgba(255,255,255,.18) !important;
          color:#fff3b1 !important;
          box-shadow:0 8px 18px rgba(0,0,0,.12) !important;
        }

        .dashboardPage :global(.businessKpi span),
        .dashboardPage :global(.businessKpi strong),
        .dashboardPage :global(.businessKpi small) {
          color:#fff !important;
        }

        /* EXECUTIVE PULSE — stronger fills */
        .dashboardPage .executivePulseStrip {
          border:1px solid rgba(109,77,255,.20) !important;
          background:
            radial-gradient(circle at 0% 0%,rgba(109,77,255,.14),transparent 25%),
            radial-gradient(circle at 100% 100%,rgba(242,155,48,.13),transparent 25%),
            #fff !important;
        }

        .dashboardPage .executivePulseLead {
          background:linear-gradient(135deg,#4e2ad0,#8b5cf6 66%,#e950a5) !important;
        }

        .dashboardPage .executivePulseMetric:nth-child(2) {
          background:linear-gradient(135deg,#dfd4ff,#f4efff) !important;
        }
        .dashboardPage .executivePulseMetric.profit {
          background:linear-gradient(135deg,#cef4e3,#effcf6) !important;
        }
        .dashboardPage .executivePulseMetric.money {
          background:linear-gradient(135deg,#ccf2fa,#eefcff) !important;
        }
        .dashboardPage .executivePulseMetric.attention {
          background:linear-gradient(135deg,#ffe8bb,#fff5df) !important;
        }
        .dashboardPage .executivePulseMetric.attention.active {
          background:linear-gradient(135deg,#ffd8df,#fff0f3) !important;
        }

        /* TODAY PROFIT — visibly different cards */
        .dashboardPage .todayOwnerProfitPanel {
          background:
            radial-gradient(circle at 96% 0%,rgba(233,80,165,.18),transparent 28%),
            radial-gradient(circle at 0% 100%,rgba(22,184,212,.16),transparent 31%),
            linear-gradient(135deg,#f4edff,#fff 48%,#eafaff) !important;
        }

        .dashboardPage .todayProfitMetric {
          border-width:1.5px !important;
          box-shadow:0 10px 22px rgba(23,32,51,.07) !important;
        }

        .dashboardPage .todayProfitMetric.heroMetric {
          background:linear-gradient(135deg,#e2d5ff,#f5f0ff) !important;
          border-color:#b9a7ff !important;
        }

        .dashboardPage .todayProfitMetric:nth-child(2) {
          background:linear-gradient(135deg,#cdf4e2,#f1fcf7) !important;
          border-color:#86d7b8 !important;
        }

        .dashboardPage .todayProfitMetric:nth-child(3) {
          background:linear-gradient(135deg,#cdeff7,#effbfe) !important;
          border-color:#87d6e7 !important;
        }

        .dashboardPage .todayProfitMetric:nth-child(4) {
          background:linear-gradient(135deg,#ffe6b5,#fff6e3) !important;
          border-color:#f0bd68 !important;
        }

        .dashboardPage .todayProfitMetric.warning {
          background:linear-gradient(135deg,#ffddeb,#fff1f7) !important;
          border-color:#efa0c7 !important;
        }

        .dashboardPage .todayProfitMetric.danger {
          background:linear-gradient(135deg,#ffd7d7,#fff0f0) !important;
          border-color:#ef9a9a !important;
        }

        /* QUICK ACTIONS are child QuickAction components — GLOBAL fix */
        .dashboardPage :global(.quickAction) {
          border-width:1.5px !important;
          border-radius:20px !important;
          min-height:118px !important;
          box-shadow:0 10px 24px rgba(23,32,51,.08) !important;
          overflow:hidden !important;
        }

        .dashboardPage :global(.quickAction:nth-child(8n+1)) {
          background:linear-gradient(135deg,#e4dcff,#f7f4ff) !important;
          border-color:#aa98f8 !important;
        }
        .dashboardPage :global(.quickAction:nth-child(8n+2)) {
          background:linear-gradient(135deg,#d4f5e7,#f2fcf7) !important;
          border-color:#78d2b2 !important;
        }
        .dashboardPage :global(.quickAction:nth-child(8n+3)) {
          background:linear-gradient(135deg,#ffdceb,#fff1f7) !important;
          border-color:#eb92bd !important;
        }
        .dashboardPage :global(.quickAction:nth-child(8n+4)) {
          background:linear-gradient(135deg,#ffe7b9,#fff5df) !important;
          border-color:#efb756 !important;
        }
        .dashboardPage :global(.quickAction:nth-child(8n+5)) {
          background:linear-gradient(135deg,#d4f2fa,#effbfe) !important;
          border-color:#7ccfe0 !important;
        }
        .dashboardPage :global(.quickAction:nth-child(8n+6)) {
          background:linear-gradient(135deg,#dde2ff,#f3f5ff) !important;
          border-color:#9ba8e9 !important;
        }
        .dashboardPage :global(.quickAction:nth-child(8n+7)) {
          background:linear-gradient(135deg,#ffd9d9,#fff0f0) !important;
          border-color:#ec9393 !important;
        }
        .dashboardPage :global(.quickAction:nth-child(8n+8)) {
          background:linear-gradient(135deg,#d4f3e7,#effcf6) !important;
          border-color:#75cfad !important;
        }

        .dashboardPage :global(.quickAction::after) {
          opacity:.05 !important;
        }

        .dashboardPage :global(.quickActionIcon) {
          width:48px !important;
          height:48px !important;
          border-radius:15px !important;
          color:#fff !important;
          box-shadow:0 9px 20px rgba(23,32,51,.14) !important;
        }

        .dashboardPage :global(.quickAction:nth-child(8n+1) .quickActionIcon) { background:linear-gradient(135deg,#6d4dff,#8b5cf6)!important; }
        .dashboardPage :global(.quickAction:nth-child(8n+2) .quickActionIcon) { background:linear-gradient(135deg,#00a67a,#29bf94)!important; }
        .dashboardPage :global(.quickAction:nth-child(8n+3) .quickActionIcon) { background:linear-gradient(135deg,#e950a5,#f47fc2)!important; }
        .dashboardPage :global(.quickAction:nth-child(8n+4) .quickActionIcon) { background:linear-gradient(135deg,#f29b30,#f6b85d)!important; }
        .dashboardPage :global(.quickAction:nth-child(8n+5) .quickActionIcon) { background:linear-gradient(135deg,#16b8d4,#38cce2)!important; }
        .dashboardPage :global(.quickAction:nth-child(8n+6) .quickActionIcon) { background:linear-gradient(135deg,#5c6bc0,#7d8be0)!important; }
        .dashboardPage :global(.quickAction:nth-child(8n+7) .quickActionIcon) { background:linear-gradient(135deg,#ff6b6b,#f69b9b)!important; }
        .dashboardPage :global(.quickAction:nth-child(8n+8) .quickActionIcon) { background:linear-gradient(135deg,#00a67a,#16b8d4)!important; }

        .dashboardPage :global(.quickActionIcon b) {
          color:#fff !important;
        }

        /* MINI KPI child components — stronger pastel color blocks */
        .dashboardPage .secondaryKpis :global(.miniKpi),
        .dashboardPage .catalogueKpis :global(.miniKpi) {
          border-width:1.5px !important;
          box-shadow:0 10px 22px rgba(23,32,51,.07) !important;
        }

        .dashboardPage .secondaryKpis :global(.miniKpi:nth-child(6n+1)),
        .dashboardPage .catalogueKpis :global(.miniKpi:nth-child(6n+1)) {
          background:#e6dfff !important;
          border-color:#ad9cf3 !important;
        }
        .dashboardPage .secondaryKpis :global(.miniKpi:nth-child(6n+2)),
        .dashboardPage .catalogueKpis :global(.miniKpi:nth-child(6n+2)) {
          background:#d9f5e9 !important;
          border-color:#82d4b5 !important;
        }
        .dashboardPage .secondaryKpis :global(.miniKpi:nth-child(6n+3)),
        .dashboardPage .catalogueKpis :global(.miniKpi:nth-child(6n+3)) {
          background:#ffe1ee !important;
          border-color:#eb9ec4 !important;
        }
        .dashboardPage .secondaryKpis :global(.miniKpi:nth-child(6n+4)),
        .dashboardPage .catalogueKpis :global(.miniKpi:nth-child(6n+4)) {
          background:#ffebc8 !important;
          border-color:#edbb65 !important;
        }
        .dashboardPage .secondaryKpis :global(.miniKpi:nth-child(6n+5)),
        .dashboardPage .catalogueKpis :global(.miniKpi:nth-child(6n+5)) {
          background:#d9f3fa !important;
          border-color:#82d0df !important;
        }
        .dashboardPage .secondaryKpis :global(.miniKpi:nth-child(6n+6)),
        .dashboardPage .catalogueKpis :global(.miniKpi:nth-child(6n+6)) {
          background:#e1e5ff !important;
          border-color:#9ea9e8 !important;
        }

        /* Lists / alerts — stronger colored rails */
        .dashboardPage .compactList .compactRow {
          border-width:1px !important;
          box-shadow:0 7px 17px rgba(23,32,51,.045) !important;
        }

        .dashboardPage .compactList .compactRow:nth-child(6n+1){background:#f0ecff!important;box-shadow:inset 5px 0 #6d4dff!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+2){background:#e9f9f2!important;box-shadow:inset 5px 0 #00a67a!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+3){background:#fff0f7!important;box-shadow:inset 5px 0 #e950a5!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+4){background:#fff6e6!important;box-shadow:inset 5px 0 #f29b30!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+5){background:#eaf9fd!important;box-shadow:inset 5px 0 #16b8d4!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+6){background:#eff1ff!important;box-shadow:inset 5px 0 #5c6bc0!important}

        /* Chart visibly colorful */
        .dashboardPage .trendChart {
          background:
            linear-gradient(to bottom,rgba(109,77,255,.07) 1px,transparent 1px),
            linear-gradient(180deg,#f5f0ff,#f2fbfd) !important;
          background-size:100% 25%,100% 100% !important;
        }

        .dashboardPage .trendBar {
          background:linear-gradient(180deg,#e950a5 0%,#8b5cf6 28%,#6d4dff 50%,#16b8d4 74%,#00a67a 100%) !important;
          box-shadow:0 6px 15px rgba(109,77,255,.24) !important;
        }

        /* Google panel */
        .dashboardPage .googleBusinessPanel {
          border:1.5px solid rgba(66,133,244,.18) !important;
          background:
            radial-gradient(circle at 100% 0%,rgba(66,133,244,.13),transparent 28%),
            linear-gradient(135deg,#f5f9ff,#fff 45%,#f2fff8) !important;
        }

        @media(max-width:760px){
          .dashboardPage :global(.businessKpi){min-height:122px!important}
          .dashboardPage :global(.quickAction){min-height:104px!important}
        }


        /* ============================================================
           NCS DASHBOARD — HARD BLUE REMOVED FINAL
           ============================================================ */

        .dashboardPage {
          background:
            radial-gradient(circle at 0% 0%,rgba(109,77,255,.14),transparent 24%),
            radial-gradient(circle at 100% 10%,rgba(22,184,212,.13),transparent 25%),
            radial-gradient(circle at 52% 100%,rgba(242,155,48,.10),transparent 29%),
            linear-gradient(180deg,#F8F7FF 0%,#F3F7FB 48%,#FFF8EC 100%) !important;
        }

        .dashboardPage .hero {
          background:
            radial-gradient(circle at 90% -5%,rgba(255,229,140,.30),transparent 27%),
            radial-gradient(circle at 8% 112%,rgba(233,80,165,.38),transparent 34%),
            linear-gradient(118deg,#3B1E7A 0%,#6D4DFF 32%,#A244B1 50%,#16B8D4 75%,#00A67A 100%) !important;
        }

        .dashboardPage .profitIntelligencePanel {
          background:
            radial-gradient(circle at 95% 0%,rgba(255,255,255,.17),transparent 28%),
            radial-gradient(circle at 0% 110%,rgba(233,80,165,.28),transparent 32%),
            linear-gradient(125deg,#3B1E7A,#6D4DFF 38%,#16B8D4 73%,#00A67A) !important;
        }

        .dashboardPage .executivePulseLead {
          background:linear-gradient(135deg,#6D4DFF,#8B5CF6 62%,#E950A5) !important;
        }

        .dashboardPage .todayProfitOpenButton,
        .dashboardPage .profitOpenButton {
          background:linear-gradient(135deg,#6D4DFF,#16B8D4) !important;
          color:#fff !important;
        }

        .dashboardPage .todayOwnerProfitPanel {
          background:
            radial-gradient(circle at 100% 0%,rgba(233,80,165,.16),transparent 26%),
            radial-gradient(circle at 0% 100%,rgba(22,184,212,.16),transparent 29%),
            linear-gradient(135deg,#F3ECFF,#FFFFFF 46%,#EAFBFF) !important;
        }

        .dashboardPage .sectionHeader span {
          color:#6D4DFF !important;
        }

        .dashboardPage .sectionHeader h2,
        .dashboardPage h2,
        .dashboardPage h3 {
          color:#2B2450 !important;
        }

        /* Directly target common legacy blue text/backgrounds at page level */
        .dashboardPage a:not(.quickAction):not(.todayProfitOpenButton):not(.profitOpenButton),
        .dashboardPage button {
          accent-color:#6D4DFF;
        }

        /* Stronger light cards so dark navy no longer dominates */
        .dashboardPage .panel,
        .dashboardPage .quickActionsPanel,
        .dashboardPage .googleBusinessPanel,
        .dashboardPage .todayOwnerProfitPanel {
          background-color:#fff !important;
        }

        /* Actual child KPI direct global selectors */
        .dashboardPage :global(.businessKpi.blue) {
          background:linear-gradient(135deg,#6D4DFF,#8B5CF6 52%,#16B8D4) !important;
        }
        .dashboardPage :global(.businessKpi.gold) {
          background:linear-gradient(135deg,#F29B30,#F6B85D 50%,#E950A5) !important;
        }
        .dashboardPage :global(.businessKpi.green) {
          background:linear-gradient(135deg,#00A67A,#24BE91 52%,#16B8D4) !important;
        }
        .dashboardPage :global(.businessKpi.red) {
          background:linear-gradient(135deg,#E950A5,#FF6B6B 52%,#F29B30) !important;
        }

        /* Quick Action cards forced light/colorful */
        .dashboardPage :global(.quickAction) {
          color:#172033 !important;
        }
        .dashboardPage :global(.quickAction strong) {
          color:#172033 !important;
        }
        .dashboardPage :global(.quickAction > span) {
          color:#667085 !important;
        }


        /* ============================================================
           DASHBOARD FINAL — NAMES / LABELS HIGHLIGHT
           ============================================================ */

        /* Executive pulse names */
        .dashboardPage .executivePulseMetric > span {
          display:inline-flex !important;
          width:max-content !important;
          padding:5px 9px !important;
          border-radius:999px !important;
          font-size:9px !important;
          font-weight:950 !important;
          letter-spacing:.65px !important;
          line-height:1 !important;
        }

        .dashboardPage .executivePulseMetric:nth-child(2) > span {
          background:#6d4dff !important;
          color:#fff !important;
        }
        .dashboardPage .executivePulseMetric.profit > span {
          background:#00a67a !important;
          color:#fff !important;
        }
        .dashboardPage .executivePulseMetric.money > span {
          background:#16b8d4 !important;
          color:#fff !important;
        }
        .dashboardPage .executivePulseMetric.attention > span {
          background:#f29b30 !important;
          color:#fff !important;
        }
        .dashboardPage .executivePulseMetric.attention.active > span {
          background:#e950a5 !important;
          color:#fff !important;
        }

        /* Main KPI names become white pills on colorful cards */
        .dashboardPage :global(.businessKpi > div:not(.businessKpiMotion):not(.businessKpiPulse) > span) {
          display:inline-flex !important;
          width:max-content !important;
          max-width:100% !important;
          padding:5px 9px !important;
          border:1px solid rgba(255,255,255,.42) !important;
          border-radius:999px !important;
          background:rgba(255,255,255,.18) !important;
          color:#fff !important;
          font-size:9px !important;
          font-weight:950 !important;
          letter-spacing:.75px !important;
          text-shadow:0 1px 4px rgba(0,0,0,.14) !important;
        }

        .dashboardPage :global(.businessKpi strong) {
          margin-top:8px !important;
          color:#fff !important;
          text-shadow:0 2px 6px rgba(0,0,0,.13) !important;
        }

        .dashboardPage :global(.businessKpi small) {
          margin-top:5px !important;
          color:rgba(255,255,255,.82) !important;
          font-weight:700 !important;
        }

        /* Today Profit metric names */
        .dashboardPage .todayProfitMetric > span {
          display:inline-flex !important;
          width:max-content !important;
          padding:4px 8px !important;
          border-radius:999px !important;
          font-size:8px !important;
          font-weight:950 !important;
        }

        .dashboardPage .todayProfitMetric:nth-child(6n+1) > span {background:#6d4dff!important;color:#fff!important}
        .dashboardPage .todayProfitMetric:nth-child(6n+2) > span {background:#00a67a!important;color:#fff!important}
        .dashboardPage .todayProfitMetric:nth-child(6n+3) > span {background:#16b8d4!important;color:#fff!important}
        .dashboardPage .todayProfitMetric:nth-child(6n+4) > span {background:#f29b30!important;color:#fff!important}
        .dashboardPage .todayProfitMetric:nth-child(6n+5) > span {background:#e950a5!important;color:#fff!important}
        .dashboardPage .todayProfitMetric:nth-child(6n+6) > span {background:#5c6bc0!important;color:#fff!important}

        /* Quick action names */
        .dashboardPage :global(.quickAction strong) {
          color:#20283a !important;
          font-size:12px !important;
          font-weight:950 !important;
          line-height:1.15 !important;
        }

        .dashboardPage :global(.quickAction > span) {
          color:#667085 !important;
          font-size:8px !important;
          font-weight:650 !important;
        }

        /* Panel headings / names */
        .dashboardPage .sectionHeader h2 {
          color:#2b2450 !important;
          font-size:17px !important;
          font-weight:950 !important;
        }

        .dashboardPage .sectionHeader span {
          display:inline-flex !important;
          padding:4px 8px !important;
          border-radius:999px !important;
          background:#eee9ff !important;
          color:#6d4dff !important;
          font-weight:950 !important;
        }

        .dashboardPage .todayProfitHeader > div > span {
          display:inline-flex !important;
          padding:5px 9px !important;
          border-radius:999px !important;
          background:linear-gradient(135deg,#6d4dff,#e950a5) !important;
          color:#fff !important;
          font-weight:950 !important;
        }

        .dashboardPage .todayProfitHeader h2 {
          color:#4f35bd !important;
          font-weight:950 !important;
        }


        /* ============================================================
           NCS DASHBOARD — PREMIUM MUTED INTERNATIONAL FINAL
           Softer saturation, stronger readability, luxury balance.
           ============================================================ */

        .dashboardPage {
          background:
            radial-gradient(circle at 0% 0%,rgba(130,112,207,.05),transparent 24%),
            radial-gradient(circle at 100% 8%,rgba(87,156,168,.05),transparent 24%),
            linear-gradient(180deg,#f7f7f8 0%,#f3f4f6 52%,#f8f5ee 100%) !important;
        }

        .dashboardPage .hero {
          background:
            radial-gradient(circle at 90% -5%,rgba(242,213,110,.18),transparent 28%),
            radial-gradient(circle at 10% 110%,rgba(187,109,153,.18),transparent 32%),
            linear-gradient(120deg,#3a2a54 0%,#62529a 40%,#557f93 72%,#4f8c7d 100%) !important;
          border-color:rgba(255,255,255,.18) !important;
          box-shadow:0 18px 44px rgba(39,35,66,.18) !important;
        }

        .dashboardPage .hero h1 {
          color:#fff !important;
          text-shadow:none !important;
        }

        .dashboardPage .hero p,
        .dashboardPage .hero small {
          color:rgba(255,255,255,.72) !important;
        }

        .dashboardPage .executivePulseStrip {
          background:#fff !important;
          border-color:#e7e8ec !important;
          box-shadow:0 10px 26px rgba(32,39,55,.07) !important;
        }

        .dashboardPage .executivePulseLead {
          background:linear-gradient(135deg,#514373,#7162a4) !important;
        }

        .dashboardPage .executivePulseMetric:nth-child(2) {
          background:#f4f1fb !important;
        }
        .dashboardPage .executivePulseMetric.profit {
          background:#edf7f2 !important;
        }
        .dashboardPage .executivePulseMetric.money {
          background:#edf6f8 !important;
        }
        .dashboardPage .executivePulseMetric.attention {
          background:#fbf5e9 !important;
        }
        .dashboardPage .executivePulseMetric.attention.active {
          background:#faf0f2 !important;
        }

        .dashboardPage .executivePulseMetric > span {
          padding:0 !important;
          background:transparent !important;
          border:0 !important;
          color:#70778a !important;
          font-size:8px !important;
          letter-spacing:.7px !important;
        }

        .dashboardPage .executivePulseMetric:nth-child(2) > span {color:#6f5ca8!important}
        .dashboardPage .executivePulseMetric.profit > span {color:#4f9077!important}
        .dashboardPage .executivePulseMetric.money > span {color:#4d8994!important}
        .dashboardPage .executivePulseMetric.attention > span {color:#ad7d3f!important}
        .dashboardPage .executivePulseMetric.attention.active > span {color:#a76373!important}

        .dashboardPage :global(.businessKpi) {
          min-height:132px !important;
          border:1px solid rgba(255,255,255,.28) !important;
          box-shadow:0 11px 28px rgba(32,39,55,.10) !important;
        }

        .dashboardPage :global(.businessKpi.blue) {
          background:linear-gradient(135deg,#6e5bc2,#6f7fb8 54%,#5d9fb0) !important;
        }
        .dashboardPage :global(.businessKpi.gold) {
          background:linear-gradient(135deg,#b98949,#c5965b 54%,#b56f8e) !important;
        }
        .dashboardPage :global(.businessKpi.green) {
          background:linear-gradient(135deg,#4f927a,#55a088 54%,#5a99a2) !important;
        }
        .dashboardPage :global(.businessKpi.red) {
          background:linear-gradient(135deg,#a96686,#b9687f 54%,#bd795e) !important;
        }

        .dashboardPage :global(.businessKpi > div:not(.businessKpiMotion):not(.businessKpiPulse) > span) {
          padding:0 !important;
          border:0 !important;
          background:transparent !important;
          color:rgba(255,255,255,.78) !important;
          font-size:8px !important;
          letter-spacing:.8px !important;
          text-shadow:none !important;
        }

        .dashboardPage :global(.businessKpi strong) {
          color:#fff !important;
          font-size:28px !important;
          text-shadow:none !important;
        }

        .dashboardPage :global(.businessKpi small) {
          color:rgba(255,255,255,.74) !important;
          font-weight:600 !important;
        }

        .dashboardPage :global(.businessKpiIcon) {
          background:rgba(255,255,255,.10) !important;
          border-color:rgba(255,255,255,.28) !important;
          color:#f1dda0 !important;
          box-shadow:none !important;
        }

        .dashboardPage .todayOwnerProfitPanel {
          background:#fffdf9 !important;
          border-color:#e8e1d4 !important;
          box-shadow:0 10px 28px rgba(32,39,55,.06) !important;
        }

        .dashboardPage .todayProfitHeader h2 {
          color:#5f4b8b !important;
        }

        .dashboardPage .todayProfitHeader > div > span,
        .dashboardPage .todayProfitMetric > span {
          padding:0 !important;
          border:0 !important;
          background:transparent !important;
          color:#777d8c !important;
          font-size:8px !important;
        }

        .dashboardPage .todayProfitMetric {
          background:#fff !important;
          border-color:#e6e8ed !important;
          box-shadow:0 7px 18px rgba(32,39,55,.045) !important;
        }

        .dashboardPage .todayProfitMetric.heroMetric {background:#f4f1fb!important}
        .dashboardPage .todayProfitMetric:nth-child(2) {background:#eef7f2!important}
        .dashboardPage .todayProfitMetric:nth-child(3) {background:#eef6f8!important}
        .dashboardPage .todayProfitMetric:nth-child(4) {background:#fbf6ec!important}
        .dashboardPage .todayProfitMetric.warning {background:#faf0f4!important}
        .dashboardPage .todayProfitMetric.danger {background:#faf0f0!important}

        .dashboardPage .profitIntelligencePanel {
          background:
            linear-gradient(125deg,#3b2b54,#62529a 42%,#557f93 72%,#4f8c7d) !important;
          box-shadow:0 15px 38px rgba(39,35,66,.16) !important;
        }

        .dashboardPage .quickActionsPanel,
        .dashboardPage .panel,
        .dashboardPage .googleBusinessPanel {
          background:#fff !important;
          border-color:#e6e8ed !important;
          box-shadow:0 9px 24px rgba(32,39,55,.055) !important;
        }

        .dashboardPage :global(.quickAction) {
          min-height:108px !important;
          background:#fff !important;
          border-color:#e4e7ec !important;
          box-shadow:0 6px 16px rgba(32,39,55,.045) !important;
        }

        .dashboardPage :global(.quickAction:nth-child(8n+1)){background:#f5f3fb!important}
        .dashboardPage :global(.quickAction:nth-child(8n+2)){background:#f0f7f4!important}
        .dashboardPage :global(.quickAction:nth-child(8n+3)){background:#faf2f6!important}
        .dashboardPage :global(.quickAction:nth-child(8n+4)){background:#fbf6ed!important}
        .dashboardPage :global(.quickAction:nth-child(8n+5)){background:#f0f7f8!important}
        .dashboardPage :global(.quickAction:nth-child(8n+6)){background:#f2f3f9!important}
        .dashboardPage :global(.quickAction:nth-child(8n+7)){background:#faf2f2!important}
        .dashboardPage :global(.quickAction:nth-child(8n+8)){background:#f0f7f4!important}

        .dashboardPage :global(.quickActionIcon) {
          width:44px !important;
          height:44px !important;
          box-shadow:none !important;
        }

        .dashboardPage :global(.quickAction:nth-child(8n+1) .quickActionIcon){background:#7664b8!important}
        .dashboardPage :global(.quickAction:nth-child(8n+2) .quickActionIcon){background:#5b9a82!important}
        .dashboardPage :global(.quickAction:nth-child(8n+3) .quickActionIcon){background:#b46f98!important}
        .dashboardPage :global(.quickAction:nth-child(8n+4) .quickActionIcon){background:#b98949!important}
        .dashboardPage :global(.quickAction:nth-child(8n+5) .quickActionIcon){background:#5b929e!important}
        .dashboardPage :global(.quickAction:nth-child(8n+6) .quickActionIcon){background:#6f78a9!important}
        .dashboardPage :global(.quickAction:nth-child(8n+7) .quickActionIcon){background:#a96868!important}
        .dashboardPage :global(.quickAction:nth-child(8n+8) .quickActionIcon){background:#578f7c!important}

        .dashboardPage :global(.quickAction strong) {
          color:#273042 !important;
          font-size:11px !important;
        }

        .dashboardPage :global(.quickAction > span) {
          color:#7a8190 !important;
          font-size:8px !important;
        }

        .dashboardPage .sectionHeader span {
          padding:0 !important;
          background:transparent !important;
          color:#7766a8 !important;
          font-size:8px !important;
        }

        .dashboardPage .sectionHeader h2 {
          color:#293247 !important;
          font-size:16px !important;
        }

        .dashboardPage .compactList .compactRow {
          background:#fff !important;
          border-color:#e8eaee !important;
          box-shadow:none !important;
        }

        .dashboardPage .compactList .compactRow:nth-child(6n+1){box-shadow:inset 3px 0 #7c6ab8!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+2){box-shadow:inset 3px 0 #5f9c84!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+3){box-shadow:inset 3px 0 #b36f97!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+4){box-shadow:inset 3px 0 #b98c4d!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+5){box-shadow:inset 3px 0 #5d97a2!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+6){box-shadow:inset 3px 0 #707aaa!important}

        .dashboardPage .trendChart {
          background:
            linear-gradient(to bottom,rgba(87,156,168,.05) 1px,transparent 1px),
            #fafbfc !important;
          background-size:100% 25%,100% 100% !important;
        }

        .dashboardPage .trendBar {
          background:linear-gradient(180deg,#7766b0,#64859a 58%,#5f9984) !important;
          box-shadow:none !important;
        }

        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+1){background:#7564af!important}
        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+2){background:#5d9780!important}
        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+3){background:#ad6f91!important}
        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+4){background:#b58a4d!important}
        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+5){background:#5b929e!important}

        .dashboardPage .todayProfitOpenButton,
        .dashboardPage .profitOpenButton {
          background:linear-gradient(135deg,#6a58a4,#5e8f9b) !important;
          box-shadow:none !important;
        }


        /* ============================================================
           NCS DASHBOARD — PREMIUM BALANCED FINAL
           Soft color, high readability, luxury retail software feel.
           ============================================================ */

        .dashboardPage .hero {
          background:
            radial-gradient(circle at 88% -6%,rgba(233,211,135,.16),transparent 28%),
            radial-gradient(circle at 10% 110%,rgba(171,107,143,.13),transparent 31%),
            linear-gradient(120deg,#3a2f4b 0%,#5f5485 42%,#577b89 72%,#4f7f73 100%) !important;
          box-shadow:0 16px 38px rgba(35,33,54,.15) !important;
        }

        .dashboardPage .hero::after {
          color:rgba(255,255,255,.035) !important;
        }

        .dashboardPage .executivePulseLead {
          background:linear-gradient(135deg,#51466b,#6d6187) !important;
        }

        .dashboardPage .executivePulseStrip {
          box-shadow:0 8px 22px rgba(32,39,55,.055) !important;
        }

        /* Main KPI cards: retain color, lower saturation */
        .dashboardPage :global(.businessKpi.blue) {
          background:linear-gradient(135deg,#7668ad,#6f88a8 56%,#6799a1) !important;
        }

        .dashboardPage :global(.businessKpi.gold) {
          background:linear-gradient(135deg,#b58d5a,#c29a66 55%,#aa768e) !important;
        }

        .dashboardPage :global(.businessKpi.green) {
          background:linear-gradient(135deg,#5f8f7c,#639b87 55%,#65959a) !important;
        }

        .dashboardPage :global(.businessKpi.red) {
          background:linear-gradient(135deg,#a36f84,#b37582 55%,#b8876e) !important;
        }

        .dashboardPage :global(.businessKpi) {
          box-shadow:0 9px 24px rgba(32,39,55,.085) !important;
        }

        .dashboardPage :global(.businessKpiMotion span),
        .dashboardPage :global(.businessKpiPulse) {
          opacity:.16 !important;
        }

        /* Quick Actions: remove dark-purple blocks entirely */
        .dashboardPage :global(.quickAction) {
          min-height:104px !important;
          border-radius:18px !important;
          border:1px solid #e4e7ec !important;
          background:#fff !important;
          box-shadow:0 6px 16px rgba(32,39,55,.045) !important;
          padding:16px !important;
        }

        .dashboardPage :global(.quickAction:nth-child(8n+1)) {background:#f7f5fb!important}
        .dashboardPage :global(.quickAction:nth-child(8n+2)) {background:#f2f8f5!important}
        .dashboardPage :global(.quickAction:nth-child(8n+3)) {background:#faf4f7!important}
        .dashboardPage :global(.quickAction:nth-child(8n+4)) {background:#faf7f0!important}
        .dashboardPage :global(.quickAction:nth-child(8n+5)) {background:#f2f8f9!important}
        .dashboardPage :global(.quickAction:nth-child(8n+6)) {background:#f4f5f9!important}
        .dashboardPage :global(.quickAction:nth-child(8n+7)) {background:#faf4f4!important}
        .dashboardPage :global(.quickAction:nth-child(8n+8)) {background:#f2f8f5!important}

        .dashboardPage :global(.quickActionIcon) {
          width:42px !important;
          height:42px !important;
          border-radius:13px !important;
          box-shadow:none !important;
        }

        .dashboardPage :global(.quickAction:nth-child(8n+1) .quickActionIcon){background:#7664a3!important}
        .dashboardPage :global(.quickAction:nth-child(8n+2) .quickActionIcon){background:#5e927d!important}
        .dashboardPage :global(.quickAction:nth-child(8n+3) .quickActionIcon){background:#a86f8e!important}
        .dashboardPage :global(.quickAction:nth-child(8n+4) .quickActionIcon){background:#af8954!important}
        .dashboardPage :global(.quickAction:nth-child(8n+5) .quickActionIcon){background:#5e8f99!important}
        .dashboardPage :global(.quickAction:nth-child(8n+6) .quickActionIcon){background:#6e769e!important}
        .dashboardPage :global(.quickAction:nth-child(8n+7) .quickActionIcon){background:#a86e6e!important}
        .dashboardPage :global(.quickAction:nth-child(8n+8) .quickActionIcon){background:#5a8e7b!important}

        .dashboardPage :global(.quickAction strong) {
          color:#263044 !important;
          font-size:11px !important;
          font-weight:900 !important;
        }

        .dashboardPage :global(.quickAction > span) {
          color:#767e8d !important;
          font-size:8px !important;
        }

        /* Profit Intelligence: lighter, less purple-heavy */
        .dashboardPage .profitIntelligencePanel {
          background:
            radial-gradient(circle at 92% 0%,rgba(255,255,255,.08),transparent 28%),
            linear-gradient(125deg,#3e334e 0%,#5c5375 46%,#526f7b 74%,#4f766c 100%) !important;
          box-shadow:0 12px 30px rgba(35,33,54,.13) !important;
        }

        .dashboardPage .profitMetricCard {
          background:rgba(255,255,255,.075) !important;
          border-color:rgba(255,255,255,.12) !important;
        }

        .dashboardPage .profitMetricCard.highlight {
          background:rgba(92,153,126,.12) !important;
          border-color:rgba(119,183,153,.18) !important;
        }

        .dashboardPage .profitMetricCard.warning {
          background:rgba(181,139,78,.11) !important;
          border-color:rgba(205,163,98,.17) !important;
        }

        /* Visitors: remove dark-purple repetition */
        .dashboardPage .visitorMetrics .visitorMetric {
          background:#f7f8fa !important;
          border:1px solid #e5e8ed !important;
          color:#273042 !important;
          box-shadow:none !important;
        }

        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+1){border-top:3px solid #7664a3!important}
        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+2){border-top:3px solid #5e927d!important}
        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+3){border-top:3px solid #a86f8e!important}
        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+4){border-top:3px solid #af8954!important}
        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+5){border-top:3px solid #5e8f99!important}

        .dashboardPage .visitorMetric span {
          color:#7a8190 !important;
        }

        .dashboardPage .visitorMetric strong {
          color:#273042 !important;
        }

        /* Sales chart - elegant gold/teal rather than purple/yellow */
        .dashboardPage .trendBar {
          background:linear-gradient(180deg,#7b6c9d 0%,#6f8394 52%,#5f917d 100%) !important;
        }

        .dashboardPage .trendValue {
          color:#625680 !important;
        }

        /* Today's profit / panels */
        .dashboardPage .todayProfitHeader h2,
        .dashboardPage .sectionHeader h2 {
          color:#293247 !important;
        }

        .dashboardPage .todayProfitOpenButton,
        .dashboardPage .profitOpenButton {
          background:linear-gradient(135deg,#665a8e,#5c8993) !important;
        }

        .dashboardPage .googleConnectButton {
          background:linear-gradient(135deg,#5f789d,#5f8e78) !important;
        }

        .dashboardPage .googleRefreshButton {
          background:#f4f2f8 !important;
          color:#675a89 !important;
          border-color:#ddd8e7 !important;
        }

        /* soften gold micro-labels */
        .dashboardPage .sectionHeader > div > span,
        .dashboardPage .todayProfitHeader > div > span,
        .dashboardPage .hero > div > span {
          letter-spacing:.7px !important;
        }


        /* ============================================================
           NCS WEB DASHBOARD — MATCH MOBILE COMMAND DECK
           Deep premium accents + clean light cards.
           ============================================================ */

        .dashboardPage {
          background:
            radial-gradient(circle at 0% 0%,rgba(91,72,145,.04),transparent 22%),
            radial-gradient(circle at 100% 4%,rgba(65,115,132,.04),transparent 22%),
            linear-gradient(180deg,#f7f7f8 0%,#f3f4f6 52%,#f7f4ee 100%) !important;
          color:#20283a !important;
        }

        .dashboardPage .hero {
          border:1px solid rgba(255,255,255,.14) !important;
          border-radius:28px !important;
          background:
            radial-gradient(circle at 88% -10%,rgba(241,211,109,.12),transparent 28%),
            radial-gradient(circle at 8% 112%,rgba(171,88,141,.12),transparent 32%),
            linear-gradient(120deg,#2b1b49 0%,#493578 40%,#31516f 72%,#245d60 100%) !important;
          box-shadow:0 18px 42px rgba(28,25,46,.16) !important;
        }

        .dashboardPage .hero::after {
          color:rgba(255,255,255,.025) !important;
        }

        .dashboardPage .hero h1 {
          color:#fff !important;
          text-shadow:none !important;
        }

        .dashboardPage .hero p,
        .dashboardPage .hero small {
          color:rgba(255,255,255,.72) !important;
        }

        .dashboardPage .hero > div > span {
          color:#e7c96b !important;
        }

        .dashboardPage .refreshButton {
          background:rgba(255,255,255,.085) !important;
          border-color:rgba(255,255,255,.15) !important;
          color:#fff !important;
          box-shadow:none !important;
        }

        .dashboardPage :global(.newBillButton) {
          background:linear-gradient(135deg,#f2d56d,#e3bb53) !important;
          color:#2b1b49 !important;
          box-shadow:none !important;
        }

        .dashboardPage .executivePulseStrip {
          border:1px solid #e6e8ed !important;
          border-radius:24px !important;
          background:#fff !important;
          box-shadow:0 8px 22px rgba(32,39,55,.055) !important;
        }

        .dashboardPage .executivePulseLead {
          background:linear-gradient(135deg,#40325e,#5b4a7c) !important;
        }

        .dashboardPage .executivePulseMetric {
          background:#fafbfc !important;
          border-color:#e7e9ee !important;
          box-shadow:none !important;
        }

        .dashboardPage .executivePulseMetric:nth-child(2){background:#f6f4fa!important}
        .dashboardPage .executivePulseMetric.profit{background:#f2f7f4!important}
        .dashboardPage .executivePulseMetric.money{background:#f1f6f7!important}
        .dashboardPage .executivePulseMetric.attention{background:#faf6ed!important}
        .dashboardPage .executivePulseMetric.attention.active{background:#faf1f3!important}

        .dashboardPage .executivePulseMetric > span {
          background:transparent !important;
          border:0 !important;
          padding:0 !important;
          color:#7b8190 !important;
          font-size:8px !important;
        }

        /* MAIN KPI — premium dark cards with restrained edge tones */
        .dashboardPage :global(.businessKpi) {
          min-height:132px !important;
          border-radius:22px !important;
          border:1px solid rgba(255,255,255,.16) !important;
          box-shadow:0 11px 26px rgba(28,34,47,.10) !important;
          overflow:hidden !important;
        }

        .dashboardPage :global(.businessKpi.blue) {
          background:
            radial-gradient(circle at 90% 0%,rgba(255,255,255,.08),transparent 30%),
            linear-gradient(135deg,#342653,#4a3f73 55%,#405f78) !important;
        }

        .dashboardPage :global(.businessKpi.gold) {
          background:
            radial-gradient(circle at 90% 0%,rgba(255,255,255,.08),transparent 30%),
            linear-gradient(135deg,#5d4830,#745b3a 55%,#705066) !important;
        }

        .dashboardPage :global(.businessKpi.green) {
          background:
            radial-gradient(circle at 90% 0%,rgba(255,255,255,.08),transparent 30%),
            linear-gradient(135deg,#294d43,#356558 55%,#3f626b) !important;
        }

        .dashboardPage :global(.businessKpi.red) {
          background:
            radial-gradient(circle at 90% 0%,rgba(255,255,255,.08),transparent 30%),
            linear-gradient(135deg,#5b3449,#6c4152 55%,#70503e) !important;
        }

        .dashboardPage :global(.businessKpiMotion span),
        .dashboardPage :global(.businessKpiPulse) {
          opacity:.11 !important;
        }

        .dashboardPage :global(.businessKpiIcon) {
          width:48px !important;
          height:48px !important;
          border-radius:14px !important;
          border:1px solid rgba(255,255,255,.15) !important;
          background:rgba(255,255,255,.075) !important;
          color:#e6c969 !important;
          box-shadow:none !important;
        }

        .dashboardPage :global(.businessKpi > div:not(.businessKpiMotion):not(.businessKpiPulse) > span) {
          padding:0 !important;
          border:0 !important;
          background:transparent !important;
          color:rgba(255,255,255,.70) !important;
          font-size:8px !important;
          letter-spacing:.75px !important;
        }

        .dashboardPage :global(.businessKpi strong) {
          color:#fff !important;
          font-size:28px !important;
          text-shadow:none !important;
        }

        .dashboardPage :global(.businessKpi small) {
          color:rgba(255,255,255,.68) !important;
        }

        /* PROFIT SNAPSHOT — ivory light premium */
        .dashboardPage .todayOwnerProfitPanel {
          background:#fffdf8 !important;
          border:1px solid #e8e1d5 !important;
          box-shadow:0 8px 22px rgba(32,39,55,.05) !important;
        }

        .dashboardPage .todayProfitHeader h2 {
          color:#3f355b !important;
        }

        .dashboardPage .todayProfitHeader > div > span,
        .dashboardPage .todayProfitMetric > span {
          background:transparent !important;
          border:0 !important;
          padding:0 !important;
          color:#817b78 !important;
          font-size:8px !important;
        }

        .dashboardPage .todayProfitMetric {
          background:#fff !important;
          border:1px solid #e6e8ed !important;
          box-shadow:none !important;
        }

        .dashboardPage .todayProfitMetric.heroMetric {background:#f5f2fa!important}
        .dashboardPage .todayProfitMetric:nth-child(2) {background:#f3f7f4!important}
        .dashboardPage .todayProfitMetric:nth-child(3) {background:#f2f6f7!important}
        .dashboardPage .todayProfitMetric:nth-child(4) {background:#faf7ef!important}
        .dashboardPage .todayProfitMetric.warning {background:#faf2f5!important}
        .dashboardPage .todayProfitMetric.danger {background:#faf2f2!important}

        .dashboardPage .todayProfitOpenButton,
        .dashboardPage .profitOpenButton {
          background:linear-gradient(135deg,#4e426d,#476f7a) !important;
          color:#fff !important;
          box-shadow:none !important;
        }

        /* PROFIT INTELLIGENCE — deep deck, not purple flood */
        .dashboardPage .profitIntelligencePanel {
          background:
            radial-gradient(circle at 94% 0%,rgba(255,255,255,.06),transparent 28%),
            linear-gradient(125deg,#2c203e 0%,#41365a 46%,#344e60 74%,#2e5b55 100%) !important;
          box-shadow:0 12px 30px rgba(28,25,46,.13) !important;
        }

        .dashboardPage .profitMetricCard {
          background:rgba(255,255,255,.055) !important;
          border-color:rgba(255,255,255,.10) !important;
        }

        .dashboardPage .profitMetricCard.highlight {
          background:rgba(72,123,102,.11) !important;
          border-color:rgba(108,160,136,.16) !important;
        }

        .dashboardPage .profitMetricCard.warning {
          background:rgba(147,113,67,.10) !important;
          border-color:rgba(184,146,89,.15) !important;
        }

        /* QUICK ACTIONS — match mobile clarity: light cards + small colored icon */
        .dashboardPage .quickActionsPanel,
        .dashboardPage .panel,
        .dashboardPage .googleBusinessPanel {
          background:#fff !important;
          border:1px solid #e6e8ed !important;
          box-shadow:0 8px 22px rgba(32,39,55,.045) !important;
        }

        .dashboardPage :global(.quickAction) {
          min-height:106px !important;
          padding:15px !important;
          border-radius:18px !important;
          border:1px solid #e4e7ec !important;
          background:#fff !important;
          box-shadow:none !important;
        }

        .dashboardPage :global(.quickAction:nth-child(8n+1)){background:#f7f5fa!important}
        .dashboardPage :global(.quickAction:nth-child(8n+2)){background:#f3f7f5!important}
        .dashboardPage :global(.quickAction:nth-child(8n+3)){background:#faf5f7!important}
        .dashboardPage :global(.quickAction:nth-child(8n+4)){background:#faf7f1!important}
        .dashboardPage :global(.quickAction:nth-child(8n+5)){background:#f3f7f8!important}
        .dashboardPage :global(.quickAction:nth-child(8n+6)){background:#f4f5f8!important}
        .dashboardPage :global(.quickAction:nth-child(8n+7)){background:#faf4f4!important}
        .dashboardPage :global(.quickAction:nth-child(8n+8)){background:#f3f7f5!important}

        .dashboardPage :global(.quickActionIcon) {
          width:42px !important;
          height:42px !important;
          border-radius:13px !important;
          box-shadow:none !important;
        }

        .dashboardPage :global(.quickAction:nth-child(8n+1) .quickActionIcon){background:#655492!important}
        .dashboardPage :global(.quickAction:nth-child(8n+2) .quickActionIcon){background:#4f8472!important}
        .dashboardPage :global(.quickAction:nth-child(8n+3) .quickActionIcon){background:#94617e!important}
        .dashboardPage :global(.quickAction:nth-child(8n+4) .quickActionIcon){background:#9a774a!important}
        .dashboardPage :global(.quickAction:nth-child(8n+5) .quickActionIcon){background:#4d7d89!important}
        .dashboardPage :global(.quickAction:nth-child(8n+6) .quickActionIcon){background:#626a92!important}
        .dashboardPage :global(.quickAction:nth-child(8n+7) .quickActionIcon){background:#956262!important}
        .dashboardPage :global(.quickAction:nth-child(8n+8) .quickActionIcon){background:#4f806f!important}

        .dashboardPage :global(.quickAction strong) {
          color:#273042 !important;
          font-size:11px !important;
          font-weight:900 !important;
        }

        .dashboardPage :global(.quickAction > span) {
          color:#7a8190 !important;
          font-size:8px !important;
        }

        /* SALES TREND — clean blue/teal chart */
        .dashboardPage .trendChart {
          background:
            linear-gradient(to bottom,rgba(78,103,128,.05) 1px,transparent 1px),
            #fafbfc !important;
          background-size:100% 25%,100% 100% !important;
        }

        .dashboardPage .trendBar {
          background:linear-gradient(180deg,#655492 0%,#527383 52%,#4f806f 100%) !important;
          box-shadow:none !important;
        }

        .dashboardPage .trendValue {
          color:#55486f !important;
        }

        /* ALERT/LIST cards */
        .dashboardPage .compactList .compactRow {
          background:#fff !important;
          border-color:#e8eaee !important;
          box-shadow:none !important;
        }

        .dashboardPage .compactList .compactRow:nth-child(6n+1){box-shadow:inset 3px 0 #655492!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+2){box-shadow:inset 3px 0 #4f8472!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+3){box-shadow:inset 3px 0 #94617e!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+4){box-shadow:inset 3px 0 #9a774a!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+5){box-shadow:inset 3px 0 #4d7d89!important}
        .dashboardPage .compactList .compactRow:nth-child(6n+6){box-shadow:inset 3px 0 #626a92!important}

        /* VISITORS — light, not purple blocks */
        .dashboardPage .visitorMetrics .visitorMetric {
          background:#f7f8fa !important;
          border:1px solid #e5e8ed !important;
          color:#273042 !important;
          box-shadow:none !important;
        }

        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+1){border-top:3px solid #655492!important}
        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+2){border-top:3px solid #4f8472!important}
        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+3){border-top:3px solid #94617e!important}
        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+4){border-top:3px solid #9a774a!important}
        .dashboardPage .visitorMetrics .visitorMetric:nth-child(5n+5){border-top:3px solid #4d7d89!important}

        .dashboardPage .visitorMetric span { color:#7a8190 !important; }
        .dashboardPage .visitorMetric strong { color:#273042 !important; }

        .dashboardPage .sectionHeader span {
          background:transparent !important;
          padding:0 !important;
          color:#76655e !important;
          font-size:8px !important;
        }

        .dashboardPage .sectionHeader h2 {
          color:#293247 !important;
        }

        .dashboardPage .googleConnectButton {
          background:linear-gradient(135deg,#566b91,#527b68) !important;
          color:#fff !important;
        }

        .dashboardPage .googleRefreshButton {
          background:#f4f2f7 !important;
          color:#625779 !important;
          border-color:#ddd9e5 !important;
        }


        /* ============================================================
           NCS DASHBOARD — NO GOLD LABELS / READABILITY FINAL
           Gold remains only as a small brand accent, not as dashboard text.
           ============================================================ */

        /* Hero eyebrow: soft ivory/lavender instead of gold */
        .dashboardPage .hero > div > span {
          color:#D8D1EA !important;
        }

        /* Executive pulse tiny headings */
        .dashboardPage .executivePulseLead > span {
          color:#CFC5E8 !important;
        }

        .dashboardPage .executivePulseMetric > span {
          color:#687084 !important;
        }

        .dashboardPage .executivePulseMetric:nth-child(2) > span {color:#665A89!important}
        .dashboardPage .executivePulseMetric.profit > span {color:#4F806F!important}
        .dashboardPage .executivePulseMetric.money > span {color:#4D7D89!important}
        .dashboardPage .executivePulseMetric.attention > span {color:#9A774A!important}
        .dashboardPage .executivePulseMetric.attention.active > span {color:#94617E!important}

        /* Main KPI names: soft white, never gold */
        .dashboardPage :global(.businessKpi > div:not(.businessKpiMotion):not(.businessKpiPulse) > span) {
          color:rgba(255,255,255,.82) !important;
          font-size:8px !important;
          font-weight:900 !important;
        }

        /* Today's profit section */
        .dashboardPage .todayProfitHeader > div > span {
          color:#665A89 !important;
        }

        .dashboardPage .todayProfitMetric > span {
          color:#687084 !important;
        }

        .dashboardPage .todayProfitMetric.heroMetric > span {color:#665A89!important}
        .dashboardPage .todayProfitMetric:nth-child(2) > span {color:#4F806F!important}
        .dashboardPage .todayProfitMetric:nth-child(3) > span {color:#4D7D89!important}
        .dashboardPage .todayProfitMetric:nth-child(4) > span {color:#9A774A!important}
        .dashboardPage .todayProfitMetric.warning > span {color:#94617E!important}
        .dashboardPage .todayProfitMetric.danger > span {color:#956262!important}

        /* Fix all MiniKpi values/names which were nearly invisible */
        .dashboardPage .secondaryKpis :global(.miniKpi > span),
        .dashboardPage .catalogueKpis :global(.miniKpi > span) {
          color:#665A89 !important;
          font-size:7.5px !important;
          font-weight:950 !important;
          letter-spacing:.35px !important;
        }

        .dashboardPage .secondaryKpis :global(.miniKpi > strong),
        .dashboardPage .catalogueKpis :global(.miniKpi > strong) {
          color:#273042 !important;
          font-size:16px !important;
          font-weight:950 !important;
          opacity:1 !important;
        }

        .dashboardPage .secondaryKpis :global(.miniKpi > small),
        .dashboardPage .catalogueKpis :global(.miniKpi > small) {
          color:#7A8190 !important;
          opacity:1 !important;
        }

        .dashboardPage .secondaryKpis :global(.miniKpi:nth-child(6n+1) > span),
        .dashboardPage .catalogueKpis :global(.miniKpi:nth-child(6n+1) > span) {color:#665A89!important}
        .dashboardPage .secondaryKpis :global(.miniKpi:nth-child(6n+2) > span),
        .dashboardPage .catalogueKpis :global(.miniKpi:nth-child(6n+2) > span) {color:#4F806F!important}
        .dashboardPage .secondaryKpis :global(.miniKpi:nth-child(6n+3) > span),
        .dashboardPage .catalogueKpis :global(.miniKpi:nth-child(6n+3) > span) {color:#94617E!important}
        .dashboardPage .secondaryKpis :global(.miniKpi:nth-child(6n+4) > span),
        .dashboardPage .catalogueKpis :global(.miniKpi:nth-child(6n+4) > span) {color:#9A774A!important}
        .dashboardPage .secondaryKpis :global(.miniKpi:nth-child(6n+5) > span),
        .dashboardPage .catalogueKpis :global(.miniKpi:nth-child(6n+5) > span) {color:#4D7D89!important}
        .dashboardPage .secondaryKpis :global(.miniKpi:nth-child(6n+6) > span),
        .dashboardPage .catalogueKpis :global(.miniKpi:nth-child(6n+6) > span) {color:#626A92!important}

        /* Profit intelligence labels: lavender/teal on dark deck */
        .dashboardPage .profitIntelligencePanel > div > span,
        .dashboardPage .profitMetricCard span {
          color:#D4CCE8 !important;
        }

        .dashboardPage .profitMetricCard.highlight span {
          color:#A9D4C2 !important;
        }

        .dashboardPage .profitMetricCard.warning span {
          color:#D6B98A !important;
        }

        /* All ordinary panel section-eyebrows become muted violet/slate */
        .dashboardPage .sectionHeader span {
          color:#665A89 !important;
        }

        /* Alert / visitor / order labels should be dark and readable */
        .dashboardPage .compactRow span,
        .dashboardPage .popularPages span,
        .dashboardPage .googleBusinessPanel span {
          color:#687084;
        }

        /* Keep gold only in actual brand/action accents, not information labels */
        .dashboardPage .todayProfitHeader h2,
        .dashboardPage .sectionHeader h2 {
          color:#293247 !important;
        }





        /* NCS EXECUTIVE COMMAND DECK 2.0 — visual-only upgrade */
        .dashboardPage.ncsAdvancedDashboard {
          --mx-ink:#071b35;
          --mx-violet:#0a2e73;
          --mx-cyan:#16a6a1;
          --mx-pink:#d4af37;
          --mx-gold:#d4af37;
          --mx-green:#159b75;
          color:#10233f;
          background:
            radial-gradient(ellipse at 82% 0%,rgba(16,166,161,.075),transparent 32%),
            radial-gradient(ellipse at 8% 16%,rgba(212,175,55,.08),transparent 26%),
            linear-gradient(180deg,#f8fbff 0%,#f2f6fa 55%,#fbf8ef 100%) !important;
        }
        .dashboardPage .hero {
          min-height:190px;
          padding:30px 34px !important;
          border:1px solid rgba(212,175,55,.48) !important;
          border-radius:28px !important;
          background:
            radial-gradient(circle at 84% 18%,rgba(22,166,161,.28),transparent 25%),
            radial-gradient(circle at 12% 115%,rgba(212,175,55,.20),transparent 34%),
            linear-gradient(115deg,#061a38 0%,#0a2e73 54%,#075b62 100%) !important;
          box-shadow:0 24px 60px rgba(7,35,76,.19),inset 0 1px 0 rgba(255,255,255,.16) !important;
        }
        .dashboardPage .hero h1 {
          font-size:clamp(34px,3.6vw,50px) !important;
          letter-spacing:-1.8px !important;
        }
        .dashboardPage .heroActions { gap:9px !important; }
        .dashboardPage .heroActions button,
        .dashboardPage .heroActions a {
          min-height:44px;
          border-radius:13px !important;
          transition:transform .2s ease,box-shadow .2s ease,filter .2s ease !important;
        }
        .dashboardPage .heroActions button:hover,
        .dashboardPage .heroActions a:hover {
          transform:translateY(-2px);
          box-shadow:0 12px 24px rgba(0,0,0,.18);
          filter:brightness(1.06);
        }
        .dashboardPage .ncsMatrixField {
          min-height:390px;
          border:1px solid rgba(212,175,55,.34) !important;
          border-radius:30px !important;
          background:
            radial-gradient(circle at 50% 48%,rgba(17,120,139,.30),transparent 26%),
            radial-gradient(circle at 12% 12%,rgba(212,175,55,.15),transparent 25%),
            radial-gradient(circle at 90% 88%,rgba(20,160,133,.16),transparent 27%),
            linear-gradient(135deg,#071a38 0%,#0b2c59 48%,#064b54 100%) !important;
          box-shadow:0 26px 62px rgba(8,33,70,.18),inset 0 1px 0 rgba(255,255,255,.12) !important;
        }
        .dashboardPage .ncsMatrixBackdrop {
          opacity:.78;
          background:
            linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px),
            linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px);
          background-size:32px 32px;
        }
        .dashboardPage .ncsMatrixRing { border-color:rgba(212,175,55,.20); }
        .dashboardPage .ncsMatrixHeader { padding:22px 24px 0; }
        .dashboardPage .ncsMatrixHeader span {
          color:#e8c75e !important;
          font-size:9px;
          letter-spacing:1.7px;
        }
        .dashboardPage .ncsMatrixHeader strong {
          color:#fff;
          font-size:21px;
          letter-spacing:-.55px;
        }
        .dashboardPage .ncsMatrixHeader small { color:rgba(238,247,255,.68);font-size:10px; }
        .dashboardPage .ncsMatrixCore {
          width:184px;height:184px;
          border:1px solid rgba(232,199,94,.60);
          background:
            radial-gradient(circle at 50% 25%,rgba(255,255,255,.22),transparent 34%),
            linear-gradient(145deg,#0e7890 0%,#0a2e73 58%,#082b43 100%);
          box-shadow:0 0 0 9px rgba(212,175,55,.07),0 0 0 20px rgba(22,166,161,.055),0 25px 58px rgba(0,0,0,.42),inset 0 1px 0 rgba(255,255,255,.28);
        }
        .dashboardPage .ncsMatrixCore small { color:#f0d77e;font-size:8px; }
        .dashboardPage .ncsMatrixCore strong { font-size:28px;letter-spacing:-1.2px; }
        .dashboardPage .ncsMatrixCore p { color:rgba(255,255,255,.78);font-size:8px; }
        .dashboardPage .ncsMatrixCoreStatus { color:#aaf4d2;font-size:8px; }
        .dashboardPage .ncsMatrixNode {
          width:238px;min-height:82px;padding:13px 15px;
          border:1px solid rgba(255,255,255,.20);
          border-radius:19px;
          background:linear-gradient(135deg,rgba(255,255,255,.13),rgba(255,255,255,.055));
          box-shadow:0 16px 34px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.14);
          backdrop-filter:blur(18px);
        }
        .dashboardPage .ncsMatrixNode:hover {
          transform:translateY(-5px) scale(1.025);
          border-color:rgba(232,199,94,.70);
          background:linear-gradient(135deg,rgba(255,255,255,.19),rgba(255,255,255,.085));
          box-shadow:0 22px 42px rgba(0,0,0,.30),0 0 0 3px rgba(212,175,55,.08);
        }
        .dashboardPage .ncsMatrixNodeIcon {
          width:46px;height:46px;border-radius:15px;
          border:1px solid rgba(255,255,255,.22);
          box-shadow:0 9px 22px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.18);
        }
        .dashboardPage .ncsMatrixNode small { color:#e9d58c;font-size:7px;letter-spacing:1.15px; }
        .dashboardPage .ncsMatrixNode strong { font-size:11px;letter-spacing:.05px; }
        .dashboardPage .ncsMatrixNode b { color:rgba(245,250,255,.82);font-size:8px; }
        .dashboardPage .ncsMatrixNodeSales { --node:#315fce; }
        .dashboardPage .ncsMatrixNodeStock { --node:#159b75; }
        .dashboardPage .ncsMatrixNodeCustomer { --node:#c04d89; }
        .dashboardPage .ncsMatrixNodeFinance { --node:#c18a27; }
        .dashboardPage .ncsMatrixNodeProfit { --node:#078f9f; }
        .dashboardPage .ncsMatrixNodeWeb { --node:#526da8; }
        .dashboardPage .executivePulseStrip {
          border:1px solid rgba(10,46,115,.11) !important;
          border-radius:24px !important;
          background:linear-gradient(145deg,rgba(255,255,255,.97),rgba(247,250,252,.94)) !important;
          box-shadow:0 18px 44px rgba(8,39,78,.085),inset 0 1px 0 #fff !important;
        }
        .dashboardPage .executivePulseLead {
          border-right:1px solid rgba(10,46,115,.10);
        }
        .dashboardPage .executivePulseLead > span,
        .dashboardPage .executivePulseMetric > span {
          color:#8a6a18 !important;
          letter-spacing:1.1px;
          font-weight:900;
        }
        .dashboardPage .executivePulseLead > strong { color:#0a2e73 !important; }
        .dashboardPage .executivePulseMetric > strong {
          color:#0a2e73 !important;
          letter-spacing:-.8px;
          font-variant-numeric:tabular-nums;
        }
        .dashboardPage .executivePulseMetric.profit > strong { color:#087a60 !important; }
        .dashboardPage .executivePulseMetric small { color:#69788b !important; }
        .dashboardPage .primaryKpis > *,
        .dashboardPage .panel,
        .dashboardPage .todayOwnerProfitPanel,
        .dashboardPage .profitIntelligencePanel,
        .dashboardPage .googleBusinessPanel,
        .dashboardPage .quickActionsPanel,
        .dashboardPage .visitorSummaryPanel {
          border:1px solid rgba(10,46,115,.10) !important;
          border-radius:20px !important;
          background:rgba(255,255,255,.94) !important;
          box-shadow:0 14px 36px rgba(8,39,78,.065),inset 0 1px 0 #fff !important;
        }
        .dashboardPage .primaryKpis > * { transition:transform .22s ease,box-shadow .22s ease,border-color .22s ease; }
        .dashboardPage .primaryKpis > *:hover {
          transform:translateY(-5px);
          border-color:rgba(212,175,55,.45) !important;
          box-shadow:0 22px 44px rgba(8,39,78,.12) !important;
        }
        @media(max-width:1100px) {
          .dashboardPage .hero { padding:24px !important; }
          .dashboardPage .ncsMatrixField { min-height:auto; }
          .dashboardPage .ncsMatrixNode { width:auto; }
          .dashboardPage .executivePulseLead { border-right:0; }
        }
        @media(max-width:720px) {
          .dashboardPage .hero { border-radius:20px !important;padding:22px 18px !important; }
          .dashboardPage .hero h1 { font-size:32px !important; }
          .dashboardPage .ncsMatrixField { border-radius:22px !important; }
          .dashboardPage .ncsMatrixHeader { padding:18px 18px 0; }
        }
        @media(prefers-reduced-motion:reduce) {
          .dashboardPage .ncsMatrixCorePulse,
          .dashboardPage .ncsMatrixRingOne { animation:none !important; }
          .dashboardPage .ncsMatrixNode,
          .dashboardPage .heroActions button,
          .dashboardPage .heroActions a { transition:none !important; }
        }

        /* NCS COMMAND DECK — full visual system replacement */
        .dashboardPage.ncsAdvancedDashboard {
          isolation:isolate !important; position:relative !important;
          padding:clamp(12px,2vw,30px) !important; gap:18px !important;
          color:#eaf2ff !important;
          background:
            radial-gradient(ellipse at 50% -15%,rgba(20,143,168,.22),transparent 42%),
            radial-gradient(ellipse at 100% 30%,rgba(10,46,115,.32),transparent 34%),
            linear-gradient(145deg,#050d1b 0%,#09172b 48%,#07101e 100%) !important;
          min-height:100vh !important;
        }
        .dashboardPage.ncsAdvancedDashboard:before {
          content:""; position:absolute; inset:0; z-index:-1; pointer-events:none;
          opacity:.16; background-image:linear-gradient(rgba(127,180,220,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(127,180,220,.12) 1px,transparent 1px);
          background-size:34px 34px;
          mask-image:linear-gradient(to bottom,black,transparent 86%);
        }
        .dashboardPage.ncsAdvancedDashboard .hero {
          min-height:230px !important; padding:clamp(22px,3vw,42px) !important;
          border:1px solid rgba(212,175,55,.42) !important; border-radius:26px !important;
          background:linear-gradient(115deg,rgba(5,17,38,.98),rgba(8,45,91,.94) 58%,rgba(5,83,91,.88)) !important;
          box-shadow:0 28px 75px rgba(0,0,0,.35),inset 0 1px rgba(255,255,255,.12) !important;
          overflow:hidden !important;
        }
        .dashboardPage.ncsAdvancedDashboard .hero h1 { color:#fff !important;font-size:clamp(34px,4vw,58px) !important;letter-spacing:-2px !important;font-weight:950 !important; }
        .dashboardPage.ncsAdvancedDashboard .hero p { color:#b8cbe1 !important;font-size:14px !important;max-width:650px; }
        .dashboardPage.ncsAdvancedDashboard .hero>div>span { color:#e5c76b !important;letter-spacing:2px !important;font-size:10px !important;font-weight:900 !important; }
        .dashboardPage.ncsAdvancedDashboard .hero small { color:#9eb6ce !important; }
        .dashboardPage.ncsAdvancedDashboard .heroActions button,
        .dashboardPage.ncsAdvancedDashboard .heroActions a {
          border:1px solid rgba(212,175,55,.42) !important;border-radius:12px !important;
          background:rgba(255,255,255,.09) !important;color:#f5f8ff !important;
          padding:12px 16px !important;min-height:44px !important;font-weight:850 !important;
        }
        .dashboardPage.ncsAdvancedDashboard .heroActions .newBillButton {
          background:linear-gradient(135deg,#d4af37,#f1d77e) !important;color:#10213a !important;border:0 !important;
        }
        .dashboardPage.ncsAdvancedDashboard .ncsMatrixField {
          min-height:340px !important;border-radius:24px !important;
          border:1px solid rgba(58,177,196,.35) !important;
          background:linear-gradient(135deg,#071a32,#0a2b49 60%,#073b43) !important;
          box-shadow:0 22px 60px rgba(0,0,0,.28) !important;overflow:hidden !important;
        }
        .dashboardPage.ncsAdvancedDashboard .ncsMatrixHeader strong {color:#f4f8ff !important;font-size:22px !important;}
        .dashboardPage.ncsAdvancedDashboard .ncsMatrixHeader span {color:#e2c66b !important;letter-spacing:2px !important;}
        .dashboardPage.ncsAdvancedDashboard .ncsMatrixHeader small {color:#9bb4cc !important;}
        .dashboardPage.ncsAdvancedDashboard .ncsMatrixCore {border:1px solid rgba(212,175,55,.7) !important;background:radial-gradient(circle at 35% 25%,#1d9bb0,#0a2e73 65%,#06162c) !important;box-shadow:0 0 0 10px rgba(36,174,185,.08),0 0 55px rgba(31,190,205,.3) !important;}
        .dashboardPage.ncsAdvancedDashboard .ncsMatrixNode {border:1px solid rgba(163,207,229,.25) !important;background:rgba(8,24,46,.78) !important;backdrop-filter:blur(14px);box-shadow:0 15px 35px rgba(0,0,0,.25) !important;}
        .dashboardPage.ncsAdvancedDashboard .ncsMatrixNode strong {color:#fff !important;}
        .dashboardPage.ncsAdvancedDashboard .ncsMatrixNode b {color:#a9c5da !important;}
        .dashboardPage.ncsAdvancedDashboard .executivePulseStrip {
          display:grid !important;grid-template-columns:repeat(4,minmax(0,1fr)) !important;gap:0 !important;
          border:1px solid rgba(74,161,193,.32) !important;border-radius:22px !important;
          background:linear-gradient(135deg,#0b1d34,#102b48) !important;
          box-shadow:0 22px 55px rgba(0,0,0,.28) !important;overflow:hidden !important;
        }
        .dashboardPage.ncsAdvancedDashboard .executivePulseLead,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric {
          padding:20px !important;border-right:1px solid rgba(141,184,211,.13) !important;border-bottom:1px solid rgba(141,184,211,.13) !important;
          background:transparent !important;min-width:0 !important;
        }
        .dashboardPage.ncsAdvancedDashboard .executivePulseLead>span,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric>span {color:#d8bb62 !important;font-size:9px !important;letter-spacing:1.5px !important;}
        .dashboardPage.ncsAdvancedDashboard .executivePulseLead>strong {color:#f4f8ff !important;font-size:19px !important;}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric>strong {color:#fff !important;font-size:clamp(18px,2vw,27px) !important;font-variant-numeric:tabular-nums;}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric small {color:#94aec7 !important;}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis {display:grid !important;grid-template-columns:repeat(4,minmax(0,1fr)) !important;gap:13px !important;}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>*,
        .dashboardPage.ncsAdvancedDashboard .panel,
        .dashboardPage.ncsAdvancedDashboard .todayOwnerProfitPanel,
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel,
        .dashboardPage.ncsAdvancedDashboard .googleBusinessPanel,
        .dashboardPage.ncsAdvancedDashboard .quickActionsPanel,
        .dashboardPage.ncsAdvancedDashboard .visitorSummaryPanel {
          color:#e9f2ff !important;border:1px solid rgba(91,155,191,.24) !important;border-radius:20px !important;
          background:linear-gradient(145deg,rgba(14,34,57,.98),rgba(9,25,44,.98)) !important;
          box-shadow:0 18px 42px rgba(0,0,0,.24),inset 0 1px rgba(255,255,255,.045) !important;
        }
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>* {padding:18px !important;min-height:112px !important;}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis strong,
        .dashboardPage.ncsAdvancedDashboard .primaryKpis b {color:#fff !important;}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis span,
        .dashboardPage.ncsAdvancedDashboard .primaryKpis small {color:#9db4cb !important;}
        .dashboardPage.ncsAdvancedDashboard .analyticsGrid,
        .dashboardPage.ncsAdvancedDashboard .detailGrid,
        .dashboardPage.ncsAdvancedDashboard .commerceGrid {gap:16px !important;}
        .dashboardPage.ncsAdvancedDashboard .sectionHeader h2,
        .dashboardPage.ncsAdvancedDashboard .todayProfitHeader h2 {color:#f3f7ff !important;font-size:20px !important;}
        .dashboardPage.ncsAdvancedDashboard .sectionHeader span,
        .dashboardPage.ncsAdvancedDashboard .todayProfitHeader span {color:#d7b95b !important;letter-spacing:1.5px !important;}
        .dashboardPage.ncsAdvancedDashboard .sectionHeader p,
        .dashboardPage.ncsAdvancedDashboard .todayProfitHeader p {color:#9eb4ca !important;}
        .dashboardPage.ncsAdvancedDashboard .compactRow,
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard,
        .dashboardPage.ncsAdvancedDashboard .todayProfitMetric,
        .dashboardPage.ncsAdvancedDashboard .miniKpi {
          background:rgba(255,255,255,.045) !important;border:1px solid rgba(131,178,207,.13) !important;color:#edf5ff !important;
        }
        .dashboardPage.ncsAdvancedDashboard .compactRow strong,
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard strong,
        .dashboardPage.ncsAdvancedDashboard .todayProfitMetric strong,
        .dashboardPage.ncsAdvancedDashboard .miniKpi strong {color:#fff !important;}
        .dashboardPage.ncsAdvancedDashboard .compactRow span,
        .dashboardPage.ncsAdvancedDashboard .compactRow small,
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard small,
        .dashboardPage.ncsAdvancedDashboard .todayProfitMetric small {color:#9eb4ca !important;}
        .dashboardPage.ncsAdvancedDashboard .trendChart,
        .dashboardPage.ncsAdvancedDashboard .salesCandleStage {background-color:#08192d !important;border-radius:15px !important;}
        .dashboardPage.ncsAdvancedDashboard .trendValue,
        .dashboardPage.ncsAdvancedDashboard .trendColumn span {color:#b9cce0 !important;}
        .dashboardPage.ncsAdvancedDashboard .todayProfitMetric span,
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard span {color:#d7bf72 !important;}
        .dashboardPage.ncsAdvancedDashboard a {color:#82d5e1;}
        .dashboardPage.ncsAdvancedDashboard .panel a,
        .dashboardPage.ncsAdvancedDashboard .sectionHeader a {color:#e5c76b !important;}
        .dashboardPage.ncsAdvancedDashboard select {background:#102b48 !important;color:#f2f7ff !important;border:1px solid rgba(133,190,218,.3) !important;border-radius:10px !important;padding:9px 12px !important;}
        .dashboardPage.ncsAdvancedDashboard button {cursor:pointer;}
        .dashboardPage.ncsAdvancedDashboard .error,
        .dashboardPage.ncsAdvancedDashboard [role="alert"] {color:#ffb6a9 !important;}
        @media(max-width:1000px) {
          .dashboardPage.ncsAdvancedDashboard .executivePulseStrip {grid-template-columns:repeat(2,minmax(0,1fr)) !important;}
          .dashboardPage.ncsAdvancedDashboard .primaryKpis {grid-template-columns:repeat(2,minmax(0,1fr)) !important;}
        }
        @media(max-width:680px) {
          .dashboardPage.ncsAdvancedDashboard {padding:10px !important;gap:12px !important;}
          .dashboardPage.ncsAdvancedDashboard .hero {min-height:0 !important;padding:22px 17px !important;border-radius:19px !important;}
          .dashboardPage.ncsAdvancedDashboard .hero h1 {font-size:32px !important;}
          .dashboardPage.ncsAdvancedDashboard .executivePulseStrip {grid-template-columns:1fr 1fr !important;}
          .dashboardPage.ncsAdvancedDashboard .executivePulseLead,
          .dashboardPage.ncsAdvancedDashboard .executivePulseMetric {padding:13px !important;}
          .dashboardPage.ncsAdvancedDashboard .primaryKpis {grid-template-columns:1fr 1fr !important;gap:9px !important;}
          .dashboardPage.ncsAdvancedDashboard .primaryKpis>* {padding:13px !important;min-height:95px !important;}
          .dashboardPage.ncsAdvancedDashboard .analyticsGrid,
          .dashboardPage.ncsAdvancedDashboard .detailGrid,
          .dashboardPage.ncsAdvancedDashboard .commerceGrid {grid-template-columns:1fr !important;}
          .dashboardPage.ncsAdvancedDashboard .ncsMatrixField {min-height:0 !important;border-radius:19px !important;}
        }
        
        /* NCS BUSINESS DASHBOARD — clean retail-first visual redesign */
        .dashboardPage.ncsAdvancedDashboard {
          background:linear-gradient(180deg,#f4f7ff 0%,#f8f9fc 42%,#f5f7fb 100%) !important;
          color:#172554 !important;padding:26px !important;gap:22px !important;
          font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif !important;
        }
        .dashboardPage.ncsAdvancedDashboard:before {display:none !important;}
        .dashboardPage.ncsAdvancedDashboard .hero {
          min-height:190px !important;padding:30px 34px !important;border:0 !important;border-radius:24px !important;
          background:linear-gradient(112deg,#082d73 0%,#1748a8 48%,#6845c5 100%) !important;
          box-shadow:0 18px 42px rgba(28,61,139,.18) !important;
        }
        .dashboardPage.ncsAdvancedDashboard .hero:before,
        .dashboardPage.ncsAdvancedDashboard .hero:after {display:none !important;}
        .dashboardPage.ncsAdvancedDashboard .hero h1 {font-size:clamp(30px,3.2vw,44px) !important;letter-spacing:-1.2px !important;font-weight:850 !important;}
        .dashboardPage.ncsAdvancedDashboard .hero p {font-size:14px !important;color:#e2eaff !important;}
        .dashboardPage.ncsAdvancedDashboard .hero>div>span {color:#ffdf83 !important;letter-spacing:1.6px !important;}
        .dashboardPage.ncsAdvancedDashboard .heroActions {gap:9px !important;}
        .dashboardPage.ncsAdvancedDashboard .heroActions button,
        .dashboardPage.ncsAdvancedDashboard .heroActions a {
          border:1px solid rgba(255,255,255,.28) !important;border-radius:11px !important;
          background:rgba(255,255,255,.13) !important;color:#fff !important;padding:10px 14px !important;
          box-shadow:none !important;font-weight:750 !important;
        }
        .dashboardPage.ncsAdvancedDashboard .heroActions .newBillButton {
          background:#ffd56a !important;color:#172554 !important;border:0 !important;
          box-shadow:0 7px 18px rgba(20,25,70,.18) !important;
        }
        .ncsBusinessShortcuts {background:transparent !important;display:grid;gap:14px;}
        .ncsShortcutsHeading {display:flex;align-items:end;justify-content:space-between;gap:12px;padding:0 2px;}
        .ncsShortcutsHeading>div {display:grid;gap:4px;}
        .ncsShortcutsHeading>div>span {font-size:10px;font-weight:900;letter-spacing:1.8px;color:#7555c7;}
        .ncsShortcutsHeading h2 {margin:0;color:#172554;font-size:22px;font-weight:850;letter-spacing:-.5px;}
        .ncsShortcutsHeading p {margin:0;color:#71809b;font-size:12px;}
        .ncsLivePill {display:inline-flex;align-items:center;gap:7px;padding:8px 12px;border:1px solid #dce8e4;border-radius:999px;background:#f0faf5;color:#167653;font-size:10px;font-weight:850;letter-spacing:.6px;white-space:nowrap;}
        .ncsLivePill i {width:7px;height:7px;border-radius:50%;background:#16a36a;box-shadow:0 0 0 4px #d7f3e5;}
        .ncsShortcutGrid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;}
        .ncsShortcut {
          min-width:0;display:flex;align-items:center;gap:13px;padding:17px 16px;
          border:1px solid #e4e9f4;border-radius:17px;background:#fff;text-decoration:none !important;
          box-shadow:0 5px 18px rgba(28,45,90,.045);transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease;
        }
        .ncsShortcut:hover {transform:translateY(-3px);border-color:#c9d5f5;box-shadow:0 13px 28px rgba(28,45,90,.10);}
        .ncsShortcutIcon {width:45px;height:45px;flex:0 0 45px;display:grid;place-items:center;border-radius:13px;font-size:21px;font-weight:900;background:#edf2ff;color:#3156bc;}
        .ncsShortcut>span:nth-child(2) {min-width:0;display:grid;gap:3px;}
        .ncsShortcut small {font-size:9px;letter-spacing:1px;font-weight:900;color:#8792aa;}
        .ncsShortcut strong {font-size:15px;color:#172554;font-weight:850;}
        .ncsShortcut em {font-style:normal;font-size:11px;color:#6f7d97;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
        .ncsShortcut>b {margin-left:auto;color:#a1abc0;font-size:17px;}
        .ncsShortcut.stock .ncsShortcutIcon {background:#e9f8f1;color:#15966b;}
        .ncsShortcut.customers .ncsShortcutIcon {background:#fff0f5;color:#d34f88;}
        .ncsShortcut.money .ncsShortcutIcon {background:#fff6e7;color:#c58a27;}
        .ncsShortcut.profit .ncsShortcutIcon {background:#e9f8fb;color:#14899a;}
        .ncsShortcut.web .ncsShortcutIcon {background:#f1edff;color:#7952c8;}
        .dashboardPage.ncsAdvancedDashboard .executivePulseStrip {
          border:1px solid #e5eaf4 !important;border-radius:18px !important;background:#fff !important;
          box-shadow:0 6px 22px rgba(28,45,90,.045) !important;overflow:hidden !important;
        }
        .dashboardPage.ncsAdvancedDashboard .executivePulseLead,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric {padding:18px !important;border-color:#edf0f6 !important;}
        .dashboardPage.ncsAdvancedDashboard .executivePulseLead>span,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric>span {color:#7b62bd !important;font-size:9px !important;}
        .dashboardPage.ncsAdvancedDashboard .executivePulseLead>strong,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric>strong {color:#172554 !important;}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.profit>strong {color:#07865f !important;}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis {gap:13px !important;}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>*,
        .dashboardPage.ncsAdvancedDashboard .panel,
        .dashboardPage.ncsAdvancedDashboard .todayOwnerProfitPanel,
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel,
        .dashboardPage.ncsAdvancedDashboard .googleBusinessPanel,
        .dashboardPage.ncsAdvancedDashboard .quickActionsPanel,
        .dashboardPage.ncsAdvancedDashboard .visitorSummaryPanel {
          color:#172554 !important;border:1px solid #e5eaf4 !important;border-radius:17px !important;
          background:#fff !important;box-shadow:0 6px 22px rgba(28,45,90,.045) !important;
        }
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>* {padding:17px !important;min-height:108px !important;}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>*:after {width:4px !important;}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis strong,
        .dashboardPage.ncsAdvancedDashboard .primaryKpis b {color:#172554 !important;}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis span,
        .dashboardPage.ncsAdvancedDashboard .primaryKpis small {color:#77839a !important;}
        .dashboardPage.ncsAdvancedDashboard .sectionHeader h2,
        .dashboardPage.ncsAdvancedDashboard .todayProfitHeader h2 {color:#172554 !important;}
        .dashboardPage.ncsAdvancedDashboard .sectionHeader span,
        .dashboardPage.ncsAdvancedDashboard .todayProfitHeader span {color:#7654c8 !important;}
        .dashboardPage.ncsAdvancedDashboard .sectionHeader p,
        .dashboardPage.ncsAdvancedDashboard .todayProfitHeader p {color:#77839a !important;}
        .dashboardPage.ncsAdvancedDashboard .compactRow,
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard,
        .dashboardPage.ncsAdvancedDashboard .todayProfitMetric,
        .dashboardPage.ncsAdvancedDashboard .miniKpi {
          background:#f7f8fc !important;border:1px solid #e9edf5 !important;color:#172554 !important;border-radius:12px !important;
        }
        .dashboardPage.ncsAdvancedDashboard .compactRow strong,
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard strong,
        .dashboardPage.ncsAdvancedDashboard .todayProfitMetric strong,
        .dashboardPage.ncsAdvancedDashboard .miniKpi strong {color:#172554 !important;}
        .dashboardPage.ncsAdvancedDashboard .compactRow span,
        .dashboardPage.ncsAdvancedDashboard .compactRow small,
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard small,
        .dashboardPage.ncsAdvancedDashboard .todayProfitMetric small {color:#78849a !important;}
        .dashboardPage.ncsAdvancedDashboard .trendChart,
        .dashboardPage.ncsAdvancedDashboard .salesCandleStage {background:#f5f7fc !important;border:1px solid #e6ebf4 !important;border-radius:14px !important;}
        .dashboardPage.ncsAdvancedDashboard .trendValue,
        .dashboardPage.ncsAdvancedDashboard .trendColumn span {color:#52617d !important;}
        .dashboardPage.ncsAdvancedDashboard .todayProfitMetric span,
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard span {color:#7654c8 !important;}
        .dashboardPage.ncsAdvancedDashboard a {color:#3156bc;}
        .dashboardPage.ncsAdvancedDashboard .panel a,
        .dashboardPage.ncsAdvancedDashboard .sectionHeader a {color:#5c48b6 !important;}
        .dashboardPage.ncsAdvancedDashboard select {background:#fff !important;color:#172554 !important;border:1px solid #dce3ef !important;border-radius:9px !important;}
        @media(max-width:1000px) {.ncsShortcutGrid{grid-template-columns:repeat(2,minmax(0,1fr));}}
        @media(max-width:680px) {
          .dashboardPage.ncsAdvancedDashboard {padding:12px !important;gap:15px !important;}
          .dashboardPage.ncsAdvancedDashboard .hero {min-height:0 !important;padding:22px 18px !important;}
          .dashboardPage.ncsAdvancedDashboard .hero h1 {font-size:30px !important;}
          .ncsShortcutsHeading h2 {font-size:19px;}
          .ncsShortcutGrid {grid-template-columns:1fr;gap:9px;}
          .ncsShortcut {padding:13px;border-radius:14px;}
          .dashboardPage.ncsAdvancedDashboard .executivePulseStrip {grid-template-columns:repeat(2,minmax(0,1fr)) !important;}
          .dashboardPage.ncsAdvancedDashboard .primaryKpis {grid-template-columns:repeat(2,minmax(0,1fr)) !important;}
        }
        /* Executive retail dashboard refinement */
        .dashboardPage.ncsAdvancedDashboard {max-width:1600px;margin:0 auto;background:#f4f6fb!important;color:#18243b!important;gap:20px!important;padding:24px!important;}
        .dashboardPage.ncsAdvancedDashboard .hero {border-radius:18px!important;min-height:164px!important;padding:28px 32px!important;background:linear-gradient(108deg,#092b68 0%,#123f91 56%,#6045b5 100%)!important;box-shadow:0 12px 28px rgba(17,44,99,.14)!important;}
        .dashboardPage.ncsAdvancedDashboard .hero h1 {font-size:clamp(28px,2.6vw,38px)!important;letter-spacing:-.8px!important;}
        .ncsShortcutsHeading h2 {font-size:21px!important;font-weight:800!important;letter-spacing:-.45px!important;}
        .ncsShortcutsHeading p {font-size:12px!important;color:#758198!important;}
        .ncsShortcutGrid {grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:14px!important;}
        .ncsShortcut {min-height:88px;padding:16px 18px!important;border-radius:14px!important;border:1px solid #e3e8f1!important;box-shadow:0 3px 12px rgba(18,35,70,.035)!important;}
        .ncsShortcut:hover {transform:translateY(-2px)!important;box-shadow:0 10px 24px rgba(18,35,70,.08)!important;}
        .ncsShortcutIcon {width:42px!important;height:42px!important;flex-basis:42px!important;border-radius:11px!important;}
        .ncsShortcut small {font-size:9px!important;letter-spacing:1.05px!important;}
        .ncsShortcut strong {font-size:14px!important;font-weight:750!important;}
        .ncsShortcut em {font-size:11px!important;}
        .ncsLivePill {font-size:9px!important;letter-spacing:1px!important;}
        .dashboardPage.ncsAdvancedDashboard .executivePulseStrip {border-radius:15px!important;box-shadow:0 3px 14px rgba(18,35,70,.035)!important;}
        .dashboardPage.ncsAdvancedDashboard .executivePulseLead,.dashboardPage.ncsAdvancedDashboard .executivePulseMetric {padding:16px!important;}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>*,.dashboardPage.ncsAdvancedDashboard .panel,.dashboardPage.ncsAdvancedDashboard .todayOwnerProfitPanel,.dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel,.dashboardPage.ncsAdvancedDashboard .googleBusinessPanel,.dashboardPage.ncsAdvancedDashboard .quickActionsPanel,.dashboardPage.ncsAdvancedDashboard .visitorSummaryPanel {border-radius:15px!important;box-shadow:0 3px 14px rgba(18,35,70,.035)!important;}
        .dashboardPage.ncsAdvancedDashboard .sectionHeader h2,.dashboardPage.ncsAdvancedDashboard .todayProfitHeader h2 {font-size:18px!important;font-weight:800!important;}
        .dashboardPage.ncsAdvancedDashboard .quickActionGrid {gap:10px!important;}
        .dashboardPage.ncsAdvancedDashboard .quickActionsPanel {padding:20px!important;}
        @media(max-width:1000px){.ncsShortcutGrid{grid-template-columns:repeat(2,minmax(0,1fr))!important;}}
        @media(max-width:680px){.dashboardPage.ncsAdvancedDashboard{padding:12px!important;gap:14px!important;}.ncsShortcutGrid{grid-template-columns:1fr!important;}.ncsShortcut{min-height:76px!important;}}

        /* NCS DASHBOARD — bold royal-blue + luxury-gold retail command centre */
        .dashboardPage.ncsAdvancedDashboard {
          width:100%!important;max-width:none!important;margin:0!important;padding:22px!important;gap:18px!important;
          color:#10264d!important;background:linear-gradient(180deg,#edf3ff 0%,#f7f8fc 48%,#fff9ed 100%)!important;
          font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif!important;
        }
        .dashboardPage.ncsAdvancedDashboard .hero {
          min-height:176px!important;padding:30px 34px!important;border:1px solid rgba(255,255,255,.22)!important;
          border-radius:22px!important;background:
            radial-gradient(circle at 88% 12%,rgba(212,175,55,.28),transparent 24%),
            linear-gradient(112deg,#061d4f 0%,#0a2e73 48%,#1453a5 100%)!important;
          box-shadow:0 18px 38px rgba(10,46,115,.22)!important;
        }
        .dashboardPage.ncsAdvancedDashboard .hero h1 {color:#fff!important;font-size:clamp(30px,3vw,42px)!important;font-weight:900!important;letter-spacing:-1px!important}
        .dashboardPage.ncsAdvancedDashboard .hero p {color:#e7efff!important}
        .dashboardPage.ncsAdvancedDashboard .hero>div>span {color:#f4d77c!important;font-weight:900!important;letter-spacing:1.7px!important}
        .dashboardPage.ncsAdvancedDashboard .heroActions button,
        .dashboardPage.ncsAdvancedDashboard .heroActions a {border:1px solid rgba(255,255,255,.32)!important;background:rgba(255,255,255,.13)!important;color:#fff!important;border-radius:11px!important}
        .dashboardPage.ncsAdvancedDashboard .heroActions .newBillButton {background:linear-gradient(135deg,#f7d978,#d4af37)!important;color:#14264a!important;border:0!important;font-weight:900!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseStrip {
          overflow:hidden!important;border:1px solid #dce5f4!important;border-radius:17px!important;
          background:#fff!important;box-shadow:0 8px 22px rgba(10,46,115,.08)!important;
        }
        .dashboardPage.ncsAdvancedDashboard .executivePulseLead {background:linear-gradient(135deg,#0a2e73,#174fa0)!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseLead>span {color:#f5d778!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseLead>strong {color:#fff!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric {background:#fff!important;border-color:#e7edf7!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric>span {color:#64748b!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric>strong {color:#10264d!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.profit {background:#e7f8ef!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.profit>strong {color:#087443!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.money {background:#e8f2ff!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.attention {background:#fff4dc!important}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis {gap:14px!important}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>* {
          min-height:126px!important;padding:19px!important;border:0!important;border-radius:17px!important;
          box-shadow:0 11px 24px rgba(10,35,80,.14)!important;overflow:hidden!important;
        }
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>*:nth-child(4n+1) {background:linear-gradient(135deg,#0a2e73,#1760b7)!important}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>*:nth-child(4n+2) {background:linear-gradient(135deg,#a87912,#e0b943)!important}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>*:nth-child(4n+3) {background:linear-gradient(135deg,#08744f,#16a36e)!important}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>*:nth-child(4n+4) {background:linear-gradient(135deg,#a83250,#e05b6c)!important}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis strong,
        .dashboardPage.ncsAdvancedDashboard .primaryKpis b {color:#fff!important;font-weight:900!important}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis span,
        .dashboardPage.ncsAdvancedDashboard .primaryKpis small {color:rgba(255,255,255,.82)!important}
        .dashboardPage.ncsAdvancedDashboard .panel,
        .dashboardPage.ncsAdvancedDashboard .todayOwnerProfitPanel,
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel,
        .dashboardPage.ncsAdvancedDashboard .googleBusinessPanel,
        .dashboardPage.ncsAdvancedDashboard .quickActionsPanel,
        .dashboardPage.ncsAdvancedDashboard .visitorSummaryPanel {
          color:#10264d!important;background:#fff!important;border:1px solid #dce5f2!important;border-radius:17px!important;
          box-shadow:0 8px 22px rgba(10,46,115,.075)!important;
        }
        .dashboardPage.ncsAdvancedDashboard .sectionHeader h2,
        .dashboardPage.ncsAdvancedDashboard .todayProfitHeader h2 {color:#0a2e73!important;font-weight:900!important}
        .dashboardPage.ncsAdvancedDashboard .sectionHeader>div>span,
        .dashboardPage.ncsAdvancedDashboard .todayProfitHeader>div>span {color:#a77b13!important;font-weight:900!important}
        .dashboardPage.ncsAdvancedDashboard .compactRow,
        .dashboardPage.ncsAdvancedDashboard .todayProfitMetric,
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard,
        .dashboardPage.ncsAdvancedDashboard .miniKpi {background:#f3f6fc!important;border:1px solid #e1e8f4!important;color:#10264d!important;border-radius:12px!important}
        .dashboardPage.ncsAdvancedDashboard .compactRow strong,
        .dashboardPage.ncsAdvancedDashboard .todayProfitMetric strong,
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard strong {color:#10264d!important}
        .dashboardPage.ncsAdvancedDashboard .trendChart,
        .dashboardPage.ncsAdvancedDashboard .salesCandleStage {background:linear-gradient(180deg,#edf4ff,#fff)!important;border:1px solid #dce6f5!important;border-radius:14px!important}
        .dashboardPage.ncsAdvancedDashboard .trendBar {background:linear-gradient(180deg,#e4bf52,#0a2e73)!important}
        .dashboardPage.ncsAdvancedDashboard .trendValue {color:#0a2e73!important}
        .dashboardPage.ncsAdvancedDashboard .quickActionGrid {gap:11px!important}
        .dashboardPage.ncsAdvancedDashboard :global(.quickAction) {
          min-height:100px!important;padding:15px!important;border:1px solid #dce5f2!important;border-radius:15px!important;
          background:linear-gradient(145deg,#fff,#edf3ff)!important;box-shadow:0 6px 16px rgba(10,46,115,.07)!important;
        }
        .dashboardPage.ncsAdvancedDashboard :global(.quickActionIcon) {
          width:44px!important;height:44px!important;border-radius:13px!important;
          background:linear-gradient(135deg,#0a2e73,#2870c5)!important;color:#fff!important;box-shadow:0 5px 12px rgba(10,46,115,.2)!important;
        }
        .dashboardPage.ncsAdvancedDashboard :global(.quickAction strong) {color:#0a2e73!important;font-size:12px!important;font-weight:900!important}
        .dashboardPage.ncsAdvancedDashboard :global(.quickAction>span) {color:#66758e!important}
        .dashboardPage.ncsAdvancedDashboard a {color:#0a4a9b}
        .dashboardPage.ncsAdvancedDashboard .panel a,
        .dashboardPage.ncsAdvancedDashboard .sectionHeader a {color:#9a7010!important;font-weight:800!important}
        .dashboardPage.ncsAdvancedDashboard select {background:#fff!important;color:#10264d!important;border:1px solid #cbd8eb!important;border-radius:10px!important}
        @media(max-width:1000px) {
          .dashboardPage.ncsAdvancedDashboard {padding:16px!important}
          .dashboardPage.ncsAdvancedDashboard .primaryKpis {grid-template-columns:repeat(2,minmax(0,1fr))!important}
        }
        @media(max-width:680px) {
          .dashboardPage.ncsAdvancedDashboard {padding:10px!important;gap:12px!important}
          .dashboardPage.ncsAdvancedDashboard .hero {min-height:0!important;padding:22px 17px!important;border-radius:17px!important}
          .dashboardPage.ncsAdvancedDashboard .hero h1 {font-size:29px!important}
          .dashboardPage.ncsAdvancedDashboard .executivePulseStrip {grid-template-columns:repeat(2,minmax(0,1fr))!important}
          .dashboardPage.ncsAdvancedDashboard .primaryKpis {grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:9px!important}
          .dashboardPage.ncsAdvancedDashboard .primaryKpis>* {min-height:100px!important;padding:13px!important}
          .dashboardPage.ncsAdvancedDashboard .analyticsGrid,
          .dashboardPage.ncsAdvancedDashboard .detailGrid,
          .dashboardPage.ncsAdvancedDashboard .commerceGrid {grid-template-columns:1fr!important}
        }

        /* Animated retail dashboard motion */
        @keyframes ncsFloatIn {from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes ncsSoftPulse {0%,100%{box-shadow:0 9px 22px rgba(10,46,115,.10)}50%{box-shadow:0 16px 32px rgba(10,46,115,.19)}}
        @keyframes ncsGlowSweep {0%{background-position:0% 50%}100%{background-position:200% 50%}}
        @keyframes ncsBarRise {from{transform:scaleY(.08);opacity:.35}to{transform:scaleY(1);opacity:1}}
        .dashboardPage.ncsAdvancedDashboard .ncsWelcomePanel,
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric,
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>*,
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard,
        .dashboardPage.ncsAdvancedDashboard .appDownloadMetric,
        .dashboardPage.ncsAdvancedDashboard .quickAction {
          animation:ncsFloatIn .65s cubic-bezier(.2,.75,.25,1) both;
        }
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard:nth-child(2),
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>*:nth-child(2),
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard:nth-child(2) {animation-delay:.08s}
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard:nth-child(3),
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>*:nth-child(3),
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard:nth-child(3) {animation-delay:.16s}
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard:nth-child(4),
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>*:nth-child(4),
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard:nth-child(4) {animation-delay:.24s}
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard:hover,
        .dashboardPage.ncsAdvancedDashboard .quickAction:hover {
          transform:translateY(-5px) scale(1.012)!important;
          box-shadow:0 18px 34px rgba(10,46,115,.17)!important;
          transition:transform .22s ease,box-shadow .22s ease!important;
        }
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard {
          border:1px solid rgba(255,255,255,.45)!important;
          box-shadow:0 10px 24px rgba(10,46,115,.12)!important;
        }
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleSales {background:linear-gradient(120deg,#0a2e73,#2469c4)!important}
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleStock {background:linear-gradient(120deg,#08744f,#21a879)!important}
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleCustomers {background:linear-gradient(120deg,#a52d62,#e45b91)!important}
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleFinance {background:linear-gradient(120deg,#9b6b12,#dfb63e)!important}
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleProfit {background:linear-gradient(120deg,#087e91,#24b5c4)!important}
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleCommerce {background:linear-gradient(120deg,#6041a8,#9870df)!important}
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard strong,
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard em,
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard small,
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard>b {color:#fff!important}
        .dashboardPage.ncsAdvancedDashboard .ncsModuleIcon {background:rgba(255,255,255,.18)!important;color:#fff!important}
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>* {animation:ncsFloatIn .65s ease both,ncsSoftPulse 5s ease-in-out infinite}
        .dashboardPage.ncsAdvancedDashboard .trendBar,
        .dashboardPage.ncsAdvancedDashboard .appDownloadsBarItem>div {
          transform-origin:bottom;animation:ncsBarRise .9s cubic-bezier(.2,.7,.2,1) both;
        }
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel {
          background:linear-gradient(115deg,#071f50,#0a2e73,#164f8c,#0b776c)!important;
          background-size:200% 200%!important;animation:ncsGlowSweep 12s linear infinite;
        }
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .sectionHeader h2,
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .sectionHeader p,
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .sectionHeader span {color:#fff!important}
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard {background:rgba(255,255,255,.13)!important;border:1px solid rgba(255,255,255,.2)!important}
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard span,
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard small {color:#e4edff!important}
        .dashboardPage.ncsAdvancedDashboard .profitMetricCard strong {color:#ffdf83!important}
        @media(prefers-reduced-motion:reduce) {
          .dashboardPage.ncsAdvancedDashboard * {animation:none!important;transition:none!important;scroll-behavior:auto!important}
        }

        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthBadge{display:inline-flex;align-items:center;padding:8px 12px;border:1px solid rgba(212,175,55,.45);border-radius:999px;background:linear-gradient(120deg,#fff9e7,#fff);color:#8b6b12;font-size:10px;font-weight:900;letter-spacing:1px}
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthChartHeading{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:6px 2px 10px}
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthChartHeading strong{display:block;color:#132d57;font-size:15px;font-weight:900}
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthChartHeading span{display:block;color:#74839a;font-size:10px;margin-top:3px}
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthChartHeading .ncsThreeMonthLive{display:inline-flex;align-items:center;gap:7px;color:#64748b;font-size:9px;font-weight:900;letter-spacing:.7px}
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthLive i{width:7px;height:7px;border-radius:50%;background:#10b981;box-shadow:0 0 0 4px rgba(16,185,129,.12)}
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthChart{display:grid;grid-template-columns:82px minmax(0,1fr);align-items:stretch;min-width:0}
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthYAxis{display:flex;flex-direction:column;justify-content:space-between;padding:0 8px 34px 0;color:#718096;font-size:10px;text-align:right}
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthChart svg{display:block;width:100%;height:clamp(220px,29vw,340px);overflow:visible}
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthLegend{display:flex;gap:14px 22px;flex-wrap:wrap;padding:12px 4px 2px;border-top:1px solid #e8eef7}
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthLegend>span{display:inline-flex;align-items:center;gap:7px;color:#52627b;font-size:10px;font-weight:700}
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthLegend i{width:9px;height:9px;border-radius:50%}
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthLegend b{color:#152d53;font-size:11px}
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthNote{margin:11px 2px 0;color:#8290a5;font-size:9px;line-height:1.55}
        @media(max-width:680px){.dashboardPage.ncsAdvancedDashboard .ncsThreeMonthChart{grid-template-columns:62px minmax(0,1fr)}.dashboardPage.ncsAdvancedDashboard .ncsThreeMonthChart svg{height:230px}.dashboardPage.ncsAdvancedDashboard .ncsThreeMonthLegend{gap:9px 13px}.dashboardPage.ncsAdvancedDashboard .ncsThreeMonthLegend>span{font-size:9px}}
        .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendPro{margin-top:14px;padding:18px;border:1px solid #dce6f5;border-radius:17px;background:linear-gradient(180deg,#f7faff,#fff);min-width:0}
        .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendSummary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:16px}
        .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendSummary>div{padding:13px 15px;border:1px solid #e2eaf6;border-radius:12px;background:#fff;min-width:0}
        .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendSummary span{display:block;color:#64748b;font-size:9px;font-weight:900;letter-spacing:.8px}
        .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendSummary strong{display:block;margin-top:7px;color:#0a2e73;font-size:clamp(15px,1.6vw,22px);font-weight:900;overflow-wrap:anywhere}
        .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendChart{display:grid;grid-template-columns:82px minmax(0,1fr);align-items:stretch;min-width:0}
        .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendYAxis{display:flex;flex-direction:column;justify-content:space-between;padding:0 8px 30px 0;color:#718096;font-size:10px;text-align:right}
        .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendChart svg{display:block;width:100%;height:clamp(190px,24vw,285px);overflow:visible}
        .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendFooter{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:9px;color:#718096;font-size:10px;font-weight:700}
        .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendFooter>span:first-child{color:#0a2e73}
        .dashboardPage.ncsAdvancedDashboard .ncsTrendDot{display:inline-block;width:8px;height:8px;margin-right:5px;border-radius:50%;background:#315bd4}
        @media(max-width:680px){.dashboardPage.ncsAdvancedDashboard .ncsSalesTrendPro{padding:11px}.dashboardPage.ncsAdvancedDashboard .ncsSalesTrendSummary{gap:6px}.dashboardPage.ncsAdvancedDashboard .ncsSalesTrendSummary>div{padding:9px 7px}.dashboardPage.ncsAdvancedDashboard .ncsSalesTrendSummary span{font-size:8px}.dashboardPage.ncsAdvancedDashboard .ncsSalesTrendChart{grid-template-columns:64px minmax(0,1fr)}.dashboardPage.ncsAdvancedDashboard .ncsSalesTrendChart svg{height:205px}.dashboardPage.ncsAdvancedDashboard .ncsSalesTrendFooter{font-size:9px}}

        /* PREMIUM COLOR SYSTEM — executive KPI, profit intelligence and quick actions */
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric{
          border:1px solid rgba(255,255,255,.24)!important;
          border-radius:18px!important;
          box-shadow:0 12px 28px rgba(15,35,75,.16),inset 0 1px 0 rgba(255,255,255,.22)!important;
          transition:transform .2s ease,box-shadow .2s ease!important;
        }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric:hover{
          transform:translateY(-3px)!important;
          box-shadow:0 18px 34px rgba(15,35,75,.22),inset 0 1px 0 rgba(255,255,255,.25)!important;
        }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric:not(.profit):not(.money):not(.receivable):not(.payable):not(.orders):not(.attention){background:linear-gradient(135deg,#123b86 0%,#2563c9 58%,#4f8ef0 100%)!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.profit{background:linear-gradient(135deg,#075b49 0%,#07866b 58%,#29b58b 100%)!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.money{background:linear-gradient(135deg,#80500d 0%,#b77b19 55%,#e3b64e 100%)!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.receivable{background:linear-gradient(135deg,#84264f 0%,#b83c70 58%,#e66e9d 100%)!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.payable{background:linear-gradient(135deg,#873b1c 0%,#b85b2d 58%,#e58a4c 100%)!important}
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.orders{background:linear-gradient(135deg,#40317e 0%,#6650b5 58%,#927ce3 100%)!important}
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel{
          background:linear-gradient(135deg,#f7f9ff 0%,#f4fbf8 52%,#fff9ed 100%)!important;
          border:1px solid #dfe7f3!important;
          box-shadow:0 16px 36px rgba(30,55,95,.09)!important;
        }
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitHeader h2{color:#142b55!important}
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitHeader>div>span{color:#526b96!important}
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitSubtitle{color:#64748b!important}
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitMetricCard{
          position:relative!important;overflow:hidden!important;isolation:isolate!important;
          min-height:118px!important;padding:18px!important;border:1px solid transparent!important;
          border-radius:17px!important;box-shadow:0 9px 22px rgba(35,55,90,.08)!important;
          transition:transform .2s ease,box-shadow .2s ease!important;
        }
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitMetricCard:hover{transform:translateY(-3px)!important;box-shadow:0 15px 28px rgba(35,55,90,.13)!important}
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitMetricCard:nth-child(1){background:linear-gradient(135deg,#e8f0ff,#f8fbff)!important;border-color:#cbdcff!important}
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitMetricCard:nth-child(2){background:linear-gradient(135deg,#def7ec,#f5fff9)!important;border-color:#b7e9d1!important}
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitMetricCard:nth-child(3){background:linear-gradient(135deg,#fff3d9,#fffbf0)!important;border-color:#f2dfae!important}
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitMetricCard:nth-child(4){background:linear-gradient(135deg,#ffe8ed,#fff7f8)!important;border-color:#f4c7d1!important}
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitMetricCard:nth-child(5){background:linear-gradient(135deg,#e5f2f7,#f7fcff)!important;border-color:#c5e0ea!important}
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitMetricCard span{color:#52627d!important;font-weight:850!important;letter-spacing:.8px!important}
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitMetricCard strong{color:#172b4d!important;font-size:clamp(20px,1.8vw,27px)!important}
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitMetricCard small{color:#64748b!important}
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitMetricCard.highlight{background:linear-gradient(135deg,#d9f5e8,#f3fff8)!important;border-color:#a9dfc4!important}
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitMetricCard.warning{background:linear-gradient(135deg,#ffe6e9,#fff6f6)!important;border-color:#f0c0c7!important}
        .dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitOpenButton{background:linear-gradient(135deg,#0a2e73,#2464bd)!important;box-shadow:0 7px 17px rgba(10,46,115,.2)!important}
        .dashboardPage.ncsAdvancedDashboard .quickActionsPanel{background:linear-gradient(145deg,#f7f9ff,#fff)!important;border:1px solid #e0e7f2!important}
        .dashboardPage.ncsAdvancedDashboard :global(.quickAction){
          min-height:116px!important;border-radius:18px!important;
          box-shadow:0 8px 18px rgba(25,45,80,.07)!important;
          transition:transform .2s ease,box-shadow .2s ease!important;
        }
        .dashboardPage.ncsAdvancedDashboard :global(.quickAction:hover){transform:translateY(-4px)!important;box-shadow:0 15px 26px rgba(25,45,80,.13)!important}
        .dashboardPage.ncsAdvancedDashboard :global(.quickAction:nth-child(8n+1)){background:linear-gradient(135deg,#e7edff,#f7f9ff)!important;border-color:#cbd7ff!important}
        .dashboardPage.ncsAdvancedDashboard :global(.quickAction:nth-child(8n+2)){background:linear-gradient(135deg,#def6e9,#f5fff8)!important;border-color:#bce8ce!important}
        .dashboardPage.ncsAdvancedDashboard :global(.quickAction:nth-child(8n+3)){background:linear-gradient(135deg,#fff0d9,#fffaf1)!important;border-color:#f0ddb8!important}
        .dashboardPage.ncsAdvancedDashboard :global(.quickAction:nth-child(8n+4)){background:linear-gradient(135deg,#ffe8ef,#fff7fa)!important;border-color:#f1cad8!important}
        .dashboardPage.ncsAdvancedDashboard :global(.quickAction:nth-child(8n+5)){background:linear-gradient(135deg,#e2f3f7,#f5fcff)!important;border-color:#c3e2e9!important}
        .dashboardPage.ncsAdvancedDashboard :global(.quickAction:nth-child(8n+6)){background:linear-gradient(135deg,#eee9ff,#faf8ff)!important;border-color:#d8cdf8!important}
        .dashboardPage.ncsAdvancedDashboard :global(.quickAction:nth-child(8n+7)){background:linear-gradient(135deg,#ffebe2,#fff8f4)!important;border-color:#f2d0bf!important}
        .dashboardPage.ncsAdvancedDashboard :global(.quickAction:nth-child(8n+8)){background:linear-gradient(135deg,#e5f4e9,#f8fff9)!important;border-color:#c8e5ce!important}
        .dashboardPage.ncsAdvancedDashboard :global(.quickActionIcon){box-shadow:0 6px 14px rgba(20,35,70,.12)!important}
        @media(max-width:680px){.dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitMetricCard{min-height:102px!important;padding:13px!important}.dashboardPage.ncsAdvancedDashboard .profitIntelligencePanel .profitMetricCard strong{font-size:19px!important}}

        /* NCS dashboard visual polish: remove oversized decorative blobs and give every KPI a distinct identity. */
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric { position:relative!important; overflow:hidden!important; min-width:0!important; border:1px solid rgba(255,255,255,.8)!important; border-radius:14px!important; padding:16px!important; box-shadow:0 10px 24px rgba(25,45,90,.10)!important; isolation:isolate!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric::after { content:none!important; display:none!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric span,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric strong,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric small { position:relative!important; z-index:1!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric span { color:rgba(255,255,255,.82)!important; font-size:9px!important; letter-spacing:1.1px!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric strong { color:#fff!important; font-size:clamp(18px,1.55vw,25px)!important; line-height:1.2!important; overflow-wrap:anywhere!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric small { color:rgba(255,255,255,.82)!important; font-size:10px!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric:not(.profit):not(.money):not(.receivable):not(.payable):not(.orders):not(.attention) { background:linear-gradient(135deg,#174a9b,#3979d7)!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.profit { background:linear-gradient(135deg,#087c62,#20b58b)!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.money { background:linear-gradient(135deg,#98621b,#d7a63d)!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.receivable { background:linear-gradient(135deg,#a33c70,#df6797)!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.payable { background:linear-gradient(135deg,#9a4b25,#d77b43)!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.orders { background:linear-gradient(135deg,#4b3b9c,#8069dc)!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.attention { background:linear-gradient(135deg,#34465f,#60758f)!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric.attention.active { background:linear-gradient(135deg,#a52f35,#e15a55)!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard { position:relative!important; overflow:hidden!important; border-width:1px!important; border-left-width:5px!important; box-shadow:0 8px 22px rgba(25,45,90,.07)!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleSales { background:linear-gradient(120deg,#eef4ff,#fff)!important; border-left-color:#315bd4!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleStock { background:linear-gradient(120deg,#e9faf3,#fff)!important; border-left-color:#149b70!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleCustomers { background:linear-gradient(120deg,#fff0f6,#fff)!important; border-left-color:#d64c87!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleFinance { background:linear-gradient(120deg,#fff7e8,#fff)!important; border-left-color:#d39a28!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleProfit { background:linear-gradient(120deg,#e8f8fa,#fff)!important; border-left-color:#1594a0!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleOnline { background:linear-gradient(120deg,#f2efff,#fff)!important; border-left-color:#7656ca!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleSales .ncsModuleIcon { background:#dce8ff!important;color:#174a9b!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleStock .ncsModuleIcon { background:#d4f4e6!important;color:#087c62!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleCustomers .ncsModuleIcon { background:#ffe0ec!important;color:#a33c70!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleFinance .ncsModuleIcon { background:#ffedc8!important;color:#98621b!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleProfit .ncsModuleIcon { background:#d9f1f4!important;color:#087e8b!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsModuleCard.moduleOnline .ncsModuleIcon { background:#e6dfff!important;color:#6044b1!important; }
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>* { border-radius:16px!important; }
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>*:after { width:6px!important; }
        @media(max-width:760px){.dashboardPage.ncsAdvancedDashboard .executivePulseMetric{min-height:88px!important;padding:12px!important}.dashboardPage.ncsAdvancedDashboard .executivePulseMetric strong{font-size:17px!important}}
/* NCS dashboard refinement: calmer spacing, readable charts, no oversized circles. */
        .dashboardPage.ncsAdvancedDashboard { gap:26px!important; padding:28px clamp(16px,2.2vw,36px) 42px!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsMatrixRing,
        .dashboardPage.ncsAdvancedDashboard .ncsMatrixAxis,
        .dashboardPage.ncsAdvancedDashboard .ncsMatrixCorePulse { display:none!important; animation:none!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsMatrixField { min-height:300px!important; margin:8px 0 4px!important; border-radius:22px!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseStrip { display:grid!important; grid-template-columns:repeat(4,minmax(0,1fr))!important; gap:14px!important; padding:16px!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric { min-height:112px!important; border-radius:16px!important; padding:17px 18px!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric::before,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric::after { content:none!important; display:none!important; }
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric strong { display:block!important; margin:9px 0 5px!important; font-size:clamp(19px,1.65vw,27px)!important; letter-spacing:-.45px!important; }
        .dashboardPage.ncsAdvancedDashboard .primaryKpis { display:grid!important; grid-template-columns:repeat(4,minmax(0,1fr))!important; gap:16px!important; }
        .dashboardPage.ncsAdvancedDashboard .primaryKpis>* { min-width:0!important; min-height:118px!important; border-radius:18px!important; padding:18px!important; }
        .dashboardPage.ncsAdvancedDashboard .analyticsGrid { grid-template-columns:minmax(0,1.8fr) minmax(280px,.8fr)!important; gap:18px!important; align-items:stretch!important; }
        .dashboardPage.ncsAdvancedDashboard .analyticsGrid .panel { min-width:0!important; min-height:360px!important; padding:22px!important; border-radius:20px!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendSummary { display:grid!important; grid-template-columns:repeat(3,minmax(0,1fr))!important; gap:12px!important; margin:14px 0 18px!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendSummary>div { min-width:0!important; padding:13px 14px!important; border-radius:12px!important; background:rgba(255,255,255,.075)!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendSummary span { display:block!important; white-space:normal!important; line-height:1.45!important; font-size:9px!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendSummary strong { display:block!important; margin-top:7px!important; font-size:clamp(14px,1.2vw,19px)!important; overflow-wrap:anywhere!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthChartHeading { display:flex!important; align-items:center!important; justify-content:space-between!important; flex-wrap:wrap!important; gap:10px!important; margin:8px 0 14px!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthChartHeading>div { display:grid!important; gap:5px!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthChartHeading>div span { display:block!important; line-height:1.5!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthChart { min-height:250px!important; margin-top:10px!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsThreeMonthYAxis span { white-space:nowrap!important; font-size:10px!important; }
        .dashboardPage.ncsAdvancedDashboard .panel,.dashboardPage.ncsAdvancedDashboard .primaryKpis>*,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric { transition:transform .2s ease,box-shadow .2s ease!important; }
        .dashboardPage.ncsAdvancedDashboard .panel:hover,.dashboardPage.ncsAdvancedDashboard .primaryKpis>*:hover,
        .dashboardPage.ncsAdvancedDashboard .executivePulseMetric:hover { transform:translateY(-2px)!important; box-shadow:0 16px 34px rgba(24,48,96,.10)!important; }
        @media(max-width:1180px){
          .dashboardPage.ncsAdvancedDashboard .executivePulseStrip,.dashboardPage.ncsAdvancedDashboard .primaryKpis { grid-template-columns:repeat(2,minmax(0,1fr))!important; }
          .dashboardPage.ncsAdvancedDashboard .analyticsGrid { grid-template-columns:1fr!important; }
        }
        @media(max-width:640px){
          .dashboardPage.ncsAdvancedDashboard { padding:14px 10px 26px!important; gap:16px!important; }
          .dashboardPage.ncsAdvancedDashboard .executivePulseStrip,.dashboardPage.ncsAdvancedDashboard .primaryKpis { grid-template-columns:1fr 1fr!important; gap:9px!important; padding:10px!important; }
          .dashboardPage.ncsAdvancedDashboard .executivePulseMetric { min-height:96px!important; padding:12px!important; }
          .dashboardPage.ncsAdvancedDashboard .primaryKpis>* { min-height:104px!important; padding:12px!important; }
          .dashboardPage.ncsAdvancedDashboard .analyticsGrid .panel { padding:14px!important; }
          .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendSummary { gap:7px!important; }
          .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendSummary>div { padding:9px!important; }
          .dashboardPage.ncsAdvancedDashboard .ncsSalesTrendSummary strong { font-size:13px!important; }
        }
        @media(prefers-reduced-motion:reduce){
          .dashboardPage.ncsAdvancedDashboard * { animation:none!important; transition:none!important; scroll-behavior:auto!important; }
        }
/* Keep the main three-month chart only once; make the alert cards clean and compact. */
        .dashboardPage.ncsAdvancedDashboard .ncsAlertsOnly { grid-template-columns:minmax(0,1fr)!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsAlertsOnly .alertPanel { min-height:0!important; padding:22px!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsAlertsOnly .alertList { display:grid!important; grid-template-columns:repeat(4,minmax(0,1fr))!important; gap:12px!important; }
        .dashboardPage.ncsAdvancedDashboard .ncsAlertsOnly .alertRow { min-width:0!important; border-radius:15px!important; }
        .dashboardPage.ncsAdvancedDashboard .secondaryKpis .businessKpiPulse,
        .dashboardPage.ncsAdvancedDashboard .secondaryKpis .businessKpiMotion,
        .dashboardPage.ncsAdvancedDashboard .secondaryKpis .businessKpi::before,
        .dashboardPage.ncsAdvancedDashboard .secondaryKpis .businessKpi::after,
        .dashboardPage.ncsAdvancedDashboard .secondaryKpis .businessKpiPulse::before,
        .dashboardPage.ncsAdvancedDashboard .secondaryKpis .businessKpiPulse::after { display:none!important; content:none!important; animation:none!important; }
        .dashboardPage.ncsAdvancedDashboard .secondaryKpis .businessKpi { overflow:hidden!important; border-radius:17px!important; box-shadow:0 9px 24px rgba(25,45,90,.08)!important; }
        .dashboardPage.ncsAdvancedDashboard .secondaryKpis .businessKpi strong { position:relative!important; z-index:2!important; }
        @media(max-width:1050px){.dashboardPage.ncsAdvancedDashboard .ncsAlertsOnly .alertList{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
        @media(max-width:620px){.dashboardPage.ncsAdvancedDashboard .ncsAlertsOnly .alertList{grid-template-columns:1fr!important}}
      `}

        
        
        

</style>
    </div>
  );
}