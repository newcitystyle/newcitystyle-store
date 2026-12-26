"use client";

import {
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const ADMIN_EMAIL = "badri.nsv@gmail.com";
const OFFLINE_POS_SESSION_KEY = "ncs_offline_pos_session_v1";

function isBrowserOnline() {
  return typeof navigator === "undefined" ? true : navigator.onLine;
}

function hasOfflinePosSession() {
  if (typeof window === "undefined") return false;

  try {
    const raw = window.sessionStorage.getItem(
      OFFLINE_POS_SESSION_KEY,
    );

    if (!raw) return false;

    const parsed = JSON.parse(raw) as {
      access?: string;
      unlockedAt?: string;
    };

    return parsed.access === "pos-only";
  } catch {
    return false;
  }
}

type AdminLayoutProps = {
  children: ReactNode;
};

type AdminMenuItem = {
  label: string;
  href: string;
  icon: string;
};

type AdminMenuGroup = {
  id: string;
  label: string;
  icon: string;
  items: AdminMenuItem[];
};

const menuGroups: AdminMenuGroup[] = [
  {
    id: "overview",
    label: "Overview",
    icon: "◈",
    items: [
      { label: "Dashboard", href: "/admin/dashboard", icon: "🏠" },
      {
        label: "Owner Control Center",
        href: "/admin/owner-control",
        icon: "🎯",
      },
      {
        label: "Business Action Center",
        href: "/admin/business-action-center",
        icon: "🚦",
      },
    ],
  },
  {
    id: "sales",
    label: "Sales & Billing",
    icon: "▣",
    items: [
      { label: "Orders", href: "/admin/orders", icon: "📦" },
      { label: "Billing / POS", href: "/admin/pos", icon: "🧾" },
      {
        label: "Invoice Studio",
        href: "/admin/invoice-studio",
        icon: "🖨️",
      },
      {
        label: "POS Return History",
        href: "/admin/pos-returns",
        icon: "↩",
      },
      { label: "Returns", href: "/admin/returns", icon: "↩️" },
      {
        label: "Sales History",
        href: "/admin/sales-history",
        icon: "📊",
      },
      {
        label: "Billing Reports",
        href: "/admin/billing-reports",
        icon: "📈",
      },
    ],
  },
  {
    id: "inventory",
    label: "Inventory",
    icon: "▦",
    items: [
      { label: "Products", href: "/admin/products", icon: "🛍️" },
      {
        label: "Add Product",
        href: "/admin/add-product",
        icon: "➕",
      },
      {
        label: "Categories",
        href: "/admin/categories",
        icon: "🏷️",
      },
      {
        label: "Collections",
        href: "/admin/collections",
        icon: "✨",
      },
      {
        label: "Purchase Stock",
        href: "/admin/purchases",
        icon: "📥",
      },
      {
        label: "Purchase History",
        href: "/admin/purchase-history",
        icon: "📚",
      },
      {
        label: "Suppliers",
        href: "/admin/suppliers",
        icon: "🏭",
      },
      {
        label: "Barcodes & Stock",
        href: "/admin/barcodes",
        icon: "▥",
      },
      {
        label: "Stock Intelligence",
        href: "/admin/stock-intelligence",
        icon: "🧠",
      },
      {
        label: "Profit Intelligence",
        href: "/admin/profit-intelligence",
        icon: "💹",
      },
      {
        label: "Low Stock Report",
        href: "/admin/low-stock-report",
        icon: "⚠️",
      },
    ],
  },
  {
    id: "finance",
    label: "Finance",
    icon: "₹",
    items: [
      {
        label: "Daily Expenses",
        href: "/admin/expenses",
        icon: "💸",
      },
      {
        label: "Cash & Bank Book",
        href: "/admin/cash-bank-book",
        icon: "🏦",
      },
      {
        label: "Bank Cheques",
        href: "/admin/cheque-reminders",
        icon: "📝",
      },
      {
        label: "Party Ledgers",
        href: "/admin/party-ledgers",
        icon: "📒",
      },
      {
        label: "Reconciliation",
        href: "/admin/reconciliation",
        icon: "✅",
      },
      {
        label: "Customer Dues",
        href: "/admin/customer-dues",
        icon: "💰",
      },
      {
        label: "Payments",
        href: "/admin/payments",
        icon: "💳",
      },
    ],
  },
  {
    id: "customers",
    label: "Customers",
    icon: "◎",
    items: [
      {
        label: "Customers",
        href: "/admin/customers",
        icon: "👥",
      },
      {
        label: "Customer Retention",
        href: "/admin/customer-retention",
        icon: "💎",
      },
      {
        label: "Customer Requests",
        href: "/admin/customer-requests",
        icon: "🔔",
      },
      {
        label: "WhatsApp Leads",
        href: "/admin/whatsapp-leads",
        icon: "💬",
      },
      {
        label: "NCS Club Members",
        href: "/admin/club-members",
        icon: "🎁",
      },
      { label: "Reviews", href: "/admin/reviews", icon: "⭐" },
      { label: "Coupons", href: "/admin/coupons", icon: "🎟️" },
    ],
  },
  {
    id: "growth",
    label: "Growth & Store",
    icon: "✦",
    items: [
      {
        label: "Marketing",
        href: "/admin/marketing",
        icon: "📣",
      },
      {
        label: "Digital Card Studio",
        href: "/admin/digital-card-studio",
        icon: "🪄",
      },
      {
        label: "Home Preview",
        href: "/admin/home-preview",
        icon: "🖥️",
      },
      {
        label: "Branding",
        href: "/admin/branding",
        icon: "🎨",
      },
      {
        label: "Shipping",
        href: "/admin/shipping",
        icon: "🚚",
      },
      { label: "SEO", href: "/admin/seo", icon: "🔍" },
      {
        label: "Analytics",
        href: "/admin/analytics",
        icon: "📊",
      },
      {
        label: "Meta Catalog",
        href: "/admin/meta-catalog",
        icon: "🛰️",
      },
      {
        label: "Store Details",
        href: "/admin/store-settings",
        icon: "⚙️",
      },
    ],
  },
];

const allMenuItems = menuGroups.flatMap((group) => group.items);





type TickerAlertItem = {
  id: string;
  type: "critical" | "warning" | "success" | "info" | "bank";
  label: string;
  message: string;
  href: string;
  isBankCheque: boolean;
};

const TICKER_DAY_MS = 86_400_000;

function startOfTickerDay(value: number) {
  const date = new Date(value);

  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  ).getTime();
}

function formatTickerMoney(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

function formatTickerDate(value: number) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function getTickerWaitingDays(
  createdAt: string | null | undefined
) {
  if (!createdAt) return 0;

  const created = new Date(createdAt).getTime();

  if (!Number.isFinite(created)) return 0;

  return Math.max(
    0,
    Math.floor((Date.now() - created) / TICKER_DAY_MS)
  );
}

function BusinessAlertTicker() {
  const pathname = usePathname();

  const [requestRows, setRequestRows] = useState<
    Record<string, unknown>[]
  >([]);
  const [productRows, setProductRows] = useState<
    Record<string, unknown>[]
  >([]);
  const [businessAlertRows, setBusinessAlertRows] = useState<
    Record<string, unknown>[]
  >([]);
  const [chequeRows, setChequeRows] = useState<
    Record<string, unknown>[]
  >([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [phase, setPhase] = useState<
    "entering" | "holding" | "leaving"
  >("entering");

  async function loadTickerData() {
    const [
      requestsResult,
      productsResult,
      alertsResult,
      chequesResult,
    ] = await Promise.all([
      supabase
        .from("customer_product_requests")
        .select("*")
        .in("status", [
          "WAITING",
          "MATCH_FOUND",
          "CUSTOMER_CONTACTED",
          "RESERVED",
        ])
        .order("created_at", { ascending: true })
        .limit(30),

      supabase.from("products").select("*").limit(120),

      supabase
        .from("business_alerts")
        .select("*")
        .eq("is_resolved", false)
        .order("created_at", { ascending: false })
        .limit(30),

      supabase
        .from("billing_cheques")
        .select("*")
        .eq("status", "UPCOMING")
        .eq("is_deleted", false)
        .order("due_date", { ascending: true })
        .limit(50),
    ]);

    if (!requestsResult.error) {
      setRequestRows(
        (requestsResult.data as Record<string, unknown>[]) || []
      );
    }

    if (!productsResult.error) {
      setProductRows(
        (productsResult.data as Record<string, unknown>[]) || []
      );
    }

    if (!alertsResult.error) {
      setBusinessAlertRows(
        (alertsResult.data as Record<string, unknown>[]) || []
      );
    }

    if (!chequesResult.error) {
      setChequeRows(
        (chequesResult.data as Record<string, unknown>[]) || []
      );
    }
  }

  useEffect(() => {
    if (pathname === "/admin/login") return;

    void loadTickerData();

    const channel = supabase
      .channel("ncs-all-business-alerts-ticker")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "customer_product_requests",
        },
        () => void loadTickerData()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "products",
        },
        () => void loadTickerData()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "business_alerts",
        },
        () => void loadTickerData()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "billing_cheques",
        },
        () => void loadTickerData()
      )
      .subscribe();

    const refreshTimer = window.setInterval(
      () => void loadTickerData(),
      60_000
    );

    return () => {
      window.clearInterval(refreshTimer);
      void supabase.removeChannel(channel);
    };
  }, [pathname]);

  const tickerItems = useMemo<TickerAlertItem[]>(() => {
    const items: TickerAlertItem[] = [];

    requestRows.forEach((row) => {
      const id = String(row.id || crypto.randomUUID());
      const status = String(row.status || "WAITING");
      const customerName = String(
        row.customer_name || "Customer"
      ).trim();
      const itemName = String(
        row.product_name ||
          row.item_name ||
          row.category ||
          "Requested item"
      ).trim();
      const size = String(row.size || "").trim();
      const colour = String(
        row.colour || row.color || ""
      ).trim();
      const waitingDays = getTickerWaitingDays(
        String(row.requested_at || row.created_at || "")
      );

      if (status === "MATCH_FOUND") {
        items.push({
          id: `request-match-${id}`,
          type: "success",
          label: "STOCK MATCH",
          message: `${itemName}${
            size ? ` • Size ${size}` : ""
          }${colour ? ` • ${colour}` : ""} • ${customerName} is waiting`,
          href: "/admin/customer-requests?status=MATCH_FOUND",
          isBankCheque: false,
        });
        return;
      }

      items.push({
        id: `request-${id}`,
        type:
          waitingDays >= 15
            ? "critical"
            : waitingDays >= 7
              ? "warning"
              : "info",
        label: "CUSTOMER REQUEST",
        message: `${customerName} • ${itemName}${
          size ? ` • Size ${size}` : ""
        } • waiting ${waitingDays} day${
          waitingDays === 1 ? "" : "s"
        }`,
        href: "/admin/customer-requests",
        isBankCheque: false,
      });
    });

    productRows.forEach((row) => {
      const stock = Number(
        row.stock ??
          row.quantity ??
          row.total_stock ??
          row.available_stock ??
          0
      );
      const lowStockLimit = Number(
        row.low_stock_limit ??
          row.lowStockLimit ??
          row.low_stock_alert ??
          5
      );
      const isActive =
        row.is_active === undefined ||
        row.is_active === null ||
        row.is_active === true;

      if (
        !isActive ||
        !Number.isFinite(stock) ||
        stock > lowStockLimit
      ) {
        return;
      }

      const id = String(row.id || crypto.randomUUID());
      const name = String(
        row.product_name ||
          row.name ||
          row.title ||
          "Product"
      ).trim();

      items.push({
        id: `stock-${id}`,
        type: stock <= 0 ? "critical" : "warning",
        label: stock <= 0 ? "OUT OF STOCK" : "LOW STOCK",
        message: `${name} • ${
          stock <= 0 ? "No stock left" : `${stock} left`
        } • alert at ${lowStockLimit}`,
        href: "/admin/low-stock-report",
        isBankCheque: false,
      });
    });

    businessAlertRows.forEach((row) => {
      const id = String(row.id || crypto.randomUUID());
      const priority = String(
        row.priority || "INFO"
      ).toUpperCase();

      items.push({
        id: `business-${id}`,
        type:
          priority === "CRITICAL"
            ? "critical"
            : priority === "WARNING"
              ? "warning"
              : priority === "SUCCESS"
                ? "success"
                : "info",
        label: String(
          row.title || row.alert_type || "BUSINESS ALERT"
        ).toUpperCase(),
        message: String(row.message || "").trim(),
        href: String(row.target_route || "/admin/dashboard"),
        isBankCheque: false,
      });
    });

    const today = startOfTickerDay(Date.now());

    chequeRows.forEach((row) => {
      const dueDate = startOfTickerDay(Number(row.due_date));
      const difference = Math.round(
        (dueDate - today) / TICKER_DAY_MS
      );

      if (!Number.isFinite(difference) || difference > 2) {
        return;
      }

      const label =
        difference < 0
          ? `CHEQUE OVERDUE ${Math.abs(difference)} DAY${
              Math.abs(difference) === 1 ? "" : "S"
            }`
          : difference === 0
            ? "CHEQUE DUE TODAY"
            : difference === 1
              ? "CHEQUE DUE TOMORROW"
              : "CHEQUE DUE IN 2 DAYS";

      items.push({
        id: `cheque-${String(row.id || crypto.randomUUID())}`,
        type: "bank",
        label,
        message: `${String(
          row.supplier_name || "Supplier"
        )} • ${formatTickerMoney(Number(row.amount || 0))} • ${String(
          row.bank_name || "Bank"
        )} / ${String(row.cheque_number || "")} • ${formatTickerDate(
          dueDate
        )}`,
        href: "/admin/cheque-reminders",
        isBankCheque: true,
      });
    });

    if (items.length === 0) {
      items.push({
        id: "all-clear",
        type: "success",
        label: "ALL SYSTEMS READY",
        message:
          "No urgent customer requests, stock alerts or cheque reminders.",
        href: "/admin/dashboard",
        isBankCheque: false,
      });
    }

    return items.slice(0, 60);
  }, [
    requestRows,
    productRows,
    businessAlertRows,
    chequeRows,
  ]);

  useEffect(() => {
    setActiveIndex((current) =>
      tickerItems.length === 0
        ? 0
        : current % tickerItems.length
    );
  }, [tickerItems.length]);

  const activeItem =
    tickerItems[activeIndex % tickerItems.length];

  useEffect(() => {
    if (!activeItem) return;

    setPhase("entering");

    const enterTime = 850;
    const holdTime = activeItem.isBankCheque ? 5_000 : 700;
    const leaveTime = 850;

    const holdTimer = window.setTimeout(() => {
      setPhase("holding");
    }, enterTime);

    const leaveTimer = window.setTimeout(() => {
      setPhase("leaving");
    }, enterTime + holdTime);

    const nextTimer = window.setTimeout(() => {
      setActiveIndex((current) =>
        tickerItems.length <= 1
          ? 0
          : (current + 1) % tickerItems.length
      );
      setPhase("entering");
    }, enterTime + holdTime + leaveTime);

    return () => {
      window.clearTimeout(holdTimer);
      window.clearTimeout(leaveTimer);
      window.clearTimeout(nextTimer);
    };
  }, [activeIndex, activeItem, tickerItems.length]);

  if (
    pathname === "/admin/login" ||
    tickerItems.length === 0 ||
    !activeItem
  ) {
    return null;
  }

  return (
    <section
      className={`ncsBusinessTicker ${
        activeItem.isBankCheque ? "ncsTickerBankActive" : ""
      }`}
      aria-label="Live business alerts"
    >
      <Link
        href={
          activeItem.isBankCheque
            ? "/admin/cheque-reminders"
            : "/admin/dashboard"
        }
        className="ncsTickerLiveBadge"
      >
        <span className="ncsTickerLiveDot" />
        LIVE BUSINESS ALERTS
      </Link>

      <div className="ncsTickerViewport">
        <Link
          key={`${activeItem.id}-${activeIndex}`}
          href={activeItem.href}
          className={`ncsChequeTickerCard ncsChequeTickerCard-${phase} ncsChequeTickerCard-${activeItem.type} ${
            activeItem.isBankCheque
              ? "ncsChequeTickerCard-bank-blink"
              : ""
          }`}
        >
          <span className="ncsChequeTickerLight" />

          <span className="ncsChequeTickerStatus">
            {activeItem.label}
          </span>

          <span className="ncsChequeTickerSupplier">
            {activeItem.message}
          </span>

          <span className="ncsTickerArrow">›</span>
        </Link>
      </div>
    </section>
  );
}

