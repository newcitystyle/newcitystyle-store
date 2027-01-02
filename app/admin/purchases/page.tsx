"use client";

/*
 * NEW CITY STYLE • SMART SAME-INVOICE PURCHASE CONTINUATION
 * Preserves the existing purchase/offline/barcode/product flow.
 * Same selected supplier + same supplier invoice automatically continues
 * the existing bill, with an explicit Keep Separate override.
 */

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { supabase } from "@/lib/supabase";
import {
  cachePurchaseProducts,
  cachePurchaseSuppliers,
  countPendingOfflinePurchases,
  createOfflinePurchaseClientTransactionId,
  createOfflinePurchaseNumber,
  getCachedPurchaseProducts,
  getCachedPurchaseSuppliers,
  isPurchaseBrowserOnline,
  saveOfflinePurchase,
} from "@/lib/ncs-purchase-offline";
import {
  installOfflinePurchaseAutoSync,
  syncPendingOfflinePurchases,
} from "@/lib/ncs-purchase-offline-sync";

type TaxType = "intra_state" | "inter_state" | "non_gst";
type PaymentMethod =
  | "cash"
  | "upi"
  | "card"
  | "bank_transfer"
  | "other";

type SupplierRow = {
  id: number;
  supplier_name: string;
  phone?: string | null;
  gst_number?: string | null;
  state?: string | null;
  state_code?: string | null;
  place_of_supply?: string | null;
  current_balance?: number | string | null;
  is_active?: boolean | null;
};

type ProductRow = {
  id: number;
  name?: string | null;
  category?: string | null;
  subcategory?: string | null;
  brand?: string | null;
  price?: number | string | null;
  mrp?: number | string | null;
  stock?: number | string | null;
  sku?: string | null;
  barcode?: string | null;
  image?: string | null;
  image_url?: string | null;
  tax_percent?: number | string | null;
  cess_percent?: number | string | null;
  sell_online?: boolean | null;
  online_stock_limit?: number | string | null;
  is_active?: boolean | null;
  status?: string | null;
  design_code?: string | null;
};

type VariantRow = {
  id: number;
  product_id: number;
  size?: string | null;
  color?: string | null;
  sku?: string | null;
  barcode?: string | null;
  purchase_price?: number | string | null;
  selling_price?: number | string | null;
  mrp?: number | string | null;
  stock?: number | string | null;
  tax_percent?: number | string | null;
  cess_percent?: number | string | null;
  sell_online?: boolean | null;
  online_stock_limit?: number | string | null;
  is_active?: boolean | null;
};

type ProductOption = {
  key: string;
  productId: number;
  variantId: number | null;
  name: string;
  category: string;
  subcategory: string;
  brand: string;
  size: string;
  color: string;
  sku: string;
  barcode: string;
  stock: number;
  purchasePrice: number;
  onlineSellingPrice: number;
  mrp: number;
  taxPercent: number;
  cessPercent: number;
  sellOnline: boolean;
  onlineQuantity: number;
  imageUrl: string;
  designCode: string;
};

type BarcodeMode = "bulk" | "variant" | "individual";

type PurchaseItem = {
  rowId: string;
  productId: number | null;
  variantId: number | null;
  productName: string;
  category: string;
  subcategory: string;
  brand: string;
  size: string;
  color: string;
  sku: string;
  barcode: string;
  barcodeMode: BarcodeMode;
  quantity: number;
  purchasePrice: number;
  purchaseDiscount: number;
  mrp: number;
  taxPercent: number;
  cessPercent: number;
  sellOnline: boolean;
  onlineQuantity: number;
  onlineSellingPrice: number;
  currentStock: number;
  designCode: string;
};

type PaymentRow = {
  id: string;
  method: PaymentMethod;
  amount: number;
  reference: string;
};

type ExistingInvoiceMatch = {
  id: string;
  purchase_number?: string | null;
  supplier_id?: number | null;
  supplier_name?: string | null;
  supplier_invoice_number?: string | null;
  total_amount?: number | string | null;
  paid_amount?: number | string | null;
  due_amount?: number | string | null;
  payment_status?: string | null;
  tax_type?: string | null;
  created_at?: string | null;
};

type PurchaseResult = {
  success?: boolean;
  purchase_id?: string;
  purchase_number?: string;
  supplier_id?: number;
  previous_supplier_balance?: number;
  current_purchase_due?: number;
  closing_supplier_balance?: number;
  taxable_amount?: number;
  cgst_amount?: number;
  sgst_amount?: number;
  igst_amount?: number;
  cess_amount?: number;
  tax_amount?: number;
  total_amount?: number;
  paid_amount?: number;
  due_amount?: number;
  payment_status?: string;
  message?: string;
};

const ROYAL_BLUE = "#0A2E73";
const DEEP_BLUE = "#03153F";
const GOLD = "#D4AF37";
const IVORY = "#F8F4EC";
const CHARCOAL = "#2C2C2C";

function toNumber(
  value: number | string | null | undefined,
  fallback = 0,
) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function normalizeText(value: string | null | undefined) {
  return value?.trim().toLowerCase() || "";
}

function sameText(
  first: string | null | undefined,
  second: string | null | undefined,
) {
  return normalizeText(first) === normalizeText(second);
}

function sameIdentityValue(
  left: string | null | undefined,
  right: string | null | undefined,
) {
  return normalizeText(left) === normalizeText(right);
}

function findMatchingProductOption(
  item: PurchaseItem,
  productOptions: ProductOption[],
) {
  /*
   * Stock identity is strict:
   * BRAND + PRODUCT NAME + SIZE + COLOUR.
   *
   * Barcode/SKU is checked only inside the same brand and
   * product identity. This prevents POOMEX stock from being
   * added to DIXCY merely because an old barcode or selected
   * product ID remained in the row.
   */
  const sameBrandProduct = productOptions.filter(
    (product) =>
      sameIdentityValue(product.name, item.productName) &&
      sameIdentityValue(product.brand, item.brand) &&
      (
        !item.designCode.trim() ||
        sameIdentityValue(product.designCode, item.designCode)
      ),
  );

  if (sameBrandProduct.length === 0) {
    return null;
  }

  const barcode = normalizeText(item.barcode);
  const sku = normalizeText(item.sku);

  if (barcode || sku) {
    const codeMatch = sameBrandProduct.find((product) => {
      return (
        (barcode &&
          normalizeText(product.barcode) === barcode) ||
        (sku && normalizeText(product.sku) === sku)
      );
    });

    if (codeMatch) {
      return codeMatch;
    }
  }

  const exactVariant = sameBrandProduct.find(
    (product) =>
      sameIdentityValue(product.size, item.size) &&
      sameIdentityValue(product.color, item.color),
  );

  if (exactVariant) {
    return exactVariant;
  }

  const sameParent =
    sameBrandProduct.find(
      (product) =>
        product.productId === item.productId,
    ) || sameBrandProduct[0];

  return {
    ...sameParent,
    variantId: null,
    barcode: "",
    sku: "",
    stock: 0,
  };
}