export default function AdminLayout({
  children,
}: AdminLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const manifestLinks = Array.from(
      document.querySelectorAll<HTMLLinkElement>('link[rel="manifest"]'),
    );

    manifestLinks.forEach((link) => {
      if (!link.dataset.ncsPreviousManifestHref) {
        link.dataset.ncsPreviousManifestHref =
          link.getAttribute("href") || "";
      }

      link.setAttribute(
        "href",
        "/admin-manifest.webmanifest",
      );
    });

    let adminManifestLink: HTMLLinkElement | null = null;

    if (manifestLinks.length === 0) {
      adminManifestLink = document.createElement("link");
      adminManifestLink.rel = "manifest";
      adminManifestLink.href = "/admin-manifest.webmanifest";
      adminManifestLink.dataset.ncsAdminManifest = "true";
      document.head.appendChild(adminManifestLink);
    }

    const themeMeta =
      document.querySelector<HTMLMetaElement>(
        'meta[name="theme-color"]',
      );

    const previousThemeColor =
      themeMeta?.getAttribute("content") || "";

    let createdThemeMeta: HTMLMetaElement | null = null;

    if (themeMeta) {
      themeMeta.setAttribute("content", "#0B6670");
    } else {
      createdThemeMeta = document.createElement("meta");
      createdThemeMeta.name = "theme-color";
      createdThemeMeta.content = "#0B6670";
      document.head.appendChild(createdThemeMeta);
    }

    return () => {
      manifestLinks.forEach((link) => {
        const previousHref =
          link.dataset.ncsPreviousManifestHref;

        if (previousHref !== undefined) {
          if (previousHref) {
            link.setAttribute("href", previousHref);
          } else {
            link.removeAttribute("href");
          }

          delete link.dataset.ncsPreviousManifestHref;
        }
      });

      adminManifestLink?.remove();

      if (themeMeta) {
        if (previousThemeColor) {
          themeMeta.setAttribute(
            "content",
            previousThemeColor,
          );
        }
      }

      createdThemeMeta?.remove();
    };
  }, []);

  const [checkingAccess, setCheckingAccess] = useState(true);
  const [hasAdminAccess, setHasAdminAccess] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [collapsedFlyoutGroup, setCollapsedFlyoutGroup] = useState<string | null>(null);
  const [menuSearch, setMenuSearch] = useState("");
  const [openMenuGroup, setOpenMenuGroup] = useState("overview");
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [favoriteHrefs, setFavoriteHrefs] = useState<string[]>([]);
  const [recentHrefs, setRecentHrefs] = useState<string[]>([]);
  const [adminEmail, setAdminEmail] = useState("");
  const [offlinePosAccess, setOfflinePosAccess] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  const isLoginPage = pathname === "/admin/login";

  const activeMenuGroup = useMemo(
    () =>
      menuGroups.find((group) =>
        group.items.some((item) => {
          if (item.href === "/admin/dashboard") {
            return pathname === "/admin" || pathname === "/admin/dashboard";
          }

          if (item.href === "/admin/products") {
            return pathname === "/admin/products";
          }

          return (
            pathname === item.href ||
            pathname.startsWith(`${item.href}/`)
          );
        }),
      ) || menuGroups[0],
    [pathname],
  );

  const normalizedMenuSearch = menuSearch.trim().toLowerCase();

  const searchedMenuGroups = useMemo(() => {
    if (!normalizedMenuSearch) return menuGroups;

    return menuGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) =>
          `${item.label} ${group.label}`
            .toLowerCase()
            .includes(normalizedMenuSearch),
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [normalizedMenuSearch]);

  useEffect(() => {
    setOpenMenuGroup("");
  }, [pathname]);

  useEffect(() => {
    setCollapsedFlyoutGroup(null);
  }, [pathname]);

  useEffect(() => {
    try {
      const favoritesRaw = window.localStorage.getItem(
        "ncs_admin_favorite_hrefs_v1",
      );
      const recentsRaw = window.localStorage.getItem(
        "ncs_admin_recent_hrefs_v1",
      );

      if (favoritesRaw) {
        const parsed = JSON.parse(favoritesRaw);
        if (Array.isArray(parsed)) {
          setFavoriteHrefs(parsed.filter((value) => typeof value === "string"));
        }
      }

      if (recentsRaw) {
        const parsed = JSON.parse(recentsRaw);
        if (Array.isArray(parsed)) {
          setRecentHrefs(parsed.filter((value) => typeof value === "string"));
        }
      }
    } catch {
      setFavoriteHrefs([]);
      setRecentHrefs([]);
    }
  }, []);

  useEffect(() => {
    if (isLoginPage || offlinePosAccess) return;

    const currentItem = allMenuItems.find((item) => isActiveRoute(item.href));
    if (!currentItem) return;

    setRecentHrefs((current) => {
      const next = [
        currentItem.href,
        ...current.filter((href) => href !== currentItem.href),
      ].slice(0, 4);

      window.localStorage.setItem(
        "ncs_admin_recent_hrefs_v1",
        JSON.stringify(next),
      );

      return next;
    });
  }, [isLoginPage, offlinePosAccess, pathname]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCommandOpen(false);
        return;
      }

      const isCommandShortcut =
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k";

      if (!isCommandShortcut) return;

      event.preventDefault();

      if (
        isLoginPage ||
        offlinePosAccess
      ) {
        return;
      }

      setCommandOpen(true);
      setCommandQuery("");
    };

    window.addEventListener("keydown", handleShortcut);

    return () => {
      window.removeEventListener("keydown", handleShortcut);
    };
  }, [isLoginPage, offlinePosAccess]);

  useEffect(() => {
    if (isLoginPage) {
      setCheckingAccess(false);
      setHasAdminAccess(true);
      return;
    }

    let active = true;

    const allowOfflinePosIfPossible = () => {
      const offlineAllowed =
        pathname === "/admin/pos" && hasOfflinePosSession();

      if (offlineAllowed) {
        setOfflinePosAccess(true);
        setAdminEmail("Offline POS");
        setHasAdminAccess(true);
        setCheckingAccess(false);
        return true;
      }

      return false;
    };

    async function checkAccess() {
      setCheckingAccess(true);
      setIsOnline(isBrowserOnline());

      if (!isBrowserOnline() && allowOfflinePosIfPossible()) {
        return;
      }

      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (!active) return;

        if (error || !session?.user) {
          if (allowOfflinePosIfPossible()) {
            return;
          }

          setOfflinePosAccess(false);
          setHasAdminAccess(false);
          router.replace("/admin/login");
          return;
        }

        const email =
          session.user.email?.trim().toLowerCase() || "";

        if (email !== ADMIN_EMAIL) {
          await supabase.auth.signOut({ scope: "local" });

          if (!active) return;

          if (allowOfflinePosIfPossible()) {
            return;
          }

          setOfflinePosAccess(false);
          setHasAdminAccess(false);
          router.replace("/admin/login");
          return;
        }

        setOfflinePosAccess(false);
        setAdminEmail(email);
        setHasAdminAccess(true);
      } catch (error) {
        if (isBrowserOnline()) {
          console.error("Admin access check error:", error);
        }

        if (!active) return;

        if (allowOfflinePosIfPossible()) {
          return;
        }

        setOfflinePosAccess(false);
        setHasAdminAccess(false);
        router.replace("/admin/login");
      } finally {
        if (active) {
          setCheckingAccess(false);
        }
      }
    }

    const handleNetworkChange = () => {
      setIsOnline(isBrowserOnline());

      if (!isBrowserOnline()) {
        if (!allowOfflinePosIfPossible()) {
          router.replace("/admin/login");
        }
        return;
      }

      void checkAccess();
    };

    void checkAccess();

    window.addEventListener("online", handleNetworkChange);
    window.addEventListener("offline", handleNetworkChange);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;

      const email =
        session?.user?.email?.trim().toLowerCase() || "";

      if (session?.user && email === ADMIN_EMAIL) {
        setOfflinePosAccess(false);
        setAdminEmail(email);
        setHasAdminAccess(true);
        setCheckingAccess(false);
        return;
      }

      if (!session && !allowOfflinePosIfPossible()) {
        setAdminEmail("");
        setOfflinePosAccess(false);
        setHasAdminAccess(false);
        setCheckingAccess(false);
        router.replace("/admin/login");
      }
    });

    return () => {
      active = false;
      window.removeEventListener("online", handleNetworkChange);
      window.removeEventListener("offline", handleNetworkChange);
      subscription.unsubscribe();
    };
  }, [isLoginPage, pathname, router]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  async function handleLogout() {
    try {
      window.sessionStorage.removeItem(OFFLINE_POS_SESSION_KEY);

      if (offlinePosAccess || !isBrowserOnline()) {
        setAdminEmail("");
        setOfflinePosAccess(false);
        setHasAdminAccess(false);
        setSidebarOpen(false);
        window.location.replace("/admin/login");
        return;
      }

      const { error } = await supabase.auth.signOut({
        scope: "local",
      });

      if (error) {
        throw error;
      }

      setAdminEmail("");
      setHasAdminAccess(false);
      setSidebarOpen(false);

      window.location.replace("/admin/login");
    } catch (error) {
      console.error("Admin logout error:", error);
      alert("Unable to logout. Please try again.");
    }
  }

  const favoriteItems = useMemo(
    () =>
      favoriteHrefs
        .map((href) => allMenuItems.find((item) => item.href === href))
        .filter((item): item is AdminMenuItem => Boolean(item))
        .slice(0, 5),
    [favoriteHrefs],
  );

  const recentItems = useMemo(
    () =>
      recentHrefs
        .map((href) => allMenuItems.find((item) => item.href === href))
        .filter((item): item is AdminMenuItem => Boolean(item))
        .slice(0, 4),
    [recentHrefs],
  );

  const commandItems = useMemo(() => {
    const query = commandQuery.trim().toLowerCase();

    if (!query) {
      return allMenuItems.slice(0, 18);
    }

    return allMenuItems
      .filter((item) =>
        `${item.label} ${item.href}`.toLowerCase().includes(query),
      )
      .slice(0, 18);
  }, [commandQuery]);

  function toggleFavorite(href: string) {
    setFavoriteHrefs((current) => {
      const next = current.includes(href)
        ? current.filter((value) => value !== href)
        : [href, ...current].slice(0, 5);

      window.localStorage.setItem(
        "ncs_admin_favorite_hrefs_v1",
        JSON.stringify(next),
      );

      return next;
    });
  }

  function isActiveRoute(href: string) {
    if (href === "/admin/dashboard") {
      return pathname === "/admin" || pathname === "/admin/dashboard";
    }

    if (href === "/admin/products") {
      return pathname === "/admin/products";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (checkingAccess) {
    return (
      <main className="ncsCheckingPage">
        <div className="ncsCheckingLogo">NCS</div>
        <div className="ncsSpinner" />
        <h2>Opening Admin Studio...</h2>
        <p>Verifying your secure NEW CITY STYLE admin session.</p>

        <style jsx global>{`
          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
          }

          .ncsCheckingPage {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 24px;
            background:
              radial-gradient(
                circle at 18% 18%,
                rgba(212, 175, 55, 0.18),
                transparent 28%
              ),
              linear-gradient(135deg, #24114a, #5a39d6, #164ca8);
            color: #ffffff;
            text-align: center;
            font-family: Poppins, Inter, Arial, sans-serif;
          }

          .ncsCheckingLogo {
            width: 88px;
            height: 88px;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 2px solid #d4af37;
            border-radius: 25px;
            background: rgba(212, 175, 55, 0.1);
            color: #d4af37;
            font-size: 25px;
            font-weight: 950;
            letter-spacing: 2px;
          }

          .ncsSpinner {
            width: 45px;
            height: 45px;
            margin-top: 25px;
            border: 4px solid rgba(255, 255, 255, 0.22);
            border-top-color: #d4af37;
            border-radius: 50%;
            animation: ncsSpin 0.8s linear infinite;
          }

          .ncsCheckingPage h2 {
            margin: 18px 0 0;
            font-size: 21px;
          }

          .ncsCheckingPage p {
            margin: 9px 0 0;
            color: rgba(255, 255, 255, 0.68);
            font-size: 13px;
          }

          @keyframes ncsSpin {
            to {
              transform: rotate(360deg);
            }
          }
        `}</style>
      </main>
    );
  }

  if (!hasAdminAccess) {
    return null;
  }

  return (
    <div
      className={
        sidebarCollapsed
          ? "ncsAdminShell ncsAdminShellCollapsed"
          : "ncsAdminShell"
      }
    >
      <button
        type="button"
        className="ncsMobileMenuButton"
        onClick={() => setSidebarOpen((current) => !current)}
        aria-label="Open admin menu"
      >
        ☰
      </button>

      {sidebarOpen && (
        <button
          type="button"
          className="ncsMobileOverlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close admin menu"
        />
      )}

      {commandOpen && !offlinePosAccess && (
        <div
          className="ncsCommandOverlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.currentTarget === event.target) {
              setCommandOpen(false);
            }
          }}
        >
          <section
            className="ncsCommandPalette"
            role="dialog"
            aria-modal="true"
            aria-label="Admin command palette"
          >
            <div className="ncsCommandHeader">
              <div>
                <span>NEW CITY STYLE</span>
                <strong>Command Palette</strong>
              </div>

              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                aria-label="Close command palette"
              >
                ×
              </button>
            </div>

            <div className="ncsCommandSearchWrap">
              <span>⌕</span>
              <input
                autoFocus
                value={commandQuery}
                onChange={(event) => setCommandQuery(event.target.value)}
                placeholder="Type page or action..."
              />
              <kbd>ESC</kbd>
            </div>

            <div className="ncsCommandResults">
              {commandItems.map((item) => (
                <Link
                  key={`command-${item.href}`}
                  href={item.href}
                  className="ncsCommandResult"
                  onClick={() => setCommandOpen(false)}
                >
                  <span className="ncsCommandResultIcon">{item.icon}</span>
                  <div>
                    <strong>{item.label}</strong>
                    <small>{item.href}</small>
                  </div>
                  <span className="ncsCommandResultArrow">↗</span>
                </Link>
              ))}

              {commandItems.length === 0 && (
                <div className="ncsCommandEmpty">
                  No matching page found.
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      <aside
        className={`ncsSidebar ${
          sidebarOpen ? "ncsSidebarOpen" : ""
        } ${sidebarCollapsed ? "ncsSidebarCollapsed" : ""}`}
      >
        <button
          type="button"
          className="ncsSidebarCollapseButton"
          onClick={() => {
            setCollapsedFlyoutGroup(null);
            setSidebarCollapsed((current) => !current);
          }}
          aria-label={
            sidebarCollapsed
              ? "Expand admin sidebar"
              : "Collapse admin sidebar"
          }
          title={
            sidebarCollapsed
              ? "Expand sidebar"
              : "Collapse sidebar"
          }
        >
          {sidebarCollapsed ? "›" : "‹"}
        </button>
        <div className="ncsBrandArea">
          <div className="ncsBrandLogo">NCS</div>

          <div className="ncsBrandText">
            <strong>NEW CITY STYLE</strong>
            <span>Business Intelligence Matrix</span>
          </div>
        </div>

        {!sidebarCollapsed && (
          <section
            className={`ncsSidebarIntelligence ${
              offlinePosAccess ? "ncsSidebarIntelligenceOffline" : ""
            }`}
            aria-label="NCS intelligence matrix status"
          >
            <div className="ncsSidebarIntelTop">
              <span>
                <i />
                NCS INTELLIGENCE
              </span>
              <b>{offlinePosAccess ? "LOCAL" : "LIVE"}</b>
            </div>

            <div className="ncsSidebarIntelCore">
              <div className="ncsSidebarIntelGlyph" aria-hidden="true">
                <span />
                <b>◈</b>
                <i />
              </div>

              <div className="ncsSidebarIntelCopy">
                <small>ACTIVE MATRIX</small>
                <strong>
                  {offlinePosAccess ? "POS CORE" : activeMenuGroup.label}
                </strong>
                <span>
                  {offlinePosAccess
                    ? "Secure local billing channel"
                    : `${activeMenuGroup.items.length} connected tools`}
                </span>
              </div>
            </div>

            {!offlinePosAccess && (
              <div className="ncsSidebarIntelMetrics">
                <span>
                  <b>{allMenuItems.length}</b>
                  <small>TOOLS</small>
                </span>
                <span>
                  <b>{favoriteItems.length}</b>
                  <small>PINNED</small>
                </span>
                <span>
                  <b>{recentItems.length}</b>
                  <small>RECENT</small>
                </span>
              </div>
            )}
          </section>
        )}

        <nav className="ncsMenu" aria-label="Admin navigation">
          {offlinePosAccess ? (
            <Link
              href="/admin/pos"
              className={
                isActiveRoute("/admin/pos")
                  ? "ncsMenuItem ncsActiveMenuItem"
                  : "ncsMenuItem"
              }
              title="Billing / POS"
            >
              <span className="ncsMenuIcon">🧾</span>
              <span className="ncsMenuLabel">Billing / POS</span>
            </Link>
          ) : sidebarCollapsed ? (
            <div className="ncsCollapsedNavWrap">
              <div className="ncsCollapsedGroupRail">
                {menuGroups.map((group) => {
                  const groupActive = group.id === activeMenuGroup.id;
                  const flyoutOpen = collapsedFlyoutGroup === group.id;

                  return (
                    <button
                      key={group.id}
                      type="button"
                      className={
                        `${groupActive ? "ncsCollapsedGroupButton ncsCollapsedGroupButtonActive" : "ncsCollapsedGroupButton"} ${
                          flyoutOpen ? "ncsCollapsedGroupButtonFlyoutOpen" : ""
                        }`
                      }
                      title={group.label}
                      aria-label={`Open ${group.label}`}
                      aria-expanded={flyoutOpen}
                      onClick={() =>
                        setCollapsedFlyoutGroup((current) =>
                          current === group.id ? null : group.id,
                        )
                      }
                    >
                      <span>{group.icon}</span>
                    </button>
                  );
                })}
              </div>

              {collapsedFlyoutGroup && (() => {
                const group = menuGroups.find(
                  (item) => item.id === collapsedFlyoutGroup,
                );

                if (!group) return null;

                return (
                  <section
                    className="ncsCollapsedFlyout"
                    aria-label={`${group.label} menu`}
                  >
                    <header className="ncsCollapsedFlyoutHeader">
                      <div className="ncsCollapsedFlyoutHeaderIcon">
                        {group.icon}
                      </div>
                      <div>
                        <strong>{group.label}</strong>
                        <span>{group.items.length} tools</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCollapsedFlyoutGroup(null)}
                        aria-label={`Close ${group.label} menu`}
                      >
                        ×
                      </button>
                    </header>

                    <div className="ncsCollapsedFlyoutItems">
                      {group.items.map((item) => (
                        <Link
                          key={`collapsed-${item.href}`}
                          href={item.href}
                          className={
                            isActiveRoute(item.href)
                              ? "ncsCollapsedFlyoutItem ncsCollapsedFlyoutItemActive"
                              : "ncsCollapsedFlyoutItem"
                          }
                          onClick={() => setCollapsedFlyoutGroup(null)}
                        >
                          <span className="ncsCollapsedFlyoutItemIcon">
                            {item.icon}
                          </span>
                          <div>
                            <strong>{item.label}</strong>
                            <small>{item.href.replace("/admin/", "").replaceAll("-", " ")}</small>
                          </div>
                          <span className="ncsCollapsedFlyoutArrow">›</span>
                        </Link>
                      ))}
                    </div>
                  </section>
                );
              })()}
            </div>
          ) : (
            <>
              <div className="ncsMenuSearchWrap">
                <span className="ncsMenuSearchIcon">⌕</span>
                <input
                  value={menuSearch}
                  onChange={(event) => setMenuSearch(event.target.value)}
                  className="ncsMenuSearch"
                  placeholder="Search menu..."
                  aria-label="Search admin menu"
                />
                {menuSearch && (
                  <button
                    type="button"
                    className="ncsMenuSearchClear"
                    onClick={() => setMenuSearch("")}
                    aria-label="Clear menu search"
                  >
                    ×
                  </button>
                )}
              </div>

              <button
                type="button"
                className="ncsCommandTrigger"
                onClick={() => {
                  setCommandOpen(true);
                  setCommandQuery("");
                }}
              >
                <span>⌘</span>
                <strong>Command Palette</strong>
                <kbd>Ctrl K</kbd>
              </button>

              {(favoriteItems.length > 0 || recentItems.length > 0) &&
                !normalizedMenuSearch && (
                  <div className="ncsMenuSmartArea">
                    {favoriteItems.length > 0 && (
                      <div className="ncsSmartBlock">
                        <div className="ncsSmartBlockHeader">
                          <span>★ FAVORITES</span>
                          <small>{favoriteItems.length}</small>
                        </div>

                        <div className="ncsSmartLinks">
                          {favoriteItems.map((item) => (
                            <Link
                              key={`favorite-${item.href}`}
                              href={item.href}
                              className={
                                isActiveRoute(item.href)
                                  ? "ncsSmartLink ncsSmartLinkActive"
                                  : "ncsSmartLink"
                              }
                            >
                              <span>{item.icon}</span>
                              <strong>{item.label}</strong>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {recentItems.length > 0 && (
                      <div className="ncsSmartBlock">
                        <div className="ncsSmartBlockHeader">
                          <span>RECENT</span>
                          <small>{recentItems.length}</small>
                        </div>

                        <div className="ncsSmartLinks">
                          {recentItems.map((item) => (
                            <Link
                              key={`recent-${item.href}`}
                              href={item.href}
                              className="ncsSmartLink"
                            >
                              <span>{item.icon}</span>
                              <strong>{item.label}</strong>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              <div className="ncsMenuGroups">
                {searchedMenuGroups.map((group) => {
                  const groupHasActiveItem = group.items.some((item) =>
                    isActiveRoute(item.href),
                  );

                  const groupOpen =
                    openMenuGroup === group.id;

                  return (
                    <div
                      key={group.id}
                      className={
                        groupHasActiveItem
                          ? "ncsMenuGroup ncsMenuGroupActive"
                          : "ncsMenuGroup"
                      }
                    >
                      <button
                        type="button"
                        className="ncsMenuGroupButton"
                        onClick={() =>
                          setOpenMenuGroup((current) =>
                            current === group.id ? "" : group.id,
                          )
                        }
                        aria-expanded={groupOpen}
                      >
                        <span className="ncsMenuGroupIcon">
                          {group.icon}
                        </span>

                        <span className="ncsMenuGroupLabel">
                          {group.label}
                        </span>

                        <span className="ncsMenuGroupCount">
                          {group.items.length}
                        </span>

                        <span
                          className={
                            groupOpen
                              ? "ncsMenuGroupChevron ncsMenuGroupChevronOpen"
                              : "ncsMenuGroupChevron"
                          }
                        >
                          ›
                        </span>
                      </button>

                      <div
                        className={
                          groupOpen
                            ? "ncsMenuGroupItems ncsMenuGroupItemsOpen"
                            : "ncsMenuGroupItems"
                        }
                      >
                          {group.items.map((item) => (
                            <Link
                              key={item.href}
                              href={item.href}
                              title={item.label}
                              onClick={() => setOpenMenuGroup("")}
                              className={
                                isActiveRoute(item.href)
                                  ? "ncsMenuItem ncsActiveMenuItem"
                                  : "ncsMenuItem"
                              }
                            >
                              <span className="ncsMenuIcon">
                                {item.icon}
                              </span>
                              <span className="ncsMenuLabel">
                                {item.label}
                              </span>
                              <button
                                type="button"
                                className={
                                  favoriteHrefs.includes(item.href)
                                    ? "ncsFavoriteButton ncsFavoriteButtonActive"
                                    : "ncsFavoriteButton"
                                }
                                aria-label={
                                  favoriteHrefs.includes(item.href)
                                    ? `Remove ${item.label} from favorites`
                                    : `Add ${item.label} to favorites`
                                }
                                title={
                                  favoriteHrefs.includes(item.href)
                                    ? "Remove favorite"
                                    : "Add favorite"
                                }
                                onClick={(event) => {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  toggleFavorite(item.href);
                                }}
                              >
                                ★
                              </button>
                            </Link>
                          ))}
                        </div>
                    </div>
                  );
                })}

                {searchedMenuGroups.length === 0 && (
                  <div className="ncsMenuEmpty">
                    <strong>No menu found</strong>
                    <span>Try another keyword.</span>
                  </div>
                )}
              </div>
            </>
          )}
        </nav>

        {!sidebarCollapsed && openMenuGroup && (() => {
          const group = searchedMenuGroups.find(
            (item) => item.id === openMenuGroup,
          );

          if (!group) return null;

          return (
            <section
              className="ncsExpandedFlyout"
              aria-label={`${group.label} menu`}
            >
              <header className="ncsExpandedFlyoutHeader">
                <div className="ncsExpandedFlyoutHeaderIcon">
                  {group.icon}
                </div>

                <div>
                  <strong>{group.label}</strong>
                  <span>{group.items.length} tools</span>
                </div>

                <button
                  type="button"
                  onClick={() => setOpenMenuGroup("")}
                  aria-label={`Close ${group.label} menu`}
                >
                  ×
                </button>
              </header>

              <div className="ncsExpandedFlyoutItems">
                {group.items.map((item) => (
                  <Link
                    key={`expanded-flyout-${item.href}`}
                    href={item.href}
                    className={
                      isActiveRoute(item.href)
                        ? "ncsExpandedFlyoutItem ncsExpandedFlyoutItemActive"
                        : "ncsExpandedFlyoutItem"
                    }
                    onClick={() => setOpenMenuGroup("")}
                  >
                    <span className="ncsExpandedFlyoutItemIcon">
                      {item.icon}
                    </span>

                    <div>
                      <strong>{item.label}</strong>
                      <small>
                        {item.href
                          .replace("/admin/", "")
                          .replaceAll("-", " ")}
                      </small>
                    </div>

                    <span className="ncsExpandedFlyoutArrow">›</span>
                  </Link>
                ))}
              </div>
            </section>
          );
        })()}

        <div className="ncsSidebarBottom">
          <div className="ncsAdminIdentity">
            <div className="ncsAdminAvatar">N</div>

            <div className="ncsAdminText">
              <strong>
                {offlinePosAccess ? "Offline POS Operator" : "Administrator"}
              </strong>
              <span>
                {offlinePosAccess
                  ? isOnline
                    ? "Internet restored — sync will start"
                    : "POS-only local access"
                  : adminEmail}
              </span>
            </div>
          </div>

          {!offlinePosAccess && (
            <Link href="/" className="ncsViewStoreButton">
              <span>🏪</span>
              View Store
            </Link>
          )}

          <button
            type="button"
            className="ncsLogoutButton"
            onClick={handleLogout}
          >
            <span>🚪</span>
            Logout
          </button>
        </div>
      </aside>

      <main className="ncsAdminContent">
        {offlinePosAccess && (
          <div className="ncsOfflinePosBanner">
            <span>● OFFLINE POS</span>
            <strong>Cached stock billing is active</strong>
            <small>
              Bills are saved safely on this computer and will sync
              automatically when internet returns.
            </small>
          </div>
        )}

        <div className="ncsAdminPageContent">{children}</div>
      </main>

      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        html,
        body {
          margin: 0;
          min-height: 100%;
        }

        body {
          background: #f8f4ec;
        }

        .ncsAdminShell {
          min-height: 100vh;
          background: #f8f4ec;
          font-family: Poppins, Inter, Arial, sans-serif;
        }


        .ncsAdminPageContent {
          min-width: 0;
        }


.ncsBusinessTicker {
  position: sticky;
  z-index: 80;
  top: 0;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  min-height: 62px;
  overflow: hidden;
  border-top: 1px solid rgba(212, 175, 55, 0.75);
  border-bottom: 1px solid rgba(212, 175, 55, 0.82);
  background:
    radial-gradient(
      circle at 18% 20%,
      rgba(212, 175, 55, 0.22),
      transparent 24%
    ),
    linear-gradient(90deg, #fffdf7, #f8f4ec, #fff8df);
  box-shadow:
    0 10px 26px rgba(3, 21, 63, 0.18),
    inset 0 -1px 0 rgba(255, 255, 255, 0.9);
}

.ncsTickerLiveBadge {
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-width: 190px;
  padding: 0 20px;
  border-right: 1px solid rgba(212, 175, 55, 0.78);
  background:
    radial-gradient(
      circle at 88% 18%,
      rgba(212, 175, 55, 0.22),
      transparent 34%
    ),
    linear-gradient(135deg, #020b24, #3b1e7a, #5a39d6);
  box-shadow: 9px 0 22px rgba(3, 21, 63, 0.2);
  color: #f3d66f !important;
  font-size: 10px;
  font-weight: 950;
  letter-spacing: 0.95px;
  text-decoration: none !important;
  white-space: nowrap;
}

.ncsTickerLiveDot {
  width: 9px;
  height: 9px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: #ffd75f;
  box-shadow:
    0 0 0 4px rgba(255, 215, 95, 0.16),
    0 0 15px rgba(255, 215, 95, 0.92);
  animation: ncsChequeBadgePulse 1.15s ease-in-out infinite;
}

.ncsTickerViewport {
  position: relative;
  min-width: 0;
  min-height: 62px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px 18px;
}

.ncsChequeTickerCard {
  position: absolute;
  left: 50%;
  top: 50%;
  width: max-content;
  max-width: calc(100% - 32px);
  min-height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 8px 16px 8px 13px;
  border: 1px solid rgba(10, 46, 115, 0.17);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.98);
  color: #5a39d6 !important;
  box-shadow:
    0 7px 18px rgba(3, 21, 63, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.96);
  text-decoration: none !important;
  white-space: nowrap;
  will-change: transform, opacity, box-shadow;
}

.ncsChequeTickerCard-entering {
  animation: ncsChequeEnter 0.76s cubic-bezier(0.22, 1, 0.36, 1)
    both;
}

.ncsChequeTickerCard-holding {
  transform: translate(-50%, -50%);
  opacity: 1;
}

.ncsChequeTickerCard-leaving {
  animation: ncsChequeLeave 0.8s cubic-bezier(0.64, 0, 0.78, 0)
    both;
}

.ncsChequeTickerCard-holding.ncsChequeTickerCard-bank-blink
  .ncsChequeTickerLight {
  animation: ncsChequeLightBlink 0.58s ease-in-out infinite;
}

.ncsChequeTickerCard-holding.ncsChequeTickerCard-bank-blink {
  animation: ncsChequeCardBlink 0.72s ease-in-out infinite;
}

.ncsChequeTickerLight {
  width: 12px;
  height: 12px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: #d4af37;
  box-shadow:
    0 0 0 4px rgba(212, 175, 55, 0.15),
    0 0 13px rgba(212, 175, 55, 0.7);
}

.ncsChequeTickerCard-today .ncsChequeTickerLight,
.ncsChequeTickerCard-overdue .ncsChequeTickerLight {
  background: #e02929;
  box-shadow:
    0 0 0 4px rgba(224, 41, 41, 0.15),
    0 0 17px rgba(224, 41, 41, 0.88);
}

.ncsChequeTickerStatus {
  display: inline-flex;
  align-items: center;
  min-height: 25px;
  padding: 4px 9px;
  border: 1px solid rgba(180, 132, 0, 0.34);
  border-radius: 999px;
  background: rgba(212, 175, 55, 0.13);
  color: #8a6400;
  font-size: 9px;
  font-weight: 950;
  letter-spacing: 0.55px;
}

.ncsChequeTickerCard-today .ncsChequeTickerStatus,
.ncsChequeTickerCard-overdue .ncsChequeTickerStatus {
  border-color: rgba(179, 38, 30, 0.38);
  background: rgba(179, 38, 30, 0.1);
  color: #a11f18;
}

.ncsChequeTickerCard-critical .ncsChequeTickerStatus {
  border-color: rgba(179, 38, 30, 0.38);
  background: rgba(179, 38, 30, 0.1);
  color: #a11f18;
}

.ncsChequeTickerCard-warning .ncsChequeTickerStatus,
.ncsChequeTickerCard-bank .ncsChequeTickerStatus {
  border-color: rgba(180, 132, 0, 0.38);
  background: rgba(212, 175, 55, 0.14);
  color: #8a6400;
}

.ncsChequeTickerCard-success .ncsChequeTickerStatus {
  border-color: rgba(22, 131, 74, 0.34);
  background: rgba(22, 131, 74, 0.1);
  color: #126b3e;
}

.ncsChequeTickerCard-info .ncsChequeTickerStatus {
  border-color: rgba(10, 46, 115, 0.24);
  background: rgba(10, 46, 115, 0.08);
  color: #5a39d6;
}

.ncsTickerBankActive {
  border-top-color: rgba(212, 175, 55, 0.95);
  border-bottom-color: rgba(212, 175, 55, 0.95);
}


.ncsChequeTickerSupplier,
.ncsChequeTickerAmount {
  overflow: hidden;
  color: #3b1e7a;
  font-size: 12px;
  font-weight: 900;
  text-overflow: ellipsis;
}

.ncsChequeTickerAmount {
  color: #9a7100;
}

.ncsChequeTickerBank,
.ncsChequeTickerDate {
  color: #42506d;
  font-size: 10px;
  font-weight: 800;
}

.ncsChequeTickerSeparator {
  color: rgba(10, 46, 115, 0.28);
  font-weight: 900;
}

.ncsTickerArrow {
  color: #b8890b;
  font-size: 20px;
  font-weight: 950;
  line-height: 1;
}

@keyframes ncsChequeEnter {
  from {
    transform: translate(90vw, -50%);
    opacity: 0.2;
  }
  to {
    transform: translate(-50%, -50%);
    opacity: 1;
  }
}

@keyframes ncsChequeLeave {
  from {
    transform: translate(-50%, -50%);
    opacity: 1;
  }
  to {
    transform: translate(-110vw, -50%);
    opacity: 0.15;
  }
}

@keyframes ncsChequeLightBlink {
  0%,
  100% {
    opacity: 0.35;
    transform: scale(0.82);
  }
  50% {
    opacity: 1;
    transform: scale(1.22);
  }
}

@keyframes ncsChequeCardBlink {
  0%,
  100% {
    box-shadow:
      0 7px 18px rgba(3, 21, 63, 0.12),
      0 0 0 1px rgba(179, 38, 30, 0.05);
  }
  50% {
    box-shadow:
      0 11px 26px rgba(179, 38, 30, 0.24),
      0 0 0 3px rgba(224, 41, 41, 0.13);
  }
}

@keyframes ncsChequeBadgePulse {
  0%,
  100% {
    opacity: 0.48;
    transform: scale(0.86);
  }
  50% {
    opacity: 1;
    transform: scale(1.08);
  }
}
        .ncsOfflinePosBanner {
          position: sticky;
          z-index: 85;
          top: 0;
          min-height: 54px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 10px 18px;
          border-top: 1px solid #d4af37;
          border-bottom: 1px solid #d4af37;
          background:
            radial-gradient(
              circle at 12% 20%,
              rgba(212, 175, 55, 0.18),
              transparent 24%
            ),
            linear-gradient(90deg, #fff8df, #fffdf7);
          color: #5a39d6;
          box-shadow: 0 8px 22px rgba(3, 21, 63, 0.12);
          text-align: center;
        }

        .ncsOfflinePosBanner span {
          color: #b8890b;
          font-size: 9px;
          font-weight: 950;
          letter-spacing: 0.8px;
        }

        .ncsOfflinePosBanner strong {
          font-size: 11px;
        }

        .ncsOfflinePosBanner small {
          color: #667085;
          font-size: 9px;
        }

        .ncsSidebar {
          position: fixed;
          z-index: 100;
          top: 0;
          bottom: 0;
          left: 0;
          width: 292px;
          display: flex;
          flex-direction: column;
          padding: 22px 17px;
          overflow: visible;
          background:
            radial-gradient(
              circle at 25% 0%,
              rgba(212, 175, 55, 0.18),
              transparent 26%
            ),
            linear-gradient(180deg, #24114a 0%, #08265f 48%, #5a39d6 100%);
          color: #ffffff;
          box-shadow: 12px 0 35px rgba(3, 21, 63, 0.2);
          scrollbar-width: thin;
          scrollbar-color: rgba(212, 175, 55, 0.55) transparent;
        }

        .ncsSidebar::-webkit-scrollbar {
          width: 5px;
        }

        .ncsSidebar::-webkit-scrollbar-thumb {
          border-radius: 10px;
          background: rgba(212, 175, 55, 0.55);
        }

        .ncsBrandArea {
          display: flex;
          align-items: center;
          gap: 13px;
          min-height: 68px;
          padding: 3px 7px 14px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.13);
        }

        .ncsBrandLogo {
          width: 60px;
          height: 60px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border: 2px solid #d4af37;
          border-radius: 18px;
          background: rgba(212, 175, 55, 0.08);
          color: #d4af37;
          font-size: 18px;
          font-weight: 950;
          letter-spacing: 1px;
        }

        .ncsBrandText {
          min-width: 0;
        }

        .ncsBrandText strong,
        .ncsBrandText span {
          display: block;
        }

        .ncsBrandText strong {
          color: #d4af37;
          font-size: 16px;
          font-weight: 900;
          line-height: 1.25;
          letter-spacing: 0.4px;
          white-space: nowrap;
        }

        .ncsBrandText span {
          margin-top: 4px;
          color: rgba(255, 255, 255, 0.68);
          font-size: 11px;
          font-weight: 600;
        }

        .ncsMenu {
          min-height: 0;
          display: flex;
          flex: 1;
          flex-direction: column;
          gap: 10px;
          margin-top: 14px;
        }

        .ncsMenuSearchWrap {
          position: relative;
          flex: 0 0 auto;
        }

        .ncsMenuSearch {
          width: 100%;
          height: 42px;
          padding: 0 38px 0 38px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          outline: none;
          border-radius: 12px;
          background:
            linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.10),
              rgba(255, 255, 255, 0.055)
            );
          color: #ffffff;
          font: inherit;
          font-size: 11px;
          font-weight: 700;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
          transition:
            border-color 0.2s ease,
            background 0.2s ease,
            box-shadow 0.2s ease;
        }

        .ncsMenuSearch::placeholder {
          color: rgba(255, 255, 255, 0.48);
        }

        .ncsMenuSearch:focus {
          border-color: rgba(212, 175, 55, 0.72);
          background: rgba(255, 255, 255, 0.11);
          box-shadow:
            0 0 0 3px rgba(212, 175, 55, 0.09),
            inset 0 1px 0 rgba(255, 255, 255, 0.07);
        }

        .ncsMenuSearchIcon {
          position: absolute;
          z-index: 2;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: #f1d26a;
          font-size: 18px;
          line-height: 1;
          pointer-events: none;
        }

        .ncsMenuSearchClear {
          position: absolute;
          z-index: 2;
          right: 8px;
          top: 50%;
          width: 28px;
          height: 28px;
          transform: translateY(-50%);
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: rgba(255, 255, 255, 0.68);
          font-size: 18px;
          cursor: pointer;
        }

        .ncsMenuSearchClear:hover {
          background: rgba(255, 255, 255, 0.08);
          color: #ffffff;
        }

        .ncsMenuGroups {
          min-height: 0;
          max-height: calc(100vh - 365px);
          display: flex;
          flex-direction: column;
          align-items: stretch;
          gap: 7px;
          overflow-x: hidden;
          overflow-y: auto;
          padding: 1px 2px 4px 0;
          scrollbar-width: thin;
          scrollbar-color: rgba(212, 175, 55, 0.36) transparent;
        }

        .ncsMenuGroups::-webkit-scrollbar {
          width: 4px;
        }

        .ncsMenuGroups::-webkit-scrollbar-thumb {
          border-radius: 999px;
          background: rgba(212, 175, 55, 0.36);
        }

        .ncsMenuGroup {
          position: relative;
          display: block;
          flex: 0 0 auto;
          width: 100%;
          height: auto !important;
          min-height: 47px;
          overflow: hidden !important;
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 13px;
          background:
            linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.055),
              rgba(255, 255, 255, 0.025)
            );
          transition:
            border-color 0.2s ease,
            background 0.2s ease,
            box-shadow 0.2s ease;
        }

        .ncsMenuGroupActive {
          margin-bottom: 2px;
          border-color: rgba(212, 175, 55, 0.34);
          background:
            radial-gradient(
              circle at 100% 0%,
              rgba(212, 175, 55, 0.12),
              transparent 38%
            ),
            rgba(255, 255, 255, 0.045);
          box-shadow: inset 3px 0 0 rgba(212, 175, 55, 0.72);
        }

        .ncsMenuGroupButton {
          position: relative;
          z-index: 3;
          flex: 0 0 auto;
          width: 100%;
          min-height: 47px;
          display: grid;
          grid-template-columns: 30px minmax(0, 1fr) auto 18px;
          align-items: center;
          gap: 9px;
          padding: 0 11px;
          border: 0;
          background: transparent;
          color: #ffffff;
          font-family: inherit;
          cursor: pointer;
          text-align: left;
        }

        .ncsMenuGroupButton:hover {
          background: rgba(255, 255, 255, 0.055);
        }

        .ncsMenuGroupIcon {
          width: 30px;
          height: 30px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(212, 175, 55, 0.26);
          border-radius: 9px;
          background: rgba(212, 175, 55, 0.08);
          color: #f1d26a;
          font-size: 15px;
          font-weight: 950;
        }

        .ncsMenuGroupLabel {
          min-width: 0;
          overflow: hidden;
          font-size: 12px;
          font-weight: 850;
          letter-spacing: 0.05px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .ncsMenuGroupCount {
          min-width: 22px;
          height: 20px;
          display: grid;
          place-items: center;
          padding: 0 6px;
          border: 1px solid rgba(255, 255, 255, 0.10);
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.055);
          color: rgba(255, 255, 255, 0.57);
          font-size: 8px;
          font-weight: 900;
        }

        .ncsMenuGroupChevron {
          color: rgba(255, 255, 255, 0.58);
          font-size: 20px;
          line-height: 1;
          transform: rotate(0deg);
          transition: transform 0.2s ease;
        }

        .ncsMenuGroupChevronOpen {
          transform: rotate(90deg);
          color: #f1d26a;
        }

        .ncsMenuGroupItems {
          position: relative !important;
          width: 100%;
          height: auto !important;
          min-height: 0;
          grid-auto-flow: row;
          grid-auto-rows: minmax(40px, auto);
          gap: 4px;
          padding: 0 7px 7px 7px;
          overflow: hidden !important;
          animation: ncsMenuGroupReveal 0.22s ease both;
        }

        .ncsMenuItem {
          position: relative;
          width: 100%;
          min-height: 40px;
          display: flex;
          flex: 0 0 auto;
          align-items: center;
          gap: 9px;
          padding: 0 10px;
          border: 1px solid transparent;
          border-radius: 9px;
          color: rgba(255, 255, 255, 0.76) !important;
          font-size: 11px;
          font-weight: 720;
          line-height: 1;
          text-decoration: none !important;
          white-space: nowrap;
          transition:
            transform 0.18s ease,
            background 0.18s ease,
            border-color 0.18s ease,
            color 0.18s ease;
        }

        .ncsMenuItem:hover {
          transform: translateX(2px);
          border-color: rgba(255, 255, 255, 0.09);
          background: rgba(255, 255, 255, 0.065);
          color: #ffffff !important;
        }

        .ncsActiveMenuItem {
          border-color: rgba(255, 255, 255, 0.38);
          background:
            linear-gradient(
              135deg,
              #d4af37,
              #f1d26a
            );
          color: #5a39d6 !important;
          box-shadow: 0 8px 20px rgba(212, 175, 55, 0.19);
        }

        .ncsMenuIcon {
          width: 24px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          font-size: 15px;
        }

        .ncsMenuLabel {
          display: block;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .ncsMenuEmpty {
          display: grid;
          gap: 4px;
          padding: 18px 12px;
          border: 1px dashed rgba(255, 255, 255, 0.13);
          border-radius: 12px;
          color: rgba(255, 255, 255, 0.56);
          text-align: center;
        }

        .ncsMenuEmpty strong {
          color: #f1d26a;
          font-size: 11px;
        }

        .ncsMenuEmpty span {
          font-size: 9px;
        }

        .ncsCollapsedGroupRail {
          display: grid;
          gap: 7px;
        }

        .ncsCollapsedGroupButton {
          width: 100%;
          height: 48px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(255, 255, 255, 0.10);
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.045);
          color: #f1d26a;
          font-size: 17px;
          font-weight: 950;
          cursor: pointer;
          transition:
            transform 0.18s ease,
            border-color 0.18s ease,
            background 0.18s ease;
        }

        .ncsCollapsedGroupButton:hover {
          transform: translateY(-1px);
          border-color: rgba(212, 175, 55, 0.48);
          background: rgba(212, 175, 55, 0.10);
        }

        .ncsCollapsedGroupButtonActive {
          border-color: rgba(212, 175, 55, 0.70);
          background:
            linear-gradient(
              145deg,
              rgba(212, 175, 55, 0.22),
              rgba(212, 175, 55, 0.08)
            );
          box-shadow: 0 7px 18px rgba(212, 175, 55, 0.14);
        }

        @keyframes ncsMenuGroupReveal {
          from {
            opacity: 0;
            transform: translateY(-5px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .ncsCommandTrigger {
          width: 100%;
          min-height: 36px;
          display: grid;
          grid-template-columns: 24px minmax(0, 1fr) auto;
          align-items: center;
          gap: 8px;
          padding: 0 10px;
          border: 1px solid rgba(212, 175, 55, 0.26);
          border-radius: 10px;
          background:
            linear-gradient(
              145deg,
              rgba(212, 175, 55, 0.10),
              rgba(255, 255, 255, 0.035)
            );
          color: #ffffff;
          cursor: pointer;
          text-align: left;
        }

        .ncsCommandTrigger > span {
          color: #f1d26a;
          font-size: 14px;
          font-weight: 950;
        }

        .ncsCommandTrigger strong {
          overflow: hidden;
          font-size: 10px;
          font-weight: 850;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .ncsCommandTrigger kbd {
          padding: 3px 6px;
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 6px;
          background: rgba(255, 255, 255, 0.06);
          color: rgba(255, 255, 255, 0.58);
          font-size: 7px;
          font-family: inherit;
          font-weight: 800;
        }

        .ncsMenuSmartArea {
          display: grid;
          gap: 6px;
        }

        .ncsSmartBlock {
          padding: 7px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 11px;
          background: rgba(255, 255, 255, 0.035);
        }

        .ncsSmartBlockHeader {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 1px 3px 6px;
        }

        .ncsSmartBlockHeader span {
          color: #f1d26a;
          font-size: 7px;
          font-weight: 950;
          letter-spacing: 0.8px;
        }

        .ncsSmartBlockHeader small {
          color: rgba(255, 255, 255, 0.42);
          font-size: 7px;
        }

        .ncsSmartLinks {
          display: flex;
          gap: 5px;
          overflow-x: auto;
          scrollbar-width: none;
        }

        .ncsSmartLinks::-webkit-scrollbar {
          display: none;
        }

        .ncsSmartLink {
          min-width: 0;
          max-width: 115px;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 6px 8px;
          border: 1px solid rgba(255, 255, 255, 0.07);
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.04);
          color: rgba(255, 255, 255, 0.74) !important;
          font-size: 8px;
          text-decoration: none !important;
          white-space: nowrap;
        }

        .ncsSmartLink strong {
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .ncsSmartLinkActive {
          border-color: rgba(212, 175, 55, 0.44);
          background: rgba(212, 175, 55, 0.12);
          color: #f5dd87 !important;
        }

        .ncsFavoriteButton {
          width: 24px;
          height: 24px;
          margin-left: auto;
          flex: 0 0 auto;
          border: 0;
          border-radius: 7px;
          background: transparent;
          color: rgba(255, 255, 255, 0.18);
          font-size: 12px;
          cursor: pointer;
        }

        .ncsFavoriteButton:hover {
          background: rgba(212, 175, 55, 0.10);
          color: rgba(241, 210, 106, 0.70);
        }

        .ncsFavoriteButtonActive {
          color: #f1d26a;
          text-shadow: 0 0 10px rgba(212, 175, 55, 0.45);
        }

        .ncsCommandOverlay {
          position: fixed;
          z-index: 500;
          inset: 0;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding: 10vh 20px 20px;
          background: rgba(2, 11, 36, 0.54);
          backdrop-filter: blur(9px);
        }

        .ncsCommandPalette {
          width: min(680px, 100%);
          max-height: 72vh;
          overflow: hidden;
          border: 1px solid rgba(212, 175, 55, 0.40);
          border-radius: 20px;
          background:
            radial-gradient(
              circle at 100% 0%,
              rgba(212, 175, 55, 0.15),
              transparent 30%
            ),
            linear-gradient(
              145deg,
              #24114a,
              #5a39d6
            );
          box-shadow: 0 35px 90px rgba(0, 0, 0, 0.38);
          color: #ffffff;
        }

        .ncsCommandHeader {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          padding: 16px 18px 13px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.10);
        }

        .ncsCommandHeader > div {
          display: grid;
          gap: 3px;
        }

        .ncsCommandHeader span {
          color: #f1d26a;
          font-size: 7px;
          font-weight: 950;
          letter-spacing: 1px;
        }

        .ncsCommandHeader strong {
          font-size: 17px;
        }

        .ncsCommandHeader button {
          width: 34px;
          height: 34px;
          border: 1px solid rgba(255, 255, 255, 0.11);
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.06);
          color: #ffffff;
          font-size: 20px;
          cursor: pointer;
        }

        .ncsCommandSearchWrap {
          display: grid;
          grid-template-columns: 26px minmax(0, 1fr) auto;
          align-items: center;
          gap: 9px;
          margin: 14px;
          padding: 0 12px;
          border: 1px solid rgba(212, 175, 55, 0.30);
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.08);
        }

        .ncsCommandSearchWrap > span {
          color: #f1d26a;
          font-size: 18px;
        }

        .ncsCommandSearchWrap input {
          width: 100%;
          height: 46px;
          border: 0;
          outline: 0;
          background: transparent;
          color: #ffffff;
          font: inherit;
          font-size: 12px;
          font-weight: 700;
        }

        .ncsCommandSearchWrap input::placeholder {
          color: rgba(255, 255, 255, 0.44);
        }

        .ncsCommandSearchWrap kbd {
          padding: 4px 7px;
          border: 1px solid rgba(255, 255, 255, 0.11);
          border-radius: 7px;
          background: rgba(255, 255, 255, 0.05);
          color: rgba(255, 255, 255, 0.52);
          font-size: 7px;
          font-family: inherit;
          font-weight: 850;
        }

        .ncsCommandResults {
          max-height: 50vh;
          overflow-y: auto;
          display: grid;
          gap: 5px;
          padding: 0 14px 14px;
        }

        .ncsCommandResult {
          display: grid;
          grid-template-columns: 40px minmax(0, 1fr) auto;
          align-items: center;
          gap: 10px;
          min-height: 54px;
          padding: 7px 10px;
          border: 1px solid rgba(255, 255, 255, 0.07);
          border-radius: 11px;
          background: rgba(255, 255, 255, 0.045);
          color: #ffffff !important;
          text-decoration: none !important;
          transition:
            transform 0.18s ease,
            border-color 0.18s ease,
            background 0.18s ease;
        }

        .ncsCommandResult:hover {
          transform: translateY(-1px);
          border-color: rgba(212, 175, 55, 0.36);
          background: rgba(212, 175, 55, 0.10);
        }

        .ncsCommandResultIcon {
          width: 36px;
          height: 36px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(212, 175, 55, 0.24);
          border-radius: 10px;
          background: rgba(212, 175, 55, 0.08);
          font-size: 17px;
        }

        .ncsCommandResult > div {
          min-width: 0;
          display: grid;
          gap: 4px;
        }

        .ncsCommandResult strong {
          overflow: hidden;
          font-size: 11px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .ncsCommandResult small {
          overflow: hidden;
          color: rgba(255, 255, 255, 0.46);
          font-size: 7px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .ncsCommandResultArrow {
          color: #f1d26a;
          font-size: 15px;
        }

        .ncsCommandEmpty {
          padding: 24px;
          color: rgba(255, 255, 255, 0.56);
          text-align: center;
          font-size: 11px;
        }

        .ncsSidebarBottom {
          display: grid;
          gap: 10px;
          margin-top: auto;
          padding-top: 22px;
        }

        .ncsAdminIdentity {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 12px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 13px;
          background: rgba(255, 255, 255, 0.07);
        }

        .ncsAdminAvatar {
          width: 42px;
          height: 42px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border-radius: 12px;
          background: linear-gradient(135deg, #d4af37, #f1d26a);
          color: #5a39d6;
          font-size: 15px;
          font-weight: 950;
        }

        .ncsAdminText {
          min-width: 0;
        }

        .ncsAdminText strong,
        .ncsAdminText span {
          display: block;
        }

        .ncsAdminText strong {
          color: #ffffff;
          font-size: 12px;
          font-weight: 850;
        }

        .ncsAdminText span {
          max-width: 182px;
          margin-top: 4px;
          overflow: hidden;
          color: rgba(255, 255, 255, 0.62);
          font-size: 10px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .ncsViewStoreButton,
        .ncsLogoutButton {
          width: 100%;
          min-height: 44px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          border-radius: 10px;
          font-size: 12px;
          font-weight: 850;
          text-decoration: none !important;
          cursor: pointer;
        }

        .ncsViewStoreButton {
          border: 1px solid #d4af37;
          background: rgba(212, 175, 55, 0.12);
          color: #d4af37 !important;
        }

        .ncsLogoutButton {
          border: 1px solid rgba(255, 255, 255, 0.2);
          background: rgba(255, 255, 255, 0.07);
          color: #ffffff;
        }

        .ncsViewStoreButton:hover,
        .ncsLogoutButton:hover {
          transform: translateY(-1px);
          filter: brightness(1.08);
        }

        .ncsAdminContent {
          min-height: 100vh;
          margin-left: 292px;
        }

        .ncsSidebarCollapseButton {
          position: absolute;
          z-index: 5;
          top: 92px;
          right: -15px;
          width: 31px;
          height: 42px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid #d4af37;
          border-radius: 0 11px 11px 0;
          background: linear-gradient(180deg, #d4af37, #f1d26a);
          color: #5a39d6;
          font-size: 25px;
          font-weight: 950;
          cursor: pointer;
          box-shadow: 5px 6px 16px rgba(3, 21, 63, 0.22);
          transition:
            transform 0.2s ease,
            filter 0.2s ease;
        }

        .ncsSidebarCollapseButton:hover {
          transform: translateX(2px);
          filter: brightness(1.04);
        }

        .ncsSidebar,
        .ncsAdminContent {
          transition:
            width 0.25s ease,
            margin-left 0.25s ease,
            padding 0.25s ease;
        }

        .ncsSidebarCollapsed {
          width: 86px;
          padding-left: 12px;
          padding-right: 12px;
          overflow: visible;
        }

        .ncsSidebarCollapsed .ncsBrandArea {
          justify-content: center;
          padding-left: 0;
          padding-right: 0;
        }

        .ncsSidebarCollapsed .ncsBrandLogo {
          width: 54px;
          height: 54px;
        }

        .ncsSidebarCollapsed .ncsBrandText,
        .ncsSidebarCollapsed .ncsMenuLabel,
        .ncsSidebarCollapsed .ncsAdminText,
        .ncsSidebarCollapsed .ncsViewStoreButton:not(:hover) {
          display: none;
        }

        .ncsSidebarCollapsed .ncsMenu {
          margin-top: 12px;
        }

        .ncsSidebarCollapsed .ncsMenuItem {
          min-height: 48px;
          justify-content: center;
          gap: 0;
          padding: 0;
        }

        .ncsSidebarCollapsed .ncsMenuIcon {
          width: 100%;
          font-size: 20px;
        }

        .ncsSidebarCollapsed .ncsSidebarBottom {
          gap: 8px;
        }

        .ncsSidebarCollapsed .ncsAdminIdentity {
          justify-content: center;
          padding: 8px;
        }

        .ncsSidebarCollapsed .ncsViewStoreButton,
        .ncsSidebarCollapsed .ncsLogoutButton {
          min-height: 44px;
          padding: 0;
          font-size: 0;
        }

        .ncsSidebarCollapsed .ncsViewStoreButton span,
        .ncsSidebarCollapsed .ncsLogoutButton span {
          font-size: 18px;
        }

        .ncsAdminShellCollapsed .ncsAdminContent {
          margin-left: 86px;
        }

        .ncsMobileMenuButton,
        .ncsMobileOverlay {
          display: none;
        }

        @media (max-width: 1100px) {
          .ncsSidebar {
            width: 270px;
          }

          .ncsAdminContent {
            margin-left: 270px;
          }

          .ncsMenuItem {
            font-size: 13px;
          }
        }

        @media (max-width: 900px) {
          .ncsOfflinePosBanner {
            position: fixed;
            right: 0;
            left: 0;
            top: 0;
            min-height: 82px;
            flex-direction: column;
            gap: 4px;
            padding: 10px 70px 10px 70px;
          }

          .ncsBusinessTicker {
            position: fixed;
            right: 0;
            left: 0;
            top: 0;
            grid-template-columns: 1fr;
            min-height: 84px;
          }

          .ncsTickerLiveBadge {
            min-width: 0;
            min-height: 30px;
            padding: 0 10px;
            border-right: 0;
            border-bottom: 1px solid rgba(212, 175, 55, 0.68);
            font-size: 8px;
          }

          .ncsTickerViewport {
            min-height: 54px;
            padding: 6px 8px;
          }

          .ncsChequeTickerCard {
            max-width: calc(100% - 14px);
            min-height: 39px;
            gap: 6px;
            padding: 6px 9px;
          }

          .ncsChequeTickerStatus {
            min-height: 22px;
            padding: 3px 7px;
            font-size: 7px;
          }

          .ncsChequeTickerSupplier,
          .ncsChequeTickerAmount {
            font-size: 9px;
          }

          .ncsChequeTickerBank,
          .ncsChequeTickerDate {
            font-size: 8px;
          }

          .ncsChequeTickerSeparator {
            display: none;
          }

          .ncsSidebarCollapseButton {
            display: none;
          }

          .ncsSidebar,
          .ncsSidebarCollapsed {
            width: min(86vw, 310px);
            transform: translateX(-105%);
            transition: transform 0.25s ease;
          }

          .ncsSidebarOpen {
            transform: translateX(0);
          }

          .ncsAdminContent,
          .ncsAdminShellCollapsed .ncsAdminContent {
            margin-left: 0;
            padding-top: 128px;
          }

          .ncsMobileMenuButton {
            position: fixed;
            z-index: 120;
            top: 12px;
            left: 12px;
            width: 47px;
            height: 47px;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 1px solid #d4af37;
            border-radius: 12px;
            background: #5a39d6;
            color: #d4af37;
            font-size: 23px;
            cursor: pointer;
            box-shadow: 0 8px 25px rgba(10, 46, 115, 0.3);
          }

          .ncsMobileOverlay {
            position: fixed;
            z-index: 90;
            inset: 0;
            display: block;
            border: 0;
            background: rgba(3, 21, 63, 0.62);
          }
        }
    
        /* ============================================================
           NCS ADMIN SHELL — INTERNATIONAL COLORFUL FINAL
           SIDEBAR / MENU / COMMAND UI — VISUAL ONLY
           ============================================================ */

        .ncsAdminShell {
          --ncs-purple:#6d4dff;
          --ncs-pink:#e950a5;
          --ncs-cyan:#16b8d4;
          --ncs-green:#00a67a;
          --ncs-orange:#f29b30;
          --ncs-coral:#ff6b6b;
          --ncs-indigo:#5c6bc0;
        }

        .ncsAdminShell .ncsSidebar {
          width:292px;
          border-right:1px solid rgba(255,255,255,.15) !important;
          background:
            radial-gradient(circle at 12% 0%,rgba(233,80,165,.32),transparent 25%),
            radial-gradient(circle at 100% 24%,rgba(22,184,212,.22),transparent 29%),
            radial-gradient(circle at 20% 100%,rgba(242,155,48,.18),transparent 24%),
            linear-gradient(180deg,#24114a 0%,#392477 34%,#143f73 69%,#0d263f 100%) !important;
          box-shadow:18px 0 48px rgba(31,24,75,.24) !important;
        }

        .ncsAdminShell .ncsBrandArea {
          margin:0 0 6px;
          padding:10px 10px 17px !important;
          border:1px solid rgba(255,255,255,.15) !important;
          border-radius:20px !important;
          background:
            radial-gradient(circle at 100% 0%,rgba(255,255,255,.15),transparent 34%),
            linear-gradient(135deg,rgba(109,77,255,.55),rgba(233,80,165,.28)) !important;
          box-shadow:0 12px 28px rgba(20,12,57,.22);
        }

        .ncsAdminShell .ncsBrandLogo {
          width:58px !important;
          height:58px !important;
          border:2px solid rgba(255,230,137,.95) !important;
          border-radius:18px !important;
          background:
            linear-gradient(135deg,#ffe58c,#f29b30) !important;
          color:#24114a !important;
          box-shadow:0 8px 20px rgba(242,155,48,.28) !important;
        }

        .ncsAdminShell .ncsBrandText strong {
          color:#fff !important;
          font-size:16px !important;
          letter-spacing:.6px !important;
        }

        .ncsAdminShell .ncsBrandText span {
          color:#ffe58c !important;
        }

        .ncsAdminShell .ncsMenuSearch {
          height:44px !important;
          border:1px solid rgba(22,184,212,.32) !important;
          border-radius:14px !important;
          background:rgba(255,255,255,.10) !important;
          color:#fff !important;
          box-shadow:inset 0 0 0 1px rgba(255,255,255,.02);
        }

        .ncsAdminShell .ncsMenuSearch:focus {
          border-color:#16b8d4 !important;
          background:rgba(255,255,255,.14) !important;
          box-shadow:0 0 0 3px rgba(22,184,212,.14) !important;
        }

        .ncsAdminShell .ncsMenuSearch::placeholder {
          color:rgba(255,255,255,.55) !important;
        }

        .ncsAdminShell .ncsMenuSearchIcon {
          color:#4ce3ff !important;
        }

        .ncsAdminShell .ncsCommandTrigger {
          min-height:45px !important;
          border:1px solid rgba(255,229,140,.32) !important;
          border-radius:14px !important;
          background:
            linear-gradient(135deg,rgba(242,155,48,.20),rgba(109,77,255,.18)) !important;
          box-shadow:0 8px 18px rgba(20,12,57,.14);
        }

        .ncsAdminShell .ncsCommandTrigger > span {
          color:#ffe58c !important;
        }

        .ncsAdminShell .ncsCommandTrigger strong {
          color:#fff !important;
        }

        .ncsAdminShell .ncsCommandTrigger kbd {
          border-color:rgba(255,255,255,.18) !important;
          background:rgba(255,255,255,.10) !important;
          color:#aeefff !important;
        }

        .ncsAdminShell .ncsSmartBlock {
          border:1px solid rgba(255,255,255,.11) !important;
          border-radius:15px !important;
          background:rgba(255,255,255,.055) !important;
        }

        .ncsAdminShell .ncsSmartBlock:nth-child(1) {
          background:linear-gradient(135deg,rgba(233,80,165,.15),rgba(255,255,255,.05)) !important;
        }

        .ncsAdminShell .ncsSmartBlock:nth-child(2) {
          background:linear-gradient(135deg,rgba(22,184,212,.14),rgba(255,255,255,.05)) !important;
        }

        .ncsAdminShell .ncsSmartBlockHeader span {
          color:#ffe58c !important;
        }

        .ncsAdminShell .ncsSmartLink {
          border-radius:10px !important;
        }

        .ncsAdminShell .ncsSmartLink:nth-child(5n+1) > span { color:#ff88c8 !important; }
        .ncsAdminShell .ncsSmartLink:nth-child(5n+2) > span { color:#4ce3ff !important; }
        .ncsAdminShell .ncsSmartLink:nth-child(5n+3) > span { color:#6df0bf !important; }
        .ncsAdminShell .ncsSmartLink:nth-child(5n+4) > span { color:#ffc75d !important; }
        .ncsAdminShell .ncsSmartLink:nth-child(5n+5) > span { color:#aa9aff !important; }

        .ncsAdminShell .ncsMenuGroups {
          gap:9px !important;
        }

        .ncsAdminShell .ncsMenuGroup {
          overflow:hidden !important;
          border:1px solid rgba(255,255,255,.10) !important;
          border-radius:17px !important;
          background:rgba(255,255,255,.055) !important;
          box-shadow:0 8px 20px rgba(9,13,37,.12);
        }

        .ncsAdminShell .ncsMenuGroup:nth-child(7n+1) {
          --group:#6d4dff;
          background:linear-gradient(135deg,rgba(109,77,255,.22),rgba(255,255,255,.045)) !important;
        }
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+2) {
          --group:#00a67a;
          background:linear-gradient(135deg,rgba(0,166,122,.20),rgba(255,255,255,.045)) !important;
        }
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+3) {
          --group:#e950a5;
          background:linear-gradient(135deg,rgba(233,80,165,.20),rgba(255,255,255,.045)) !important;
        }
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+4) {
          --group:#f29b30;
          background:linear-gradient(135deg,rgba(242,155,48,.20),rgba(255,255,255,.045)) !important;
        }
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+5) {
          --group:#16b8d4;
          background:linear-gradient(135deg,rgba(22,184,212,.20),rgba(255,255,255,.045)) !important;
        }
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+6) {
          --group:#5c6bc0;
          background:linear-gradient(135deg,rgba(92,107,192,.20),rgba(255,255,255,.045)) !important;
        }
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+7) {
          --group:#ff6b6b;
          background:linear-gradient(135deg,rgba(255,107,107,.18),rgba(255,255,255,.045)) !important;
        }

        .ncsAdminShell .ncsMenuGroupButton {
          min-height:49px !important;
          border-radius:15px !important;
        }

        .ncsAdminShell .ncsMenuGroupButton:hover {
          background:rgba(255,255,255,.09) !important;
        }

        .ncsAdminShell .ncsMenuGroupIcon {
          width:32px !important;
          height:32px !important;
          border:0 !important;
          border-radius:11px !important;
          background:var(--group,#6d4dff) !important;
          color:#fff !important;
          box-shadow:0 6px 14px color-mix(in srgb,var(--group,#6d4dff) 28%,transparent);
        }

        .ncsAdminShell .ncsMenuGroupLabel {
          color:#fff !important;
          font-size:12px !important;
          font-weight:900 !important;
        }

        .ncsAdminShell .ncsMenuGroupCount {
          border-color:color-mix(in srgb,var(--group,#6d4dff) 40%,transparent) !important;
          background:color-mix(in srgb,var(--group,#6d4dff) 22%,transparent) !important;
          color:#fff !important;
        }

        .ncsAdminShell .ncsMenuGroupChevronOpen {
          color:#ffe58c !important;
        }

        .ncsAdminShell .ncsMenuGroupItems {
          gap:5px !important;
          padding-bottom:9px !important;
        }

        .ncsAdminShell .ncsMenuItem {
          min-height:41px !important;
          border-radius:12px !important;
          color:rgba(255,255,255,.78) !important;
        }

        .ncsAdminShell .ncsMenuItem:hover {
          transform:translateX(3px) !important;
          border-color:color-mix(in srgb,var(--group,#6d4dff) 42%,transparent) !important;
          background:color-mix(in srgb,var(--group,#6d4dff) 14%,rgba(255,255,255,.06)) !important;
          color:#fff !important;
        }

        .ncsAdminShell .ncsActiveMenuItem {
          border:1px solid rgba(255,255,255,.38) !important;
          background:
            radial-gradient(circle at 90% 10%,rgba(255,255,255,.22),transparent 34%),
            linear-gradient(135deg,var(--group,#6d4dff),color-mix(in srgb,var(--group,#6d4dff) 67%,#16b8d4)) !important;
          color:#fff !important;
          box-shadow:0 10px 22px color-mix(in srgb,var(--group,#6d4dff) 25%,transparent) !important;
        }

        .ncsAdminShell .ncsActiveMenuItem .ncsMenuIcon {
          filter:drop-shadow(0 2px 4px rgba(0,0,0,.15));
        }

        .ncsAdminShell .ncsSidebarBottom {
          gap:9px !important;
        }

        .ncsAdminShell .ncsAdminIdentity {
          border:1px solid rgba(109,77,255,.25) !important;
          border-radius:17px !important;
          background:linear-gradient(135deg,rgba(109,77,255,.22),rgba(22,184,212,.12)) !important;
        }

        .ncsAdminShell .ncsAdminAvatar {
          background:linear-gradient(135deg,#ffe58c,#f29b30) !important;
          color:#24114a !important;
          box-shadow:0 7px 16px rgba(242,155,48,.22);
        }

        .ncsAdminShell .ncsViewStoreButton {
          border:1px solid rgba(22,184,212,.55) !important;
          background:linear-gradient(135deg,rgba(22,184,212,.18),rgba(0,166,122,.16)) !important;
          color:#78efff !important;
        }

        .ncsAdminShell .ncsLogoutButton {
          border:1px solid rgba(255,107,107,.32) !important;
          background:linear-gradient(135deg,rgba(255,107,107,.17),rgba(233,80,165,.11)) !important;
          color:#ffd4d4 !important;
        }

        .ncsAdminShell .ncsSidebarCollapseButton {
          border:1px solid rgba(255,255,255,.45) !important;
          background:linear-gradient(180deg,#ffe58c,#f29b30) !important;
          color:#24114a !important;
          box-shadow:6px 8px 20px rgba(35,29,70,.28) !important;
        }

        .ncsAdminShell .ncsAdminContent {
          background:
            radial-gradient(circle at 8% 0%,rgba(109,77,255,.05),transparent 21%),
            radial-gradient(circle at 92% 4%,rgba(22,184,212,.05),transparent 21%),
            #f3f6fb !important;
        }

        .ncsAdminShell .ncsAdminPageContent {
          background:transparent !important;
        }

        .ncsCommandOverlay .ncsCommandPanel {
          border:1px solid rgba(109,77,255,.26) !important;
          border-radius:24px !important;
          background:
            radial-gradient(circle at 100% 0%,rgba(22,184,212,.09),transparent 28%),
            #fff !important;
          box-shadow:0 32px 100px rgba(24,20,60,.34) !important;
        }

        .ncsCommandOverlay .ncsCommandHeader {
          background:linear-gradient(135deg,#24114a,#6d4dff 60%,#16b8d4) !important;
          color:#fff !important;
        }

        .ncsCommandOverlay .ncsCommandResult:nth-child(6n+1) .ncsCommandResultIcon{background:#6d4dff!important;color:#fff!important}
        .ncsCommandOverlay .ncsCommandResult:nth-child(6n+2) .ncsCommandResultIcon{background:#00a67a!important;color:#fff!important}
        .ncsCommandOverlay .ncsCommandResult:nth-child(6n+3) .ncsCommandResultIcon{background:#e950a5!important;color:#fff!important}
        .ncsCommandOverlay .ncsCommandResult:nth-child(6n+4) .ncsCommandResultIcon{background:#f29b30!important;color:#fff!important}
        .ncsCommandOverlay .ncsCommandResult:nth-child(6n+5) .ncsCommandResultIcon{background:#16b8d4!important;color:#fff!important}
        .ncsCommandOverlay .ncsCommandResult:nth-child(6n+6) .ncsCommandResultIcon{background:#5c6bc0!important;color:#fff!important}

        @media(max-width:900px){
          .ncsAdminShell .ncsSidebar{
            background:linear-gradient(180deg,#24114a,#392477 40%,#143f73 72%,#0d263f)!important;
          }
        }


        /* ============================================================
           NCS ADMIN LAYOUT FINAL — NO HARD BLUE + COLLAPSE FIX
           ============================================================ */

        .ncsAdminShell .ncsSidebar {
          width:292px !important;
          background:
            radial-gradient(circle at 4% 0%,rgba(233,80,165,.36),transparent 26%),
            radial-gradient(circle at 100% 24%,rgba(22,184,212,.30),transparent 31%),
            radial-gradient(circle at 10% 100%,rgba(242,155,48,.24),transparent 25%),
            linear-gradient(180deg,#4b247f 0%,#6636a8 28%,#3956a7 56%,#188f9e 82%,#1d6f70 100%) !important;
          border-right:1px solid rgba(255,255,255,.25) !important;
          box-shadow:18px 0 48px rgba(48,35,92,.20) !important;
          transition:width .25s ease,padding .25s ease,transform .25s ease !important;
        }

        /* IMPORTANT: override expanded width when collapse state is ON. */
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed {
          width:86px !important;
          min-width:86px !important;
          padding-left:12px !important;
          padding-right:12px !important;
          overflow:visible !important;
        }

        .ncsAdminShellCollapsed .ncsAdminContent {
          margin-left:86px !important;
        }

        .ncsAdminShell:not(.ncsAdminShellCollapsed) .ncsAdminContent {
          margin-left:292px !important;
        }

        .ncsAdminShell .ncsAdminContent {
          transition:margin-left .25s ease,width .25s ease !important;
        }

        /* Expanded state — menu names clearly visible */
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsBrandText,
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuLabel,
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroupLabel,
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsAdminText {
          display:block !important;
          opacity:1 !important;
          visibility:visible !important;
        }

        /* Collapsed state — only icons, truly narrow sidebar */
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsBrandText,
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsMenuLabel,
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsMenuGroupLabel,
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsMenuGroupCount,
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsAdminText,
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsMenuSearchWrap,
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCommandTrigger,
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsMenuSmartArea {
          display:none !important;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsBrandArea {
          justify-content:center !important;
          padding:8px 0 12px !important;
          background:transparent !important;
          border-color:transparent !important;
          box-shadow:none !important;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsBrandLogo {
          width:52px !important;
          height:52px !important;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupRail {
          display:flex !important;
          flex-direction:column !important;
          gap:9px !important;
          align-items:center !important;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton {
          width:54px !important;
          height:54px !important;
          border-radius:16px !important;
          border:1px solid rgba(255,255,255,.20) !important;
          background:rgba(255,255,255,.10) !important;
          color:#fff !important;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+1){background:linear-gradient(135deg,#6d4dff,#8b5cf6)!important}
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+2){background:linear-gradient(135deg,#00a67a,#25bf91)!important}
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+3){background:linear-gradient(135deg,#e950a5,#f47fc2)!important}
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+4){background:linear-gradient(135deg,#f29b30,#f6b85d)!important}
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+5){background:linear-gradient(135deg,#16b8d4,#36c7df)!important}
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+6){background:linear-gradient(135deg,#5c6bc0,#7987dc)!important}

        .ncsAdminShell .ncsSidebarCollapseButton {
          background:linear-gradient(135deg,#ffe58c,#f29b30)!important;
          color:#3b1e7a!important;
          border-color:rgba(255,255,255,.70)!important;
        }

        /* Names/highlights in expanded menu */
        .ncsAdminShell .ncsMenuGroupLabel {
          color:#fff !important;
          text-shadow:0 1px 4px rgba(0,0,0,.15);
        }

        .ncsAdminShell .ncsMenuItem .ncsMenuLabel {
          color:rgba(255,255,255,.86) !important;
          font-weight:800 !important;
        }

        .ncsAdminShell .ncsActiveMenuItem .ncsMenuLabel {
          color:#fff !important;
          font-weight:950 !important;
          text-shadow:0 1px 4px rgba(0,0,0,.16);
        }

        .ncsAdminShell .ncsActiveMenuItem {
          background:linear-gradient(135deg,#6d4dff,#8b5cf6 55%,#16b8d4)!important;
          border-color:rgba(255,255,255,.62)!important;
          box-shadow:0 10px 23px rgba(62,44,150,.28)!important;
        }

        .ncsAdminShell .ncsMenuGroup:nth-child(7n+2) .ncsActiveMenuItem {
          background:linear-gradient(135deg,#00a67a,#16b8d4)!important;
        }
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+3) .ncsActiveMenuItem {
          background:linear-gradient(135deg,#e950a5,#8b5cf6)!important;
        }
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+4) .ncsActiveMenuItem {
          background:linear-gradient(135deg,#f29b30,#e950a5)!important;
        }
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+5) .ncsActiveMenuItem {
          background:linear-gradient(135deg,#16b8d4,#00a67a)!important;
        }

        .ncsAdminShell .ncsAdminIdentity {
          background:linear-gradient(135deg,rgba(109,77,255,.42),rgba(22,184,212,.28))!important;
          border-color:rgba(255,255,255,.24)!important;
        }

        .ncsAdminShell .ncsViewStoreButton {
          background:linear-gradient(135deg,rgba(22,184,212,.36),rgba(0,166,122,.30))!important;
          color:#fff!important;
        }

        .ncsAdminShell .ncsLogoutButton {
          background:linear-gradient(135deg,rgba(255,107,107,.34),rgba(233,80,165,.26))!important;
          color:#fff!important;
        }

        @media(max-width:1100px){
          .ncsAdminShell:not(.ncsAdminShellCollapsed) .ncsAdminContent,
          .ncsAdminShellCollapsed .ncsAdminContent{
            margin-left:0 !important;
          }
        }


        /* ============================================================
           NCS ADMIN SHELL — PREMIUM MUTED INTERNATIONAL FINAL
           Less bright, clearer labels, richer depth.
           ============================================================ */

        .ncsAdminShell .ncsSidebar {
          background:
            radial-gradient(circle at 10% 0%,rgba(135,86,180,.22),transparent 28%),
            radial-gradient(circle at 100% 26%,rgba(52,150,156,.16),transparent 30%),
            linear-gradient(180deg,#2f2145 0%,#3b2d58 34%,#33465f 68%,#2f5d5f 100%) !important;
          border-right:1px solid rgba(255,255,255,.12) !important;
          box-shadow:14px 0 34px rgba(26,23,47,.18) !important;
        }

        .ncsAdminShell .ncsBrandArea {
          background:
            linear-gradient(135deg,rgba(255,255,255,.11),rgba(255,255,255,.055)) !important;
          border-color:rgba(255,255,255,.13) !important;
          box-shadow:0 8px 20px rgba(17,15,33,.16) !important;
        }

        .ncsAdminShell .ncsBrandLogo {
          background:linear-gradient(135deg,#f4d46f,#e6b94c) !important;
          color:#2f2145 !important;
          border-color:rgba(255,239,178,.72) !important;
          box-shadow:0 6px 14px rgba(175,135,43,.18) !important;
        }

        .ncsAdminShell .ncsBrandText strong {
          color:#fff !important;
          font-weight:900 !important;
        }

        .ncsAdminShell .ncsBrandText span {
          color:#e9d995 !important;
        }

        .ncsAdminShell .ncsMenuSearch {
          background:rgba(255,255,255,.075) !important;
          border-color:rgba(255,255,255,.13) !important;
          color:#fff !important;
          box-shadow:none !important;
        }

        .ncsAdminShell .ncsMenuSearch:focus {
          border-color:#79cbd0 !important;
          background:rgba(255,255,255,.10) !important;
          box-shadow:0 0 0 3px rgba(121,203,208,.10) !important;
        }

        .ncsAdminShell .ncsCommandTrigger {
          background:rgba(255,255,255,.075) !important;
          border-color:rgba(255,255,255,.13) !important;
          box-shadow:none !important;
        }

        .ncsAdminShell .ncsCommandTrigger > span {
          color:#e6c85f !important;
        }

        .ncsAdminShell .ncsMenuGroup {
          background:rgba(255,255,255,.045) !important;
          border-color:rgba(255,255,255,.08) !important;
          box-shadow:none !important;
        }

        .ncsAdminShell .ncsMenuGroup:nth-child(7n+1){--group:#8270cf}
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+2){--group:#58a78e}
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+3){--group:#bb6d99}
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+4){--group:#c7904b}
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+5){--group:#579ca8}
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+6){--group:#6c79ad}
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+7){--group:#b46b6b}

        .ncsAdminShell .ncsMenuGroupIcon {
          background:color-mix(in srgb,var(--group) 82%,#ffffff 18%) !important;
          box-shadow:none !important;
        }

        .ncsAdminShell .ncsMenuItem .ncsMenuLabel {
          color:rgba(255,255,255,.82) !important;
          font-weight:700 !important;
        }

        .ncsAdminShell .ncsMenuItem:hover {
          transform:translateX(2px) !important;
          background:rgba(255,255,255,.07) !important;
          border-color:rgba(255,255,255,.10) !important;
        }

        .ncsAdminShell .ncsActiveMenuItem,
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+2) .ncsActiveMenuItem,
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+3) .ncsActiveMenuItem,
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+4) .ncsActiveMenuItem,
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+5) .ncsActiveMenuItem {
          background:
            linear-gradient(135deg,
              color-mix(in srgb,var(--group,#8270cf) 80%,#ffffff 20%),
              color-mix(in srgb,var(--group,#8270cf) 64%,#4c8793 36%)
            ) !important;
          border-color:rgba(255,255,255,.30) !important;
          box-shadow:0 7px 16px rgba(12,10,25,.16) !important;
        }

        .ncsAdminShell .ncsActiveMenuItem .ncsMenuLabel {
          color:#fff !important;
          font-weight:900 !important;
        }

        .ncsAdminShell .ncsMenuGroupCount {
          background:rgba(255,255,255,.08) !important;
          color:rgba(255,255,255,.82) !important;
          border-color:rgba(255,255,255,.10) !important;
        }

        .ncsAdminShell .ncsAdminIdentity {
          background:rgba(255,255,255,.075) !important;
          border-color:rgba(255,255,255,.12) !important;
          box-shadow:none !important;
        }

        .ncsAdminShell .ncsViewStoreButton {
          background:rgba(71,155,158,.15) !important;
          border-color:rgba(115,202,205,.26) !important;
          color:#c8f0f0 !important;
        }

        .ncsAdminShell .ncsLogoutButton {
          background:rgba(166,91,106,.13) !important;
          border-color:rgba(220,139,151,.22) !important;
          color:#f3d4d8 !important;
        }

        .ncsAdminShell .ncsSidebarCollapseButton {
          background:linear-gradient(135deg,#f2d56e,#e5bd55) !important;
          color:#2f2145 !important;
          border-color:rgba(255,255,255,.55) !important;
          box-shadow:0 7px 16px rgba(25,20,45,.18) !important;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton {
          background:rgba(255,255,255,.08) !important;
          border-color:rgba(255,255,255,.12) !important;
          box-shadow:none !important;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+1){color:#b8a9ff!important}
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+2){color:#91d8c0!important}
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+3){color:#e5a5c5!important}
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+4){color:#ecc28a!important}
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+5){color:#8ed5df!important}
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+6){color:#aab3df!important}

        .ncsAdminShell .ncsAdminContent {
          background:
            radial-gradient(circle at 8% 0%,rgba(129,112,207,.035),transparent 22%),
            radial-gradient(circle at 95% 5%,rgba(87,156,168,.035),transparent 22%),
            #f5f6f8 !important;
        }


        /* ============================================================
           NCS ADMIN LAYOUT — PREMIUM BALANCED FINAL
           ============================================================ */

        .ncsAdminShell .ncsSidebar {
          background:
            radial-gradient(circle at 8% 0%,rgba(128,91,163,.18),transparent 28%),
            radial-gradient(circle at 100% 28%,rgba(75,142,147,.13),transparent 30%),
            linear-gradient(180deg,#30243f 0%,#3a3150 34%,#34495b 68%,#315d5d 100%) !important;
          box-shadow:12px 0 30px rgba(30,27,47,.15) !important;
        }

        .ncsAdminShell .ncsBrandArea {
          background:rgba(255,255,255,.07) !important;
          border-color:rgba(255,255,255,.11) !important;
        }

        .ncsAdminShell .ncsCommandTrigger,
        .ncsAdminShell .ncsSmartBlock,
        .ncsAdminShell .ncsMenuGroup,
        .ncsAdminShell .ncsAdminIdentity {
          background:rgba(255,255,255,.05) !important;
          border-color:rgba(255,255,255,.08) !important;
        }

        .ncsAdminShell .ncsMenuGroupIcon {
          filter:saturate(.72) brightness(.98);
        }

        .ncsAdminShell .ncsMenuItem .ncsMenuLabel {
          color:rgba(255,255,255,.84) !important;
        }

        .ncsAdminShell .ncsActiveMenuItem,
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+2) .ncsActiveMenuItem,
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+3) .ncsActiveMenuItem,
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+4) .ncsActiveMenuItem,
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+5) .ncsActiveMenuItem {
          background:
            linear-gradient(135deg,#6e5d9d,#5c8391) !important;
          border-color:rgba(255,255,255,.28) !important;
          box-shadow:0 6px 15px rgba(14,13,26,.14) !important;
        }

        .ncsAdminShell .ncsViewStoreButton {
          background:rgba(70,142,145,.13) !important;
          border-color:rgba(106,184,187,.20) !important;
        }

        .ncsAdminShell .ncsLogoutButton {
          background:rgba(151,84,97,.11) !important;
          border-color:rgba(207,126,138,.18) !important;
        }

        .ncsAdminShell .ncsSidebarCollapseButton {
          background:linear-gradient(135deg,#efd36f,#dfb957) !important;
          box-shadow:0 6px 14px rgba(24,20,38,.15) !important;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton {
          background:rgba(255,255,255,.06) !important;
          border-color:rgba(255,255,255,.10) !important;
        }


        /* ============================================================
           NCS WEB ADMIN — MOBILE COMMAND DECK MATCH
           Deep premium shell, restrained accents, no rainbow wash.
           ============================================================ */

        .ncsAdminShell .ncsSidebar {
          width:292px !important;
          background:
            radial-gradient(circle at 15% -4%, rgba(102,62,170,.28), transparent 29%),
            radial-gradient(circle at 100% 18%, rgba(25,92,145,.20), transparent 31%),
            linear-gradient(180deg,#17102f 0%,#24184a 38%,#15345a 72%,#10273f 100%) !important;
          border-right:1px solid rgba(255,255,255,.10) !important;
          box-shadow:14px 0 34px rgba(9,11,28,.22) !important;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed {
          width:86px !important;
          min-width:86px !important;
        }

        .ncsAdminShellCollapsed .ncsAdminContent {
          margin-left:86px !important;
        }

        .ncsAdminShell:not(.ncsAdminShellCollapsed) .ncsAdminContent {
          margin-left:292px !important;
        }

        .ncsAdminShell .ncsBrandArea {
          padding:10px 10px 16px !important;
          border:1px solid rgba(255,255,255,.14) !important;
          border-radius:22px !important;
          background:
            radial-gradient(circle at 100% 0%,rgba(255,255,255,.15),transparent 34%),
            linear-gradient(135deg,#6c3fd1 0%,#b64d91 54%,#ef9d4a 100%) !important;
          box-shadow:0 12px 26px rgba(14,10,35,.25) !important;
        }

        .ncsAdminShell .ncsBrandLogo {
          width:58px !important;
          height:58px !important;
          border-radius:18px !important;
          border:2px solid rgba(255,248,210,.85) !important;
          background:linear-gradient(135deg,#fff2a8,#e6b94c) !important;
          color:#2a1c4d !important;
          box-shadow:0 7px 17px rgba(201,157,54,.22) !important;
        }

        .ncsAdminShell .ncsBrandText strong {
          color:#fff !important;
          font-size:16px !important;
          font-weight:900 !important;
        }

        .ncsAdminShell .ncsBrandText span {
          color:rgba(255,255,255,.70) !important;
        }

        .ncsAdminShell .ncsMenuSearch {
          height:46px !important;
          border:1px solid rgba(222,170,220,.28) !important;
          border-radius:14px !important;
          background:rgba(255,255,255,.06) !important;
          color:#fff !important;
          box-shadow:none !important;
        }

        .ncsAdminShell .ncsMenuSearch::placeholder {
          color:rgba(255,255,255,.48) !important;
        }

        .ncsAdminShell .ncsMenuSearch:focus {
          border-color:rgba(121,177,221,.50) !important;
          background:rgba(255,255,255,.085) !important;
          box-shadow:0 0 0 3px rgba(89,131,190,.10) !important;
        }

        .ncsAdminShell .ncsCommandTrigger {
          min-height:46px !important;
          border:1px solid rgba(214,185,116,.28) !important;
          border-radius:14px !important;
          background:rgba(255,255,255,.055) !important;
          box-shadow:none !important;
        }

        .ncsAdminShell .ncsCommandTrigger > span {
          color:#e9c96a !important;
        }

        .ncsAdminShell .ncsCommandTrigger strong {
          color:#fff !important;
        }

        .ncsAdminShell .ncsSmartBlock {
          border:0 !important;
          background:transparent !important;
        }

        .ncsAdminShell .ncsSmartBlockHeader span {
          color:#e8c86a !important;
        }

        .ncsAdminShell .ncsSmartLink {
          border:1px solid rgba(255,255,255,.10) !important;
          border-radius:11px !important;
          background:rgba(255,255,255,.045) !important;
        }

        .ncsAdminShell .ncsMenuGroup {
          border:1px solid rgba(255,255,255,.09) !important;
          border-radius:18px !important;
          background:
            linear-gradient(180deg,rgba(255,255,255,.055),rgba(255,255,255,.035)) !important;
          box-shadow:none !important;
          overflow:hidden !important;
        }

        .ncsAdminShell .ncsMenuGroup:nth-child(7n+1){--group:#7357c7}
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+2){--group:#3b8f84}
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+3){--group:#a85f8c}
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+4){--group:#b98543}
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+5){--group:#477f9b}
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+6){--group:#6672a5}
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+7){--group:#9e6266}

        .ncsAdminShell .ncsMenuGroupIcon {
          width:32px !important;
          height:32px !important;
          border-radius:11px !important;
          border:1px solid rgba(255,255,255,.12) !important;
          background:color-mix(in srgb,var(--group) 72%,#24304a 28%) !important;
          color:#fff !important;
          box-shadow:none !important;
        }

        .ncsAdminShell .ncsMenuGroupLabel {
          color:#fff !important;
          font-size:12px !important;
          font-weight:900 !important;
        }

        .ncsAdminShell .ncsMenuGroupCount {
          background:rgba(255,255,255,.065) !important;
          border-color:rgba(255,255,255,.10) !important;
          color:rgba(255,255,255,.74) !important;
        }

        .ncsAdminShell .ncsMenuItem {
          min-height:41px !important;
          border-radius:12px !important;
          color:rgba(255,255,255,.76) !important;
        }

        .ncsAdminShell .ncsMenuItem:hover {
          transform:translateX(2px) !important;
          background:rgba(255,255,255,.065) !important;
          border-color:rgba(255,255,255,.08) !important;
        }

        .ncsAdminShell .ncsMenuItem .ncsMenuLabel {
          color:rgba(255,255,255,.80) !important;
          font-weight:700 !important;
        }

        .ncsAdminShell .ncsActiveMenuItem,
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+2) .ncsActiveMenuItem,
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+3) .ncsActiveMenuItem,
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+4) .ncsActiveMenuItem,
        .ncsAdminShell .ncsMenuGroup:nth-child(7n+5) .ncsActiveMenuItem {
          background:
            linear-gradient(135deg,#7057c7 0%,#5c68ad 58%,#477f9b 100%) !important;
          border-color:rgba(255,255,255,.28) !important;
          box-shadow:0 7px 16px rgba(9,11,28,.18) !important;
        }

        .ncsAdminShell .ncsActiveMenuItem .ncsMenuLabel {
          color:#fff !important;
          font-weight:900 !important;
        }

        .ncsAdminShell .ncsAdminIdentity {
          border:1px solid rgba(255,255,255,.10) !important;
          border-radius:17px !important;
          background:rgba(255,255,255,.055) !important;
        }

        .ncsAdminShell .ncsAdminAvatar {
          background:linear-gradient(135deg,#f3d36d,#e6b94c) !important;
          color:#2a1c4d !important;
          box-shadow:none !important;
        }

        .ncsAdminShell .ncsViewStoreButton {
          background:rgba(45,129,129,.12) !important;
          border-color:rgba(84,177,177,.22) !important;
          color:#c9efee !important;
        }

        .ncsAdminShell .ncsLogoutButton {
          background:rgba(142,72,87,.11) !important;
          border-color:rgba(202,121,134,.18) !important;
          color:#f0d1d6 !important;
        }

        .ncsAdminShell .ncsSidebarCollapseButton {
          background:linear-gradient(135deg,#f1d56d,#e2b94d) !important;
          color:#2a1c4d !important;
          border-color:rgba(255,255,255,.50) !important;
          box-shadow:0 6px 14px rgba(14,10,35,.18) !important;
        }

        .ncsAdminShell .ncsAdminContent {
          background:
            radial-gradient(circle at 8% 0%,rgba(103,84,164,.035),transparent 22%),
            radial-gradient(circle at 92% 0%,rgba(67,125,142,.035),transparent 22%),
            #f5f6f8 !important;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton {
          background:rgba(255,255,255,.055) !important;
          border-color:rgba(255,255,255,.09) !important;
          box-shadow:none !important;
        }

        @media(max-width:1100px){
          .ncsAdminShell:not(.ncsAdminShellCollapsed) .ncsAdminContent,
          .ncsAdminShellCollapsed .ncsAdminContent{
            margin-left:0 !important;
          }
        }


        /* ============================================================
           NCS COLLAPSED SIDEBAR — FLYOUT + HIGH CONTRAST ICONS FINAL
           ============================================================ */

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed {
          width:86px !important;
          min-width:86px !important;
          overflow:visible !important;
          background:
            radial-gradient(circle at 20% 0%,rgba(108,66,176,.28),transparent 28%),
            linear-gradient(180deg,#17102f 0%,#24184a 38%,#15345a 72%,#10273f 100%) !important;
        }

        .ncsCollapsedNavWrap {
          position:relative;
          min-height:0;
          flex:1;
          overflow:visible;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupRail {
          display:flex !important;
          flex-direction:column !important;
          align-items:center !important;
          gap:10px !important;
          overflow:visible !important;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton {
          width:56px !important;
          height:56px !important;
          min-width:56px !important;
          min-height:56px !important;
          border:1px solid rgba(255,255,255,.18) !important;
          border-radius:17px !important;
          background:rgba(255,255,255,.075) !important;
          color:#fff !important;
          font-size:21px !important;
          font-weight:1000 !important;
          box-shadow:0 7px 16px rgba(7,10,28,.15) !important;
          text-shadow:0 1px 4px rgba(0,0,0,.20) !important;
          opacity:1 !important;
          filter:none !important;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton > span {
          display:grid !important;
          place-items:center !important;
          width:100% !important;
          height:100% !important;
          color:inherit !important;
          opacity:1 !important;
          filter:none !important;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+1) {
          background:linear-gradient(135deg,#6d4dff,#8668e8) !important;
          border-color:#a998ef !important;
        }
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+2) {
          background:linear-gradient(135deg,#00a67a,#28b88d) !important;
          border-color:#69d4b3 !important;
        }
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+3) {
          background:linear-gradient(135deg,#e950a5,#ef72bb) !important;
          border-color:#f3a2d0 !important;
        }
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+4) {
          background:linear-gradient(135deg,#f29b30,#f5b057) !important;
          border-color:#ffd083 !important;
        }
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+5) {
          background:linear-gradient(135deg,#16b8d4,#35c6df) !important;
          border-color:#84e3f1 !important;
        }
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:nth-child(6n+6) {
          background:linear-gradient(135deg,#5c6bc0,#7c89d8) !important;
          border-color:#aab4ef !important;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton:hover {
          transform:translateX(3px) scale(1.04) !important;
          filter:brightness(1.06) !important;
          box-shadow:0 10px 22px rgba(7,10,28,.22) !important;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButtonActive,
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButtonFlyoutOpen {
          outline:2px solid #f1d56d !important;
          outline-offset:2px !important;
          box-shadow:0 0 0 4px rgba(241,213,109,.10),0 10px 24px rgba(7,10,28,.22) !important;
        }

        /* Flyout is OUTSIDE the 86px rail */
        .ncsCollapsedFlyout {
          position:fixed !important;
          z-index:180 !important;
          top:132px !important;
          left:98px !important;
          width:310px !important;
          max-height:calc(100vh - 160px) !important;
          overflow:hidden !important;
          border:1px solid rgba(255,255,255,.16) !important;
          border-radius:22px !important;
          background:
            radial-gradient(circle at 100% 0%,rgba(231,146,87,.18),transparent 27%),
            radial-gradient(circle at 0% 0%,rgba(111,78,190,.26),transparent 31%),
            linear-gradient(180deg,#241648 0%,#27365b 54%,#1d5360 100%) !important;
          color:#fff !important;
          box-shadow:0 28px 70px rgba(9,10,27,.34) !important;
          animation:ncsCollapsedFlyoutEnter .20s ease-out both !important;
        }

        .ncsCollapsedFlyoutHeader {
          display:grid !important;
          grid-template-columns:48px minmax(0,1fr) 34px !important;
          align-items:center !important;
          gap:11px !important;
          padding:15px !important;
          border-bottom:1px solid rgba(255,255,255,.11) !important;
          background:linear-gradient(135deg,rgba(109,77,255,.22),rgba(233,80,165,.13)) !important;
        }

        .ncsCollapsedFlyoutHeaderIcon {
          width:48px !important;
          height:48px !important;
          display:grid !important;
          place-items:center !important;
          border:1px solid rgba(255,255,255,.22) !important;
          border-radius:15px !important;
          background:linear-gradient(135deg,#f3d56f,#eeb04d) !important;
          color:#2b1b49 !important;
          font-size:20px !important;
          font-weight:1000 !important;
        }

        .ncsCollapsedFlyoutHeader strong,
        .ncsCollapsedFlyoutHeader span {
          display:block !important;
        }

        .ncsCollapsedFlyoutHeader strong {
          color:#fff !important;
          font-size:14px !important;
          font-weight:950 !important;
        }

        .ncsCollapsedFlyoutHeader span {
          margin-top:3px !important;
          color:rgba(255,255,255,.62) !important;
          font-size:8px !important;
          font-weight:700 !important;
        }

        .ncsCollapsedFlyoutHeader > button {
          width:34px !important;
          height:34px !important;
          border:1px solid rgba(255,255,255,.16) !important;
          border-radius:11px !important;
          background:rgba(255,255,255,.08) !important;
          color:#fff !important;
          font-size:20px !important;
          cursor:pointer !important;
        }

        .ncsCollapsedFlyoutItems {
          display:grid !important;
          gap:6px !important;
          max-height:calc(100vh - 245px) !important;
          padding:10px !important;
          overflow-y:auto !important;
          scrollbar-width:thin;
          scrollbar-color:rgba(241,213,109,.55) transparent;
        }

        .ncsCollapsedFlyoutItem {
          display:grid !important;
          grid-template-columns:42px minmax(0,1fr) 20px !important;
          align-items:center !important;
          gap:10px !important;
          min-height:58px !important;
          padding:8px 10px !important;
          border:1px solid rgba(255,255,255,.08) !important;
          border-radius:14px !important;
          background:rgba(255,255,255,.045) !important;
          color:#fff !important;
          text-decoration:none !important;
          transition:transform .16s ease,background .16s ease,border-color .16s ease !important;
        }

        .ncsCollapsedFlyoutItem:hover {
          transform:translateX(3px) !important;
          border-color:rgba(255,255,255,.18) !important;
          background:rgba(255,255,255,.085) !important;
        }

        .ncsCollapsedFlyoutItemActive {
          border-color:rgba(241,213,109,.46) !important;
          background:linear-gradient(135deg,rgba(109,77,255,.30),rgba(22,184,212,.16)) !important;
        }

        .ncsCollapsedFlyoutItemIcon {
          width:42px !important;
          height:42px !important;
          display:grid !important;
          place-items:center !important;
          border:1px solid rgba(255,255,255,.14) !important;
          border-radius:13px !important;
          background:rgba(255,255,255,.09) !important;
          color:#fff !important;
          font-size:17px !important;
          opacity:1 !important;
          filter:none !important;
        }

        .ncsCollapsedFlyoutItem:nth-child(6n+1) .ncsCollapsedFlyoutItemIcon {background:#6d4dff!important}
        .ncsCollapsedFlyoutItem:nth-child(6n+2) .ncsCollapsedFlyoutItemIcon {background:#00a67a!important}
        .ncsCollapsedFlyoutItem:nth-child(6n+3) .ncsCollapsedFlyoutItemIcon {background:#e950a5!important}
        .ncsCollapsedFlyoutItem:nth-child(6n+4) .ncsCollapsedFlyoutItemIcon {background:#f29b30!important}
        .ncsCollapsedFlyoutItem:nth-child(6n+5) .ncsCollapsedFlyoutItemIcon {background:#16b8d4!important}
        .ncsCollapsedFlyoutItem:nth-child(6n+6) .ncsCollapsedFlyoutItemIcon {background:#5c6bc0!important}

        .ncsCollapsedFlyoutItem strong,
        .ncsCollapsedFlyoutItem small {
          display:block !important;
        }

        .ncsCollapsedFlyoutItem strong {
          color:#fff !important;
          font-size:11px !important;
          font-weight:900 !important;
        }

        .ncsCollapsedFlyoutItem small {
          margin-top:3px !important;
          color:rgba(255,255,255,.52) !important;
          font-size:7px !important;
          text-transform:capitalize !important;
        }

        .ncsCollapsedFlyoutArrow {
          color:#f1d56d !important;
          font-size:22px !important;
          font-weight:950 !important;
        }

        @keyframes ncsCollapsedFlyoutEnter {
          from {opacity:0;transform:translateX(-8px) scale(.985)}
          to {opacity:1;transform:translateX(0) scale(1)}
        }

        @media(max-width:1100px){
          .ncsCollapsedFlyout {
            display:none !important;
          }
        }


        /* ============================================================
           ALL EXPANDED GROUPS — TOP-LAYER FLYOUT FINAL
           Inventory / Sales / Finance / Growth / Overview etc.
           ============================================================ */

        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroup {
          overflow:visible !important;
        }

        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroupItems,
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroupItemsOpen {
          display:none !important;
        }

        .ncsExpandedFlyout {
          position:fixed !important;
          z-index:260 !important;
          top:210px !important;
          left:304px !important;
          width:334px !important;
          max-height:calc(100vh - 236px) !important;
          overflow:hidden !important;
          border:1px solid rgba(255,255,255,.18) !important;
          border-radius:22px !important;
          background:
            radial-gradient(circle at 100% 0%,rgba(236,159,84,.18),transparent 28%),
            radial-gradient(circle at 0% 0%,rgba(111,78,190,.28),transparent 32%),
            linear-gradient(180deg,#241648 0%,#29375c 54%,#1d5360 100%) !important;
          color:#fff !important;
          box-shadow:0 28px 75px rgba(9,10,27,.38) !important;
          backdrop-filter:blur(16px) !important;
          animation:ncsExpandedFlyoutEnter .20s ease-out both !important;
        }

        .ncsExpandedFlyoutHeader {
          display:grid !important;
          grid-template-columns:50px minmax(0,1fr) 36px !important;
          align-items:center !important;
          gap:12px !important;
          padding:15px !important;
          border-bottom:1px solid rgba(255,255,255,.11) !important;
          background:linear-gradient(
            135deg,
            rgba(109,77,255,.24),
            rgba(233,80,165,.13)
          ) !important;
        }

        .ncsExpandedFlyoutHeaderIcon {
          width:50px !important;
          height:50px !important;
          display:grid !important;
          place-items:center !important;
          border:1px solid rgba(255,255,255,.28) !important;
          border-radius:15px !important;
          background:linear-gradient(135deg,#f3d56f,#efad49) !important;
          color:#2b1b49 !important;
          font-size:21px !important;
          font-weight:1000 !important;
          box-shadow:0 7px 16px rgba(8,10,25,.16) !important;
        }

        .ncsExpandedFlyoutHeader strong,
        .ncsExpandedFlyoutHeader span {
          display:block !important;
        }

        .ncsExpandedFlyoutHeader strong {
          color:#fff !important;
          font-size:15px !important;
          font-weight:950 !important;
        }

        .ncsExpandedFlyoutHeader span {
          margin-top:3px !important;
          color:rgba(255,255,255,.60) !important;
          font-size:8px !important;
          font-weight:700 !important;
        }

        .ncsExpandedFlyoutHeader > button {
          width:36px !important;
          height:36px !important;
          border:1px solid rgba(255,255,255,.16) !important;
          border-radius:11px !important;
          background:rgba(255,255,255,.08) !important;
          color:#fff !important;
          font-size:21px !important;
          cursor:pointer !important;
        }

        .ncsExpandedFlyoutItems {
          display:grid !important;
          gap:7px !important;
          max-height:calc(100vh - 325px) !important;
          padding:11px !important;
          overflow-y:auto !important;
          scrollbar-width:thin !important;
          scrollbar-color:rgba(241,213,109,.58) transparent !important;
        }

        .ncsExpandedFlyoutItem {
          display:grid !important;
          grid-template-columns:44px minmax(0,1fr) 20px !important;
          align-items:center !important;
          gap:10px !important;
          min-height:60px !important;
          padding:8px 10px !important;
          border:1px solid rgba(255,255,255,.08) !important;
          border-radius:14px !important;
          background:rgba(255,255,255,.045) !important;
          color:#fff !important;
          text-decoration:none !important;
          transition:
            transform .16s ease,
            background .16s ease,
            border-color .16s ease !important;
        }

        .ncsExpandedFlyoutItem:hover {
          transform:translateX(3px) !important;
          border-color:rgba(255,255,255,.18) !important;
          background:rgba(255,255,255,.085) !important;
        }

        .ncsExpandedFlyoutItemActive {
          border-color:rgba(241,213,109,.48) !important;
          background:linear-gradient(
            135deg,
            rgba(109,77,255,.32),
            rgba(22,184,212,.17)
          ) !important;
          box-shadow:inset 3px 0 #f1d56d !important;
        }

        .ncsExpandedFlyoutItemIcon {
          width:44px !important;
          height:44px !important;
          display:grid !important;
          place-items:center !important;
          border:1px solid rgba(255,255,255,.16) !important;
          border-radius:13px !important;
          color:#fff !important;
          font-size:18px !important;
          font-weight:950 !important;
          opacity:1 !important;
          filter:none !important;
        }

        .ncsExpandedFlyoutItem:nth-child(6n+1) .ncsExpandedFlyoutItemIcon {background:#6d4dff!important}
        .ncsExpandedFlyoutItem:nth-child(6n+2) .ncsExpandedFlyoutItemIcon {background:#00a67a!important}
        .ncsExpandedFlyoutItem:nth-child(6n+3) .ncsExpandedFlyoutItemIcon {background:#e950a5!important}
        .ncsExpandedFlyoutItem:nth-child(6n+4) .ncsExpandedFlyoutItemIcon {background:#f29b30!important}
        .ncsExpandedFlyoutItem:nth-child(6n+5) .ncsExpandedFlyoutItemIcon {background:#16b8d4!important}
        .ncsExpandedFlyoutItem:nth-child(6n+6) .ncsExpandedFlyoutItemIcon {background:#5c6bc0!important}

        .ncsExpandedFlyoutItem strong,
        .ncsExpandedFlyoutItem small {
          display:block !important;
        }

        .ncsExpandedFlyoutItem strong {
          color:#fff !important;
          font-size:11px !important;
          font-weight:900 !important;
        }

        .ncsExpandedFlyoutItem small {
          margin-top:3px !important;
          color:rgba(255,255,255,.52) !important;
          font-size:7px !important;
          text-transform:capitalize !important;
        }

        .ncsExpandedFlyoutArrow {
          color:#f1d56d !important;
          font-size:23px !important;
          font-weight:950 !important;
        }

        @keyframes ncsExpandedFlyoutEnter {
          from {
            opacity:0;
            transform:translateX(-10px) scale(.985);
          }
          to {
            opacity:1;
            transform:translateX(0) scale(1);
          }
        }

        /* Small screens keep the old in-sidebar accordion behavior. */
        @media(max-width:1100px){
          .ncsExpandedFlyout {
            display:none !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroupItems {
            display:none !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroupItemsOpen {
            display:grid !important;
          }
        }

        /* Compact desktop shell for the advanced owner dashboard. */
        @media(min-width:1101px){
          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) {
            width:248px !important;
            padding-left:14px !important;
            padding-right:14px !important;
          }

          .ncsAdminShell:not(.ncsAdminShellCollapsed) .ncsAdminContent {
            margin-left:248px !important;
          }

          .ncsAdminShell .ncsBrandArea {
            padding:13px !important;
            border-radius:18px !important;
          }

          .ncsAdminShell .ncsBrandLogo {
            width:50px !important;
            height:50px !important;
            border-radius:15px !important;
          }

          .ncsAdminShell .ncsBrandText strong {
            font-size:15px !important;
          }

          .ncsAdminShell .ncsBrandText span {
            font-size:9px !important;
          }

          .ncsAdminShell .ncsMenuGroupButton {
            min-height:45px !important;
          }

          .ncsAdminShell .ncsMenuGroupIcon {
            width:29px !important;
            height:29px !important;
          }

          .ncsAdminShell .ncsMenuGroupLabel {
            font-size:11px !important;
          }

          .ncsAdminShell .ncsMenuItem {
            min-height:38px !important;
          }

          .ncsAdminShell .ncsAdminPageContent {
            padding-left:0 !important;
            padding-right:0 !important;
          }
        }

  

        /* ============================================================
           NCS MATRIX SHELL 1.0 • GLOBAL ADMIN FINISHING LAYER
           Visual-only shell upgrade. Existing routes, auth, POS offline,
           command palette, favorites, ticker and all child features stay.
           ============================================================ */
        .ncsAdminShell {
          --matrix-ink:#17132d;
          --matrix-deep:#211344;
          --matrix-violet:#6d4dff;
          --matrix-cyan:#18bed1;
          --matrix-gold:#e7bd45;
          --matrix-paper:#f5f7fb;
          background:
            linear-gradient(rgba(64,54,117,.028) 1px,transparent 1px),
            linear-gradient(90deg,rgba(64,54,117,.028) 1px,transparent 1px),
            radial-gradient(circle at 78% -8%,rgba(109,77,255,.10),transparent 28%),
            radial-gradient(circle at 18% 105%,rgba(24,190,209,.08),transparent 30%),
            var(--matrix-paper) !important;
          background-size:28px 28px,28px 28px,auto,auto,auto !important;
        }

        .ncsAdminShell .ncsSidebar {
          isolation:isolate;
          background:
            radial-gradient(circle at 88% 8%,rgba(90,231,255,.22),transparent 19%),
            radial-gradient(circle at 9% 88%,rgba(235,89,174,.22),transparent 23%),
            linear-gradient(180deg,#1b1638 0%,#2d1a59 38%,#182e58 73%,#103d50 100%) !important;
          border-right:1px solid rgba(255,255,255,.16) !important;
          box-shadow:18px 0 54px rgba(29,21,67,.20) !important;
        }

        .ncsAdminShell .ncsSidebar::before {
          content:"";
          position:absolute;
          z-index:-1;
          inset:0;
          pointer-events:none;
          background:
            linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),
            linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);
          background-size:25px 25px;
          mask-image:linear-gradient(to bottom,black 0%,rgba(0,0,0,.65) 52%,transparent 100%);
        }

        .ncsAdminShell .ncsBrandArea {
          position:relative;
          overflow:hidden;
          border:1px solid rgba(255,255,255,.18) !important;
          border-radius:22px !important;
          background:
            radial-gradient(circle at 88% 16%,rgba(255,199,93,.22),transparent 28%),
            linear-gradient(135deg,rgba(109,77,255,.42),rgba(233,80,165,.31) 55%,rgba(24,190,209,.23)) !important;
          box-shadow:
            inset 0 1px 0 rgba(255,255,255,.19),
            0 18px 35px rgba(7,8,32,.22) !important;
        }

        .ncsAdminShell .ncsBrandArea::after {
          content:"MATRIX";
          position:absolute;
          right:13px;
          bottom:7px;
          color:rgba(255,255,255,.32);
          font-size:7px;
          font-weight:950;
          letter-spacing:2.1px;
        }

        .ncsAdminShell .ncsBrandLogo {
          border:1px solid rgba(255,255,255,.56) !important;
          background:linear-gradient(145deg,#fff2a6,#f1c245) !important;
          color:#261747 !important;
          box-shadow:0 10px 28px rgba(235,189,69,.28) !important;
        }

        .ncsAdminShell .ncsMenuSearchWrap,
        .ncsAdminShell .ncsCommandTrigger {
          border:1px solid rgba(255,255,255,.14) !important;
          background:rgba(255,255,255,.075) !important;
          box-shadow:inset 0 1px 0 rgba(255,255,255,.06) !important;
          backdrop-filter:blur(14px);
        }

        .ncsAdminShell .ncsMenuGroup {
          border:1px solid rgba(255,255,255,.10) !important;
          border-radius:17px !important;
          background:rgba(255,255,255,.055) !important;
          box-shadow:inset 0 1px 0 rgba(255,255,255,.035) !important;
        }

        .ncsAdminShell .ncsMenuGroupActive {
          border-color:color-mix(in srgb,var(--group,#6d4dff) 54%,rgba(255,255,255,.2)) !important;
          box-shadow:
            0 12px 26px color-mix(in srgb,var(--group,#6d4dff) 14%,transparent),
            inset 0 1px 0 rgba(255,255,255,.08) !important;
        }

        .ncsAdminShell .ncsMenuGroupButton {
          min-height:47px !important;
        }

        .ncsAdminShell .ncsMenuGroupIcon {
          position:relative;
          overflow:hidden;
          border:1px solid rgba(255,255,255,.2) !important;
          box-shadow:
            0 7px 18px color-mix(in srgb,var(--group,#6d4dff) 26%,transparent),
            inset 0 1px 0 rgba(255,255,255,.22) !important;
        }

        .ncsAdminShell .ncsActiveMenuItem {
          transform:translateX(2px);
          border-color:rgba(255,255,255,.42) !important;
          box-shadow:
            0 12px 28px color-mix(in srgb,var(--group,#6d4dff) 25%,transparent),
            inset 0 1px 0 rgba(255,255,255,.25) !important;
        }

        .ncsAdminShell .ncsAdminContent {
          min-height:100vh;
          background:
            linear-gradient(rgba(54,46,104,.025) 1px,transparent 1px),
            linear-gradient(90deg,rgba(54,46,104,.025) 1px,transparent 1px),
            radial-gradient(circle at 86% 3%,rgba(109,77,255,.06),transparent 23%),
            #f5f7fb !important;
          background-size:30px 30px,30px 30px,auto,auto !important;
        }

        .ncsBusinessTicker {
          min-height:58px !important;
          border-top:0 !important;
          border-bottom:1px solid rgba(109,77,255,.18) !important;
          background:
            linear-gradient(90deg,rgba(29,21,67,.97),rgba(43,27,88,.97) 33%,rgba(24,48,84,.97)) !important;
          box-shadow:0 12px 35px rgba(24,18,61,.17) !important;
          backdrop-filter:blur(18px);
        }

        .ncsTickerLiveBadge {
          min-width:205px !important;
          border-right:1px solid rgba(255,255,255,.12) !important;
          background:
            radial-gradient(circle at 17% 20%,rgba(255,223,111,.25),transparent 24%),
            rgba(255,255,255,.035) !important;
          color:#ffe384 !important;
          box-shadow:none !important;
          letter-spacing:1.15px !important;
        }

        .ncsTickerViewport {
          min-height:58px !important;
        }

        .ncsChequeTickerCard {
          min-height:39px !important;
          border:1px solid rgba(255,255,255,.16) !important;
          background:rgba(255,255,255,.95) !important;
          box-shadow:
            0 8px 26px rgba(2,6,29,.25),
            inset 0 1px 0 rgba(255,255,255,.98) !important;
        }

        .ncsCommandOverlay {
          background:rgba(13,10,34,.68) !important;
          backdrop-filter:blur(20px) saturate(120%);
        }

        .ncsCommandPalette {
          overflow:hidden;
          border:1px solid rgba(255,255,255,.24) !important;
          border-radius:28px !important;
          background:
            linear-gradient(rgba(75,63,135,.04) 1px,transparent 1px),
            linear-gradient(90deg,rgba(75,63,135,.04) 1px,transparent 1px),
            #fff !important;
          background-size:24px 24px !important;
          box-shadow:0 40px 120px rgba(6,6,30,.42) !important;
        }

        .ncsCommandHeader {
          background:
            radial-gradient(circle at 88% 20%,rgba(24,190,209,.24),transparent 28%),
            linear-gradient(135deg,#1c153d,#5c3bd0 62%,#176779) !important;
        }

        .ncsAdminPageContent {
          position:relative;
          min-height:calc(100vh - 58px);
        }

        @media (max-width:900px) {
          .ncsTickerLiveBadge { min-width:148px !important; padding:0 12px !important; }
          .ncsAdminShell .ncsSidebar { width:286px !important; }
        }


        /* ============================================================
           NCS INTELLIGENCE MATRIX SIDEBAR • FINAL VISUAL LAYER
           Visual/navigation finishing only. Routes, auth, offline POS,
           favorites, recents, command palette and child pages unchanged.
           ============================================================ */
        .ncsAdminShell .ncsSidebar {
          --side-violet:#7657ff;
          --side-cyan:#22c7d8;
          --side-pink:#ef5ca9;
          --side-gold:#f0c858;
          --side-green:#32df9a;
          overflow:visible !important;
          background:
            radial-gradient(circle at 76% 7%,rgba(34,199,216,.18),transparent 19%),
            radial-gradient(circle at 12% 28%,rgba(118,87,255,.18),transparent 24%),
            radial-gradient(circle at 92% 78%,rgba(239,92,169,.12),transparent 23%),
            linear-gradient(180deg,#17122f 0%,#211642 34%,#172a4b 68%,#103a49 100%) !important;
          border-right:1px solid rgba(151,139,255,.22) !important;
          box-shadow:
            18px 0 55px rgba(16,12,44,.26),
            inset -1px 0 0 rgba(255,255,255,.035) !important;
        }

        .ncsAdminShell .ncsSidebar::before {
          background:
            linear-gradient(rgba(255,255,255,.034) 1px,transparent 1px),
            linear-gradient(90deg,rgba(255,255,255,.034) 1px,transparent 1px),
            radial-gradient(circle at 50% 15%,rgba(118,87,255,.16),transparent 34%) !important;
          background-size:24px 24px,24px 24px,auto !important;
          mask-image:linear-gradient(to bottom,#000 0%,rgba(0,0,0,.78) 74%,transparent 100%) !important;
        }

        .ncsAdminShell .ncsSidebar::after {
          content:"";
          position:absolute;
          z-index:-1;
          top:118px;
          bottom:118px;
          left:17px;
          width:1px;
          background:linear-gradient(transparent,rgba(118,87,255,.5) 14%,rgba(34,199,216,.42) 53%,rgba(239,92,169,.35) 82%,transparent);
          box-shadow:0 0 14px rgba(118,87,255,.28);
          pointer-events:none;
        }

        .ncsAdminShell .ncsBrandArea {
          min-height:76px !important;
          padding:11px 12px !important;
          border:1px solid rgba(255,255,255,.17) !important;
          border-radius:22px !important;
          background:
            linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),
            linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px),
            radial-gradient(circle at 86% 20%,rgba(240,200,88,.23),transparent 27%),
            linear-gradient(135deg,rgba(118,87,255,.30),rgba(239,92,169,.20) 56%,rgba(34,199,216,.16)) !important;
          background-size:18px 18px,18px 18px,auto,auto !important;
          box-shadow:
            0 16px 34px rgba(5,7,28,.20),
            inset 0 1px 0 rgba(255,255,255,.14) !important;
        }

        .ncsAdminShell .ncsBrandArea::before {
          content:"";
          position:absolute;
          right:12px;
          top:11px;
          width:7px;
          height:7px;
          border-radius:999px;
          background:#41f2a7;
          box-shadow:0 0 0 4px rgba(65,242,167,.09),0 0 15px rgba(65,242,167,.55);
        }

        .ncsAdminShell .ncsBrandArea::after {
          content:"ADMIN MATRIX" !important;
          right:12px !important;
          bottom:8px !important;
          color:rgba(255,255,255,.34) !important;
          font-size:6.5px !important;
          font-weight:950 !important;
          letter-spacing:1.8px !important;
        }

        .ncsAdminShell .ncsBrandLogo {
          width:52px !important;
          height:52px !important;
          flex:0 0 52px !important;
          border:1px solid rgba(255,255,255,.54) !important;
          border-radius:16px !important;
          background:linear-gradient(145deg,#fff4b4,#f0c858 52%,#dba934) !important;
          color:#241745 !important;
          box-shadow:0 9px 24px rgba(240,200,88,.22),inset 0 1px 0 #fff !important;
        }

        .ncsAdminShell .ncsBrandText strong {
          font-size:14px !important;
          letter-spacing:.2px !important;
        }

        .ncsAdminShell .ncsBrandText span {
          margin-top:3px !important;
          color:rgba(255,255,255,.57) !important;
          font-size:7.5px !important;
          font-weight:800 !important;
          letter-spacing:.45px !important;
        }

        .ncsSidebarIntelligence {
          position:relative;
          margin:10px 0 9px;
          padding:9px;
          overflow:hidden;
          border:1px solid rgba(255,255,255,.13);
          border-radius:18px;
          background:
            radial-gradient(circle at 76% 0%,rgba(34,199,216,.16),transparent 30%),
            linear-gradient(145deg,rgba(255,255,255,.085),rgba(255,255,255,.035));
          box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 10px 24px rgba(4,7,28,.13);
          backdrop-filter:blur(16px);
        }

        .ncsSidebarIntelligence::before {
          content:"";
          position:absolute;
          inset:0;
          pointer-events:none;
          background:
            linear-gradient(rgba(255,255,255,.026) 1px,transparent 1px),
            linear-gradient(90deg,rgba(255,255,255,.026) 1px,transparent 1px);
          background-size:14px 14px;
          mask-image:linear-gradient(90deg,#000,transparent);
        }

        .ncsSidebarIntelTop,
        .ncsSidebarIntelCore,
        .ncsSidebarIntelMetrics {
          position:relative;
          z-index:1;
        }

        .ncsSidebarIntelTop {
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:8px;
          padding:0 1px 7px;
        }

        .ncsSidebarIntelTop > span {
          display:flex;
          align-items:center;
          gap:6px;
          color:rgba(255,255,255,.68);
          font-size:6.7px;
          font-weight:950;
          letter-spacing:1.15px;
        }

        .ncsSidebarIntelTop > span i {
          width:6px;
          height:6px;
          border-radius:50%;
          background:#3df0a1;
          box-shadow:0 0 11px rgba(61,240,161,.64);
        }

        .ncsSidebarIntelTop > b {
          padding:3px 6px;
          border:1px solid rgba(61,240,161,.22);
          border-radius:999px;
          background:rgba(61,240,161,.08);
          color:#7ef5be;
          font-size:6.3px;
          letter-spacing:.8px;
        }

        .ncsSidebarIntelligenceOffline .ncsSidebarIntelTop > span i {
          background:#f0c858;
          box-shadow:0 0 11px rgba(240,200,88,.55);
        }

        .ncsSidebarIntelligenceOffline .ncsSidebarIntelTop > b {
          border-color:rgba(240,200,88,.22);
          background:rgba(240,200,88,.08);
          color:#f7da83;
        }

        .ncsSidebarIntelCore {
          display:grid;
          grid-template-columns:42px minmax(0,1fr);
          align-items:center;
          gap:9px;
          min-height:45px;
          padding:7px;
          border:1px solid rgba(255,255,255,.09);
          border-radius:13px;
          background:rgba(4,7,28,.16);
        }

        .ncsSidebarIntelGlyph {
          position:relative;
          width:38px;
          height:38px;
          display:grid;
          place-items:center;
          border:1px solid rgba(160,147,255,.28);
          border-radius:50%;
          background:radial-gradient(circle,rgba(118,87,255,.34),rgba(118,87,255,.08) 55%,transparent 60%);
          box-shadow:0 0 22px rgba(118,87,255,.18);
        }

        .ncsSidebarIntelGlyph::before,
        .ncsSidebarIntelGlyph::after {
          content:"";
          position:absolute;
          border:1px solid rgba(34,199,216,.18);
          border-radius:50%;
        }

        .ncsSidebarIntelGlyph::before { inset:4px; }
        .ncsSidebarIntelGlyph::after { inset:9px; border-color:rgba(240,200,88,.16); }
        .ncsSidebarIntelGlyph b { color:#fff; font-size:14px; line-height:1; }
        .ncsSidebarIntelGlyph span, .ncsSidebarIntelGlyph i {
          position:absolute;
          width:4px;
          height:4px;
          border-radius:50%;
          background:#27cad8;
          box-shadow:0 0 8px rgba(39,202,216,.7);
        }
        .ncsSidebarIntelGlyph span { top:3px; left:17px; }
        .ncsSidebarIntelGlyph i { right:2px; bottom:9px; background:#ef5ca9; box-shadow:0 0 8px rgba(239,92,169,.65); }

        .ncsSidebarIntelCopy { min-width:0; }
        .ncsSidebarIntelCopy small,
        .ncsSidebarIntelCopy strong,
        .ncsSidebarIntelCopy span { display:block; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .ncsSidebarIntelCopy small { color:rgba(255,255,255,.42); font-size:5.8px; font-weight:950; letter-spacing:1px; }
        .ncsSidebarIntelCopy strong { margin-top:2px; color:#fff; font-size:10px; font-weight:950; }
        .ncsSidebarIntelCopy span { margin-top:2px; color:rgba(255,255,255,.52); font-size:6.6px; font-weight:750; }

        .ncsSidebarIntelMetrics {
          display:grid;
          grid-template-columns:repeat(3,minmax(0,1fr));
          gap:5px;
          margin-top:6px;
        }
        .ncsSidebarIntelMetrics > span {
          min-width:0;
          padding:5px 4px;
          border:1px solid rgba(255,255,255,.07);
          border-radius:9px;
          background:rgba(255,255,255,.035);
          text-align:center;
        }
        .ncsSidebarIntelMetrics b, .ncsSidebarIntelMetrics small { display:block; }
        .ncsSidebarIntelMetrics b { color:#fff; font-size:8px; font-weight:950; }
        .ncsSidebarIntelMetrics small { margin-top:1px; color:rgba(255,255,255,.38); font-size:5.2px; font-weight:900; letter-spacing:.45px; }

        .ncsAdminShell .ncsMenu {
          position:relative;
        }

        .ncsAdminShell .ncsMenuSearchWrap {
          min-height:42px !important;
          border-color:rgba(255,255,255,.12) !important;
          border-radius:13px !important;
          background:rgba(5,9,31,.22) !important;
          box-shadow:inset 0 1px 0 rgba(255,255,255,.055) !important;
        }
        .ncsAdminShell .ncsMenuSearchWrap:focus-within {
          border-color:rgba(34,199,216,.48) !important;
          box-shadow:0 0 0 3px rgba(34,199,216,.07),inset 0 1px 0 rgba(255,255,255,.07) !important;
        }
        .ncsAdminShell .ncsMenuSearch { color:#fff !important; }
        .ncsAdminShell .ncsMenuSearch::placeholder { color:rgba(255,255,255,.36) !important; }

        .ncsAdminShell .ncsCommandTrigger {
          position:relative;
          min-height:44px !important;
          overflow:hidden;
          border:1px solid rgba(118,87,255,.30) !important;
          border-radius:14px !important;
          background:
            linear-gradient(90deg,rgba(118,87,255,.16),rgba(34,199,216,.07)),
            rgba(5,9,31,.18) !important;
        }
        .ncsAdminShell .ncsCommandTrigger::after {
          content:"AI ROUTER";
          position:absolute;
          right:10px;
          bottom:3px;
          color:rgba(34,199,216,.44);
          font-size:4.8px;
          font-weight:950;
          letter-spacing:1px;
        }
        .ncsAdminShell .ncsCommandTrigger > span {
          color:#f0c858 !important;
          text-shadow:0 0 10px rgba(240,200,88,.24);
        }
        .ncsAdminShell .ncsCommandTrigger kbd {
          border:1px solid rgba(255,255,255,.12) !important;
          background:rgba(255,255,255,.07) !important;
          color:rgba(255,255,255,.67) !important;
        }

        .ncsAdminShell .ncsMenuSmartArea {
          position:relative;
          border:1px solid rgba(255,255,255,.07) !important;
          border-radius:14px !important;
          background:rgba(3,7,27,.13) !important;
        }
        .ncsAdminShell .ncsSmartBlock {
          background:transparent !important;
          border-color:rgba(255,255,255,.055) !important;
        }
        .ncsAdminShell .ncsSmartBlockHeader span {
          color:rgba(240,200,88,.78) !important;
          letter-spacing:.9px !important;
        }
        .ncsAdminShell .ncsSmartLink {
          border:1px solid rgba(255,255,255,.055) !important;
          background:rgba(255,255,255,.032) !important;
          color:rgba(255,255,255,.75) !important;
        }
        .ncsAdminShell .ncsSmartLink:hover,
        .ncsAdminShell .ncsSmartLinkActive {
          transform:translateX(2px);
          border-color:rgba(118,87,255,.30) !important;
          background:linear-gradient(90deg,rgba(118,87,255,.16),rgba(34,199,216,.06)) !important;
          color:#fff !important;
        }

        .ncsAdminShell .ncsMenuGroups {
          display:grid !important;
          gap:7px !important;
          padding:1px 0 7px !important;
        }

        .ncsAdminShell .ncsMenuGroup {
          position:relative;
          overflow:hidden;
          border:1px solid rgba(255,255,255,.085) !important;
          border-radius:15px !important;
          background:
            linear-gradient(100deg,rgba(255,255,255,.055),rgba(255,255,255,.022)) !important;
          box-shadow:inset 0 1px 0 rgba(255,255,255,.035) !important;
          transition:transform .18s ease,border-color .18s ease,background .18s ease,box-shadow .18s ease;
        }

        .ncsAdminShell .ncsMenuGroup::before {
          content:"";
          position:absolute;
          left:0;
          top:9px;
          bottom:9px;
          width:2px;
          border-radius:0 3px 3px 0;
          background:rgba(255,255,255,.12);
          transition:all .18s ease;
        }

        .ncsAdminShell .ncsMenuGroup:nth-child(6n+1){--matrix-cell:#8a6cff;--matrix-glow:rgba(138,108,255,.25)}
        .ncsAdminShell .ncsMenuGroup:nth-child(6n+2){--matrix-cell:#35d59f;--matrix-glow:rgba(53,213,159,.22)}
        .ncsAdminShell .ncsMenuGroup:nth-child(6n+3){--matrix-cell:#ef6aad;--matrix-glow:rgba(239,106,173,.22)}
        .ncsAdminShell .ncsMenuGroup:nth-child(6n+4){--matrix-cell:#f1b451;--matrix-glow:rgba(241,180,81,.22)}
        .ncsAdminShell .ncsMenuGroup:nth-child(6n+5){--matrix-cell:#32c5da;--matrix-glow:rgba(50,197,218,.22)}
        .ncsAdminShell .ncsMenuGroup:nth-child(6n+6){--matrix-cell:#9ea9ef;--matrix-glow:rgba(158,169,239,.20)}

        .ncsAdminShell .ncsMenuGroup:hover {
          transform:translateX(2px);
          border-color:color-mix(in srgb,var(--matrix-cell) 30%,rgba(255,255,255,.10)) !important;
          background:linear-gradient(100deg,color-mix(in srgb,var(--matrix-cell) 10%,transparent),rgba(255,255,255,.025)) !important;
        }

        .ncsAdminShell .ncsMenuGroupActive {
          transform:translateX(3px);
          border-color:color-mix(in srgb,var(--matrix-cell) 48%,rgba(255,255,255,.12)) !important;
          background:
            radial-gradient(circle at 10% 50%,color-mix(in srgb,var(--matrix-cell) 17%,transparent),transparent 42%),
            linear-gradient(100deg,rgba(255,255,255,.075),rgba(255,255,255,.026)) !important;
          box-shadow:0 10px 25px var(--matrix-glow),inset 0 1px 0 rgba(255,255,255,.06) !important;
        }
        .ncsAdminShell .ncsMenuGroupActive::before {
          top:7px;
          bottom:7px;
          width:3px;
          background:var(--matrix-cell);
          box-shadow:0 0 13px var(--matrix-cell);
        }

        .ncsAdminShell .ncsMenuGroupButton {
          min-height:46px !important;
          padding:6px 7px 6px 8px !important;
          gap:8px !important;
        }

        .ncsAdminShell .ncsMenuGroupIcon {
          width:31px !important;
          height:31px !important;
          flex:0 0 31px !important;
          border:1px solid color-mix(in srgb,var(--matrix-cell,#8a6cff) 28%,rgba(255,255,255,.12)) !important;
          border-radius:10px !important;
          background:color-mix(in srgb,var(--matrix-cell,#8a6cff) 16%,rgba(255,255,255,.045)) !important;
          color:var(--matrix-cell,#fff) !important;
          box-shadow:0 6px 16px var(--matrix-glow,rgba(118,87,255,.14)),inset 0 1px 0 rgba(255,255,255,.08) !important;
        }

        .ncsAdminShell .ncsMenuGroupLabel {
          color:rgba(255,255,255,.88) !important;
          font-size:10.5px !important;
          font-weight:900 !important;
        }

        .ncsAdminShell .ncsMenuGroupCount {
          min-width:22px !important;
          height:21px !important;
          display:grid !important;
          place-items:center;
          padding:0 5px !important;
          border:1px solid rgba(255,255,255,.09) !important;
          border-radius:999px !important;
          background:rgba(255,255,255,.045) !important;
          color:rgba(255,255,255,.56) !important;
          font-size:7px !important;
        }

        .ncsAdminShell .ncsMenuGroupChevron {
          color:var(--matrix-cell,#fff) !important;
          opacity:.72;
        }

        .ncsAdminShell .ncsMenuGroupItems {
          padding:0 7px 7px 45px !important;
          gap:5px !important;
        }

        .ncsAdminShell .ncsMenuItem {
          min-height:34px !important;
          border:1px solid rgba(255,255,255,.055) !important;
          border-radius:10px !important;
          background:rgba(255,255,255,.025) !important;
          color:rgba(255,255,255,.68) !important;
          transition:transform .16s ease,border-color .16s ease,background .16s ease;
        }
        .ncsAdminShell .ncsMenuItem:hover {
          transform:translateX(2px);
          border-color:color-mix(in srgb,var(--matrix-cell,#8a6cff) 25%,rgba(255,255,255,.06)) !important;
          background:color-mix(in srgb,var(--matrix-cell,#8a6cff) 8%,rgba(255,255,255,.025)) !important;
          color:#fff !important;
        }
        .ncsAdminShell .ncsActiveMenuItem {
          transform:none !important;
          border-color:color-mix(in srgb,var(--matrix-cell,#8a6cff) 44%,rgba(255,255,255,.08)) !important;
          background:linear-gradient(90deg,color-mix(in srgb,var(--matrix-cell,#8a6cff) 15%,transparent),rgba(255,255,255,.035)) !important;
          color:#fff !important;
          box-shadow:0 6px 15px var(--matrix-glow,rgba(118,87,255,.13)) !important;
        }

        .ncsAdminShell .ncsMenuIcon {
          opacity:.85;
          filter:saturate(.8);
        }
        .ncsAdminShell .ncsFavoriteButton {
          color:rgba(255,255,255,.24) !important;
        }
        .ncsAdminShell .ncsFavoriteButtonActive {
          color:#f4d36f !important;
          text-shadow:0 0 9px rgba(244,211,111,.35);
        }

        .ncsExpandedFlyout {
          width:360px !important;
          max-height:min(72vh,650px) !important;
          left:calc(100% + 10px) !important;
          border:1px solid rgba(158,145,255,.24) !important;
          border-radius:24px !important;
          background:
            linear-gradient(rgba(255,255,255,.033) 1px,transparent 1px),
            linear-gradient(90deg,rgba(255,255,255,.033) 1px,transparent 1px),
            radial-gradient(circle at 10% 0%,rgba(118,87,255,.22),transparent 28%),
            radial-gradient(circle at 100% 85%,rgba(34,199,216,.16),transparent 28%),
            linear-gradient(155deg,#1c1539,#263a59 72%,#164a55) !important;
          background-size:22px 22px,22px 22px,auto,auto,auto !important;
          box-shadow:0 30px 75px rgba(7,7,30,.38),inset 0 1px 0 rgba(255,255,255,.08) !important;
          backdrop-filter:blur(20px) saturate(115%);
        }

        .ncsExpandedFlyout::before {
          content:"INTELLIGENCE WINDOW";
          position:absolute;
          top:14px;
          right:50px;
          color:rgba(255,255,255,.27);
          font-size:5.6px;
          font-weight:950;
          letter-spacing:1.5px;
          pointer-events:none;
        }

        .ncsExpandedFlyoutHeader {
          border-bottom:1px solid rgba(255,255,255,.08) !important;
          background:linear-gradient(90deg,rgba(118,87,255,.14),rgba(34,199,216,.055)) !important;
        }
        .ncsExpandedFlyoutHeaderIcon {
          border-color:rgba(255,255,255,.18) !important;
          background:linear-gradient(135deg,#8b6fff,#4d61c9) !important;
          box-shadow:0 9px 22px rgba(118,87,255,.22) !important;
        }
        .ncsExpandedFlyoutItems {
          display:grid !important;
          gap:7px !important;
          padding:10px !important;
        }
        .ncsExpandedFlyoutItem {
          min-height:58px !important;
          border:1px solid rgba(255,255,255,.08) !important;
          border-radius:14px !important;
          background:linear-gradient(90deg,rgba(255,255,255,.055),rgba(255,255,255,.025)) !important;
          box-shadow:inset 0 1px 0 rgba(255,255,255,.035) !important;
        }
        .ncsExpandedFlyoutItem:hover {
          transform:translateX(3px) !important;
          border-color:rgba(118,87,255,.30) !important;
          background:linear-gradient(90deg,rgba(118,87,255,.13),rgba(34,199,216,.05)) !important;
        }
        .ncsExpandedFlyoutItemActive {
          border-color:rgba(61,240,161,.30) !important;
          background:linear-gradient(90deg,rgba(61,240,161,.11),rgba(34,199,216,.05)) !important;
        }
        .ncsExpandedFlyoutItemActive::after {
          content:"LIVE";
          margin-left:auto;
          padding:3px 6px;
          border:1px solid rgba(61,240,161,.18);
          border-radius:999px;
          background:rgba(61,240,161,.07);
          color:#7ef5be;
          font-size:5.5px;
          font-weight:950;
          letter-spacing:.6px;
        }

        .ncsAdminShell .ncsSidebarBottom {
          gap:7px !important;
          padding-top:9px !important;
          border-top:1px solid rgba(255,255,255,.08) !important;
          background:linear-gradient(180deg,transparent,rgba(4,8,26,.15));
        }
        .ncsAdminShell .ncsAdminIdentity {
          min-height:58px !important;
          border:1px solid rgba(255,255,255,.10) !important;
          border-radius:15px !important;
          background:linear-gradient(100deg,rgba(255,255,255,.06),rgba(255,255,255,.025)) !important;
          box-shadow:inset 0 1px 0 rgba(255,255,255,.04) !important;
        }
        .ncsAdminShell .ncsAdminIdentity::after {
          content:"OWNER NODE";
          position:absolute;
          right:9px;
          bottom:6px;
          color:rgba(34,199,216,.36);
          font-size:4.8px;
          font-weight:950;
          letter-spacing:1px;
        }
        .ncsAdminShell .ncsAdminAvatar {
          border-color:rgba(240,200,88,.34) !important;
          background:linear-gradient(145deg,#f8dc82,#e9b83f) !important;
          color:#241745 !important;
          box-shadow:0 7px 17px rgba(240,200,88,.18) !important;
        }
        .ncsAdminShell .ncsViewStoreButton,
        .ncsAdminShell .ncsLogoutButton {
          min-height:38px !important;
          border-radius:11px !important;
        }
        .ncsAdminShell .ncsViewStoreButton {
          border-color:rgba(34,199,216,.16) !important;
          background:rgba(34,199,216,.07) !important;
          color:#b5f5fb !important;
        }
        .ncsAdminShell .ncsLogoutButton {
          border-color:rgba(239,92,169,.16) !important;
          background:rgba(239,92,169,.065) !important;
          color:#ffd4ea !important;
        }

        .ncsAdminShell .ncsSidebarCollapseButton {
          border:1px solid rgba(240,200,88,.36) !important;
          background:linear-gradient(145deg,#f7dc84,#eab83d) !important;
          color:#251747 !important;
          box-shadow:0 8px 18px rgba(240,200,88,.18) !important;
        }

        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed {
          width:76px !important;
          padding:14px 9px !important;
          background:
            radial-gradient(circle at 50% 7%,rgba(118,87,255,.24),transparent 20%),
            linear-gradient(180deg,#17122f,#1b2e4a 68%,#103947) !important;
        }
        .ncsAdminShell.ncsAdminShellCollapsed .ncsAdminContent {
          margin-left:76px !important;
        }
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsBrandArea {
          min-height:58px !important;
          padding:5px !important;
          border-radius:17px !important;
        }
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsBrandLogo {
          width:44px !important;
          height:44px !important;
          flex-basis:44px !important;
          border-radius:14px !important;
        }
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupRail {
          gap:9px !important;
          padding-top:8px !important;
        }
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButton {
          width:48px !important;
          height:48px !important;
          border:1px solid rgba(255,255,255,.09) !important;
          border-radius:15px !important;
          background:rgba(255,255,255,.045) !important;
          color:rgba(255,255,255,.60) !important;
          box-shadow:inset 0 1px 0 rgba(255,255,255,.04) !important;
        }
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButtonActive,
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed .ncsCollapsedGroupButtonFlyoutOpen {
          border-color:rgba(118,87,255,.40) !important;
          background:radial-gradient(circle,rgba(118,87,255,.28),rgba(255,255,255,.05)) !important;
          color:#fff !important;
          box-shadow:0 0 0 4px rgba(118,87,255,.065),0 10px 24px rgba(118,87,255,.20) !important;
        }

        @media(min-width:1101px){
          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed){
            width:266px !important;
            padding:14px 13px !important;
          }
          .ncsAdminShell:not(.ncsAdminShellCollapsed) .ncsAdminContent{
            margin-left:266px !important;
          }
        }

        @media(max-width:1100px){
          .ncsAdminShell .ncsSidebar { width:286px !important; }
          .ncsSidebarIntelligence { margin-top:9px; }
        }


        /* ============================================================
           NCS INTELLIGENCE MATRIX SIDEBAR — VISIBILITY / FIT PASS V2
           Keeps every existing route, favorite, recent, search, command,
           flyout, auth and offline-POS behavior. Visual layout only.
           ============================================================ */
        @media (min-width:1101px) {
          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) {
            width:278px !important;
            height:100vh !important;
            min-height:100vh !important;
            padding:12px 12px 10px !important;
            overflow:visible !important;
          }

          .ncsAdminShell:not(.ncsAdminShellCollapsed) .ncsAdminContent {
            margin-left:278px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsBrandArea {
            min-height:66px !important;
            padding:5px 7px 9px !important;
            flex:0 0 auto;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsBrandLogo {
            width:50px !important;
            height:50px !important;
            flex:0 0 50px !important;
            border-radius:15px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsBrandText strong {
            font-size:13px !important;
            line-height:1.05 !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsBrandText span {
            margin-top:3px !important;
            font-size:5.8px !important;
            letter-spacing:.75px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSidebarIntelligence {
            flex:0 0 auto;
            margin:7px 0 8px !important;
            padding:7px !important;
            border-radius:15px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSidebarIntelTop {
            min-height:17px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSidebarIntelTop span {
            font-size:5.5px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSidebarIntelCore {
            grid-template-columns:36px minmax(0,1fr) !important;
            gap:8px !important;
            min-height:42px !important;
            padding:5px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSidebarIntelGlyph {
            width:34px !important;
            height:34px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSidebarIntelCopy strong {
            font-size:9px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSidebarIntelCopy span {
            font-size:5.8px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSidebarIntelMetrics {
            gap:4px !important;
            margin-top:4px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSidebarIntelMetrics > span {
            padding:3px 2px !important;
            border-radius:7px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSidebarIntelMetrics b {
            font-size:7px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSidebarIntelMetrics small {
            font-size:4.7px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenu {
            min-height:0 !important;
            flex:1 1 auto !important;
            display:flex !important;
            flex-direction:column !important;
            gap:6px !important;
            overflow:hidden !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuSearchWrap {
            min-height:36px !important;
            height:36px !important;
            flex:0 0 36px !important;
            border-radius:11px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuSearch {
            font-size:9px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsCommandTrigger {
            min-height:38px !important;
            height:38px !important;
            flex:0 0 38px !important;
            border-radius:12px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsCommandTrigger strong {
            font-size:8.7px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuSmartArea {
            flex:0 0 auto !important;
            max-height:54px !important;
            overflow:auto !important;
            border-radius:11px !important;
            scrollbar-width:none;
          }
          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuSmartArea::-webkit-scrollbar { display:none; }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSmartBlock {
            padding:4px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSmartBlockHeader {
            display:none !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSmartLinks {
            display:flex !important;
            gap:4px !important;
            overflow-x:auto !important;
            overflow-y:hidden !important;
            scrollbar-width:none;
          }
          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSmartLinks::-webkit-scrollbar { display:none; }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSmartLink {
            flex:0 0 auto !important;
            min-height:29px !important;
            padding:0 7px !important;
            border-radius:9px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSmartLink strong {
            max-width:88px !important;
            overflow:hidden !important;
            text-overflow:ellipsis !important;
            white-space:nowrap !important;
            font-size:7px !important;
          }

          /* Six primary matrices always visible: 2 columns × 3 rows. */
          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroups {
            flex:0 0 auto !important;
            min-height:0 !important;
            max-height:none !important;
            display:grid !important;
            grid-template-columns:repeat(2,minmax(0,1fr)) !important;
            grid-auto-rows:62px !important;
            gap:6px !important;
            padding:1px 0 4px !important;
            overflow:visible !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroup {
            min-width:0 !important;
            min-height:62px !important;
            height:62px !important;
            border-radius:14px !important;
            overflow:hidden !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroup:hover,
          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroupActive {
            transform:translateY(-1px) !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroupButton {
            position:relative !important;
            width:100% !important;
            height:62px !important;
            min-height:62px !important;
            display:grid !important;
            grid-template-columns:30px minmax(0,1fr) !important;
            grid-template-rows:1fr !important;
            align-items:center !important;
            gap:6px !important;
            padding:7px 21px 7px 7px !important;
            text-align:left !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroupIcon {
            width:30px !important;
            height:30px !important;
            flex:0 0 30px !important;
            border-radius:9px !important;
            font-size:13px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroupLabel {
            min-width:0 !important;
            display:-webkit-box !important;
            -webkit-box-orient:vertical !important;
            -webkit-line-clamp:2 !important;
            overflow:hidden !important;
            color:rgba(255,255,255,.90) !important;
            font-size:8.1px !important;
            line-height:1.15 !important;
            font-weight:900 !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroupCount {
            position:absolute !important;
            top:6px !important;
            right:6px !important;
            min-width:18px !important;
            height:17px !important;
            padding:0 4px !important;
            font-size:6px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroupChevron {
            position:absolute !important;
            right:7px !important;
            bottom:5px !important;
            font-size:13px !important;
          }

          /* Individual tools stay available in the existing Intelligence Window.
             Hiding the inline accordion is what keeps every matrix visible. */
          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroupItems {
            display:none !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuEmpty {
            grid-column:1 / -1;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsExpandedFlyout {
            top:clamp(92px,18vh,165px) !important;
            width:370px !important;
            max-height:min(72vh,650px) !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSidebarBottom {
            flex:0 0 auto !important;
            gap:5px !important;
            margin-top:auto !important;
            padding-top:6px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsAdminIdentity {
            min-height:48px !important;
            padding:7px 8px !important;
            border-radius:13px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsAdminAvatar {
            width:34px !important;
            height:34px !important;
            flex:0 0 34px !important;
            border-radius:10px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsAdminText strong {
            font-size:9px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsAdminText span {
            max-width:152px !important;
            font-size:6.3px !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsViewStoreButton,
          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsLogoutButton {
            min-height:32px !important;
            height:32px !important;
            border-radius:10px !important;
            font-size:8.5px !important;
          }
        }

        @media (min-width:1101px) and (max-height:760px) {
          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSidebarIntelMetrics { display:none !important; }
          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuSmartArea { display:none !important; }
          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroups { grid-auto-rows:56px !important; }
          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroup,
          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroupButton { height:56px !important; min-height:56px !important; }
        }

        /* ============================================================
           NCS MATRIX SUBPAGE WINDOW + ALERT SAFE OFFSET FIX
           Keeps all routes/features. Makes group tools visible again.
           ============================================================ */
        .ncsAdminPageContent {
          padding-top:14px !important;
        }

        @media (min-width:1101px) {
          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) {
            overflow:visible !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsExpandedFlyout {
            display:flex !important;
            flex-direction:column !important;
            left:290px !important;
            top:132px !important;
            width:372px !important;
            max-height:calc(100vh - 158px) !important;
            overflow:hidden !important;
            z-index:1200 !important;
            opacity:1 !important;
            visibility:visible !important;
            pointer-events:auto !important;
          }

          .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsExpandedFlyoutItems {
            min-height:0 !important;
            flex:1 1 auto !important;
            max-height:none !important;
            overflow-y:auto !important;
          }
        }


        /* ============================================================
           NCS ADMIN • PREMIUM CLEAN SYSTEM • 2036
           Visual-only polish. Existing auth, offline POS, ticker,
           navigation, command palette and business logic are preserved.
           ============================================================ */

        :root {
          --ncs-admin-navy-950:#06152f;
          --ncs-admin-navy-900:#08265f;
          --ncs-admin-navy-800:#0a2e73;
          --ncs-admin-navy-700:#164b9d;
          --ncs-admin-gold:#d4af37;
          --ncs-admin-gold-soft:#efd878;
          --ncs-admin-ink:#172033;
          --ncs-admin-muted:#667085;
          --ncs-admin-line:#e6eaf0;
          --ncs-admin-surface:#ffffff;
          --ncs-admin-canvas:#f6f8fb;
        }

        body {
          background:
            radial-gradient(circle at 92% 4%, rgba(212,175,55,.075), transparent 23%),
            linear-gradient(180deg,#f8fafc,#f4f7fb) !important;
          color:var(--ncs-admin-ink);
          font-family:Inter,Poppins,Arial,sans-serif !important;
          -webkit-font-smoothing:antialiased;
          text-rendering:optimizeLegibility;
        }

        .ncsAdminShell {
          background:
            radial-gradient(circle at 92% 3%, rgba(212,175,55,.06), transparent 22%),
            var(--ncs-admin-canvas) !important;
          color:var(--ncs-admin-ink);
        }

        .ncsAdminPageContent {
          min-width:0;
          padding:18px 20px 32px !important;
        }

        /* ---------- SIDEBAR ---------- */
        .ncsSidebar {
          width:286px !important;
          padding:14px 12px 12px !important;
          background:
            radial-gradient(circle at 88% 2%, rgba(212,175,55,.12), transparent 26%),
            linear-gradient(180deg,#06152f 0%,#08265f 58%,#061b3d 100%) !important;
          border-right:1px solid rgba(255,255,255,.07);
          box-shadow:8px 0 28px rgba(3,21,63,.14) !important;
        }

        .ncsAdminContent {
          margin-left:286px !important;
          background:transparent;
        }

        .ncsBrandArea {
          min-height:62px !important;
          gap:11px !important;
          padding:4px 7px 12px !important;
          border-bottom:1px solid rgba(255,255,255,.09) !important;
        }

        .ncsBrandLogo {
          width:48px !important;
          height:48px !important;
          flex:0 0 48px !important;
          border:1px solid rgba(212,175,55,.72) !important;
          border-radius:14px !important;
          background:rgba(212,175,55,.075) !important;
          color:var(--ncs-admin-gold-soft) !important;
          font-size:14px !important;
          box-shadow:inset 0 0 24px rgba(212,175,55,.03);
        }

        .ncsBrandText strong {
          color:var(--ncs-admin-gold-soft) !important;
          font-size:14px !important;
          letter-spacing:.25px !important;
        }

        .ncsBrandText span {
          margin-top:3px !important;
          color:rgba(255,255,255,.52) !important;
          font-size:8px !important;
          font-weight:650 !important;
        }

        .ncsSidebarIntelligence {
          margin:9px 0 8px !important;
          padding:9px !important;
          border:1px solid rgba(255,255,255,.09) !important;
          border-radius:14px !important;
          background:
            linear-gradient(145deg,rgba(255,255,255,.055),rgba(255,255,255,.02)) !important;
          box-shadow:none !important;
          backdrop-filter:none !important;
        }

        .ncsSidebarIntelligence::before {
          display:none !important;
        }

        .ncsSidebarIntelTop > span {
          color:rgba(255,255,255,.58) !important;
          font-size:7px !important;
          letter-spacing:.9px !important;
        }

        .ncsSidebarIntelTop > b {
          border-color:rgba(61,240,161,.16) !important;
          background:rgba(61,240,161,.055) !important;
          font-size:6.5px !important;
        }

        .ncsSidebarIntelCore {
          border-radius:11px !important;
          background:rgba(255,255,255,.025) !important;
        }

        .ncsMenu {
          scrollbar-width:thin;
          scrollbar-color:rgba(212,175,55,.34) transparent;
        }

        .ncsMenuSearchWrap {
          border:1px solid rgba(255,255,255,.09) !important;
          border-radius:11px !important;
          background:rgba(255,255,255,.045) !important;
          box-shadow:none !important;
        }

        .ncsMenuSearch {
          color:#fff !important;
          font-size:10px !important;
          font-weight:650 !important;
        }

        .ncsMenuSearch::placeholder {
          color:rgba(255,255,255,.4) !important;
        }

        .ncsCommandTrigger {
          min-height:38px !important;
          border:1px solid rgba(212,175,55,.18) !important;
          border-radius:11px !important;
          background:rgba(212,175,55,.055) !important;
          color:#fff !important;
          box-shadow:none !important;
        }

        .ncsCommandTrigger strong {
          font-size:9px !important;
        }

        .ncsCommandTrigger kbd {
          border-color:rgba(255,255,255,.1) !important;
          background:rgba(255,255,255,.045) !important;
          color:rgba(255,255,255,.5) !important;
        }

        .ncsMenuSmartArea {
          gap:7px !important;
        }

        .ncsSmartBlock {
          border:1px solid rgba(255,255,255,.075) !important;
          border-radius:11px !important;
          background:rgba(255,255,255,.025) !important;
          box-shadow:none !important;
        }

        .ncsSmartBlockHeader span {
          color:rgba(255,255,255,.5) !important;
          font-size:6.5px !important;
          letter-spacing:.85px !important;
        }

        .ncsSmartLink {
          min-height:31px !important;
          border-radius:8px !important;
          color:rgba(255,255,255,.78) !important;
          font-size:8px !important;
        }

        .ncsSmartLink:hover,
        .ncsSmartLinkActive {
          background:rgba(212,175,55,.08) !important;
          color:#fff !important;
        }

        .ncsMenuGroups {
          gap:6px !important;
        }

        .ncsMenuGroup {
          border:1px solid rgba(255,255,255,.075) !important;
          border-radius:12px !important;
          background:rgba(255,255,255,.025) !important;
          box-shadow:none !important;
        }

        .ncsMenuGroupActive {
          border-color:rgba(212,175,55,.24) !important;
          background:rgba(212,175,55,.055) !important;
        }

        .ncsMenuGroupButton {
          min-height:45px !important;
          grid-template-columns:30px minmax(0,1fr) auto 17px !important;
          gap:9px !important;
          padding:0 10px !important;
          border-radius:11px !important;
        }

        .ncsMenuGroupButton:hover {
          background:rgba(255,255,255,.04) !important;
        }

        .ncsMenuGroupIcon {
          width:29px !important;
          height:29px !important;
          border:1px solid rgba(212,175,55,.16) !important;
          border-radius:9px !important;
          background:rgba(212,175,55,.055) !important;
          color:var(--ncs-admin-gold-soft) !important;
          font-size:13px !important;
        }

        .ncsMenuGroupLabel {
          color:#fff !important;
          font-size:11px !important;
          font-weight:800 !important;
        }

        .ncsMenuGroupCount {
          border-color:rgba(255,255,255,.08) !important;
          background:rgba(255,255,255,.035) !important;
          color:rgba(255,255,255,.5) !important;
          font-size:7px !important;
        }

        .ncsMenuItem {
          min-height:39px !important;
          border-radius:9px !important;
          color:rgba(255,255,255,.72) !important;
          font-size:9.5px !important;
          font-weight:680 !important;
          transition:
            background .16s ease,
            color .16s ease,
            transform .16s ease !important;
        }

        .ncsMenuItem:hover {
          background:rgba(255,255,255,.045) !important;
          color:#fff !important;
          transform:translateX(2px);
        }

        .ncsActiveMenuItem {
          border-color:rgba(212,175,55,.22) !important;
          background:
            linear-gradient(90deg,rgba(212,175,55,.13),rgba(212,175,55,.035)) !important;
          color:#fff !important;
          box-shadow:inset 2px 0 0 var(--ncs-admin-gold) !important;
        }

        .ncsMenuIcon {
          color:var(--ncs-admin-gold-soft) !important;
        }

        .ncsFavoriteButton {
          color:rgba(255,255,255,.32) !important;
        }

        .ncsFavoriteButtonActive {
          color:var(--ncs-admin-gold-soft) !important;
        }

        .ncsSidebarBottom {
          border-top:1px solid rgba(255,255,255,.08) !important;
        }

        .ncsAdminIdentity {
          border:1px solid rgba(255,255,255,.075) !important;
          background:rgba(255,255,255,.025) !important;
          box-shadow:none !important;
        }

        .ncsAdminAvatar {
          background:rgba(212,175,55,.09) !important;
          color:var(--ncs-admin-gold-soft) !important;
          border-color:rgba(212,175,55,.26) !important;
        }

        .ncsAdminText strong {
          color:#fff !important;
        }

        .ncsAdminText span {
          color:rgba(255,255,255,.44) !important;
        }

        .ncsViewStoreButton,
        .ncsLogoutButton {
          border-radius:10px !important;
          box-shadow:none !important;
        }

        .ncsViewStoreButton {
          border-color:rgba(212,175,55,.22) !important;
          background:rgba(212,175,55,.055) !important;
          color:#fff !important;
        }

        .ncsLogoutButton {
          border-color:rgba(255,255,255,.075) !important;
          background:rgba(255,255,255,.025) !important;
          color:rgba(255,255,255,.72) !important;
        }

        /* ---------- LIVE BUSINESS ALERT ---------- */
        .ncsBusinessTicker {
          min-height:52px !important;
          grid-template-columns:auto minmax(0,1fr);
          border-top:0 !important;
          border-bottom:1px solid #e8ebf0 !important;
          background:rgba(255,255,255,.92) !important;
          box-shadow:0 7px 22px rgba(16,24,40,.06) !important;
          backdrop-filter:blur(14px);
        }

        .ncsTickerLiveBadge {
          min-width:172px !important;
          padding:0 16px !important;
          border-right:1px solid rgba(212,175,55,.22) !important;
          background:
            linear-gradient(135deg,#06152f,#08265f) !important;
          box-shadow:none !important;
          color:var(--ncs-admin-gold-soft) !important;
          font-size:8px !important;
          letter-spacing:.8px !important;
        }

        .ncsTickerLiveDot {
          width:7px !important;
          height:7px !important;
          background:#4ade80 !important;
          box-shadow:0 0 0 4px rgba(74,222,128,.1) !important;
          animation:none !important;
        }

        .ncsTickerViewport {
          min-height:52px !important;
          padding:6px 14px !important;
        }

        .ncsChequeTickerCard {
          min-height:35px !important;
          padding:6px 12px !important;
          border:1px solid #e3e8ef !important;
          background:#fff !important;
          color:var(--ncs-admin-navy-800) !important;
          box-shadow:0 4px 14px rgba(16,24,40,.055) !important;
          gap:8px !important;
        }

        .ncsChequeTickerStatus {
          font-size:7px !important;
          letter-spacing:.7px !important;
        }

        .ncsChequeTickerSupplier {
          color:#475467 !important;
          font-size:8px !important;
          font-weight:650 !important;
        }

        .ncsChequeTickerCard-bank-blink {
          animation:none !important;
        }

        /* ---------- EXPANDED / COLLAPSED WINDOWS ---------- */
        .ncsExpandedFlyout,
        .ncsCollapsedFlyout {
          border:1px solid rgba(10,46,115,.1) !important;
          border-radius:16px !important;
          background:#fff !important;
          color:var(--ncs-admin-ink) !important;
          box-shadow:0 24px 60px rgba(16,24,40,.16) !important;
        }

        .ncsExpandedFlyoutHeader,
        .ncsCollapsedFlyoutHeader {
          border-bottom:1px solid #edf0f4 !important;
          background:
            linear-gradient(180deg,#fff,#fafbfd) !important;
        }

        .ncsExpandedFlyoutHeaderIcon,
        .ncsCollapsedFlyoutHeaderIcon {
          border-color:rgba(212,175,55,.25) !important;
          background:#fffaf0 !important;
          color:var(--ncs-admin-navy-800) !important;
        }

        .ncsExpandedFlyoutHeader strong,
        .ncsCollapsedFlyoutHeader strong {
          color:var(--ncs-admin-navy-800) !important;
        }

        .ncsExpandedFlyoutHeader span,
        .ncsCollapsedFlyoutHeader span {
          color:var(--ncs-admin-muted) !important;
        }

        .ncsExpandedFlyoutItem,
        .ncsCollapsedFlyoutItem {
          border-color:#edf0f4 !important;
          background:#fff !important;
          color:var(--ncs-admin-ink) !important;
          box-shadow:none !important;
        }

        .ncsExpandedFlyoutItem:hover,
        .ncsCollapsedFlyoutItem:hover,
        .ncsExpandedFlyoutItemActive,
        .ncsCollapsedFlyoutItemActive {
          border-color:rgba(212,175,55,.26) !important;
          background:#fffaf2 !important;
        }

        .ncsExpandedFlyoutItem strong,
        .ncsCollapsedFlyoutItem strong {
          color:var(--ncs-admin-navy-800) !important;
        }

        .ncsExpandedFlyoutItem small,
        .ncsCollapsedFlyoutItem small {
          color:#7b8494 !important;
        }

        /* ---------- COMMAND PALETTE ---------- */
        .ncsCommandOverlay {
          background:rgba(4,15,35,.48) !important;
          backdrop-filter:blur(8px);
        }

        .ncsCommandPalette {
          border:1px solid rgba(10,46,115,.1) !important;
          border-radius:18px !important;
          background:#fff !important;
          color:var(--ncs-admin-ink) !important;
          box-shadow:0 28px 80px rgba(16,24,40,.24) !important;
        }

        .ncsCommandHeader {
          border-bottom:1px solid #edf0f4 !important;
        }

        .ncsCommandHeader span {
          color:#b18b15 !important;
        }

        .ncsCommandHeader strong {
          color:var(--ncs-admin-navy-800) !important;
        }

        .ncsCommandHeader button {
          border-color:#e3e8ef !important;
          background:#f8fafc !important;
          color:var(--ncs-admin-navy-800) !important;
        }

        .ncsCommandSearchWrap {
          border-color:#dbe2ea !important;
          background:#f8fafc !important;
        }

        .ncsCommandSearchWrap > span {
          color:#b18b15 !important;
        }

        .ncsCommandSearchWrap input {
          color:var(--ncs-admin-ink) !important;
          font-size:11px !important;
        }

        .ncsCommandSearchWrap input::placeholder {
          color:#98a2b3 !important;
        }

        .ncsCommandSearchWrap kbd {
          border-color:#dbe2ea !important;
          background:#fff !important;
          color:#667085 !important;
        }

        .ncsCommandResult {
          border-color:#edf0f4 !important;
          color:var(--ncs-admin-ink) !important;
        }

        .ncsCommandResult:hover {
          background:#f8fafc !important;
        }

        .ncsCommandResultIcon {
          border-color:rgba(212,175,55,.22) !important;
          background:#fffaf0 !important;
        }

        .ncsCommandResult strong {
          color:var(--ncs-admin-navy-800) !important;
        }

        .ncsCommandResult small {
          color:#98a2b3 !important;
        }

        /* ---------- PAGE SURFACE NORMALIZATION ---------- */
        .ncsAdminPageContent :where(
          section,
          article,
          div
        ) {
          scrollbar-color:#c9d1dc transparent;
        }

        .ncsAdminPageContent :where(button,a,input,select,textarea) {
          font-family:Inter,Poppins,Arial,sans-serif;
        }

        .ncsAdminPageContent :where(input,select,textarea) {
          outline-color:rgba(10,46,115,.12);
        }

        .ncsOfflinePosBanner {
          margin:14px 20px 0 !important;
          border:1px solid #fde68a !important;
          border-radius:12px !important;
          background:#fffbeb !important;
          color:#7c5a06 !important;
          box-shadow:none !important;
        }

        /* ---------- LOADING SCREEN ---------- */
        .ncsCheckingPage {
          background:
            radial-gradient(circle at 84% 12%,rgba(212,175,55,.12),transparent 26%),
            linear-gradient(135deg,#06152f,#08265f 60%,#0a2e73) !important;
        }

        .ncsCheckingLogo {
          width:76px !important;
          height:76px !important;
          border:1px solid rgba(212,175,55,.72) !important;
          border-radius:20px !important;
          background:rgba(212,175,55,.07) !important;
          color:var(--ncs-admin-gold-soft) !important;
        }

        .ncsCheckingPage h2 {
          font-size:20px !important;
          letter-spacing:-.2px;
        }

        .ncsCheckingPage p {
          color:rgba(255,255,255,.56) !important;
          font-size:11px !important;
        }

        /* ---------- COLLAPSED SIDEBAR ---------- */
        .ncsSidebarCollapsed {
          width:80px !important;
          padding-left:10px !important;
          padding-right:10px !important;
        }

        .ncsAdminShellCollapsed .ncsAdminContent {
          margin-left:80px !important;
        }

        .ncsSidebarCollapsed .ncsBrandLogo {
          width:46px !important;
          height:46px !important;
        }

        .ncsCollapsedGroupButton {
          border-radius:11px !important;
          background:rgba(255,255,255,.025) !important;
          border-color:rgba(255,255,255,.07) !important;
        }

        .ncsCollapsedGroupButtonActive,
        .ncsCollapsedGroupButtonFlyoutOpen {
          border-color:rgba(212,175,55,.24) !important;
          background:rgba(212,175,55,.075) !important;
        }

        .ncsSidebarCollapseButton {
          top:82px !important;
          right:-13px !important;
          width:27px !important;
          height:38px !important;
          border:1px solid rgba(212,175,55,.62) !important;
          border-radius:0 10px 10px 0 !important;
          background:#fff !important;
          color:var(--ncs-admin-navy-800) !important;
          font-size:20px !important;
          box-shadow:4px 6px 14px rgba(16,24,40,.09) !important;
        }

        /* ---------- RESPONSIVE ---------- */
        @media (max-width:1100px) {
          .ncsSidebar {
            width:min(286px,88vw) !important;
          }

          .ncsAdminContent,
          .ncsAdminShellCollapsed .ncsAdminContent {
            margin-left:0 !important;
          }

          .ncsAdminPageContent {
            padding:64px 11px 24px !important;
          }

          .ncsBusinessTicker {
            position:relative !important;
            grid-template-columns:1fr !important;
            min-height:auto !important;
          }

          .ncsTickerLiveBadge {
            min-width:0 !important;
            min-height:34px;
            border-right:0 !important;
          }

          .ncsTickerViewport {
            min-height:45px !important;
          }

          .ncsMobileMenuButton {
            border:1px solid rgba(212,175,55,.35) !important;
            background:#08265f !important;
            color:#fff !important;
            box-shadow:0 8px 22px rgba(16,24,40,.14) !important;
          }
        }

        @media (max-width:640px) {
          .ncsAdminPageContent {
            padding-left:8px !important;
            padding-right:8px !important;
          }

          .ncsTickerLiveBadge {
            font-size:7px !important;
          }

          .ncsChequeTickerSupplier {
            max-width:62vw;
            overflow:hidden;
            text-overflow:ellipsis;
          }
        }

        @media (prefers-reduced-motion:reduce) {
          .ncsAdminShell *,
          .ncsAdminShell *::before,
          .ncsAdminShell *::after {
            scroll-behavior:auto !important;
            animation-duration:.01ms !important;
            animation-iteration-count:1 !important;
            transition-duration:.01ms !important;
          }
        }


        /* NCS ADMIN • WEBSITE DESIGN LANGUAGE • 2036
           Final visual layer only. Navigation/auth/offline/POS functions remain unchanged. */

        body,
        .ncsAdminShell {
          background:
            radial-gradient(circle at 82% 0%, rgba(12, 126, 128, 0.08), transparent 28%),
            linear-gradient(180deg, #f8fbfa 0%, #f4f7f5 52%, #f8f6ef 100%) !important;
        }

        .ncsAdminPageContent {
          min-width: 0 !important;
          background: transparent !important;
        }

        .ncsSidebar {
          background:
            radial-gradient(circle at 18% 0%, rgba(227, 189, 79, 0.16), transparent 24%),
            linear-gradient(180deg, #06283f 0%, #083f50 44%, #0a6d73 100%) !important;
          border-right: 1px solid rgba(226, 190, 82, 0.24) !important;
          box-shadow: 12px 0 34px rgba(3, 40, 53, 0.18) !important;
          scrollbar-color: rgba(226, 190, 82, 0.55) transparent !important;
        }

        .ncsSidebar::-webkit-scrollbar-thumb {
          background: rgba(226, 190, 82, 0.55) !important;
        }

        .ncsBrandArea {
          border-bottom-color: rgba(255,255,255,.11) !important;
        }

        .ncsBrandLogo {
          border: 1px solid rgba(235, 201, 103, 0.86) !important;
          background: linear-gradient(145deg, #f2d36f, #dcae35) !important;
          color: #07374a !important;
          box-shadow: 0 10px 24px rgba(0,0,0,.16) !important;
        }

        .ncsBrandText strong {
          color: #f1c957 !important;
        }

        .ncsBrandText span {
          color: rgba(255,255,255,.66) !important;
        }

        .ncsSidebarIntelligence {
          background:
            linear-gradient(145deg, rgba(255,255,255,.055), rgba(13,126,128,.08)) !important;
          border-color: rgba(230,195,87,.20) !important;
          box-shadow: inset 0 1px 0 rgba(255,255,255,.035) !important;
        }

        .ncsSidebarIntelTop span,
        .ncsSidebarIntelCopy small {
          color: rgba(255,255,255,.58) !important;
        }

        .ncsSidebarIntelTop b {
          color: #f1ca5c !important;
          border-color: rgba(240,201,84,.28) !important;
          background: rgba(239,198,76,.08) !important;
        }

        .ncsSidebarIntelGlyph {
          border-color: rgba(239,199,80,.34) !important;
          background: radial-gradient(circle, rgba(18,145,145,.28), rgba(6,52,68,.22)) !important;
        }

        .ncsMenuSearchWrap,
        .ncsCommandTrigger,
        .ncsSmartBlock,
        .ncsMenuGroup,
        .ncsAdminIdentity,
        .ncsViewStoreButton,
        .ncsLogoutButton {
          border-color: rgba(255,255,255,.11) !important;
        }

        .ncsMenuSearchWrap {
          background: rgba(255,255,255,.055) !important;
        }

        .ncsMenuSearch {
          color: #fff !important;
        }

        .ncsMenuSearch::placeholder {
          color: rgba(255,255,255,.48) !important;
        }

        .ncsCommandTrigger {
          background:
            linear-gradient(135deg, rgba(226,188,78,.12), rgba(13,119,122,.16)) !important;
          color: #fff !important;
        }

        .ncsCommandTrigger > span {
          color: #f2cb5e !important;
        }

        .ncsCommandTrigger kbd {
          background: rgba(255,255,255,.08) !important;
          border-color: rgba(255,255,255,.10) !important;
          color: rgba(255,255,255,.72) !important;
        }

        .ncsMenuGroup {
          background: rgba(255,255,255,.028) !important;
          border-color: rgba(255,255,255,.06) !important;
        }

        .ncsMenuGroup:hover {
          background: rgba(255,255,255,.045) !important;
        }

        .ncsMenuGroupActive {
          background:
            linear-gradient(135deg, rgba(17,132,133,.22), rgba(226,188,78,.08)) !important;
          border-color: rgba(46,177,174,.28) !important;
        }

        .ncsMenuGroupButton:hover {
          background: rgba(255,255,255,.045) !important;
        }

        .ncsMenuGroupIcon {
          border-color: rgba(229,191,75,.28) !important;
          background: rgba(229,191,75,.08) !important;
          color: #f0ca5a !important;
        }

        .ncsMenuGroupCount {
          background: rgba(255,255,255,.055) !important;
          border-color: rgba(255,255,255,.09) !important;
          color: rgba(255,255,255,.72) !important;
        }

        .ncsMenuItem {
          color: rgba(255,255,255,.78) !important;
        }

        .ncsMenuItem:hover {
          background: rgba(255,255,255,.055) !important;
          color: #fff !important;
        }

        .ncsActiveMenuItem {
          background:
            linear-gradient(90deg, rgba(18,151,149,.27), rgba(226,188,78,.10)) !important;
          color: #fff !important;
          box-shadow: inset 3px 0 0 #e2bc4e !important;
        }

        .ncsFavoriteButtonActive {
          color: #f1ca5c !important;
        }

        .ncsSidebarCollapseButton {
          border-color: #ddb342 !important;
          background: linear-gradient(180deg, #efd16c, #dcae35) !important;
          color: #073d4f !important;
          box-shadow: 5px 6px 16px rgba(3,42,55,.20) !important;
        }

        .ncsAdminIdentity {
          background: rgba(255,255,255,.045) !important;
        }

        .ncsAdminAvatar {
          background: linear-gradient(145deg, #f0ce65, #dcae35) !important;
          color: #073a4d !important;
        }

        .ncsViewStoreButton {
          background: rgba(18,138,140,.13) !important;
          color: #dff8f5 !important;
        }

        .ncsViewStoreButton:hover {
          background: rgba(20,153,153,.20) !important;
        }

        .ncsLogoutButton {
          background: rgba(255,255,255,.035) !important;
          color: rgba(255,255,255,.76) !important;
        }

        .ncsLogoutButton:hover {
          background: rgba(255,255,255,.07) !important;
          color: #fff !important;
        }

        .ncsCommandOverlay {
          background: rgba(3,31,45,.62) !important;
          backdrop-filter: blur(12px) !important;
        }

        .ncsCommandPalette {
          border-color: rgba(225,188,76,.24) !important;
          background: #fbfcfa !important;
          box-shadow: 0 28px 80px rgba(3,38,50,.28) !important;
        }

        .ncsCommandHeader {
          background: linear-gradient(110deg, #07394a, #0a6f76 62%, #10857e) !important;
        }

        .ncsCommandHeader span {
          color: #f0ca5a !important;
        }

        .ncsCommandSearchWrap {
          border-color: rgba(7,86,99,.14) !important;
          background: #fff !important;
        }

        .ncsCommandResult:hover {
          background: #f1f8f6 !important;
        }

        .ncsCommandResultIcon,
        .ncsExpandedFlyoutHeaderIcon,
        .ncsCollapsedFlyoutHeaderIcon {
          background: #eef8f5 !important;
          color: #0b7779 !important;
          border-color: rgba(13,126,128,.16) !important;
        }

        .ncsExpandedFlyout,
        .ncsCollapsedFlyout {
          border-color: rgba(226,188,78,.22) !important;
          background: #fbfcfa !important;
          box-shadow: 0 22px 55px rgba(3,43,55,.22) !important;
        }

        .ncsExpandedFlyoutHeader,
        .ncsCollapsedFlyoutHeader {
          background: linear-gradient(110deg, #07394a, #0a6e75 62%, #10857e) !important;
        }

        .ncsExpandedFlyoutItemActive,
        .ncsCollapsedFlyoutItemActive {
          background: #eef8f5 !important;
          color: #08636c !important;
        }

        .ncsOfflinePosBanner {
          background: linear-gradient(90deg, #fff7d8, #f6fbf8) !important;
          border-color: rgba(225,184,59,.34) !important;
          color: #0a5260 !important;
        }

        /* The live alert ticker is intentionally no longer rendered.
           Keep this as a safety net for any stale cached markup. */
        .ncsBusinessTicker {
          display: none !important;
        }


        /* NCS ADMIN • WEBSITE COLOR LOCK • 2036
           High-specificity override so old purple matrix rules cannot win. */

        .ncsAdminShell .ncsSidebar,
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed),
        .ncsAdminShell .ncsSidebar.ncsSidebarCollapsed {
          background:
            radial-gradient(circle at 10% 0%, rgba(227,189,79,.16), transparent 24%),
            radial-gradient(circle at 100% 24%, rgba(20,145,143,.16), transparent 30%),
            linear-gradient(180deg,#06263f 0%,#083d50 45%,#0a6770 76%,#0d7b76 100%) !important;
          border-right:1px solid rgba(226,190,82,.24) !important;
          box-shadow:14px 0 36px rgba(3,40,53,.18) !important;
        }

        .ncsAdminShell .ncsBrandArea,
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsBrandArea {
          background:
            linear-gradient(135deg,rgba(255,255,255,.055),rgba(13,125,127,.14)) !important;
          border:1px solid rgba(226,190,82,.18) !important;
          box-shadow:none !important;
        }

        .ncsAdminShell .ncsBrandLogo,
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsBrandLogo {
          background:linear-gradient(145deg,#f2d36f,#dcae35) !important;
          border-color:rgba(244,215,126,.92) !important;
          color:#07384a !important;
          box-shadow:0 8px 18px rgba(0,0,0,.16) !important;
        }

        .ncsAdminShell .ncsBrandText strong,
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsBrandText strong {
          color:#ffffff !important;
        }

        .ncsAdminShell .ncsBrandText span,
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsBrandText span {
          color:#e9c85e !important;
        }

        .ncsAdminShell .ncsSidebarIntelligence,
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsSidebarIntelligence {
          background:
            linear-gradient(145deg,rgba(255,255,255,.045),rgba(15,133,132,.10)) !important;
          border-color:rgba(226,190,82,.16) !important;
          box-shadow:inset 0 1px 0 rgba(255,255,255,.03) !important;
        }

        .ncsAdminShell .ncsMenuSearchWrap,
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuSearchWrap {
          background:rgba(255,255,255,.055) !important;
          border-color:rgba(255,255,255,.10) !important;
        }

        .ncsAdminShell .ncsCommandTrigger,
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsCommandTrigger {
          background:
            linear-gradient(135deg,rgba(225,187,74,.12),rgba(17,136,134,.16)) !important;
          border-color:rgba(226,190,82,.18) !important;
          color:#fff !important;
        }

        .ncsAdminShell .ncsMenuGroup,
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroup {
          background:rgba(255,255,255,.028) !important;
          border-color:rgba(255,255,255,.07) !important;
          box-shadow:none !important;
        }

        .ncsAdminShell .ncsMenuGroupActive,
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroupActive {
          background:
            linear-gradient(135deg,rgba(18,147,145,.22),rgba(225,187,74,.08)) !important;
          border-color:rgba(52,174,170,.30) !important;
          box-shadow:none !important;
        }

        .ncsAdminShell .ncsMenuGroupIcon,
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroupIcon {
          background:rgba(225,187,74,.075) !important;
          border-color:rgba(225,187,74,.20) !important;
          color:#f1cb5c !important;
        }

        .ncsAdminShell .ncsMenuGroupCount,
        .ncsAdminShell .ncsSidebar:not(.ncsSidebarCollapsed) .ncsMenuGroupCount {
          background:rgba(255,255,255,.055) !important;
          border-color:rgba(255,255,255,.09) !important;
          color:rgba(255,255,255,.70) !important;
        }

        .ncsAdminShell .ncsMenuItem {
          color:rgba(255,255,255,.78) !important;
        }

        .ncsAdminShell .ncsMenuItem:hover {
          background:rgba(255,255,255,.055) !important;
          color:#fff !important;
        }

        .ncsAdminShell .ncsActiveMenuItem {
          background:
            linear-gradient(90deg,rgba(17,146,145,.27),rgba(225,187,74,.09)) !important;
          border-color:rgba(225,187,74,.18) !important;
          box-shadow:inset 3px 0 0 #e1bb4a !important;
          color:#fff !important;
        }

        .ncsAdminShell .ncsSidebarCollapseButton {
          background:linear-gradient(180deg,#efd16b,#dcae35) !important;
          border-color:#dbb13b !important;
          color:#073b4d !important;
          box-shadow:4px 5px 14px rgba(2,38,49,.18) !important;
        }

        .ncsAdminShell .ncsAdminIdentity {
          background:rgba(255,255,255,.045) !important;
          border-color:rgba(255,255,255,.10) !important;
        }

        .ncsAdminShell .ncsAdminAvatar {
          background:linear-gradient(145deg,#f0ce65,#dcae35) !important;
          color:#073a4c !important;
          border-color:rgba(241,210,105,.72) !important;
        }

        .ncsAdminShell .ncsViewStoreButton {
          background:rgba(15,133,132,.14) !important;
          border-color:rgba(61,176,171,.20) !important;
          color:#ddf7f4 !important;
        }

        .ncsAdminShell .ncsLogoutButton {
          background:rgba(255,255,255,.035) !important;
          border-color:rgba(255,255,255,.09) !important;
          color:rgba(255,255,255,.76) !important;
        }

        .ncsAdminShell .ncsCollapsedGroupButtonActive,
        .ncsAdminShell .ncsCollapsedGroupButtonFlyoutOpen {
          background:
            radial-gradient(circle,rgba(18,146,145,.30),rgba(255,255,255,.05)) !important;
          border-color:rgba(225,187,74,.36) !important;
          color:#fff !important;
          box-shadow:0 0 0 4px rgba(225,187,74,.055),0 10px 24px rgba(2,56,66,.18) !important;
        }

        @media(max-width:900px){
          .ncsAdminShell .ncsSidebar {
            background:linear-gradient(180deg,#06263f,#083d50 45%,#0a6770 78%,#0d7b76) !important;
          }
        }


        /* NCS OWNER SIDEBAR — clean premium navigation */
        .ncsAdminShell .ncsSidebar {
          background:linear-gradient(180deg,#071a3d 0%,#0a2e63 52%,#0b416b 100%) !important;
          border-right:1px solid rgba(212,175,55,.28) !important;
          box-shadow:12px 0 34px rgba(5,24,58,.16) !important;
          padding:16px 12px 14px !important;
          gap:12px !important;
        }
        .ncsAdminShell .ncsBrandArea {
          min-height:76px !important;
          padding:12px !important;
          border:1px solid rgba(212,175,55,.28) !important;
          border-radius:18px !important;
          background:linear-gradient(135deg,rgba(255,255,255,.10),rgba(255,255,255,.025)) !important;
          box-shadow:0 8px 22px rgba(0,0,0,.12) !important;
        }
        .ncsAdminShell .ncsBrandLogo {
          width:48px !important;height:48px !important;border-radius:15px !important;
          background:linear-gradient(145deg,#f7df8b,#d4af37) !important;
          color:#082b5d !important;border:1px solid rgba(255,255,255,.55) !important;
        }
        .ncsAdminShell .ncsBrandText strong {font-size:12px !important;letter-spacing:.35px !important}
        .ncsAdminShell .ncsBrandText span {font-size:8px !important;letter-spacing:1px !important;color:#f0d477 !important}
        .ncsAdminShell .ncsSidebarIntelligence {
          border:1px solid rgba(255,255,255,.10) !important;
          border-radius:16px !important;
          background:rgba(255,255,255,.045) !important;
          padding:11px !important;
        }
        .ncsAdminShell .ncsSidebarIntelMetrics {gap:6px !important}
        .ncsAdminShell .ncsSidebarIntelMetrics > span {
          border:1px solid rgba(255,255,255,.09) !important;
          border-radius:10px !important;background:rgba(255,255,255,.045) !important;
          padding:7px 3px !important;
        }
        .ncsAdminShell .ncsMenu {
          gap:7px !important;padding:2px 1px 12px !important;
          scrollbar-width:thin;scrollbar-color:rgba(212,175,55,.35) transparent;
        }
        .ncsAdminShell .ncsMenuGroup {
          border:1px solid rgba(255,255,255,.09) !important;
          border-radius:14px !important;
          background:rgba(255,255,255,.035) !important;
          margin:0 0 6px !important;
          overflow:hidden !important;
          transition:background .18s ease,border-color .18s ease,transform .18s ease !important;
        }
        .ncsAdminShell .ncsMenuGroup:hover {
          background:rgba(255,255,255,.065) !important;
          border-color:rgba(212,175,55,.26) !important;
          transform:translateY(-1px);
        }
        .ncsAdminShell .ncsMenuGroupActive {
          background:linear-gradient(135deg,rgba(212,175,55,.12),rgba(255,255,255,.045)) !important;
          border-color:rgba(212,175,55,.38) !important;
          box-shadow:inset 3px 0 #d4af37 !important;
        }
        .ncsAdminShell .ncsMenuGroupIcon {
          width:34px !important;height:34px !important;border-radius:11px !important;
          background:rgba(212,175,55,.10) !important;border:1px solid rgba(212,175,55,.24) !important;
          color:#f3d477 !important;
        }
        .ncsAdminShell .ncsMenuGroupLabel {font-size:10px !important;font-weight:850 !important;letter-spacing:.15px !important}
        .ncsAdminShell .ncsMenuGroupCount {
          min-width:22px !important;height:22px !important;border-radius:8px !important;
          background:rgba(255,255,255,.075) !important;border:1px solid rgba(255,255,255,.10) !important;
        }
        .ncsAdminShell .ncsMenuItem {
          min-height:35px !important;border-radius:9px !important;
          margin:2px 5px !important;padding:7px 9px !important;
          font-size:9px !important;letter-spacing:.1px !important;
          border:1px solid transparent !important;
        }
        .ncsAdminShell .ncsMenuItem:hover {
          background:rgba(255,255,255,.09) !important;border-color:rgba(255,255,255,.08) !important;
        }
        .ncsAdminShell .ncsActiveMenuItem {
          background:linear-gradient(90deg,rgba(212,175,55,.20),rgba(212,175,55,.06)) !important;
          border-color:rgba(212,175,55,.34) !important;
          box-shadow:inset 3px 0 #e5c45d !important;color:#fff !important;
        }
        .ncsAdminShell .ncsSidebarCollapseButton {
          width:38px !important;height:38px !important;border-radius:13px !important;
          background:linear-gradient(145deg,#f7df8b,#d4af37) !important;
          box-shadow:0 8px 18px rgba(0,0,0,.2) !important;
        }
        .ncsAdminShell .ncsAdminIdentity {
          border-radius:15px !important;border:1px solid rgba(255,255,255,.12) !important;
          background:rgba(255,255,255,.055) !important;padding:10px !important;
        }
        .ncsAdminShell .ncsViewStoreButton,.ncsAdminShell .ncsLogoutButton {
          border-radius:12px !important;min-height:37px !important;
        }


        /* Definitive sidebar cleanup — remove old neon rails and grid overlay */
        .ncsAdminShell .ncsSidebar::before,
        .ncsAdminShell .ncsSidebar::after,
        .ncsAdminShell .ncsBrandArea::before,
        .ncsAdminShell .ncsBrandArea::after,
        .ncsAdminShell .ncsMenuGroup::before,
        .ncsAdminShell .ncsMenuGroup::after,
        .ncsAdminShell .ncsMenuGroupIcon::before,
        .ncsAdminShell .ncsMenuGroupIcon::after,
        .ncsAdminShell .ncsMenuItem::before,
        .ncsAdminShell .ncsMenuItem::after {
          content:none !important;display:none !important;
          background-image:none !important;box-shadow:none !important;
          animation:none !important;
        }
        .ncsAdminShell .ncsSidebar {
          background:#092b59 !important;
          background-image:linear-gradient(180deg,#071d40 0%,#0a2e63 58%,#0c4169 100%) !important;
        }
        .ncsAdminShell .ncsBrandArea {
          background:linear-gradient(135deg,#123e76,#0b315e) !important;
          background-image:none !important;
        }
        .ncsAdminShell .ncsMenuGroup:nth-child(n) { --matrix-cell:#d4af37 !important;--matrix-glow:transparent !important; }
        .ncsAdminShell .ncsMenuGroup {
          position:relative !important;
          border:1px solid rgba(212,175,55,.20) !important;
          border-radius:13px !important;
          background:rgba(255,255,255,.045) !important;
          box-shadow:none !important;
          transform:none !important;
        }
        .ncsAdminShell .ncsMenuGroup:hover {
          background:rgba(212,175,55,.09) !important;
          border-color:rgba(212,175,55,.45) !important;
          transform:translateY(-1px) !important;
        }
        .ncsAdminShell .ncsMenuGroupActive {
          background:rgba(212,175,55,.13) !important;
          border-color:rgba(212,175,55,.55) !important;
          box-shadow:inset 3px 0 #d4af37 !important;
        }
        .ncsAdminShell .ncsMenuItem {
          color:#f4f7ff !important;
          background:transparent !important;
          box-shadow:none !important;
        }
        .ncsAdminShell .ncsActiveMenuItem {
          color:#fff !important;
          background:rgba(212,175,55,.16) !important;
          border-color:rgba(212,175,55,.34) !important;
          box-shadow:inset 3px 0 #d4af37 !important;
        }


        .ncsAdminShell .ncsMenuGroupButton::before,
        .ncsAdminShell .ncsMenuGroupButton::after,
        .ncsAdminShell .ncsMenuGroupIcon::before,
        .ncsAdminShell .ncsMenuGroupIcon::after,
        .ncsAdminShell .ncsCollapsedGroupButton::before,
        .ncsAdminShell .ncsCollapsedGroupButton::after,
        .ncsAdminShell .ncsMenuGroupButton span::before,
        .ncsAdminShell .ncsMenuGroupButton span::after {
          content:none !important;display:none !important;background:none !important;box-shadow:none !important;animation:none !important;
        }
        .ncsAdminShell .ncsMenuGroupButton {background:transparent !important;border:0 !important;box-shadow:none !important}
        .ncsAdminShell .ncsMenuGroupButton:hover {background:rgba(212,175,55,.09) !important;border-radius:11px !important}
        .ncsAdminShell .ncsMenuGroupIcon {background:rgba(212,175,55,.10) !important;border:1px solid rgba(212,175,55,.25) !important;color:#f5d778 !important}

      `}</style>
    </div>
  );
}