function newId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 9)}`;
}

function createAutoDesignCode() {
  const now = new Date();
  const datePart = [
    String(now.getFullYear()).slice(-2),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");

  const timePart = [
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
    String(now.getSeconds()).padStart(2, "0"),
  ].join("");

  const randomPart = Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase();

  return `NCS-D${datePart}${timePart}-${randomPart}`;
}

function createBlankItem(): PurchaseItem {
  return {
    rowId: newId("item"),
    productId: null,
    variantId: null,
    productName: "",
    category: "",
    subcategory: "",
    brand: "NEW CITY STYLE",
    size: "",
    color: "",
    sku: "",
    barcode: "",
    barcodeMode: "variant",
    quantity: 1,
    purchasePrice: 0,
    purchaseDiscount: 0,
    mrp: 0,
    taxPercent: 0,
    cessPercent: 0,
    sellOnline: false,
    onlineQuantity: 0,
    onlineSellingPrice: 0,
    currentStock: 0,
    designCode: createAutoDesignCode(),
  };
}

function createIndividualBarcode(
  rowId: string,
  index: number,
) {
  const now = new Date();
  const datePart = [
    String(now.getFullYear()).slice(-2),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");

  const timePart = [
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
    String(now.getSeconds()).padStart(2, "0"),
  ].join("");

  const rowPart = rowId
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(-4)
    .toUpperCase();

  return `NCSI${datePart}${timePart}${rowPart}${String(
    index + 1,
  ).padStart(3, "0")}`;
}

function createBlankPayment(): PaymentRow {
  return {
    id: newId("payment"),
    method: "cash",
    amount: 0,
    reference: "",
  };
}

export default function PurchasesPage() {
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isOnline, setIsOnline] = useState(true);
  const [pendingOfflinePurchases, setPendingOfflinePurchases] =
    useState(0);
  const [syncingOfflinePurchases, setSyncingOfflinePurchases] =
    useState(false);

  const [supplierSearch, setSupplierSearch] = useState("");
  const [showSupplierResults, setShowSupplierResults] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(
    null,
  );
  const [supplierName, setSupplierName] = useState("");
  const [supplierPhone, setSupplierPhone] = useState("");
  const [supplierGstin, setSupplierGstin] = useState("");
  const [supplierState, setSupplierState] = useState("Andhra Pradesh");
  const [supplierStateCode, setSupplierStateCode] = useState("37");
  const [placeOfSupply, setPlaceOfSupply] = useState("Andhra Pradesh");
  const [previousSupplierBalance, setPreviousSupplierBalance] = useState(0);

  const [supplierInvoiceNumber, setSupplierInvoiceNumber] = useState("");
  const [existingInvoiceMatch, setExistingInvoiceMatch] =
    useState<ExistingInvoiceMatch | null>(null);
  const [checkingExistingInvoice, setCheckingExistingInvoice] =
    useState(false);
  const [forceNewPurchase, setForceNewPurchase] = useState(false);
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [dueDate, setDueDate] = useState("");
  const [taxType, setTaxType] = useState<TaxType>("intra_state");

  const [items, setItems] = useState<PurchaseItem[]>([createBlankItem()]);
  const [productSearch, setProductSearch] = useState("");
  const [showProductResults, setShowProductResults] = useState(false);
  const [activeProductRowId, setActiveProductRowId] =
    useState<string | null>(null);

  const [discountAmount, setDiscountAmount] = useState(0);
  const [transportCharge, setTransportCharge] = useState(0);
  const [otherCharge, setOtherCharge] = useState(0);
  const [payments, setPayments] = useState<PaymentRow[]>([
    createBlankPayment(),
  ]);
  const [notes, setNotes] = useState("");

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState<
    "success" | "error" | "info"
  >("info");
  const [successPurchase, setSuccessPurchase] =
    useState<PurchaseResult | null>(null);
  const intelligencePrefillAppliedRef = useRef(false);
  const [intelligencePrefill, setIntelligencePrefill] =
    useState<ProductOption | null>(null);
  const [intelligenceSuggestedQuantity, setIntelligenceSuggestedQuantity] =
    useState(0);

  const showNotice = useCallback(
    (
      message: string,
      type: "success" | "error" | "info" = "info",
    ) => {
      setNotice(message);
      setNoticeType(type);
      window.setTimeout(() => setNotice(""), 4000);
    },
    [],
  );

  const refreshPendingOfflineCount = useCallback(async () => {
    try {
      const count = await countPendingOfflinePurchases();
      setPendingOfflinePurchases(count);
    } catch (error) {
      console.info(
        "Offline purchase count is temporarily unavailable:",
        error,
      );
    }
  }, []);

  const loadCachedPurchaseData = useCallback(async () => {
    const [cachedSuppliers, cachedProducts] = await Promise.all([
      getCachedPurchaseSuppliers(),
      getCachedPurchaseProducts(),
    ]);

    setSuppliers(
      cachedSuppliers.map((supplier) => ({
        id: supplier.id,
        supplier_name: supplier.supplierName,
        phone: supplier.phone || null,
        gst_number: supplier.gstNumber || null,
        state: supplier.state || null,
        state_code: supplier.stateCode || null,
        place_of_supply: supplier.placeOfSupply || null,
        current_balance: supplier.currentBalance,
        is_active: supplier.isActive,
      })),
    );

    setProducts(
      cachedProducts.map((product) => ({
        key: product.key,
        productId: product.productId,
        variantId: product.variantId,
        name: product.name,
        category: product.category,
        subcategory: product.subcategory,
        brand: product.brand,
        size: product.size,
        color: product.color,
        sku: product.sku,
        barcode: product.barcode,
        stock: product.stock,
        purchasePrice: product.purchasePrice,
        onlineSellingPrice: product.onlineSellingPrice,
        mrp: product.mrp,
        taxPercent: product.taxPercent,
        cessPercent: product.cessPercent,
        sellOnline: product.sellOnline,
        onlineQuantity: product.onlineQuantity,
        imageUrl: product.imageUrl,
        designCode: product.designCode,
      })),
    );

    return {
      suppliersCount: cachedSuppliers.length,
      productsCount: cachedProducts.length,
    };
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    if (!isPurchaseBrowserOnline()) {
      try {
        const cached = await loadCachedPurchaseData();

        if (
          cached.suppliersCount === 0 &&
          cached.productsCount === 0
        ) {
          setLoadError(
            "Offline cache is empty. Open Purchase Stock once while internet is available.",
          );
        }
      } catch (error) {
        setLoadError(
          error instanceof Error
            ? error.message
            : "Unable to load cached purchase data.",
        );
      } finally {
        setLoading(false);
      }

      return;
    }

    try {
      const [supplierResponse, productResponse, variantResponse] =
        await Promise.all([
          supabase
            .from("suppliers")
            .select(
              "id,supplier_name,phone,gst_number,state,state_code,place_of_supply,current_balance,is_active",
            )
            .eq("is_active", true)
            .order("supplier_name", { ascending: true }),
          supabase
            .from("products")
            .select(
              [
                "id",
                "name",
                "category",
                "subcategory",
                "brand",
                "price",
                "mrp",
                "stock",
                "sku",
                "barcode",
                "image",
                "image_url",
                "tax_percent",
                "cess_percent",
                "sell_online",
                "online_stock_limit",
                "is_active",
                "status",
                "design_code",
              ].join(","),
            )
            .order("created_at", { ascending: false }),
          (async () => {
            const allVariants: VariantRow[] = [];

            for (let offset = 0; ; offset += 1000) {
              const { data, error } = await supabase
                .from("product_variants")
                .select(
                  [
                    "id",
                    "product_id",
                    "size",
                    "color",
                    "sku",
                    "barcode",
                    "purchase_price",
                    "selling_price",
                    "mrp",
                    "stock",
                    "tax_percent",
                    "cess_percent",
                    "sell_online",
                    "online_stock_limit",
                    "is_active",
                  ].join(","),
                )
                .eq("is_active", true)
                .order("id", { ascending: true })
                .range(offset, offset + 999);

              if (error) throw error;

              const batch = (data || []) as unknown as VariantRow[];
              allVariants.push(...batch);

              if (batch.length < 1000) break;
            }

            return { data: allVariants, error: null };
          })(),
        ]);

      if (supplierResponse.error) throw supplierResponse.error;
      if (productResponse.error) throw productResponse.error;
      if (variantResponse.error) throw variantResponse.error;

      const safeSuppliers = (supplierResponse.data || []) as SupplierRow[];
      const safeProducts = (productResponse.data || []) as unknown as ProductRow[];
      const safeVariants = (variantResponse.data || []) as unknown as VariantRow[];

      setSuppliers(safeSuppliers);

      await cachePurchaseSuppliers(
        safeSuppliers.map((supplier) => ({
          id: Number(supplier.id),
          supplierName: supplier.supplier_name?.trim() || "Supplier",
          phone: supplier.phone?.trim() || "",
          gstNumber: supplier.gst_number?.trim() || "",
          state: supplier.state?.trim() || "",
          stateCode: supplier.state_code?.trim() || "",
          placeOfSupply:
            supplier.place_of_supply?.trim() || "",
          currentBalance: Math.max(
            0,
            toNumber(supplier.current_balance),
          ),
          isActive: supplier.is_active !== false,
        })),
      );

      const variantsByProduct = new Map<number, VariantRow[]>();

      safeVariants.forEach((variant) => {
        const list = variantsByProduct.get(variant.product_id) || [];
        list.push(variant);
        variantsByProduct.set(variant.product_id, list);
      });

      const mapped: ProductOption[] = [];

      safeProducts.forEach((product) => {
        if (
          product.is_active === false ||
          normalizeText(product.status) === "inactive"
        ) {
          return;
        }

        const productId = Number(product.id);
        const variants = variantsByProduct.get(productId) || [];
        const imageUrl =
          product.image_url?.trim() || product.image?.trim() || "";

        if (variants.length > 0) {
          variants.forEach((variant) => {
            mapped.push({
              key: `variant-${variant.id}`,
              productId,
              variantId: Number(variant.id),
              name: product.name?.trim() || "NEW CITY STYLE Product",
              category: product.category?.trim() || "Others",
              subcategory: product.subcategory?.trim() || "",
              brand: product.brand?.trim() || "NEW CITY STYLE",
              size: variant.size?.trim() || "",
              color: variant.color?.trim() || "",
              sku: variant.sku?.trim() || product.sku?.trim() || "",
              barcode:
                variant.barcode?.trim() || product.barcode?.trim() || "",
              stock: Math.max(0, toNumber(variant.stock)),
              purchasePrice: Math.max(
                0,
                toNumber(variant.purchase_price),
              ),
              onlineSellingPrice: Math.max(
                0,
                toNumber(variant.selling_price) ||
                  toNumber(product.price),
              ),
              mrp:
                Math.max(0, toNumber(variant.mrp)) ||
                Math.max(0, toNumber(product.mrp)),
              taxPercent: Math.max(
                0,
                toNumber(variant.tax_percent) ||
                  toNumber(product.tax_percent),
              ),
              cessPercent: Math.max(
                0,
                toNumber(variant.cess_percent) ||
                  toNumber(product.cess_percent),
              ),
              sellOnline: variant.sell_online === true,
              onlineQuantity: Math.max(
                0,
                toNumber(variant.online_stock_limit),
              ),
              imageUrl,
              designCode: product.design_code?.trim() || "",
            });
          });
          return;
        }

        mapped.push({
          key: `product-${productId}`,
          productId,
          variantId: null,
          name: product.name?.trim() || "NEW CITY STYLE Product",
          category: product.category?.trim() || "Others",
          subcategory: product.subcategory?.trim() || "",
          brand: product.brand?.trim() || "NEW CITY STYLE",
          size: "",
          color: "",
          sku: product.sku?.trim() || "",
          barcode: product.barcode?.trim() || "",
          stock: Math.max(0, toNumber(product.stock)),
          purchasePrice: 0,
          onlineSellingPrice: Math.max(0, toNumber(product.price)),
          mrp: Math.max(0, toNumber(product.mrp)),
          taxPercent: Math.max(0, toNumber(product.tax_percent)),
          cessPercent: Math.max(0, toNumber(product.cess_percent)),
          sellOnline: product.sell_online === true,
          onlineQuantity: Math.max(
            0,
            toNumber(product.online_stock_limit),
          ),
          imageUrl,
          designCode: product.design_code?.trim() || "",
        });
      });

      setProducts(mapped);

      await cachePurchaseProducts(
        mapped.map((product) => ({
          key: product.key,
          productId: product.productId,
          variantId: product.variantId,
          name: product.name,
          category: product.category,
          subcategory: product.subcategory,
          brand: product.brand,
          size: product.size,
          color: product.color,
          sku: product.sku,
          barcode: product.barcode,
          stock: product.stock,
          purchasePrice: product.purchasePrice,
          onlineSellingPrice: product.onlineSellingPrice,
          mrp: product.mrp,
          taxPercent: product.taxPercent,
          cessPercent: product.cessPercent,
          sellOnline: product.sellOnline,
          onlineQuantity: product.onlineQuantity,
          imageUrl: product.imageUrl,
          designCode: product.designCode,
        })),
      );
    } catch (error) {
      console.info(
        "Online purchase data is unavailable; using cache:",
        error,
      );

      try {
        const cached = await loadCachedPurchaseData();

        if (
          cached.suppliersCount === 0 &&
          cached.productsCount === 0
        ) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load purchase data.",
          );
        }
      } catch (cacheError) {
        setLoadError(
          cacheError instanceof Error
            ? cacheError.message
            : "Unable to load purchase data.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, [loadCachedPurchaseData]);

  useEffect(() => {
    setIsOnline(isPurchaseBrowserOnline());
    void loadData();
    void refreshPendingOfflineCount();

    const handleOnline = () => {
      setIsOnline(true);
      void loadData();
      void refreshPendingOfflineCount();
    };

    const handleOffline = () => {
      setIsOnline(false);
      void loadCachedPurchaseData();
      void refreshPendingOfflineCount();
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const removeAutoSync =
      installOfflinePurchaseAutoSync({
        onStart: (pendingCount) => {
          if (pendingCount > 0) {
            setSyncingOfflinePurchases(true);
          }
        },
        onComplete: async (summary) => {
          setSyncingOfflinePurchases(false);
          await refreshPendingOfflineCount();

          if (summary.synced > 0) {
            showNotice(
              `${summary.synced} offline purchase${
                summary.synced === 1 ? "" : "s"
              } synced successfully.`,
              "success",
            );
            await loadData();
          }

          if (summary.failed > 0) {
            showNotice(
              `${summary.failed} offline purchase sync failed. It will retry automatically.`,
              "error",
            );
          }
        },
      });

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      removeAutoSync();
    };
  }, [
    loadCachedPurchaseData,
    loadData,
    refreshPendingOfflineCount,
    showNotice,
  ]);

  useEffect(() => {
    let cancelled = false;
    const invoice = supplierInvoiceNumber.trim();
    const typedSupplierName =
      supplierName.trim() || supplierSearch.trim();

    if (
      !isOnline ||
      !invoice ||
      (!selectedSupplierId && !typedSupplierName)
    ) {
      setExistingInvoiceMatch(null);
      setCheckingExistingInvoice(false);
      return;
    }

    setCheckingExistingInvoice(true);

    const timer = window.setTimeout(async () => {
      try {
        /*
         * SAME-INVOICE GUARD V2
         * ---------------------
         * Only ACTIVE purchases are eligible.
         *
         * Preferred identity:
         *   supplier_id + supplier invoice number
         *
         * Fallback identity:
         *   normalized supplier name + supplier invoice number
         *
         * The fallback protects against accidental duplicate bills when the
         * operator types/selects the same supplier name but the supplier ID
         * has not yet been committed in the UI.
         */
        let query = supabase
          .from("purchases")
          .select(
            "id,purchase_number,supplier_id,supplier_name,supplier_invoice_number,total_amount,paid_amount,due_amount,payment_status,tax_type,created_at",
          )
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .limit(200);

        if (selectedSupplierId) {
          query = query.eq("supplier_id", selectedSupplierId);
        }

        const { data, error } = await query;

        if (error) throw error;
        if (cancelled) return;

        const normalizedInvoice = normalizeText(invoice);
        const normalizedSupplier = normalizeText(typedSupplierName);

        const matches = ((data || []) as ExistingInvoiceMatch[]).filter(
          (purchase) => {
            if (
              normalizeText(purchase.supplier_invoice_number) !==
              normalizedInvoice
            ) {
              return false;
            }

            if (selectedSupplierId) {
              return purchase.supplier_id === selectedSupplierId;
            }

            return (
              normalizedSupplier.length > 0 &&
              normalizeText(purchase.supplier_name) === normalizedSupplier
            );
          },
        );

        /*
         * If legacy duplicates still exist, continue the oldest/original
         * purchase. The repair SQL consolidates those legacy duplicates;
         * this ordering keeps behaviour deterministic until that repair runs.
         */
        const matched =
          [...matches].sort((left, right) => {
            const leftTime = new Date(left.created_at || 0).getTime();
            const rightTime = new Date(right.created_at || 0).getTime();
            return leftTime - rightTime;
          })[0] || null;

        setExistingInvoiceMatch(matched);

        if (
          matched?.tax_type === "intra_state" ||
          matched?.tax_type === "inter_state" ||
          matched?.tax_type === "non_gst"
        ) {
          setTaxType(matched.tax_type as TaxType);
        }
      } catch (error) {
        console.info("Same invoice lookup unavailable:", error);
        if (!cancelled) setExistingInvoiceMatch(null);
      } finally {
        if (!cancelled) setCheckingExistingInvoice(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    isOnline,
    selectedSupplierId,
    supplierInvoiceNumber,
    supplierName,
    supplierSearch,
  ]);

  useEffect(() => {
    if (
      intelligencePrefillAppliedRef.current ||
      products.length === 0 ||
      typeof window === "undefined"
    ) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const source = params.get("source");

    if (source !== "stock-intelligence") {
      return;
    }

    const productId = Number(params.get("productId"));
    const variantIdRaw = params.get("variantId");
    const variantId =
      variantIdRaw && variantIdRaw !== "null"
        ? Number(variantIdRaw)
        : null;
    const suggestedQuantity = Math.max(
      1,
      Math.floor(Number(params.get("quantity") || 1)),
    );

    if (!Number.isFinite(productId) || productId <= 0) {
      intelligencePrefillAppliedRef.current = true;
      showNotice(
        "Stock Intelligence reorder details are incomplete.",
        "error",
      );
      return;
    }

    const matchedProduct =
      products.find(
        (product) =>
          product.productId === productId &&
          (variantId === null || product.variantId === variantId),
      ) ||
      products.find((product) => product.productId === productId);

    intelligencePrefillAppliedRef.current = true;

    if (!matchedProduct) {
      showNotice(
        "Recommended product is not available in the current purchase catalogue.",
        "error",
      );
      return;
    }

    const prefilledItem: PurchaseItem = {
      rowId: newId("item"),
      productId: matchedProduct.productId,
      variantId: matchedProduct.variantId,
      productName: matchedProduct.name,
      category: matchedProduct.category,
      subcategory: matchedProduct.subcategory,
      brand: matchedProduct.brand,
      size: matchedProduct.size,
      color: matchedProduct.color,
      sku: matchedProduct.sku,
      barcode: matchedProduct.barcode,
      barcodeMode:
        matchedProduct.variantId !== null ||
        Boolean(matchedProduct.size) ||
        Boolean(matchedProduct.color)
          ? "variant"
          : "bulk",
      quantity: suggestedQuantity,
      purchasePrice: matchedProduct.purchasePrice,
      purchaseDiscount: 0,
      mrp: matchedProduct.mrp,
      taxPercent: matchedProduct.taxPercent,
      cessPercent: matchedProduct.cessPercent,
      sellOnline: false,
      onlineQuantity: 0,
      onlineSellingPrice: matchedProduct.onlineSellingPrice,
      currentStock: matchedProduct.stock,
      designCode:
        matchedProduct.designCode || createAutoDesignCode(),
    };

    setItems([prefilledItem]);
    setProductSearch("");
    setActiveProductRowId(null);
    setIntelligencePrefill(matchedProduct);
    setIntelligenceSuggestedQuantity(suggestedQuantity);
    setNotes((current) =>
      current.trim()
        ? current
        : `Stock Intelligence reorder • ${matchedProduct.name}${
            matchedProduct.size
              ? ` • Size ${matchedProduct.size}`
              : ""
          }${
            matchedProduct.color
              ? ` • ${matchedProduct.color}`
              : ""
          } • Suggested ${suggestedQuantity}`,
    );

    showNotice(
      `${matchedProduct.name} prefilled from Stock Intelligence.`,
      "success",
    );

    window.setTimeout(() => {
      document
        .getElementById("ncs-purchase-items-section")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 250);
  }, [products, showNotice]);

  const filteredSuppliers = useMemo(() => {
    const query = normalizeText(supplierSearch);

    if (!query) return suppliers.slice(0, 10);

    return suppliers
      .filter((supplier) =>
        [
          supplier.supplier_name,
          supplier.phone,
          supplier.gst_number,
          supplier.state,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query),
      )
      .slice(0, 12);
  }, [supplierSearch, suppliers]);

  const filteredProducts = useMemo(() => {
    const query = normalizeText(productSearch);

    if (!query) return products.slice(0, 12);

    return products
      .filter((product) =>
        [
          product.name,
          product.category,
          product.subcategory,
          product.brand,
          product.size,
          product.color,
          product.sku,
          product.barcode,
          product.designCode,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query),
      );
  }, [productSearch, products]);

  const subtotal = useMemo(
    () =>
      items.reduce((sum, item) => {
        const netPurchasePrice = Math.max(
          0,
          item.purchasePrice - item.purchaseDiscount,
        );

        return sum + netPurchasePrice * item.quantity;
      }, 0),
    [items],
  );

  const taxAmount = useMemo(() => {
    if (taxType === "non_gst") return 0;

    return items.reduce((sum, item) => {
      const netPurchasePrice = Math.max(
        0,
        item.purchasePrice - item.purchaseDiscount,
      );
      const taxable = netPurchasePrice * item.quantity;
      return sum + (taxable * item.taxPercent) / 100;
    }, 0);
  }, [items, taxType]);

  const cessAmount = useMemo(() => {
    if (taxType === "non_gst") return 0;

    return items.reduce((sum, item) => {
      const netPurchasePrice = Math.max(
        0,
        item.purchasePrice - item.purchaseDiscount,
      );
      const taxable = netPurchasePrice * item.quantity;
      return sum + (taxable * item.cessPercent) / 100;
    }, 0);
  }, [items, taxType]);

  const cgstAmount = taxType === "intra_state" ? taxAmount / 2 : 0;
  const sgstAmount =
    taxType === "intra_state" ? taxAmount - cgstAmount : 0;
  const igstAmount = taxType === "inter_state" ? taxAmount : 0;

  const totalAmount = Math.max(
    0,
    subtotal +
      taxAmount +
      cessAmount +
      otherCharge -
      discountAmount,
  );

  const totalCashOutflow =
    totalAmount + transportCharge;

  const totalPaid = useMemo(
    () => payments.reduce((sum, payment) => sum + payment.amount, 0),
    [payments],
  );

  const safePaid = Math.min(totalPaid, totalAmount);
  const currentPurchaseDue = Math.max(0, totalAmount - safePaid);
  const closingSupplierBalance =
    previousSupplierBalance + currentPurchaseDue;

  function selectSupplier(supplier: SupplierRow) {
    setSelectedSupplierId(supplier.id);
    setSupplierSearch(supplier.supplier_name);
    setSupplierName(supplier.supplier_name);
    setSupplierPhone(supplier.phone || "");
    setSupplierGstin(supplier.gst_number || "");
    setSupplierState(supplier.state || "Andhra Pradesh");
    setSupplierStateCode(supplier.state_code || "37");
    setPlaceOfSupply(
      supplier.place_of_supply ||
        supplier.state ||
        "Andhra Pradesh",
    );
    setPreviousSupplierBalance(
      Math.max(0, toNumber(supplier.current_balance)),
    );
    setShowSupplierResults(false);
  }

  function clearSupplierSelection() {
    setSelectedSupplierId(null);
    setSupplierSearch("");
    setSupplierName("");
    setSupplierPhone("");
    setSupplierGstin("");
    setSupplierState("Andhra Pradesh");
    setSupplierStateCode("37");
    setPlaceOfSupply("Andhra Pradesh");
    setPreviousSupplierBalance(0);
    setExistingInvoiceMatch(null);
    setForceNewPurchase(false);
  }

  function addExistingProduct(product: ProductOption) {
    setItems((current) => {
      const existingIndex = current.findIndex(
        (item) =>
          item.productId === product.productId &&
          item.variantId === product.variantId,
      );

      if (existingIndex >= 0) {
        return current.map((item, index) =>
          index === existingIndex
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }

      const newItem: PurchaseItem = {
        rowId: newId("item"),
        productId: product.productId,
        variantId: product.variantId,
        productName: product.name,
        category: product.category,
        subcategory: product.subcategory,
        brand: product.brand,
        size: product.size,
        color: product.color,
        sku: product.sku,
        barcode: product.barcode,
        barcodeMode:
          product.variantId !== null ||
          product.size ||
          product.color
            ? "variant"
            : "bulk",
        quantity: 1,
        purchasePrice: product.purchasePrice,
        purchaseDiscount: 0,
        mrp: product.mrp,
        taxPercent: product.taxPercent,
        cessPercent: product.cessPercent,
        sellOnline: false,
        onlineQuantity: 0,
        onlineSellingPrice: product.onlineSellingPrice,
        currentStock: product.stock,
        designCode: product.designCode || createAutoDesignCode(),
      };

      const blankOnly =
        current.length === 1 &&
        !current[0].productName.trim() &&
        current[0].productId === null;

      return blankOnly ? [newItem] : [...current, newItem];
    });

    setProductSearch("");
    setShowProductResults(false);
    showNotice(`${product.name} added.`, "success");
  }

  function getRowProductMatches(queryValue: string) {
    const query = normalizeText(queryValue);

    if (!query) return [];

    return products
      .filter((product) =>
        [
          product.name,
          product.category,
          product.subcategory,
          product.brand,
          product.size,
          product.color,
          product.sku,
          product.barcode,
          product.designCode,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query),
      )
      .slice(0, 8);
  }

  function useTypedProductAsNewDesign(rowId: string) {
    setItems((current) =>
      current.map((item) =>
        item.rowId === rowId
          ? {
              ...item,
              productId: null,
              variantId: null,
              barcode: "",
              sku: "",
              currentStock: 0,
            }
          : item,
      ),
    );

    setActiveProductRowId(null);
    showNotice("New design mode selected. Continue entering size and stock.", "info");
  }

  function selectProductForRow(
    rowId: string,
    product: ProductOption,
  ) {
    setItems((current) =>
      current.map((item) =>
        item.rowId === rowId
          ? {
              ...item,
              productId: product.productId,
              variantId: product.variantId,
              productName: product.name,
              category: product.category,
              subcategory: product.subcategory,
              brand: product.brand,
              size: product.size,
              color: product.color,
              sku: product.sku,
              barcode: product.barcode,
              barcodeMode:
                product.variantId !== null ||
                product.size ||
                product.color
                  ? "variant"
                  : "bulk",
              purchasePrice: product.purchasePrice,
              purchaseDiscount: 0,
              mrp: product.mrp,
              taxPercent: product.taxPercent,
              cessPercent: product.cessPercent,
              onlineSellingPrice: product.onlineSellingPrice,
              currentStock: product.stock,
              designCode: product.designCode || item.designCode,
            }
          : item,
      ),
    );

    setActiveProductRowId(null);
    showNotice(`${product.name} selected.`, "success");
  }

  function updateItem<K extends keyof PurchaseItem>(
    rowId: string,
    field: K,
    value: PurchaseItem[K],
  ) {
    setItems((current) =>
      current.map((item) => {
        if (item.rowId !== rowId) {
          return item;
        }

        const nextItem: PurchaseItem = {
          ...item,
          [field]: value,
        };

        if (field === "barcodeMode") {
          const mode = value as BarcodeMode;

          if (mode === "individual") {
            return {
              ...nextItem,
              productId: null,
              variantId: null,
              barcode: "",
              sku: "",
              currentStock: 0,
            };
          }

          return {
            ...nextItem,
            barcode:
              mode === "bulk" && item.barcode
                ? item.barcode
                : nextItem.barcode,
          };
        }

        const oldValue = normalizeText(
          String(item[field] ?? ""),
        );
        const newValue = normalizeText(
          String(value ?? ""),
        );

        if (oldValue === newValue) {
          return nextItem;
        }

        if (field === "productName") {
          return {
            ...nextItem,
            productId: null,
            variantId: null,
            barcode: "",
            sku: "",
            currentStock: 0,
          };
        }

        /*
         * Changing the brand changes the stock identity.
         * Never keep another brand's product ID, variant ID,
         * barcode, SKU or stock. The RPC will match/create the
         * correct brand-safe parent product.
         */
        if (field === "brand") {
          return {
            ...nextItem,
            productId: null,
            variantId: null,
            barcode: "",
            sku: "",
            currentStock: 0,
          };
        }

        if (
          field === "size" ||
          field === "color"
        ) {
          if (item.barcodeMode === "bulk") {
            return nextItem;
          }

          if (item.barcodeMode === "individual") {
            return {
              ...nextItem,
              productId: null,
              variantId: null,
              barcode: "",
              sku: "",
              currentStock: 0,
            };
          }

          return {
            ...nextItem,
            variantId: null,
            barcode: "",
            sku: "",
            currentStock: 0,
          };
        }

        return nextItem;
      }),
    );
  }

  function removeItem(rowId: string) {
    setItems((current) => {
      const next = current.filter(
        (item) => item.rowId !== rowId,
      );

      return next.length > 0
        ? next
        : [createBlankItem()];
    });
  }

  function addBlankItem() {
    setItems((current) => [
      ...current,
      createBlankItem(),
    ]);
  }

  function createNewDesignFromRow(rowId: string) {
    setItems((current) =>
      current.map((item) =>
        item.rowId === rowId
          ? {
              ...item,
              productId: null,
              variantId: null,
              barcode: "",
              sku: "",
              currentStock: 0,
              designCode: createAutoDesignCode(),
            }
          : item,
      ),
    );
  }

  function duplicateItem(item: PurchaseItem) {
    setItems((current) => [
      ...current,
      {
        ...item,
        rowId: newId("item"),
        productId: null,
        variantId: null,
        barcode: "",
        sku: "",
        currentStock: 0,

        // New duplicated size/colour row must not assume quantity.
        quantity: 0,
        onlineQuantity: 0,
      },
    ]);
  }

  function updatePayment<K extends keyof PaymentRow>(
    id: string,
    field: K,
    value: PaymentRow[K],
  ) {
    setPayments((current) =>
      current.map((payment) =>
        payment.id === id ? { ...payment, [field]: value } : payment,
      ),
    );
  }

  function addPaymentRow() {
    setPayments((current) => [...current, createBlankPayment()]);
  }

  function removePaymentRow(id: string) {
    setPayments((current) => {
      const next = current.filter((payment) => payment.id !== id);
      return next.length > 0 ? next : [createBlankPayment()];
    });
  }

  function resetForm() {
    clearSupplierSelection();
    setSupplierInvoiceNumber("");
    setExistingInvoiceMatch(null);
    setCheckingExistingInvoice(false);
    setForceNewPurchase(false);
    setPurchaseDate(new Date().toISOString().slice(0, 10));
    setDueDate("");
    setTaxType("intra_state");
    setItems([createBlankItem()]);
    setProductSearch("");
    setActiveProductRowId(null);
    setDiscountAmount(0);
    setTransportCharge(0);
    setOtherCharge(0);
    setPayments([createBlankPayment()]);
    setNotes("");
  }

  async function completePurchase(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (saving) return;

    const validItems = items.filter((item) => item.productName.trim());

    if (!supplierName.trim()) {
      showNotice("Select or enter a supplier.", "error");
      return;
    }

    if (validItems.length === 0) {
      showNotice("Add at least one purchase item.", "error");
      return;
    }

    const invalidItem = validItems.find(
      (item) =>
        item.quantity <= 0 ||
        item.purchasePrice < 0 ||
        item.purchaseDiscount < 0 ||
        item.purchaseDiscount > item.purchasePrice ||
        item.mrp <= 0 ||
        (item.sellOnline &&
          (item.onlineQuantity <= 0 ||
            item.onlineSellingPrice <= 0 ||
            item.onlineQuantity > item.quantity)),
    );

    if (invalidItem) {
      showNotice(
        `Check quantity, purchase price, discount, MRP and online fields for ${invalidItem.productName}.`,
        "error",
      );
      return;
    }

    if (totalPaid > totalAmount + 0.001) {
      showNotice(
        "Total paid amount cannot exceed purchase total.",
        "error",
      );
      return;
    }

    setSaving(true);

    try {
      const resolvedItems =
        validItems.map((item) => {
          if (
            item.barcodeMode === "individual"
          ) {
            return item;
          }

          const matchedProduct =
            findMatchingProductOption(
              item,
              products,
            );

          if (!matchedProduct) {
            const selectedProduct =
              item.productId !== null
                ? products.find(
                    (product) =>
                      product.productId === item.productId,
                  )
                : null;

            const brandWasChanged =
              selectedProduct != null &&
              !sameText(
                selectedProduct.brand,
                item.brand,
              );

            if (brandWasChanged) {
              return {
                ...item,
                productId: null,
                variantId: null,
                currentStock: 0,
                barcode: item.barcode.trim(),
                sku: item.sku.trim(),
              };
            }

            return item;
          }

          const isExactVariantMatch =
            matchedProduct.variantId !== null &&
            sameText(
              matchedProduct.size,
              item.size,
            ) &&
            sameText(
              matchedProduct.color,
              item.color,
            );

          return {
            ...item,
            productId:
              matchedProduct.productId,
            variantId:
              isExactVariantMatch
                ? matchedProduct.variantId
                : null,
            currentStock:
              isExactVariantMatch
                ? matchedProduct.stock
                : 0,

            // A new size/colour must never reuse another
            // variant's barcode or SKU. Reuse causes HTTP 409.
            sku:
              isExactVariantMatch
                ? item.sku.trim() ||
                  matchedProduct.sku
                : item.sku.trim(),
            barcode:
              isExactVariantMatch
                ? item.barcode.trim() ||
                  matchedProduct.barcode
                : item.barcode.trim(),
          };
        });

      if (!isPurchaseBrowserOnline()) {
        const offlinePurchaseNumber =
          createOfflinePurchaseNumber();

        const pendingPurchase =
          await saveOfflinePurchase({
            clientTransactionId:
              createOfflinePurchaseClientTransactionId(),
            offlinePurchaseNumber,
            selectedSupplierId,
            supplierName: supplierName.trim(),
            supplierPhone: supplierPhone.trim(),
            supplierGstin: supplierGstin.trim(),
            supplierState: supplierState.trim(),
            supplierStateCode:
              supplierStateCode.trim(),
            placeOfSupply: placeOfSupply.trim(),
            previousSupplierBalance,
            supplierInvoiceNumber:
              supplierInvoiceNumber.trim(),
            purchaseDate,
            dueDate,
            taxType,
            items: resolvedItems,
            payments,
            discountAmount,
            transportCharge,
            otherCharge,
            notes: notes.trim(),
            subtotal,
            taxAmount,
            cessAmount,
            totalAmount,
            totalPaid: safePaid,
            currentPurchaseDue,
            closingSupplierBalance,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });

        setSuccessPurchase({
          success: true,
          purchase_id: pendingPurchase.id,
          purchase_number:
            pendingPurchase.offlinePurchaseNumber,
          supplier_id:
            pendingPurchase.selectedSupplierId || undefined,
          previous_supplier_balance:
            previousSupplierBalance,
          current_purchase_due:
            currentPurchaseDue,
          closing_supplier_balance:
            closingSupplierBalance,
          taxable_amount: subtotal,
          cgst_amount: cgstAmount,
          sgst_amount: sgstAmount,
          igst_amount: igstAmount,
          cess_amount: cessAmount,
          tax_amount: taxAmount,
          total_amount: totalAmount,
          paid_amount: safePaid,
          due_amount: currentPurchaseDue,
          payment_status:
            currentPurchaseDue > 0
              ? safePaid > 0
                ? "partially_paid"
                : "credit"
              : "paid",
          message:
            "Purchase saved offline and will sync automatically.",
        });

        resetForm();
        await loadCachedPurchaseData();
        await refreshPendingOfflineCount();

        showNotice(
          `${offlinePurchaseNumber} saved offline. It will sync automatically when internet returns.`,
          "success",
        );

        return;
      }

      const rpcItems = resolvedItems.flatMap((item) => {
        const quantity = Math.max(
          1,
          Math.floor(item.quantity),
        );

        const commonItem = {
          product_name: item.productName.trim(),
          design_code: item.designCode.trim(),
          category: item.category.trim(),
          subcategory:
            item.subcategory.trim() || null,
          brand:
            item.brand.trim() || "NEW CITY STYLE",
          size: item.size.trim() || null,
          color: item.color.trim() || null,
          purchase_price: Math.max(
            0,
            item.purchasePrice -
              item.purchaseDiscount,
          ),
          mrp: Math.max(0, item.mrp),
          tax_percent:
            taxType === "non_gst"
              ? 0
              : Math.max(0, item.taxPercent),
          cess_percent:
            taxType === "non_gst"
              ? 0
              : Math.max(0, item.cessPercent),
          sell_online: item.sellOnline,
          online_selling_price: item.sellOnline
            ? Math.max(
                0,
                item.onlineSellingPrice,
              )
            : 0,
        };

        if (item.barcodeMode === "individual") {
          return Array.from(
            { length: quantity },
            (_, index) => {
              const uniqueBarcode =
                createIndividualBarcode(
                  item.rowId,
                  index,
                );

              return {
                ...commonItem,
                product_id: null,
                variant_id: null,
                sku: `${uniqueBarcode}-SKU`,
                barcode: uniqueBarcode,
                quantity: 1,
                online_quantity:
                  item.sellOnline &&
                  index < item.onlineQuantity
                    ? 1
                    : 0,
              };
            },
          );
        }

        return [
          {
            ...commonItem,
            product_id: item.productId,
            variant_id: item.variantId,
            sku: item.sku.trim() || null,
            barcode:
              item.barcode.trim() || null,
            quantity,
            online_quantity: item.sellOnline
              ? Math.min(
                  Math.max(
                    0,
                    Math.floor(
                      item.onlineQuantity,
                    ),
                  ),
                  quantity,
                )
              : 0,
          },
        ];
      });

      const rpcPayments = payments
        .filter((payment) => payment.amount > 0)
        .map((payment) => ({
          method: payment.method,
          amount: payment.amount,
          reference: payment.reference.trim() || null,
        }));

      /*
       * SMART SAME-INVOICE CONTINUATION
       * --------------------------------
       * Same selected supplier + same non-empty supplier invoice number
       * reuses the existing purchase card instead of creating another bill.
       * The trusted add-items RPC updates stock, purchase totals, due and
       * supplier balance. Any payment entered in this form is then applied
       * against the same purchase through the existing supplier-payment RPC.
       */
      if (existingInvoiceMatch && !forceNewPurchase) {
        if (
          discountAmount > 0.001 ||
          transportCharge > 0.001 ||
          otherCharge > 0.001
        ) {
          throw new Error(
            "This invoice already exists. To keep its totals safe, invoice-level discount/transport/other charges cannot be added through continuation mode. Add the items first, then edit the existing bill if those charges must change.",
          );
        }

        const { data: addData, error: addError } = await supabase.rpc(
          "ncs_add_purchase_items_batch_v1",
          {
            p_purchase_id: existingInvoiceMatch.id,
            p_items: rpcItems,
          },
        );

        if (addError) throw addError;

        const addResult = (addData || {}) as unknown as PurchaseResult;

        if (addResult.success === false) {
          throw new Error(
            addResult.message ||
              "Unable to add items to the existing supplier invoice.",
          );
        }

        const supplierIdForPayment =
          selectedSupplierId || existingInvoiceMatch.supplier_id || null;

        if (rpcPayments.length > 0 && !supplierIdForPayment) {
          throw new Error(
            "Items were added, but payment could not be applied because the supplier ID is missing. Record the payment from Purchase History.",
          );
        }

        if (supplierIdForPayment) {
          for (const payment of rpcPayments) {
            const { error: paymentError } = await supabase.rpc(
              "ncs_record_supplier_payment_v2",
              {
                p_supplier_id: supplierIdForPayment,
                p_amount: payment.amount,
                p_payment_method: payment.method,
                p_payment_reference: payment.reference,
                p_payment_date: purchaseDate,
                p_notes: `Additional payment while continuing supplier invoice ${supplierInvoiceNumber.trim()}`,
                p_purchase_id: existingInvoiceMatch.id,
              },
            );

            if (paymentError) throw paymentError;
          }
        }

        const { data: finalPurchase, error: finalPurchaseError } =
          await supabase
            .from("purchases")
            .select(
              "id,purchase_number,supplier_id,total_amount,paid_amount,due_amount,payment_status",
            )
            .eq("id", existingInvoiceMatch.id)
            .single();

        if (finalPurchaseError) throw finalPurchaseError;

        const finalRow = finalPurchase as {
          id: string;
          purchase_number?: string | null;
          supplier_id?: number | null;
          total_amount?: number | string | null;
          paid_amount?: number | string | null;
          due_amount?: number | string | null;
          payment_status?: string | null;
        };

        setSuccessPurchase({
          ...addResult,
          success: true,
          purchase_id: finalRow.id,
          purchase_number:
            finalRow.purchase_number ||
            existingInvoiceMatch.purchase_number ||
            undefined,
          supplier_id:
            finalRow.supplier_id || supplierIdForPayment || undefined,
          total_amount: toNumber(finalRow.total_amount),
          paid_amount: toNumber(finalRow.paid_amount),
          due_amount: toNumber(finalRow.due_amount),
          current_purchase_due: toNumber(finalRow.due_amount),
          payment_status: finalRow.payment_status || undefined,
          message:
            "Items added to the existing supplier invoice successfully.",
        });

        const continuedPurchaseNumber =
          finalRow.purchase_number ||
          existingInvoiceMatch.purchase_number ||
          "Purchase";

        resetForm();
        await loadData();

        showNotice(
          `${continuedPurchaseNumber} continued successfully — same supplier invoice, same bill.`,
          "success",
        );

        return;
      }

      const { data, error } = await supabase.rpc(
        "ncs_complete_purchase_v2",
        {
          p_items: rpcItems,
          p_supplier_id: selectedSupplierId,
          p_supplier_name: supplierName.trim(),
          p_supplier_phone: supplierPhone.trim() || null,
          p_supplier_gstin: supplierGstin.trim() || null,
          p_supplier_state: supplierState.trim() || null,
          p_supplier_state_code:
            supplierStateCode.trim() || null,
          p_place_of_supply: placeOfSupply.trim() || null,
          p_tax_type: taxType,
          p_supplier_invoice_number:
            supplierInvoiceNumber.trim() || null,
          p_purchase_date: purchaseDate,
          p_due_date: dueDate || null,
          p_discount_amount: discountAmount,
          p_transport_charge: transportCharge,
          p_other_charge: otherCharge,
          p_payments: rpcPayments,
          p_notes: notes.trim() || null,
        },
      );

      if (error) throw error;

      const result = (data || {}) as unknown as PurchaseResult;

      if (result.success === false) {
        throw new Error(
          result.message || "Unable to complete purchase.",
        );
      }

      setSuccessPurchase(result);
      resetForm();
      await loadData();

      showNotice(
        `${result.purchase_number || "Purchase"} completed successfully.`,
        "success",
      );
    } catch (error) {
      console.error("Purchase save error:", error);
      showNotice(
        error instanceof Error
          ? error.message
          : "Unable to complete purchase.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="ncsPurchasePage">
      <section
        className={`ncsPurchaseNetworkBar ${
          isOnline ? "online" : "offline"
        }`}
      >
        <div>
          <span className="ncsPurchaseNetworkDot" />
          <strong>
            {isOnline
              ? syncingOfflinePurchases
                ? "ONLINE • Syncing Offline Purchases"
                : "ONLINE • Cloud Connected"
              : "OFFLINE MODE • Purchase Stock Works Locally"}
          </strong>
        </div>

        <div>
          <span>
            Pending: {pendingOfflinePurchases}
          </span>

          {isOnline && pendingOfflinePurchases > 0 && (
            <button
              type="button"
              onClick={async () => {
                setSyncingOfflinePurchases(true);

                try {
                  await syncPendingOfflinePurchases({
                    onComplete: async () => {
                      await refreshPendingOfflineCount();
                      await loadData();
                    },
                  });
                } finally {
                  setSyncingOfflinePurchases(false);
                }
              }}
              disabled={syncingOfflinePurchases}
            >
              {syncingOfflinePurchases
                ? "Syncing..."
                : "Sync Now"}
            </button>
          )}
        </div>
      </section>

      {notice && (
        <div
          className={`ncsNotice ncsNotice-${noticeType}`}
        >
          <span>
            {noticeType === "success"
              ? "✓"
              : noticeType === "error"
                ? "!"
                : "i"}
          </span>
          <p>{notice}</p>
        </div>
      )}

      {intelligencePrefill && (
        <section className="ncsIntelligencePrefillBanner">
          <div className="ncsIntelligencePrefillIcon">🧠</div>

          <div className="ncsIntelligencePrefillText">
            <span>STOCK INTELLIGENCE REORDER</span>
            <strong>{intelligencePrefill.name}</strong>
            <p>
              {intelligencePrefill.brand || "NEW CITY STYLE"}
              {intelligencePrefill.size
                ? ` • Size ${intelligencePrefill.size}`
                : ""}
              {intelligencePrefill.color
                ? ` • ${intelligencePrefill.color}`
                : ""}
              {" • "}Current stock {intelligencePrefill.stock}
              {" • "}Suggested quantity {intelligenceSuggestedQuantity}
            </p>
          </div>

          <div className="ncsIntelligencePrefillActions">
            <a href="/admin/stock-intelligence">
              ← Back to Intelligence
            </a>
            <button
              type="button"
              onClick={() => {
                setIntelligencePrefill(null);
                setIntelligenceSuggestedQuantity(0);
                setItems([createBlankItem()]);
                setNotes("");
                window.history.replaceState(
                  {},
                  "",
                  "/admin/purchases",
                );
              }}
            >
              Clear Recommendation
            </button>
          </div>
        </section>
      )}

      <section className="ncsHero">
        <div>
          <span>NEW CITY STYLE • PURCHASE MANAGEMENT</span>
          <h1>Supplier Purchase Entry</h1>
          <p>
            Enter one supplier invoice with shirts, pants,
            variants, credit and online quantities in a single
            safe transaction.
          </p>
        </div>

        <div className="ncsHeroActions">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "↻ Refresh Data"}
          </button>

          <a href="/admin/purchase-history">
            Purchase History →
          </a>
        </div>
      </section>

      {loadError && (
        <div className="ncsLoadError">{loadError}</div>
      )}

      <form
        className="ncsPurchaseLayout"
        onSubmit={completePurchase}
      >
        <section className="ncsPurchaseMain">
          <article className="ncsCard">
            <header className="ncsCardHeader">
              <div>
                <span>STEP 1</span>
                <h2>Select Supplier</h2>
                <p>
                  Existing supplier select చేస్తే previous due
                  automaticగా కనిపిస్తుంది.
                </p>
              </div>

              {selectedSupplierId && (
                <button
                  type="button"
                  className="ncsSecondaryButton"
                  onClick={clearSupplierSelection}
                >
                  Change Supplier
                </button>
              )}
            </header>

            <div className="ncsSupplierSearchWrap">
              <label>
                <span>Search Supplier *</span>
                <input
                  value={supplierSearch}
                  onFocus={() => setShowSupplierResults(true)}
                  onChange={(event) => {
                    setSupplierSearch(event.target.value);
                    setSupplierName(event.target.value);
                    setSelectedSupplierId(null);
                    setPreviousSupplierBalance(0);
                    setShowSupplierResults(true);
                  }}
                  placeholder="Supplier name, mobile or GSTIN"
                />
              </label>

              {showSupplierResults && (
                <div className="ncsDropdown">
                  {filteredSuppliers.length === 0 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setShowSupplierResults(false)
                      }
                    >
                      <strong>
                        + Create “{supplierSearch || "New Supplier"}”
                      </strong>
                      <span>
                        Enter remaining supplier details below.
                      </span>
                    </button>
                  ) : (
                    filteredSuppliers.map((supplier) => (
                      <button
                        key={supplier.id}
                        type="button"
                        onClick={() => selectSupplier(supplier)}
                      >
                        <strong>{supplier.supplier_name}</strong>
                        <span>
                          {supplier.phone || "No mobile"} • Due{" "}
                          {formatCurrency(
                            toNumber(supplier.current_balance),
                          )}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="ncsSupplierGrid">
              <label>
                <span>Supplier Name *</span>
                <input
                  value={supplierName}
                  onChange={(event) =>
                    setSupplierName(event.target.value)
                  }
                  placeholder="Supplier name"
                />
              </label>

              <label>
                <span>Mobile</span>
                <input
                  value={supplierPhone}
                  onChange={(event) =>
                    setSupplierPhone(
                      event.target.value.replace(
                        /[^0-9+]/g,
                        "",
                      ),
                    )
                  }
                  placeholder="Mobile number"
                />
              </label>

              <label>
                <span>GSTIN</span>
                <input
                  value={supplierGstin}
                  onChange={(event) =>
                    setSupplierGstin(
                      event.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, "")
                        .slice(0, 15),
                    )
                  }
                  placeholder="Optional"
                />
              </label>

              <label>
                <span>State</span>
                <input
                  value={supplierState}
                  onChange={(event) =>
                    setSupplierState(event.target.value)
                  }
                />
              </label>

              <label>
                <span>State Code</span>
                <input
                  value={supplierStateCode}
                  onChange={(event) =>
                    setSupplierStateCode(
                      event.target.value
                        .replace(/\D/g, "")
                        .slice(0, 2),
                    )
                  }
                />
              </label>

              <label>
                <span>Place of Supply</span>
                <input
                  value={placeOfSupply}
                  onChange={(event) =>
                    setPlaceOfSupply(event.target.value)
                  }
                />
              </label>
            </div>

            <div className="ncsSupplierBalanceStrip">
              <div>
                <span>Previous Supplier Due</span>
                <strong>
                  {formatCurrency(previousSupplierBalance)}
                </strong>
              </div>

              <div>
                <span>Current Purchase Due</span>
                <strong>
                  {formatCurrency(currentPurchaseDue)}
                </strong>
              </div>

              <div>
                <span>Total Outstanding</span>
                <strong>
                  {formatCurrency(closingSupplierBalance)}
                </strong>
              </div>
            </div>

            <div className="ncsInvoiceGrid">
              <label>
                <span>Supplier Invoice No.</span>
                <input
                  value={supplierInvoiceNumber}
                  onChange={(event) => {
                    setSupplierInvoiceNumber(event.target.value);
                    setForceNewPurchase(false);
                  }}
                  placeholder="Optional"
                />
              </label>

              <label>
                <span>Purchase Date *</span>
                <input
                  type="date"
                  value={purchaseDate}
                  onChange={(event) =>
                    setPurchaseDate(event.target.value)
                  }
                />
              </label>

              <label>
                <span>Credit Due Date</span>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(event) =>
                    setDueDate(event.target.value)
                  }
                />
              </label>

              <label>
                <span>Tax Type</span>
                <select
                  value={taxType}
                  onChange={(event) =>
                    setTaxType(
                      event.target.value as TaxType,
                    )
                  }
                >
                  <option value="intra_state">
                    Intra-state (CGST + SGST)
                  </option>
                  <option value="inter_state">
                    Inter-state (IGST)
                  </option>
                  <option value="non_gst">Non-GST</option>
                </select>
              </label>
            </div>

            {checkingExistingInvoice &&
              selectedSupplierId &&
              supplierInvoiceNumber.trim() && (
                <div className="ncsSameInvoiceBanner checking">
                  <div className="ncsSameInvoiceIcon">…</div>
                  <div>
                    <span>SMART INVOICE CHECK</span>
                    <strong>Checking this supplier invoice…</strong>
                    <p>New bill create చేయాలా, existing bill continue చేయాలా system verify చేస్తోంది.</p>
                  </div>
                </div>
              )}

            {existingInvoiceMatch && !checkingExistingInvoice && (
              <div
                className={`ncsSameInvoiceBanner ${
                  forceNewPurchase ? "separate" : "matched"
                }`}
              >
                <div className="ncsSameInvoiceIcon">
                  {forceNewPurchase ? "+" : "✓"}
                </div>

                <div className="ncsSameInvoiceContent">
                  <span>
                    {forceNewPurchase
                      ? "SEPARATE PURCHASE MODE"
                      : "SAME INVOICE FOUND • AUTO CONTINUE"}
                  </span>
                  <strong>
                    {existingInvoiceMatch.purchase_number || "Existing Purchase"}
                    {" • Invoice "}
                    {existingInvoiceMatch.supplier_invoice_number ||
                      supplierInvoiceNumber}
                  </strong>
                  <p>
                    {forceNewPurchase
                      ? "ఈ save కొత్త purchase bill create చేస్తుంది."
                      : `ఇప్పటి items కొత్త billగా కాకుండా ఇదే billలో add అవుతాయి. Existing total ${formatCurrency(
                          toNumber(existingInvoiceMatch.total_amount),
                        )} • Due ${formatCurrency(
                          toNumber(existingInvoiceMatch.due_amount),
                        )}`}
                  </p>
                </div>

                <button
                  type="button"
                  className="ncsSameInvoiceModeButton"
                  onClick={() =>
                    setForceNewPurchase((current) => !current)
                  }
                >
                  {forceNewPurchase
                    ? "Continue Same Bill"
                    : "Keep Separate"}
                </button>
              </div>
            )}
          </article>

          <article className="ncsCard" id="ncs-purchase-items-section">
            <header className="ncsCardHeader">
              <div>
                <span>STEP 2</span>
                <h2>Add Purchase Items</h2>
                <p>
                  Existing barcode/product search చేయండి లేదా
                  new item rowలో details enter చేయండి.
                </p>
              </div>

              <button
                type="button"
                className="ncsPrimarySmall"
                onClick={addBlankItem}
              >
                + Add New Item Row
              </button>
            </header>

            <div className="ncsProductSearchWrap">
              <label>
                <span>Find Existing Product / Barcode</span>
                <input
                  value={productSearch}
                  onFocus={() => setShowProductResults(true)}
                  onChange={(event) => {
                    setProductSearch(event.target.value);
                    setShowProductResults(true);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      event.preventDefault();
                      setShowProductResults(false);
                      setProductSearch("");
                      event.currentTarget.blur();
                    }
                  }}
                  onBlur={() => {
                    window.setTimeout(() => {
                      setShowProductResults(false);
                    }, 160);
                  }}
                  placeholder="Search brand, product, barcode, SKU, size or colour"
                />
              </label>

              {showProductResults &&
                productSearch.trim() && (
                <div className="ncsDropdown ncsProductDropdown">
                  {loading ? (
                    <div className="ncsDropdownMessage">
                      Loading products...
                    </div>
                  ) : filteredProducts.length === 0 ? (
                    <div className="ncsDropdownMessage">
                      No existing product found. Use “Add New
                      Item Row”.
                    </div>
                  ) : (
                    filteredProducts.map((product) => (
                      <button
                        key={product.key}
                        type="button"
                        onMouseDown={(event) =>
                          event.preventDefault()
                        }
                        onClick={() =>
                          addExistingProduct(product)
                        }
                      >
                        <div className="ncsProductThumb">
                          {product.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                            />
                          ) : (
                            <span>NCS</span>
                          )}
                        </div>

                        <div>
                          <strong>{product.name}</strong>
                          <span>
                            {[
                              product.brand,
                              product.size,
                              product.color,
                              product.barcode || product.sku,
                            ]
                              .filter(Boolean)
                              .join(" • ") || "Standard Product"}
                          </span>
                          <small>
                            Current stock: {product.stock}
                          </small>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}

              {productSearch.trim() && (
                <small className="ncsProductSearchHint">
                  Press Esc or click outside to close search results.
                </small>
              )}
            </div>

            <div className="ncsPurchaseRows">
              {items.map((item, index) => {
                const netPurchasePrice = Math.max(
                  0,
                  item.purchasePrice -
                    item.purchaseDiscount,
                );

                const landedCostPerPiece =
                  taxType === "non_gst"
                    ? netPurchasePrice
                    : netPurchasePrice *
                      (1 +
                        item.taxPercent / 100 +
                        item.cessPercent / 100);

                const lineDiscount =
                  item.purchaseDiscount * item.quantity;

                const lineTax =
                  taxType === "non_gst"
                    ? 0
                    : (netPurchasePrice *
                        item.quantity *
                        item.taxPercent) /
                      100;

                const lineCess =
                  taxType === "non_gst"
                    ? 0
                    : (netPurchasePrice *
                        item.quantity *
                        item.cessPercent) /
                      100;

                const lineTotal =
                  netPurchasePrice * item.quantity +
                  lineTax +
                  lineCess;

                const rowProductMatches =
                  getRowProductMatches(item.productName);

                return (
                  <article className="ncsPurchaseRowCard" key={item.rowId}>
                    <header className="ncsPurchaseRowHeader">
                      <div className="ncsPurchaseRowTitle">
                        <span>{index + 1}</span>
                        <div>
                          <strong>
                            {item.productName.trim() ||
                              `Product ${index + 1}`}
                          </strong>
                          <small>
                            {item.productId
                              ? `Existing product • ${item.designCode} • Current stock ${item.currentStock}`
                              : `New design • ${item.designCode}`}
                          </small>
                        </div>
                      </div>

                      <div className="ncsPurchaseRowActions">
                        <button
                          type="button"
                          onClick={() => duplicateItem(item)}
                        >
                          ⧉ Duplicate
                        </button>

                        <button
                          type="button"
                          className="danger"
                          onClick={() => removeItem(item.rowId)}
                        >
                          × Remove
                        </button>
                      </div>
                    </header>

                    <div className="ncsPurchaseRowGrid">
                      <section className="ncsPurchaseRowSection">
                        <h3>Product</h3>

                        <label className="wide ncsRowProductSearch">
                          <span>Product Name *</span>
                          <input
                            value={item.productName}
                            onFocus={() =>
                              setActiveProductRowId(item.rowId)
                            }
                            onChange={(event) => {
                              updateItem(
                                item.rowId,
                                "productName",
                                event.target.value,
                              );
                              setActiveProductRowId(item.rowId);
                            }}
                            onKeyDown={(event) => {
                              if (
                                event.key === "Escape" ||
                                event.key === "Tab"
                              ) {
                                setActiveProductRowId(null);
                                return;
                              }

                              if (
                                event.key === "Enter" &&
                                item.productName.trim()
                              ) {
                                event.preventDefault();
                                useTypedProductAsNewDesign(
                                  item.rowId
                                );
                              }
                            }}
                            onBlur={() => {
                              window.setTimeout(() => {
                                setActiveProductRowId((current) =>
                                  current === item.rowId
                                    ? null
                                    : current
                                );
                              }, 120);
                            }}
                            autoComplete="off"
                            placeholder="Type product name. Press Enter for a new design."
                          />

                          {activeProductRowId === item.rowId &&
                            item.productName.trim() &&
                            rowProductMatches.length > 0 && (
                              <div className="ncsRowProductDropdown">
                                <button
                                  type="button"
                                  className="ncsUseNewDesignOption"
                                  onMouseDown={(event) =>
                                    event.preventDefault()
                                  }
                                  onClick={() =>
                                    useTypedProductAsNewDesign(
                                      item.rowId
                                    )
                                  }
                                >
                                  <strong>
                                    Use “{item.productName.trim()}” as New Design
                                  </strong>
                                  <span>
                                    Do not connect to any saved shirt
                                  </span>
                                  <small>
                                    Keep the auto design code and create M / L / XL with Duplicate
                                  </small>
                                </button>

                                {rowProductMatches.map((product) => (
                                  <button
                                    key={product.key}
                                    type="button"
                                    onMouseDown={(event) =>
                                      event.preventDefault()
                                    }
                                    onClick={() =>
                                      selectProductForRow(
                                        item.rowId,
                                        product,
                                      )
                                    }
                                  >
                                    <strong>{product.name}</strong>
                                    <span>
                                      {[
                                        product.brand,
                                        product.size,
                                        product.color,
                                        product.barcode ||
                                          product.sku,
                                      ]
                                        .filter(Boolean)
                                        .join(" • ") ||
                                        "Standard Product"}
                                    </span>
                                    <small>
                                      Stock {product.stock} • MRP{" "}
                                      {formatCurrency(product.mrp)}
                                    </small>
                                  </button>
                                ))}
                              </div>
                            )}
                        </label>

                        <div className="ncsPurchaseInnerGrid three">
                          <label>
                            <span>Category *</span>
                            <input
                              value={item.category}
                              onChange={(event) =>
                                updateItem(
                                  item.rowId,
                                  "category",
                                  event.target.value,
                                )
                              }
                              placeholder="Men"
                            />
                          </label>

                          <label>
                            <span>Subcategory</span>
                            <input
                              value={item.subcategory}
                              onChange={(event) =>
                                updateItem(
                                  item.rowId,
                                  "subcategory",
                                  event.target.value,
                                )
                              }
                              placeholder="Shirts"
                            />
                          </label>

                          <label>
                            <span>Brand (Editable)</span>
                            <input
                              value={item.brand}
                              onChange={(event) =>
                                updateItem(
                                  item.rowId,
                                  "brand",
                                  event.target.value,
                                )
                              }
                              placeholder="NEW CITY STYLE"
                            />
                            <small className="ncsBrandEditHint">
                              Existing product selected అయితే brand
                              change చేసినప్పుడు catalogue brand కూడా
                              update అవుతుంది.
                            </small>
                          </label>

                          <label className="wide">
                            <span>Auto Design / Model Code *</span>
                            <div className="ncsDesignCodeRow">
                              <input
                                value={item.designCode}
                                readOnly
                                aria-readonly="true"
                                title="Same design sizes must use the same design code"
                              />
                              <button
                                type="button"
                                onClick={() => createNewDesignFromRow(item.rowId)}
                              >
                                New Design
                              </button>
                            </div>
                            <small className="ncsBrandEditHint">
                              M, L, XL ఒకే shirt design అయితే Duplicate button వాడండి.
                              Design code sameగా ఉంటుంది; size barcode మాత్రమే వేరుగా వస్తుంది.
                            </small>
                          </label>
                        </div>

                        <div className="ncsPurchaseInnerGrid two">
                          <label>
                            <span>Barcode</span>
                            <input
                              value={item.barcode}
                              onChange={(event) =>
                                updateItem(
                                  item.rowId,
                                  "barcode",
                                  event.target.value.trim(),
                                )
                              }
                              placeholder={
                                item.barcodeMode ===
                                "individual"
                                  ? "Auto: one code per piece"
                                  : "Leave blank for auto"
                              }
                              disabled={
                                item.barcodeMode ===
                                "individual"
                              }
                            />
                          </label>

                          <label>
                            <span>SKU</span>
                            <input
                              value={item.sku}
                              onChange={(event) =>
                                updateItem(
                                  item.rowId,
                                  "sku",
                                  event.target.value,
                                )
                              }
                              placeholder="Optional"
                              disabled={
                                item.barcodeMode ===
                                "individual"
                              }
                            />
                          </label>

                          <label className="barcodeModeField">
                            <span>Barcode Mode</span>
                            <select
                              value={item.barcodeMode}
                              onChange={(event) =>
                                updateItem(
                                  item.rowId,
                                  "barcodeMode",
                                  event.target
                                    .value as BarcodeMode,
                                )
                              }
                            >
                              <option value="bulk">
                                Bulk / Same Barcode
                              </option>
                              <option value="variant">
                                Size / Colour Variant
                              </option>
                              <option value="individual">
                                Individual Piece Codes
                              </option>
                            </select>
                          </label>

                          {item.barcodeMode ===
                            "individual" && (
                            <div className="individualCodePreview">
                              {item.quantity} unique barcode
                              {item.quantity === 1 ? "" : "s"}{" "}
                              will be generated automatically.
                            </div>
                          )}

                          <p className="barcodeIdentityNote">
                            Bulk mode uses one barcode for the
                            full quantity. Variant mode uses one
                            barcode per size/colour combination.
                            Individual mode generates one unique
                            barcode for every piece.
                          </p>
                        </div>
                      </section>

                      <section className="ncsPurchaseRowSection">
                        <h3>Variant & Stock</h3>

                        <div className="ncsPurchaseInnerGrid two">
                          <label>
                            <span>Size</span>
                            <input
                              value={item.size}
                              onChange={(event) =>
                                updateItem(
                                  item.rowId,
                                  "size",
                                  event.target.value,
                                )
                              }
                              placeholder="M / L / XL"
                            />
                          </label>

                          <label>
                            <span>Colour</span>
                            <input
                              value={item.color}
                              onChange={(event) =>
                                updateItem(
                                  item.rowId,
                                  "color",
                                  event.target.value,
                                )
                              }
                              placeholder="Blue"
                            />
                          </label>
                        </div>

                        <div className="ncsPricingGrid">
                          <label>
                            <span>Quantity *</span>
                            <input
                              type="number"
                              min="1"
                              value={item.quantity > 0 ? item.quantity : ""}
                              onChange={(event) => {
                                const rawValue = event.target.value;

                                const quantity =
                                  rawValue === ""
                                    ? 0
                                    : Math.max(
                                        1,
                                        Math.floor(
                                          toNumber(rawValue, 1),
                                        ),
                                      );

                                updateItem(
                                  item.rowId,
                                  "quantity",
                                  quantity,
                                );

                                if (item.onlineQuantity > quantity) {
                                  updateItem(
                                    item.rowId,
                                    "onlineQuantity",
                                    Math.max(0, quantity),
                                  );
                                }
                              }}
                              placeholder="Enter qty"
                            />
                          </label>

                          <label>
                            <span>Purchase Price / Pc *</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.purchasePrice || ""}
                              onChange={(event) => {
                                const price = Math.max(
                                  0,
                                  toNumber(event.target.value),
                                );

                                updateItem(
                                  item.rowId,
                                  "purchasePrice",
                                  price,
                                );

                                if (
                                  item.purchaseDiscount > price
                                ) {
                                  updateItem(
                                    item.rowId,
                                    "purchaseDiscount",
                                    price,
                                  );
                                }
                              }}
                              placeholder="Supplier price"
                            />
                          </label>

                          <label>
                            <span>Discount / Pc</span>
                            <input
                              type="number"
                              min="0"
                              max={item.purchasePrice}
                              step="0.01"
                              value={item.purchaseDiscount || ""}
                              onChange={(event) =>
                                updateItem(
                                  item.rowId,
                                  "purchaseDiscount",
                                  Math.min(
                                    item.purchasePrice,
                                    Math.max(
                                      0,
                                      toNumber(event.target.value),
                                    ),
                                  ),
                                )
                              }
                              placeholder="0.00"
                            />
                          </label>

                          <label>
                            <span>Net Purchase / Pc</span>
                            <input
                              value={netPurchasePrice.toFixed(2)}
                              readOnly
                              className="ncsCalculatedInput"
                            />
                          </label>

                          <label>
                            <span>Landed Cost / Pc (Incl. GST)</span>
                            <input
                              value={landedCostPerPiece.toFixed(2)}
                              readOnly
                              className="ncsLandedCostInput"
                            />
                          </label>

                          <label>
                            <span>MRP *</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.mrp || ""}
                              onChange={(event) =>
                                updateItem(
                                  item.rowId,
                                  "mrp",
                                  Math.max(
                                    0,
                                    toNumber(event.target.value),
                                  ),
                                )
                              }
                              placeholder="Product MRP"
                            />
                          </label>
                        </div>

                        {lineDiscount > 0 && (
                          <div className="ncsItemDiscountNote">
                            Supplier discount:{" "}
                            <strong>
                              {formatCurrency(lineDiscount)}
                            </strong>{" "}
                            for this row.
                          </div>
                        )}

                        <div className="ncsPurchaseInnerGrid two">
                          <label>
                            <span>GST %</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              disabled={taxType === "non_gst"}
                              value={
                                taxType === "non_gst"
                                  ? 0
                                  : item.taxPercent
                              }
                              onChange={(event) =>
                                updateItem(
                                  item.rowId,
                                  "taxPercent",
                                  Math.max(
                                    0,
                                    toNumber(event.target.value),
                                  ),
                                )
                              }
                            />
                          </label>

                          <label>
                            <span>Cess %</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              disabled={taxType === "non_gst"}
                              value={
                                taxType === "non_gst"
                                  ? 0
                                  : item.cessPercent
                              }
                              onChange={(event) =>
                                updateItem(
                                  item.rowId,
                                  "cessPercent",
                                  Math.max(
                                    0,
                                    toNumber(event.target.value),
                                  ),
                                )
                              }
                            />
                          </label>
                        </div>

                        {item.productId &&
                          !item.variantId &&
                          (item.size || item.color) && (
                            <div className="ncsNewVariantMessage">
                              New size/colour variant will be created under
                              this product.
                            </div>
                          )}
                      </section>

                      <section className="ncsPurchaseRowSection ncsOnlineSection">
                        <div className="ncsOnlineHeader">
                          <h3>Online Sale</h3>

                          <label className="ncsToggle">
                            <input
                              type="checkbox"
                              checked={item.sellOnline}
                              onChange={(event) => {
                                const checked =
                                  event.target.checked;

                                updateItem(
                                  item.rowId,
                                  "sellOnline",
                                  checked,
                                );

                                updateItem(
                                  item.rowId,
                                  "onlineQuantity",
                                  checked
                                    ? Math.min(
                                        Math.max(
                                          1,
                                          item.onlineQuantity,
                                        ),
                                        item.quantity,
                                      )
                                    : 0,
                                );
                              }}
                            />
                            <span>Sell Online</span>
                          </label>
                        </div>

                        {item.sellOnline ? (
                          <div className="ncsPurchaseInnerGrid two">
                            <label>
                              <span>Online Quantity</span>
                              <input
                                type="number"
                                min="1"
                                max={item.quantity}
                                value={item.onlineQuantity || ""}
                                onChange={(event) =>
                                  updateItem(
                                    item.rowId,
                                    "onlineQuantity",
                                    Math.min(
                                      item.quantity,
                                      Math.max(
                                        0,
                                        Math.floor(
                                          toNumber(event.target.value),
                                        ),
                                      ),
                                    ),
                                  )
                                }
                              />
                            </label>

                            <label>
                              <span>Online Selling Price</span>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={item.onlineSellingPrice || ""}
                                onChange={(event) =>
                                  updateItem(
                                    item.rowId,
                                    "onlineSellingPrice",
                                    Math.max(
                                      0,
                                      toNumber(event.target.value),
                                    ),
                                  )
                                }
                                placeholder="Required"
                              />
                            </label>
                          </div>
                        ) : (
                          <div className="ncsOfflineNote">
                            Local POS only. Selling price is not saved.
                            Barcode scan will use MRP during billing.
                          </div>
                        )}

                        <div className="ncsPurchaseRowTotal">
                          <div>
                            <span>Net Purchase</span>
                            <small>
                              {formatCurrency(netPurchasePrice)} ×{" "}
                              {item.quantity}
                            </small>
                          </div>
                          <strong>{formatCurrency(lineTotal)}</strong>
                        </div>
                      </section>
                    </div>

                    <button
                      type="button"
                      className="ncsAddNextRowButton"
                      onClick={addBlankItem}
                    >
                      + Add Next Product Row
                    </button>
                  </article>
                );
              })}
            </div>

            <div className="ncsItemHelp">
              <strong>How matching works:</strong> Supplier ఎవరు
              అయినా same Brand + Product Name + Size + Colour match
              అయితే అదే existing variant stockలో quantity add
              అవుతుంది. Different shirt modelsకు Auto Design Code వేరు.
              ఒకే designలో M/L/XL rowsకు Duplicate button వాడితే
              same parent product కింద separate size barcodes create అవుతాయి.
            </div>
          </article>
        </section>

        <aside className="ncsSummary">
          <header>
            <span>STEP 3</span>
            <h2>Payment & Summary</h2>
          </header>

          <div className="ncsSummaryBody">
            <div className="ncsChargeGrid">
              <label>
                <span>Discount</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discountAmount || ""}
                  onChange={(event) =>
                    setDiscountAmount(
                      Math.max(
                        0,
                        toNumber(event.target.value),
                      ),
                    )
                  }
                />
              </label>

              <label>
                <span>Transport (My Expense)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={transportCharge || ""}
                  onChange={(event) =>
                    setTransportCharge(
                      Math.max(
                        0,
                        toNumber(event.target.value),
                      ),
                    )
                  }
                />
              </label>

              <label>
                <span>Other Charge (Supplier Bill)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={otherCharge || ""}
                  onChange={(event) =>
                    setOtherCharge(
                      Math.max(
                        0,
                        toNumber(event.target.value),
                      ),
                    )
                  }
                />
              </label>
            </div>

            <div className="ncsTransportExpenseNote">
              Transport is saved under Daily Expenses and is not
              added to supplier bill, supplier due or outstanding.
              Other Charge remains part of the supplier bill.
            </div>

            <div className="ncsTotals">
              <p>
                <span>Subtotal</span>
                <strong>{formatCurrency(subtotal)}</strong>
              </p>

              {taxType === "intra_state" && (
                <>
                  <p>
                    <span>CGST</span>
                    <strong>
                      {formatCurrency(cgstAmount)}
                    </strong>
                  </p>
                  <p>
                    <span>SGST</span>
                    <strong>
                      {formatCurrency(sgstAmount)}
                    </strong>
                  </p>
                </>
              )}

              {taxType === "inter_state" && (
                <p>
                  <span>IGST</span>
                  <strong>
                    {formatCurrency(igstAmount)}
                  </strong>
                </p>
              )}

              <p>
                <span>Cess</span>
                <strong>{formatCurrency(cessAmount)}</strong>
              </p>

              <p>
                <span>Discount</span>
                <strong>
                  − {formatCurrency(discountAmount)}
                </strong>
              </p>

              <p>
                <span>Other Charge in Supplier Bill</span>
                <strong>{formatCurrency(otherCharge)}</strong>
              </p>

              <p>
                <span>Transport Expense</span>
                <strong>{formatCurrency(transportCharge)}</strong>
              </p>

              <p className="ncsGrandTotal">
                <span>Supplier Bill Total</span>
                <strong>{formatCurrency(totalAmount)}</strong>
              </p>

              <p className="ncsCashOutflowTotal">
                <span>Total Cash Outflow</span>
                <strong>{formatCurrency(totalCashOutflow)}</strong>
              </p>
            </div>

            <div className="ncsPaymentsHeader">
              <div>
                <span>PAYMENT BREAKDOWN</span>
                <strong>
                  Cash + UPI + Bank + Credit supported
                </strong>
              </div>

              <button
                type="button"
                onClick={addPaymentRow}
              >
                + Add Payment
              </button>
            </div>

            <div className="ncsPayments">
              {payments.map((payment) => (
                <article key={payment.id}>
                  <select
                    value={payment.method}
                    onChange={(event) =>
                      updatePayment(
                        payment.id,
                        "method",
                        event.target
                          .value as PaymentMethod,
                      )
                    }
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="card">Card</option>
                    <option value="bank_transfer">
                      Bank Transfer
                    </option>
                    <option value="other">Other</option>
                  </select>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={payment.amount || ""}
                    onChange={(event) =>
                      updatePayment(
                        payment.id,
                        "amount",
                        Math.max(
                          0,
                          toNumber(event.target.value),
                        ),
                      )
                    }
                    placeholder="Amount"
                  />

                  <input
                    value={payment.reference}
                    onChange={(event) =>
                      updatePayment(
                        payment.id,
                        "reference",
                        event.target.value,
                      )
                    }
                    placeholder="Reference optional"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      removePaymentRow(payment.id)
                    }
                  >
                    ×
                  </button>
                </article>
              ))}
            </div>

            <div className="ncsPaymentSummary">
              <p>
                <span>Paid Now</span>
                <strong>{formatCurrency(safePaid)}</strong>
              </p>
              <p>
                <span>Current Purchase Due</span>
                <strong>
                  {formatCurrency(currentPurchaseDue)}
                </strong>
              </p>
              <p>
                <span>Previous Supplier Due</span>
                <strong>
                  {formatCurrency(previousSupplierBalance)}
                </strong>
              </p>
              <p className="ncsOutstanding">
                <span>Total Supplier Outstanding</span>
                <strong>
                  {formatCurrency(closingSupplierBalance)}
                </strong>
              </p>
            </div>

            <label className="ncsNotes">
              <span>Notes</span>
              <textarea
                value={notes}
                onChange={(event) =>
                  setNotes(event.target.value)
                }
                placeholder="Purchase, transport or credit notes"
              />
            </label>

            <button
              type="submit"
              className="ncsCompleteButton"
              disabled={
                saving ||
                items.filter((item) =>
                  item.productName.trim(),
                ).length === 0
              }
            >
              <span>{saving ? "…" : "✓"}</span>
              <div>
                <strong>
                  {saving
                    ? "Saving Purchase..."
                    : "Complete Purchase"}
                </strong>
                <small>{formatCurrency(totalAmount)}</small>
              </div>
              <b>→</b>
            </button>

            <small className="ncsSafetyNote">
              Stock, online quantity, purchase history and
              supplier balance save together in one database
              transaction.
            </small>
          </div>
        </aside>
      </form>

      {successPurchase && (
        <div className="ncsModalOverlay">
          <section className="ncsSuccessModal">
            <div className="ncsSuccessIcon">✓</div>
            <span>PURCHASE COMPLETED</span>
            <h2>{successPurchase.purchase_number}</h2>
            <p>
              {successPurchase.purchase_number?.startsWith(
                "OFF-PUR-",
              )
                ? "Purchase saved safely on this device. Stock and supplier balance will sync automatically when internet returns."
                : "Stock, supplier ledger and online availability were updated successfully."}
            </p>

            <div className="ncsSuccessGrid">
              <div>
                <span>Total</span>
                <strong>
                  {formatCurrency(
                    toNumber(successPurchase.total_amount),
                  )}
                </strong>
              </div>

              <div>
                <span>Paid</span>
                <strong>
                  {formatCurrency(
                    toNumber(successPurchase.paid_amount),
                  )}
                </strong>
              </div>

              <div>
                <span>Current Due</span>
                <strong>
                  {formatCurrency(
                    toNumber(successPurchase.due_amount),
                  )}
                </strong>
              </div>

              <div>
                <span>Total Outstanding</span>
                <strong>
                  {formatCurrency(
                    toNumber(
                      successPurchase.closing_supplier_balance,
                    ),
                  )}
                </strong>
              </div>
            </div>

            <div className="ncsSuccessActions">
              <button
                type="button"
                onClick={() =>
                  setSuccessPurchase(null)
                }
              >
                New Purchase
              </button>

              {!successPurchase.purchase_number?.startsWith("OFF-PUR-") ? (
                <a
                  className="ncsSuccessBarcodeButton"
                  href="/admin/barcodes"
                  title="Open the barcode page to print labels for this completed purchase"
                >
                  ▦ Print Barcodes
                </a>
              ) : (
                <button
                  type="button"
                  className="ncsSuccessBarcodeButton isDisabled"
                  disabled
                  title="Sync this offline purchase first, then print its barcodes"
                >
                  ▦ Print After Sync
                </button>
              )}

              <a href="/admin/purchase-history">
                View Purchase History
              </a>
            </div>
          </section>
        </div>
      )}

      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        .ncsPurchasePage {
          min-height: 100vh;
          padding: 24px;
          background:
            radial-gradient(
              circle at 8% 0%,
              rgba(212, 175, 55, 0.13),
              transparent 25%
            ),
            ${IVORY};
          color: ${CHARCOAL};
          font-family: Poppins, Inter, Arial, sans-serif;
        }

        .ncsPurchaseNetworkBar {
          position: sticky;
          z-index: 90;
          top: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          margin: -24px -24px 18px;
          padding: 12px 24px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.2);
          color: #ffffff;
          box-shadow: 0 10px 26px rgba(3, 21, 63, 0.18);
        }

        .ncsPurchaseNetworkBar.online {
          background: linear-gradient(135deg, #0f7a3d, #16a05a);
        }

        .ncsPurchaseNetworkBar.offline {
          background: linear-gradient(135deg, #8a4b00, #c56f00);
        }

        .ncsPurchaseNetworkBar > div {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .ncsPurchaseNetworkBar strong,
        .ncsPurchaseNetworkBar span {
          font-size: 12px;
          font-weight: 900;
        }

        .ncsPurchaseNetworkDot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: #ffffff;
          box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.18);
        }

        .ncsPurchaseNetworkBar button {
          min-height: 34px;
          padding: 0 13px;
          border: 1px solid rgba(255, 255, 255, 0.72);
          border-radius: 9px;
          background: rgba(255, 255, 255, 0.12);
          color: #ffffff;
          font-weight: 900;
          cursor: pointer;
        }

        .ncsPurchaseNetworkBar button:disabled {
          opacity: 0.65;
          cursor: wait;
        }

        .ncsHero {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 18px;
          padding: 22px 24px;
          border: 1px solid rgba(212, 175, 55, 0.38);
          border-radius: 22px;
          background:
            radial-gradient(
              circle at 90% 0%,
              rgba(212, 175, 55, 0.25),
              transparent 32%
            ),
            linear-gradient(135deg, ${DEEP_BLUE}, ${ROYAL_BLUE});
          color: #ffffff;
          box-shadow: 0 18px 45px rgba(3, 21, 63, 0.18);
        }

        .ncsHero > div > span,
        .ncsCardHeader span,
        .ncsSummary > header span,
        .ncsPaymentsHeader span,
        .ncsSuccessModal > span {
          color: ${GOLD};
          font-size: 9px;
          font-weight: 950;
          letter-spacing: 1.2px;
        }

        .ncsHero h1 {
          margin: 5px 0 0;
          font-size: 32px;
          font-weight: 950;
        }

        .ncsHero p {
          max-width: 760px;
          margin: 7px 0 0;
          color: rgba(255, 255, 255, 0.72);
          font-size: 12px;
          line-height: 1.6;
        }

        .ncsHeroActions {
          display: flex;
          gap: 9px;
        }

        .ncsHeroActions button,
        .ncsHeroActions a {
          min-height: 43px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0 14px;
          border: 1px solid ${GOLD};
          border-radius: 11px;
          background: ${GOLD};
          color: ${ROYAL_BLUE};
          font-size: 10px;
          font-weight: 900;
          text-decoration: none;
          cursor: pointer;
        }

        .ncsHeroActions a {
          background: transparent;
          color: #ffffff;
        }

        .ncsPurchaseLayout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(340px, 390px);
          gap: 18px;
          align-items: start;
        }

        .ncsPurchaseMain {
          min-width: 0;
          display: grid;
          gap: 16px;
        }

        .ncsCard,
        .ncsSummary {
          border: 1px solid rgba(10, 46, 115, 0.1);
          border-radius: 20px;
          background: #ffffff;
          box-shadow: 0 12px 32px rgba(3, 21, 63, 0.08);
        }

        .ncsCard {
          padding: 18px;
        }

        .ncsCardHeader {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 14px;
          margin-bottom: 15px;
        }

        .ncsCardHeader h2,
        .ncsSummary h2 {
          margin: 4px 0 0;
          color: ${ROYAL_BLUE};
          font-size: 19px;
        }

        .ncsCardHeader p {
          margin: 5px 0 0;
          color: #7d8797;
          font-size: 10px;
        }

        .ncsPrimarySmall,
        .ncsSecondaryButton {
          min-height: 38px;
          padding: 0 12px;
          border: 1px solid ${GOLD};
          border-radius: 9px;
          background: ${ROYAL_BLUE};
          color: #ffffff;
          font-size: 9px;
          font-weight: 900;
          cursor: pointer;
        }

        .ncsSecondaryButton {
          background: white;
          color: ${ROYAL_BLUE};
        }

        .ncsBrandEditHint {
          display: block;
          margin-top: 5px;
          color: #7d8797;
          font-size: 7.5px;
          font-weight: 700;
          line-height: 1.4;
        }

        .ncsDesignCodeRow {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 8px;
          align-items: center;
        }

        .ncsDesignCodeRow input {
          background: #f3f6fb !important;
          color: ${ROYAL_BLUE} !important;
          font-weight: 900 !important;
          letter-spacing: 0.4px;
        }

        .ncsDesignCodeRow button {
          min-height: 44px;
          padding: 0 12px;
          border: 1px solid ${GOLD};
          border-radius: 10px;
          background: ${ROYAL_BLUE};
          color: #ffffff;
          font-size: 9px;
          font-weight: 900;
          cursor: pointer;
        }

        .barcodeModeField {
          grid-column: 1 / -1;
        }

        .barcodeModeField select {
          width: 100%;
          min-height: 44px;
          padding: 0 11px;
          border: 1px solid #dfe4eb;
          border-radius: 10px;
          outline: none;
          background: #ffffff;
          color: ${ROYAL_BLUE};
          font: inherit;
          font-size: 10px;
          font-weight: 850;
        }

        .barcodeModeField select:focus {
          border-color: ${GOLD};
          box-shadow: 0 0 0 3px rgba(212, 175, 55, 0.12);
        }

        .individualCodePreview {
          grid-column: 1 / -1;
          padding: 10px;
          border: 1px solid rgba(10, 46, 115, 0.18);
          border-radius: 9px;
          background: #eef4ff;
          color: ${ROYAL_BLUE};
          font-size: 9px;
          font-weight: 850;
          line-height: 1.45;
        }

        .barcodeIdentityNote {
          grid-column: 1 / -1;
          margin: 2px 0 0;
          padding: 9px 10px;
          border: 1px solid rgba(212, 175, 55, 0.34);
          border-radius: 9px;
          background: #fffaf0;
          color: #705708;
          font-size: 8px;
          font-weight: 750;
          line-height: 1.5;
        }

        label {
          min-width: 0;
        }

        label > span,
        .ncsChargeGrid span,
        .ncsNotes span {
          display: block;
          margin-bottom: 6px;
          color: #667085;
          font-size: 9px;
          font-weight: 850;
        }

        input,
        select,
        textarea {
          width: 100%;
          min-height: 42px;
          padding: 0 10px;
          border: 1px solid #dbe1e9;
          border-radius: 10px;
          outline: none;
          background: #ffffff;
          color: #344054;
          font: inherit;
          font-size: 10px;
          font-weight: 650;
        }

        textarea {
          min-height: 82px;
          padding: 10px;
          resize: vertical;
        }

        input:focus,
        select:focus,
        textarea:focus {
          border-color: ${GOLD};
          box-shadow: 0 0 0 3px rgba(212, 175, 55, 0.12);
        }

        .ncsSupplierSearchWrap,
        .ncsProductSearchWrap {
          position: relative;
          margin-bottom: 14px;
        }

        .ncsDropdown {
          position: absolute;
          z-index: 40;
          top: calc(100% + 5px);
          left: 0;
          right: 0;
          max-height: 310px;
          overflow-y: auto;
          border: 1px solid #dfe4eb;
          border-radius: 12px;
          background: white;
          box-shadow: 0 18px 38px rgba(3, 21, 63, 0.18);
        }

        .ncsDropdown button {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 11px;
          border: 0;
          border-bottom: 1px solid #eef1f5;
          background: white;
          text-align: left;
          cursor: pointer;
        }

        .ncsDropdown button:hover {
          background: #f7f9fc;
        }

        .ncsDropdown strong,
        .ncsDropdown span,
        .ncsDropdown small {
          display: block;
        }

        .ncsDropdown strong {
          color: ${ROYAL_BLUE};
          font-size: 10px;
        }

        .ncsDropdown span,
        .ncsDropdown small {
          margin-top: 3px;
          color: #8a93a0;
          font-size: 8px;
        }

        .ncsDropdownMessage {
          padding: 14px;
          color: #667085;
          font-size: 10px;
        }

        .ncsProductThumb {
          width: 44px;
          height: 44px;
          flex: 0 0 44px;
          overflow: hidden;
          display: grid;
          place-items: center;
          border-radius: 9px;
          background: ${ROYAL_BLUE};
          color: ${GOLD};
          font-size: 9px;
          font-weight: 900;
        }

        .ncsProductThumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .ncsSupplierGrid,
        .ncsInvoiceGrid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }

        .ncsInvoiceGrid {
          grid-template-columns: repeat(4, minmax(0, 1fr));
          margin-top: 12px;
        }

        .ncsSameInvoiceBanner {
          margin-top: 12px;
          display: grid;
          grid-template-columns: 42px minmax(0, 1fr) auto;
          align-items: center;
          gap: 12px;
          padding: 12px 14px;
          border: 1px solid rgba(14, 116, 144, 0.22);
          border-radius: 14px;
          background: linear-gradient(135deg, #effcff, #f6fffb);
          box-shadow: 0 12px 26px rgba(14, 116, 144, 0.08);
        }

        .ncsSameInvoiceBanner.matched {
          border-color: rgba(16, 185, 129, 0.28);
          background: linear-gradient(135deg, #ecfdf5, #f0fdfa);
        }

        .ncsSameInvoiceBanner.separate {
          border-color: rgba(245, 158, 11, 0.28);
          background: linear-gradient(135deg, #fffbeb, #fff7ed);
        }

        .ncsSameInvoiceBanner.checking {
          grid-template-columns: 42px minmax(0, 1fr);
          border-color: rgba(59, 130, 246, 0.22);
          background: linear-gradient(135deg, #eff6ff, #f8fafc);
        }

        .ncsSameInvoiceIcon {
          width: 42px;
          height: 42px;
          display: grid;
          place-items: center;
          border-radius: 12px;
          background: ${ROYAL_BLUE};
          color: #fff;
          font-size: 18px;
          font-weight: 950;
        }

        .ncsSameInvoiceContent,
        .ncsSameInvoiceBanner > div:nth-child(2) {
          min-width: 0;
        }

        .ncsSameInvoiceBanner span,
        .ncsSameInvoiceBanner strong,
        .ncsSameInvoiceBanner p {
          display: block;
          margin: 0;
        }

        .ncsSameInvoiceBanner span {
          color: #0f766e;
          font-size: 8px;
          font-weight: 950;
          letter-spacing: .05em;
        }

        .ncsSameInvoiceBanner strong {
          margin-top: 3px;
          color: ${DEEP_BLUE};
          font-size: 13px;
          font-weight: 950;
        }

        .ncsSameInvoiceBanner p {
          margin-top: 4px;
          color: #64748b;
          font-size: 10px;
          font-weight: 700;
          line-height: 1.45;
        }

        .ncsSameInvoiceModeButton {
          min-height: 38px;
          padding: 0 13px;
          border: 0;
          border-radius: 10px;
          background: ${DEEP_BLUE};
          color: #fff;
          font-size: 9px;
          font-weight: 900;
          cursor: pointer;
          white-space: nowrap;
        }

        .ncsSupplierBalanceStrip {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 9px;
          margin-top: 12px;
        }

        .ncsSupplierBalanceStrip > div {
          padding: 12px;
          border: 1px solid rgba(212, 175, 55, 0.22);
          border-radius: 12px;
          background: linear-gradient(135deg, #f9fbff, #fffaf0);
        }

        .ncsSupplierBalanceStrip span,
        .ncsSupplierBalanceStrip strong {
          display: block;
        }

        .ncsSupplierBalanceStrip span {
          color: #8a93a0;
          font-size: 8px;
          font-weight: 800;
        }

        .ncsSupplierBalanceStrip strong {
          margin-top: 5px;
          color: ${ROYAL_BLUE};
          font-size: 15px;
        }

        .ncsPurchaseRows {
          display: grid;
          gap: 14px;
        }

        .ncsPurchaseRowCard {
          overflow: hidden;
          border: 1px solid #dfe4eb;
          border-radius: 16px;
          background: #ffffff;
          box-shadow: 0 8px 22px rgba(3, 21, 63, 0.06);
        }

        .ncsPurchaseRowHeader {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 14px;
          border-bottom: 1px solid #e8ecf2;
          background: linear-gradient(135deg, #f7f9fc, #fffaf0);
        }

        .ncsPurchaseRowTitle {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .ncsPurchaseRowTitle > span {
          display: grid;
          width: 30px;
          height: 30px;
          flex: 0 0 30px;
          place-items: center;
          border-radius: 50%;
          background: ${ROYAL_BLUE};
          color: ${GOLD};
          font-size: 11px;
          font-weight: 950;
        }

        .ncsPurchaseRowTitle strong,
        .ncsPurchaseRowTitle small {
          display: block;
        }

        .ncsPurchaseRowTitle strong {
          color: ${ROYAL_BLUE};
          font-size: 12px;
        }

        .ncsPurchaseRowTitle small {
          margin-top: 3px;
          color: #8a93a0;
          font-size: 8px;
        }

        .ncsPurchaseRowActions {
          display: flex;
          gap: 7px;
        }

        .ncsPurchaseRowActions button {
          min-height: 34px;
          padding: 0 10px;
          border: 1px solid #d0d5dd;
          border-radius: 8px;
          background: white;
          color: ${ROYAL_BLUE};
          font-size: 8px;
          font-weight: 850;
          cursor: pointer;
        }

        .ncsPurchaseRowActions .danger {
          border-color: #f3b7b2;
          background: #fff6f5;
          color: #b42318;
        }

        .ncsPurchaseRowGrid {
          display: grid;
          grid-template-columns:
            minmax(270px, 0.82fr)
            minmax(0, 1.5fr);
          gap: 14px;
          padding: 14px;
        }

        .ncsOnlineSection {
          grid-column: 1 / -1;
        }

        .ncsPurchaseRowSection {
          min-width: 0;
          padding: 12px;
          border: 1px solid #edf0f4;
          border-radius: 12px;
          background: #fbfcfe;
        }

        .ncsPurchaseRowSection h3 {
          margin: 0 0 10px;
          color: ${ROYAL_BLUE};
          font-size: 10px;
          font-weight: 900;
        }

        .ncsPurchaseRowSection label {
          display: block;
          margin-bottom: 8px;
        }

        .ncsPurchaseRowSection input {
          min-height: 44px;
          padding: 0 11px;
          font-size: 10px;
          font-weight: 750;
        }

        .ncsPricingGrid {
          display: grid;
          grid-template-columns:
            repeat(3, minmax(0, 1fr));
          gap: 10px;
          align-items: end;
        }

        .ncsPricingGrid label {
          min-width: 0;
        }

        .ncsPricingGrid label > span {
          min-height: 24px;
          display: flex;
          align-items: flex-end;
          line-height: 1.25;
        }

        .ncsPricingGrid input {
          width: 100%;
          min-width: 0;
        }

        .ncsPricingGrid label:nth-child(4),
        .ncsPricingGrid label:nth-child(5) {
          grid-column: span 1;
        }

        .ncsLandedCostInput {
          border: 1px solid #16A34A !important;
          background: #F0FDF4 !important;
          color: #166534 !important;
          font-size: 12px !important;
          font-weight: 950 !important;
        }

        .ncsTransportExpenseNote {
          margin: 12px 0;
          padding: 10px 12px;
          border: 1px solid #BFDBFE;
          border-radius: 10px;
          background: #EFF6FF;
          color: #1E3A8A;
          font-size: 9px;
          font-weight: 800;
          line-height: 1.5;
        }

        .ncsCashOutflowTotal {
          margin-top: 8px !important;
          padding-top: 10px !important;
          border-top: 1px dashed rgba(10, 46, 115, 0.2);
        }

        .ncsCashOutflowTotal strong {
          color: #B42318 !important;
          font-size: 15px !important;
        }

        .ncsCalculatedInput {
          border: 1px solid ${GOLD} !important;
          background: linear-gradient(
            135deg,
            #eef4ff,
            #fff9e8
          ) !important;
          color: ${ROYAL_BLUE} !important;
          font-size: 12px !important;
          font-weight: 950 !important;
          box-shadow: inset 0 0 0 1px rgba(212, 175, 55, 0.08);
        }

        .ncsItemDiscountNote {
          margin: 2px 0 9px;
          padding: 9px 10px;
          border: 1px solid rgba(212, 175, 55, 0.42);
          border-radius: 9px;
          background: #fffaf0;
          color: #7a5b00;
          font-size: 8px;
          line-height: 1.5;
        }

        .ncsRowProductSearch {
          position: relative;
          z-index: 6;
        }

        .ncsRowProductDropdown {
          position: absolute;
          z-index: 80;
          top: calc(100% - 3px);
          left: 0;
          right: 0;
          max-height: 260px;
          overflow-y: auto;
          border: 1px solid #dfe4eb;
          border-radius: 11px;
          background: #ffffff;
          box-shadow: 0 18px 36px rgba(3, 21, 63, 0.2);
        }

        .ncsRowProductDropdown button {
          width: 100%;
          display: block;
          padding: 10px 11px;
          border: 0;
          border-bottom: 1px solid #eef1f5;
          background: #ffffff;
          text-align: left;
          cursor: pointer;
        }

        .ncsRowProductDropdown .ncsUseNewDesignOption {
          position: sticky;
          top: 0;
          z-index: 2;
          border-bottom: 2px solid rgba(212, 175, 55, 0.55);
          background:
            linear-gradient(
              135deg,
              rgba(10, 46, 115, 0.98),
              rgba(3, 21, 63, 0.98)
            );
        }

        .ncsRowProductDropdown .ncsUseNewDesignOption strong {
          color: #ffffff;
        }

        .ncsRowProductDropdown .ncsUseNewDesignOption span {
          color: rgba(255, 255, 255, 0.78);
        }

        .ncsRowProductDropdown .ncsUseNewDesignOption small {
          color: #f6d676;
        }

        .ncsRowProductDropdown button:hover {
          background: #f7f9fc;
        }

        .ncsRowProductDropdown strong,
        .ncsRowProductDropdown span,
        .ncsRowProductDropdown small {
          display: block;
        }

        .ncsRowProductDropdown strong {
          color: ${ROYAL_BLUE};
          font-size: 10px;
        }

        .ncsRowProductDropdown span,
        .ncsRowProductDropdown small {
          margin-top: 3px;
          color: #7d8797;
          font-size: 8px;
        }

        .ncsPurchaseInnerGrid {
          display: grid;
          gap: 7px;
        }

        .ncsPurchaseInnerGrid.two {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .ncsPurchaseInnerGrid.three {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }

        .ncsNewVariantMessage,
        .ncsOfflineNote {
          margin-top: 6px;
          padding: 9px 10px;
          border-radius: 9px;
          font-size: 8px;
          line-height: 1.45;
        }

        .ncsNewVariantMessage {
          border: 1px solid #fedf89;
          background: #fffaeb;
          color: #b54708;
        }

        .ncsOfflineNote {
          border: 1px solid #b8d8ff;
          background: #eff7ff;
          color: #175cd3;
        }

        .ncsOnlineSection {
          background: linear-gradient(180deg, #f9fbff, #fffaf0);
        }

        .ncsOnlineHeader {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 8px;
        }

        .ncsOnlineHeader h3 {
          margin: 0;
        }

        .ncsToggle {
          display: flex;
          align-items: center;
          gap: 6px;
          margin: 0;
        }

        .ncsToggle input {
          width: 16px;
          height: 16px;
          min-height: auto;
          margin: 0;
        }

        .ncsToggle span {
          margin: 0;
          color: ${ROYAL_BLUE};
          font-size: 8px;
          font-weight: 850;
        }

        .ncsPurchaseRowTotal {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-top: 10px;
          padding: 10px 11px;
          border-radius: 10px;
          background: ${ROYAL_BLUE};
          color: white;
        }

        .ncsPurchaseRowTotal span,
        .ncsPurchaseRowTotal small {
          display: block;
        }

        .ncsPurchaseRowTotal span {
          font-size: 8px;
          font-weight: 800;
        }

        .ncsPurchaseRowTotal small {
          margin-top: 3px;
          color: rgba(255, 255, 255, 0.72);
          font-size: 8px;
        }

        .ncsPurchaseRowTotal strong {
          color: ${GOLD};
          font-size: 14px;
        }

        .ncsAddNextRowButton {
          width: calc(100% - 28px);
          min-height: 38px;
          margin: 0 14px 14px;
          border: 1px dashed ${GOLD};
          border-radius: 10px;
          background: #fffdf6;
          color: ${ROYAL_BLUE};
          font-size: 9px;
          font-weight: 900;
          cursor: pointer;
        }

        .ncsItemHelp {
          margin-top: 11px;
          padding: 11px 12px;
          border: 1px solid #b8d8ff;
          border-radius: 11px;
          background: #eff7ff;
          color: #174d89;
          font-size: 9px;
          line-height: 1.55;
        }

        .ncsSummary {
          position: sticky;
          top: 18px;
          overflow: hidden;
        }

        .ncsSummary > header {
          padding: 18px;
          background: linear-gradient(135deg, ${DEEP_BLUE}, ${ROYAL_BLUE});
          color: #ffffff;
        }

        .ncsSummary > header h2 {
          color: #ffffff;
        }

        .ncsSummaryBody {
          padding: 16px;
        }

        .ncsChargeGrid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
        }

        .ncsTotals {
          margin-top: 13px;
          padding: 12px;
          border-radius: 12px;
          background: #f7f9fc;
        }

        .ncsTotals p,
        .ncsPaymentSummary p {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin: 0;
          padding: 7px 0;
          border-bottom: 1px solid #e7ebf0;
          color: #667085;
          font-size: 9px;
        }

        .ncsTotals strong,
        .ncsPaymentSummary strong {
          color: #344054;
        }

        .ncsGrandTotal {
          margin-top: 5px !important;
          padding-top: 10px !important;
          color: ${ROYAL_BLUE} !important;
          font-size: 12px !important;
          font-weight: 900;
        }

        .ncsGrandTotal strong {
          color: ${ROYAL_BLUE};
          font-size: 16px;
        }

        .ncsPaymentsHeader {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-top: 15px;
        }

        .ncsPaymentsHeader strong {
          display: block;
          margin-top: 3px;
          color: #667085;
          font-size: 8px;
        }

        .ncsPaymentsHeader button {
          min-height: 32px;
          padding: 0 9px;
          border: 1px solid ${GOLD};
          border-radius: 8px;
          background: ${ROYAL_BLUE};
          color: white;
          font-size: 8px;
          font-weight: 850;
          cursor: pointer;
        }

        .ncsPayments {
          display: grid;
          gap: 7px;
          margin-top: 9px;
        }

        .ncsPayments article {
          display: grid;
          grid-template-columns: 100px 90px minmax(0, 1fr) 31px;
          gap: 6px;
        }

        .ncsPayments input,
        .ncsPayments select {
          min-height: 36px;
          font-size: 8px;
        }

        .ncsPayments article button {
          width: 31px;
          height: 36px;
          border: 1px solid #f3b7b2;
          border-radius: 8px;
          background: #fff6f5;
          color: #b42318;
          cursor: pointer;
        }

        .ncsPaymentSummary {
          margin-top: 12px;
          padding: 11px;
          border: 1px solid rgba(212, 175, 55, 0.25);
          border-radius: 12px;
          background: #fffaf0;
        }

        .ncsOutstanding {
          color: ${ROYAL_BLUE} !important;
          font-size: 11px !important;
          font-weight: 900;
        }

        .ncsOutstanding strong {
          color: #b42318;
          font-size: 14px;
        }

        .ncsNotes {
          display: block;
          margin-top: 13px;
        }

        .ncsCompleteButton {
          width: 100%;
          min-height: 60px;
          display: grid;
          grid-template-columns: 32px 1fr 20px;
          align-items: center;
          gap: 9px;
          margin-top: 14px;
          padding: 10px 13px;
          border: 1px solid ${GOLD};
          border-radius: 13px;
          background: linear-gradient(135deg, ${ROYAL_BLUE}, ${DEEP_BLUE});
          color: white;
          cursor: pointer;
        }

        .ncsCompleteButton:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .ncsCompleteButton > span {
          display: grid;
          width: 30px;
          height: 30px;
          place-items: center;
          border-radius: 50%;
          background: ${GOLD};
          color: ${ROYAL_BLUE};
          font-weight: 950;
        }

        .ncsCompleteButton div {
          text-align: left;
        }

        .ncsCompleteButton strong,
        .ncsCompleteButton small {
          display: block;
        }

        .ncsCompleteButton strong {
          font-size: 11px;
        }

        .ncsCompleteButton small {
          margin-top: 2px;
          color: ${GOLD};
          font-size: 9px;
        }

        .ncsSafetyNote {
          display: block;
          margin-top: 8px;
          color: #8a93a0;
          font-size: 7px;
          line-height: 1.5;
          text-align: center;
        }

        .ncsNotice {
          position: fixed;
          z-index: 1000;
          top: 18px;
          right: 18px;
          width: min(390px, calc(100vw - 36px));
          display: flex;
          gap: 10px;
          padding: 13px 14px;
          border-radius: 12px;
          box-shadow: 0 18px 38px rgba(3, 21, 63, 0.2);
        }

        .ncsNotice span {
          display: grid;
          width: 24px;
          height: 24px;
          flex: 0 0 24px;
          place-items: center;
          border-radius: 50%;
          font-weight: 900;
        }

        .ncsNotice p {
          margin: 2px 0 0;
          font-size: 10px;
          font-weight: 750;
        }

        .ncsNotice-success {
          border: 1px solid #a6f4c5;
          background: #ecfdf3;
          color: #067647;
        }

        .ncsNotice-error,
        .ncsLoadError {
          border: 1px solid #fecdca;
          background: #fef3f2;
          color: #b42318;
        }

        .ncsNotice-info {
          border: 1px solid #b8d8ff;
          background: #eff7ff;
          color: #175cd3;
        }

        .ncsLoadError {
          margin-bottom: 12px;
          padding: 12px 14px;
          border-radius: 10px;
          font-size: 10px;
        }

        .ncsModalOverlay {
          position: fixed;
          z-index: 1200;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 18px;
          background: rgba(3, 21, 63, 0.72);
        }

        .ncsSuccessModal {
          width: min(560px, 100%);
          padding: 25px;
          border: 1px solid rgba(212, 175, 55, 0.5);
          border-radius: 22px;
          background: white;
          text-align: center;
          box-shadow: 0 28px 70px rgba(3, 21, 63, 0.3);
        }

        .ncsSuccessIcon {
          width: 62px;
          height: 62px;
          display: grid;
          place-items: center;
          margin: 0 auto 12px;
          border-radius: 50%;
          background: ${ROYAL_BLUE};
          color: ${GOLD};
          font-size: 28px;
          font-weight: 950;
        }

        .ncsSuccessModal h2 {
          margin: 7px 0 0;
          color: ${ROYAL_BLUE};
        }

        .ncsSuccessModal p {
          color: #667085;
          font-size: 10px;
        }

        .ncsSuccessGrid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 9px;
          margin-top: 16px;
        }

        .ncsSuccessGrid > div {
          padding: 12px;
          border-radius: 11px;
          background: #f7f9fc;
        }

        .ncsSuccessGrid span,
        .ncsSuccessGrid strong {
          display: block;
        }

        .ncsSuccessGrid span {
          color: #8a93a0;
          font-size: 8px;
        }

        .ncsSuccessGrid strong {
          margin-top: 5px;
          color: ${ROYAL_BLUE};
          font-size: 14px;
        }

        .ncsSuccessActions {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 9px;
          margin-top: 17px;
        }

        .ncsSuccessActions button,
        .ncsSuccessActions a {
          min-height: 42px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid ${GOLD};
          border-radius: 10px;
          background: ${ROYAL_BLUE};
          color: white;
          font-size: 9px;
          font-weight: 850;
          text-decoration: none;
          cursor: pointer;
        }

        .ncsSuccessActions a {
          background: white;
          color: ${ROYAL_BLUE};
        }

        .ncsSuccessActions .ncsSuccessBarcodeButton {
          border-color: ${GOLD};
          background:
            linear-gradient(135deg, #f4d862, ${GOLD});
          color: ${DEEP_BLUE};
          box-shadow: 0 8px 18px rgba(212, 175, 55, 0.2);
        }

        .ncsSuccessActions .ncsSuccessBarcodeButton.isDisabled {
          opacity: 0.5;
          cursor: not-allowed;
          box-shadow: none;
        }


        /*
         * Desktop purchase item: keep every original option, but arrange
         * the details into two compact horizontal rows.
         */
        @media (min-width: 1180px) {
          .ncsPurchaseRowGrid {
            display: grid;
            grid-template-columns: repeat(12, minmax(0, 1fr));
            gap: 8px;
            padding: 10px 12px 12px;
            align-items: start;
          }

          .ncsPurchaseRowGrid > .ncsPurchaseRowSection:not(.ncsOnlineSection) {
            display: contents;
          }

          .ncsPurchaseRowGrid
            > .ncsPurchaseRowSection:not(.ncsOnlineSection)
            > h3 {
            display: none;
          }

          .ncsPurchaseRowGrid .ncsPurchaseInnerGrid,
          .ncsPurchaseRowGrid .ncsPricingGrid {
            display: contents;
          }

          .ncsPurchaseRowGrid
            > .ncsPurchaseRowSection:not(.ncsOnlineSection)
            label {
            min-width: 0;
            margin: 0;
            grid-column: span 1;
          }

          .ncsPurchaseRowGrid .ncsRowProductSearch {
            grid-column: span 3 !important;
          }

          .ncsPurchaseRowGrid
            .ncsPurchaseInnerGrid.three
            > label.wide {
            grid-column: span 2 !important;
          }

          .ncsPurchaseRowGrid .barcodeModeField {
            grid-column: span 2 !important;
          }

          .ncsPurchaseRowGrid
            > .ncsPurchaseRowSection:not(.ncsOnlineSection)
            label > span {
            min-height: 20px;
            display: flex;
            align-items: flex-end;
            margin-bottom: 3px;
            font-size: 7px;
            line-height: 1.15;
          }

          .ncsPurchaseRowGrid
            > .ncsPurchaseRowSection:not(.ncsOnlineSection)
            input,
          .ncsPurchaseRowGrid
            > .ncsPurchaseRowSection:not(.ncsOnlineSection)
            select {
            min-height: 36px;
            padding: 7px 8px;
            border-radius: 8px;
            font-size: 8px;
          }

          .ncsPurchaseRowGrid .ncsDesignCodeRow {
            display: grid;
            grid-template-columns: minmax(0, 1fr) 68px;
            gap: 5px;
          }

          .ncsPurchaseRowGrid .ncsDesignCodeRow button {
            min-height: 36px;
            padding: 5px;
            font-size: 7px;
          }

          .ncsPurchaseRowGrid .ncsBrandEditHint {
            display: none;
          }

          .ncsPurchaseRowGrid .barcodeIdentityNote,
          .ncsPurchaseRowGrid .individualCodePreview,
          .ncsPurchaseRowGrid .ncsItemDiscountNote,
          .ncsPurchaseRowGrid .ncsNewVariantMessage {
            grid-column: 1 / -1;
            margin: 0;
            padding: 5px 7px;
            font-size: 7px;
            line-height: 1.3;
          }

          .ncsPurchaseRowGrid .ncsOnlineSection {
            grid-column: 1 / -1;
            padding: 8px 10px;
            border-radius: 10px;
          }

          .ncsPurchaseRowGrid .ncsOnlineSection .ncsPurchaseInnerGrid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 180px));
            gap: 8px;
          }

          .ncsPurchaseRowGrid .ncsPurchaseRowTotal {
            margin-top: 6px;
            padding-top: 6px;
          }

          .ncsPurchaseRowCard .ncsPurchaseRowHeader {
            padding: 9px 12px;
          }

          .ncsPurchaseRowCard .ncsAddNextRowButton {
            min-height: 34px;
          }
        }


        .ncsProductSearchHint {
          display: block;
          margin-top: 6px;
          color: #6b7280;
          font-size: 8px;
          font-weight: 700;
        }

        @media (max-width: 1380px) {
          .ncsPurchaseRowGrid {
            grid-template-columns: 1fr;
          }

          .ncsOnlineSection {
            grid-column: auto;
          }

          .ncsPricingGrid {
            grid-template-columns:
              repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 1450px) {
          .ncsPurchaseLayout {
            grid-template-columns: 1fr;
          }

          .ncsSummary {
            position: static;
          }

          .ncsPurchaseRowGrid {
            grid-template-columns: 1fr 1fr;
          }

          .ncsOnlineSection {
            grid-column: 1 / -1;
          }

          .ncsPricingGrid {
            grid-template-columns: repeat(
              3,
              minmax(0, 1fr)
            );
          }
        }

        @media (max-width: 1080px) {
          .ncsPurchaseRowGrid {
            grid-template-columns: 1fr;
          }

          .ncsOnlineSection {
            grid-column: auto;
          }

          .ncsPricingGrid {
            grid-template-columns:
              repeat(2, minmax(0, 1fr));
          }

          .ncsPricingGrid label:last-child {
            grid-column: 1 / -1;
          }

          .ncsOnlineSection {
            grid-column: auto;
          }

          .ncsPricingGrid {
            grid-template-columns: repeat(
              2,
              minmax(0, 1fr)
            );
          }
        }

        @media (max-width: 820px) {
          .ncsPurchaseNetworkBar {
            align-items: flex-start;
            flex-direction: column;
            margin: -14px -9px 16px;
            padding: 11px 13px;
          }

          .ncsPurchaseNetworkBar > div:last-child {
            width: 100%;
            justify-content: space-between;
          }

          .ncsPurchasePage {
            padding: 14px 9px 36px;
          }

          .ncsHero {
            align-items: flex-start;
            flex-direction: column;
          }

          .ncsHeroActions {
            width: 100%;
            display: grid;
            grid-template-columns: 1fr 1fr;
          }

          .ncsSupplierGrid,
          .ncsInvoiceGrid,
          .ncsSupplierBalanceStrip {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 560px) {
          .ncsPurchaseRowHeader {
            align-items: flex-start;
            flex-direction: column;
          }

          .ncsPurchaseRowActions {
            width: 100%;
          }

          .ncsPurchaseRowActions button {
            flex: 1;
          }

          .ncsPurchaseRowGrid,
          .ncsPurchaseInnerGrid.two,
          .ncsPurchaseInnerGrid.three,
          .ncsPricingGrid {
            grid-template-columns: 1fr;
          }

          .ncsHeroActions,
          .ncsSupplierGrid,
          .ncsInvoiceGrid,
          .ncsSupplierBalanceStrip,
          .ncsChargeGrid,
          .ncsSuccessGrid,
          .ncsSuccessActions {
            grid-template-columns: 1fr;
          }

          .ncsCardHeader {
            flex-direction: column;
          }

          .ncsCardHeader button {
            width: 100%;
          }

          .ncsPayments article {
            grid-template-columns: 1fr 1fr;
          }
        }

        .ncsIntelligencePrefillBanner {
          position: relative;
          display: grid;
          grid-template-columns: auto minmax(0, 1fr) auto;
          align-items: center;
          gap: 15px;
          margin: 16px 0;
          padding: 16px 18px;
          overflow: hidden;
          border: 1px solid rgba(212, 175, 55, 0.72);
          border-radius: 18px;
          background:
            radial-gradient(
              circle at 88% 12%,
              rgba(212, 175, 55, 0.2),
              transparent 25%
            ),
            linear-gradient(135deg, #03153f, #0a2e73 65%, #174fa8);
          color: #ffffff;
          box-shadow:
            0 16px 35px rgba(3, 21, 63, 0.2),
            inset 0 1px 0 rgba(255, 255, 255, 0.12);
        }

        .ncsIntelligencePrefillBanner::after {
          content: "";
          position: absolute;
          top: -140%;
          left: -25%;
          width: 30%;
          height: 380%;
          transform: rotate(24deg);
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.32),
            transparent
          );
          animation: ncsIntelligenceBannerShine 5.5s ease-in-out infinite;
          pointer-events: none;
        }

        .ncsIntelligencePrefillIcon {
          position: relative;
          z-index: 2;
          width: 50px;
          height: 50px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(241, 213, 110, 0.7);
          border-radius: 15px;
          background: rgba(212, 175, 55, 0.13);
          font-size: 23px;
          box-shadow: 0 0 22px rgba(212, 175, 55, 0.16);
        }

        .ncsIntelligencePrefillText {
          position: relative;
          z-index: 2;
          min-width: 0;
        }

        .ncsIntelligencePrefillText span,
        .ncsIntelligencePrefillText strong,
        .ncsIntelligencePrefillText p {
          display: block;
        }

        .ncsIntelligencePrefillText span {
          color: #f1d56e;
          font-size: 9px;
          font-weight: 950;
          letter-spacing: 0.9px;
        }

        .ncsIntelligencePrefillText strong {
          margin-top: 4px;
          color: #ffffff;
          font-size: 16px;
          font-weight: 950;
        }

        .ncsIntelligencePrefillText p {
          margin: 4px 0 0;
          color: rgba(255, 255, 255, 0.72);
          font-size: 10px;
          font-weight: 700;
        }

        .ncsIntelligencePrefillActions {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .ncsIntelligencePrefillActions a,
        .ncsIntelligencePrefillActions button {
          min-height: 38px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0 12px;
          border-radius: 10px;
          font: inherit;
          font-size: 9px;
          font-weight: 900;
          text-decoration: none;
          cursor: pointer;
          white-space: nowrap;
        }

        .ncsIntelligencePrefillActions a {
          border: 1px solid #f1d56e;
          background: linear-gradient(135deg, #d4af37, #f1d56e);
          color: #061d4a;
        }

        .ncsIntelligencePrefillActions button {
          border: 1px solid rgba(255, 255, 255, 0.24);
          background: rgba(255, 255, 255, 0.08);
          color: #ffffff;
        }

        @keyframes ncsIntelligenceBannerShine {
          0%,
          68% {
            left: -30%;
            opacity: 0;
          }
          76% {
            opacity: 1;
          }
          90%,
          100% {
            left: 125%;
            opacity: 0;
          }
        }

        @media (max-width: 780px) {
          .ncsIntelligencePrefillBanner {
            grid-template-columns: auto minmax(0, 1fr);
          }

          .ncsIntelligencePrefillActions {
            grid-column: 1 / -1;
            display: grid;
            grid-template-columns: 1fr 1fr;
          }
        }

        @media (max-width: 480px) {
          .ncsIntelligencePrefillBanner {
            padding: 14px;
          }

          .ncsIntelligencePrefillActions {
            grid-template-columns: 1fr;
          }
        }

      `}</style>
    </main>
  );
}