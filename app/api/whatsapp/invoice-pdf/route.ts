import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, PDFPage, PDFString, StandardFonts, rgb } from "pdf-lib";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type InvoiceItem = {
  name?: string;
  quantity?: number | string;
  mrp?: number | string;
  price?: number | string;
  total?: number | string;
  size?: string;
  color?: string;
  barcode?: string;
};

type InvoiceRequest = {
  to?: string;
  sendWhatsApp?: boolean;
  whatsappMode?: "text" | "document" | string;
  customerName?: string;
  customerPhone?: string;
  saleId?: string;
  billNumber?: string;
  billDate?: string;
  paymentMethod?: string;
  subtotal?: number | string;
  discountAmount?: number | string;
  taxAmount?: number | string;
  roundOff?: number | string;
  billAmount?: number | string;
  paidAmount?: number | string;
  dueAmount?: number | string;
  rewardPointsUsed?: number | string;
  rewardDiscount?: number | string;
  rewardPointsEarned?: number | string;
  rewardClosingBalance?: number | string;
  whatsappLanguage?: "en" | "te" | "english" | "telugu" | string;
  items?: InvoiceItem[];
  invoiceStudio?: Record<string, unknown> | null;
  duplicateCopy?: boolean;
};

type MetaErrorResponse = {
  error?: {
    message?: string;
    code?: number;
    error_subcode?: number;
    type?: string;
    fbtrace_id?: string;
    error_user_title?: string;
    error_user_msg?: string;
    error_data?: {
      messaging_product?: string;
      details?: string;
    };
  };
};

type MetaMediaUploadResponse = {
  id?: string;
};

type MetaMessageResponse = {
  messages?: Array<{
    id?: string;
    message_status?: string;
  }>;
  contacts?: Array<{
    input?: string;
    wa_id?: string;
  }>;
};

const BLUE = rgb(10 / 255, 46 / 255, 115 / 255);
const GOLD = rgb(212 / 255, 175 / 255, 55 / 255);
const IVORY = rgb(248 / 255, 244 / 255, 236 / 255);
const CHARCOAL = rgb(44 / 255, 44 / 255, 44 / 255);
const GRAY = rgb(0.45, 0.45, 0.45);

function text(value: unknown, fallback: string): string {
  const cleaned = String(value ?? "")
    .replace(/\r?\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return cleaned || fallback;
}

function amount(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  const parsed = Number(
    String(value ?? "")
      .replace(/₹/g, "")
      .replace(/,/g, "")
      .replace(/[^\d.-]/g, "")
      .trim(),
  );

  return Number.isFinite(parsed) ? parsed : fallback;
}

function money(value: unknown): string {
  return `Rs. ${amount(value).toFixed(2)}`;
}

function templateAmount(value: unknown): string {
  return amount(value).toFixed(2);
}


function formatIndiaDateTime(value: unknown): string {
  const raw = String(value ?? "").trim();
  const date = raw ? new Date(raw) : new Date();

  if (Number.isNaN(date.getTime())) {
    return raw || "-";
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(date);
}

function safeFileName(value: string): string {
  return (
    value
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "NCS-INVOICE"
  );
}

function normalizePhone(value: unknown): string {
  let digits = String(value ?? "").replace(/\D/g, "");

  if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }

  if (digits.length === 10) {
    digits = `91${digits}`;
  }

  return digits;
}

function resolveInvoiceTemplate(languageValue: unknown) {
  const normalized = String(languageValue ?? "")
    .trim()
    .toLowerCase();

  if (
    normalized === "en" ||
    normalized === "english" ||
    normalized === "en_us" ||
    normalized === "en-us"
  ) {
    return {
      templateName:
        process.env.WHATSAPP_INVOICE_TEMPLATE_ENGLISH?.trim() ||
        "new_city_style_invoice_document_v2",
      templateLanguage:
        process.env.WHATSAPP_INVOICE_TEMPLATE_ENGLISH_LANGUAGE?.trim() ||
        "en_US",
      selectedLanguage: "english" as const,
    };
  }

  return {
    templateName: "new_city_style_bill_utility",
    templateLanguage: "te",
    selectedLanguage: "telugu" as const,
  };
}

function studioText(
  studio: Record<string, unknown> | null | undefined,
  key: string,
): string {
  return String(studio?.[key] ?? "").trim();
}

function studioBool(
  studio: Record<string, unknown> | null | undefined,
  key: string,
  fallback = false,
): boolean {
  const value = studio?.[key];
  return typeof value === "boolean" ? value : fallback;
}

const GOOGLE_REVIEW_URL = "https://g.page/r/CZveSWbz9DT2EBM/review";

function addPdfLink(
  pdf: PDFDocument,
  page: PDFPage,
  url: string,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  if (!url || width <= 0 || height <= 0) return;

  const annotation = pdf.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: [x, y, x + width, y + height],
    Border: [0, 0, 0],
    A: {
      Type: "Action",
      S: "URI",
      URI: PDFString.of(url),
    },
  });

  const annotationRef = pdf.context.register(annotation);
  page.node.addAnnot(annotationRef);
}

function getPublicSiteBaseUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim();

  if (configured) return configured.replace(/\/$/, "");

  const vercelHost = process.env.VERCEL_URL?.trim();
  if (vercelHost) return `https://${vercelHost.replace(/\/$/, "")}`;

  return "https://newcitystyle.store";
}

async function loadQrPng(value: string): Promise<Uint8Array | null> {
  const cleanValue = value.trim();
  if (!cleanValue) return null;

  try {
    const qrUrl =
      `https://api.qrserver.com/v1/create-qr-code/?size=500x500&margin=12&data=${encodeURIComponent(
        cleanValue,
      )}`;

    const response = await fetch(qrUrl, { cache: "no-store" });
    if (!response.ok) return null;

    return new Uint8Array(await response.arrayBuffer());
  } catch {
    return null;
  }
}

async function loadUpiQrPng(
  upiId: string,
  payeeName: string,
): Promise<Uint8Array | null> {
  const cleanUpi = upiId.trim();
  if (!cleanUpi) return null;

  const params = new URLSearchParams({
    pa: cleanUpi,
    pn: payeeName || "NEW CITY STYLE",
    cu: "INR",
  });

  return loadQrPng(`upi://pay?${params.toString()}`);
}

const CODE39_PATTERNS: Record<string, string> = {
  "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw",
  "3": "wnwwnnnnn", "4": "nnnwwnnnw", "5": "wnnwwnnnn",
  "6": "nnwwwnnnn", "7": "nnnwnnwnw", "8": "wnnwnnwnn",
  "9": "nnwwnnwnn", A: "wnnnnwnnw", B: "nnwnnwnnw",
  C: "wnwnnwnnn", D: "nnnnwwnnw", E: "wnnnwwnnn",
  F: "nnwnwwnnn", G: "nnnnnwwnw", H: "wnnnnwwnn",
  I: "nnwnnwwnn", J: "nnnnwwwnn", K: "wnnnnnnww",
  L: "nnwnnnnww", M: "wnwnnnnwn", N: "nnnnwnnww",
  O: "wnnnwnnwn", P: "nnwnwnnwn", Q: "nnnnnnwww",
  R: "wnnnnnwwn", S: "nnwnnnwwn", T: "nnnnwnwwn",
  U: "wwnnnnnnw", V: "nwwnnnnnw", W: "wwwnnnnnn",
  X: "nwnnwnnnw", Y: "wwnnwnnnn", Z: "nwwnwnnnn",
  "-": "nwnnnnwnw", ".": "wwnnnnwnn", " ": "nwwnnnwnn",
  "$": "nwnwnwnnn", "/": "nwnwnnnwn", "+": "nwnnnwnwn",
  "%": "nnnwnwnwn", "*": "nwnnwnwnn",
};

function drawCode39Barcode(
  page: PDFPage,
  rawValue: string,
  x: number,
  y: number,
  maxWidth: number,
  height: number,
) {
  const normalized = rawValue
    .toUpperCase()
    .split("")
    .map((char) => (CODE39_PATTERNS[char] ? char : "-"))
    .join("");
  const encoded = `*${normalized}*`;

  let totalUnits = 0;
  for (const char of encoded) {
    const pattern = CODE39_PATTERNS[char];
    totalUnits += pattern
      .split("")
      .reduce((sum, width) => sum + (width === "w" ? 3 : 1), 0);
    totalUnits += 1;
  }

  const unit = Math.max(0.35, maxWidth / totalUnits);
  let cursorX = x;

  for (const char of encoded) {
    const pattern = CODE39_PATTERNS[char];
    pattern.split("").forEach((width, index) => {
      const barWidth = unit * (width === "w" ? 3 : 1);
      if (index % 2 === 0) {
        page.drawRectangle({
          x: cursorX,
          y,
          width: barWidth,
          height,
          color: rgb(0.05, 0.05, 0.05),
        });
      }
      cursorX += barWidth;
    });
    cursorX += unit;
  }
}


function buildMetaError(metaData: MetaErrorResponse) {
  const metaError = metaData?.error;

  return {
    error:
      metaError?.message ||
      "WhatsApp Cloud API request failed.",
    metaErrorCode: metaError?.code ?? null,
    metaErrorSubcode: metaError?.error_subcode ?? null,
    metaErrorType: metaError?.type ?? null,
    fbtraceId: metaError?.fbtrace_id ?? null,
    errorUserTitle: metaError?.error_user_title ?? null,
    errorUserMessage: metaError?.error_user_msg ?? null,
    errorDetails: metaError?.error_data?.details ?? null,
    messagingProduct:
      metaError?.error_data?.messaging_product ?? null,
    fullMetaError: metaData,
  };
}

async function createInvoicePdf(body: InvoiceRequest) {
  const customerName = text(body.customerName, "Customer");
  const customerPhone = text(body.customerPhone, "-");
  const billNumber = text(body.billNumber, "NCS-INVOICE");
  const saleId = text(body.saleId, "");
  const billDate = text(
    body.billDate,
    formatIndiaDateTime(new Date()),
  );
  const paymentMethod = text(body.paymentMethod, "Cash");
  const duplicateCopy = body.duplicateCopy === true;

  const billAmount = amount(body.billAmount);
  const paidAmount = amount(body.paidAmount);
  const dueAmount = amount(
    body.dueAmount,
    Math.max(0, billAmount - paidAmount),
  );
  const subtotal = amount(body.subtotal, billAmount);
  const discountAmount = amount(body.discountAmount);
  const taxAmount = amount(body.taxAmount);
  const roundOff = amount(body.roundOff);
  const rewardPointsUsed = Math.max(0, amount(body.rewardPointsUsed));
  const rewardDiscount = Math.max(0, amount(body.rewardDiscount));
  const rewardPointsEarned = Math.max(0, amount(body.rewardPointsEarned));
  const rewardClosingBalance = Math.max(0, amount(body.rewardClosingBalance));

  const items =
    Array.isArray(body.items) && body.items.length > 0
      ? body.items
      : [
          {
            name: "Retail Purchase",
            quantity: 1,
            mrp: billAmount,
            price: billAmount,
            total: billAmount,
          },
        ];

  const studio = body.invoiceStudio || null;
  const studioMode = (
    studioText(studio, "active_tab") || "a4"
  ).toLowerCase();
  const studioTheme = (
    studioText(studio, "theme") || "signature"
  ).toLowerCase();
  const isMinimalTheme = studioTheme === "minimal";
  const isCounterTheme = studioTheme === "counter";
  const isSignatureTheme =
    !isMinimalTheme && !isCounterTheme;

  const upiId = studioText(studio, "upi_id");
  const showUpiQr =
    Boolean(upiId) &&
    studioBool(studio, "show_upi_qr", true);
  const showBank = studioBool(studio, "show_bank", false);
  const showTerms = studioBool(studio, "show_terms", true);
  const bankName = studioText(studio, "bank_name");
  const accountNumber = studioText(studio, "account_number");
  const ifscCode = studioText(studio, "ifsc_code");
  const footerMessage =
    studioText(studio, "footer_message") ||
    "Thank you for shopping with NEW CITY STYLE.";
  const termsText =
    studioText(studio, "terms_text") ||
    "Please retain this invoice for return or exchange reference.";

  const pdf = await PDFDocument.create();
  const publicSiteBaseUrl = getPublicSiteBaseUrl();
  const digitalInvoiceUrl = saleId
    ? `${publicSiteBaseUrl}/invoice/${encodeURIComponent(saleId)}`
    : "";

  const [upiQrBytes, reviewQrBytes, invoiceQrBytes] = await Promise.all([
    showUpiQr && upiId
      ? loadUpiQrPng(upiId, "NEW CITY STYLE")
      : Promise.resolve(null),
    loadQrPng(GOOGLE_REVIEW_URL),
    digitalInvoiceUrl
      ? loadQrPng(digitalInvoiceUrl)
      : Promise.resolve(null),
  ]);

  const upiQrImage = upiQrBytes ? await pdf.embedPng(upiQrBytes) : null;
  const reviewQrImage = reviewQrBytes ? await pdf.embedPng(reviewQrBytes) : null;
  const invoiceQrImage = invoiceQrBytes ? await pdf.embedPng(invoiceQrBytes) : null;
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const totalQuantity = items.reduce(
    (sum, item) => sum + Math.max(1, amount(item.quantity, 1)),
    0,
  );

  // True thermal mode: use real 58/80mm paper width and dynamic receipt height.
  // This prevents browser printing from creating a long A4/1-metre-looking receipt.
  if (studioMode === "thermal") {
    const rawThermalWidth = Number(
      (studio as Record<string, unknown> | null)?.thermal_width ?? 80,
    );
    const thermalMm = rawThermalWidth === 58 ? 58 : 80;
    // Keep the generated PDF slightly narrower than the physical roll.
    // Epson TM-T82 has an 80 mm roll, but the printable area is smaller;
    // this safety width prevents the right edge / AMOUNT column from clipping.
    const pageWidth =
      thermalMm === 58 ? 158.74 : 215.43; // safe 56 mm / 76 mm PDF width
    const margin = thermalMm === 58 ? 9 : 10;
    // 58mm only: shift printable receipt content safely ~2mm to the left.
    // 80mm stays exactly at its existing alignment.
    const thermalShiftX = thermalMm === 58 ? -5.67 : 0;
    const contentWidth = pageWidth - margin * 2;
    const thermalInk = rgb(0.08, 0.08, 0.08);

    const showPhone = studioBool(studio, "show_phone", true);
    const showAddress = studioBool(studio, "show_address", true);
    const showEmail = studioBool(studio, "show_email", true);
    const boldText = studioBool(studio, "bold_text", true);

    const itemRowHeight = thermalMm === 58 ? 30 : 32;
    const identityHeight =
      74 +
      (showAddress ? 22 : 0) +
      (showPhone ? 12 : 0) +
      (showEmail ? 12 : 0);
    const metaHeight = 78;
    const totalsHeight = 132;
    const rewardsHeight =
      rewardPointsUsed > 0 || rewardPointsEarned > 0 || rewardClosingBalance > 0
        ? 34
        : 0;
    const digitalQrHeight = reviewQrImage || invoiceQrImage ? 92 : 0;
    const barcodeHeight = 48;
    const payHeight = showUpiQr || showBank ? 100 : 0;
    const termsHeight = showTerms && termsText ? 34 : 0;
    const footerBlockHeight = 64;

    const pageHeight = Math.max(
      thermalMm === 58 ? 340 : 390,
      identityHeight +
        metaHeight +
        items.length * itemRowHeight +
        totalsHeight +
        rewardsHeight +
        digitalQrHeight +
        barcodeHeight +
        payHeight +
        termsHeight +
        footerBlockHeight +
        38,
    );

    const page = pdf.addPage([pageWidth, pageHeight]);
    let y = pageHeight - 18;

    const centerText = (
      value: string,
      size: number,
      font = regular,
      color = CHARCOAL,
    ) => {
      const safe = text(value, "");
      page.drawText(safe, {
        x: Math.max(
          margin + thermalShiftX,
          pageWidth / 2 + thermalShiftX -
            font.widthOfTextAtSize(safe, size) / 2,
        ),
        y,
        size,
        font,
        color,
        maxWidth: contentWidth,
      });
    };

    // Premium compact top line.
    page.drawRectangle({
      x: 0,
      y: pageHeight - 5,
      width: pageWidth,
      height: 5,
      color: isCounterTheme
        ? GOLD
        : isMinimalTheme
          ? rgb(0.82, 0.84, 0.88)
          : BLUE,
    });

    y -= 13;

    // Compact premium brand lockup for thermal paper.
    centerText(
      "NEW CITY STYLE",
      thermalMm === 58 ? 13 : 15.5,
      bold,
      thermalInk,
    );
    y -= thermalMm === 58 ? 15 : 18;

    centerText(
      "STYLE FOR EVERY FAMILY",
      thermalMm === 58 ? 5.8 : 6.7,
      bold,
      thermalInk,
    );
    y -= 11;

    page.drawLine({
      start: { x: margin + thermalShiftX + 12, y },
      end: { x: pageWidth - margin + thermalShiftX - 12, y },
      thickness: 0.8,
      color: thermalInk,
    });
    y -= 10;

    if (showAddress) {
      centerText(
        "Main Road, Opp. Govt. MPDO Office",
        thermalMm === 58 ? 5.5 : 6.4,
        bold,
        thermalInk,
      );
      y -= 9;
      centerText(
        "Sarubujjili, Srikakulam - 532458",
        thermalMm === 58 ? 5.5 : 6.4,
        bold,
        thermalInk,
      );
      y -= 9;
    }

    if (showPhone) {
      centerText(
        "Ph / WhatsApp: +91 90100 14001",
        thermalMm === 58 ? 5.5 : 6.4,
        bold,
        thermalInk,
      );
      y -= 9;
    }

    if (showEmail) {
      centerText(
        "www.newcitystyle.store",
        thermalMm === 58 ? 5.3 : 6.2,
        bold,
        thermalInk,
      );
      y -= 9;
    }

    page.drawLine({
      start: { x: margin + thermalShiftX, y },
      end: { x: pageWidth - margin + thermalShiftX, y },
      thickness: 0.55,
      color: rgb(0.76, 0.78, 0.81),
      dashArray: [2, 2],
    });
    y -= 12;

    if (duplicateCopy) {
      centerText(
        "DUPLICATE COPY",
        thermalMm === 58 ? 7 : 8,
        bold,
        BLUE,
      );
      y -= 13;
    }

    const metaSize = thermalMm === 58 ? 6.2 : 7.2;
    const metaBold = thermalMm === 58 ? 6.5 : 7.5;

    const drawMetaRow = (labelText: string, valueText: string) => {
      page.drawText(labelText, {
        x: margin + thermalShiftX,
        y,
        size: metaSize,
        font: bold,
        color: thermalInk,
      });

      const value = text(valueText, "-");
      page.drawText(value, {
        x: margin + thermalShiftX + (thermalMm === 58 ? 38 : 50),
        y,
        size: metaBold,
        font: bold,
        color: thermalInk,
        maxWidth:
          contentWidth - (thermalMm === 58 ? 38 : 50),
      });
      y -= 12;
    };

    centerText(
      `BILL NO: ${billNumber}`,
      thermalMm === 58 ? 7.5 : 8.8,
      bold,
      thermalInk,
    );
    y -= 15;

    drawMetaRow("Customer", customerName);
    if (customerPhone && customerPhone !== "-") {
      drawMetaRow("Mobile", customerPhone);
    }
    drawMetaRow("Payment", paymentMethod);
    drawMetaRow(
      "Date",
      formatIndiaDateTime(billDate),
    );

    y -= 4;
    page.drawLine({
      start: { x: margin + thermalShiftX, y },
      end: { x: pageWidth - margin + thermalShiftX, y },
      thickness: 0.7,
      color: rgb(0.72, 0.74, 0.78),
    });
    y -= 12;

    const itemFont = thermalMm === 58 ? 6.2 : 7.0;
    const smallFont = thermalMm === 58 ? 5.2 : 5.9;

    page.drawRectangle({
      x: margin + thermalShiftX,
      y: y - 5,
      width: contentWidth,
      height: 15,
      color: rgb(0.965, 0.97, 0.985),
    });

    page.drawText("ITEM", {
      x: margin + thermalShiftX + 3, y, size: smallFont, font: bold, color: thermalInk,
    });
    page.drawText("QTY", {
      x: pageWidth - margin + thermalShiftX - (thermalMm === 58 ? 65 : 94),
      y, size: smallFont, font: bold, color: thermalInk,
    });
    if (thermalMm === 80) {
      page.drawText("RATE", {
        x: pageWidth - margin + thermalShiftX - 68,
        y, size: smallFont, font: bold, color: thermalInk,
      });
    }
    page.drawText("AMT", {
      x: pageWidth - margin + thermalShiftX - (thermalMm === 58 ? 28 : 27),
      y, size: smallFont, font: bold, color: thermalInk,
    });
    y -= 14;

    for (const item of items) {
      const qty = Math.max(1, amount(item.quantity, 1));
      const price = amount(item.price);
      const mrp = amount(item.mrp, price);
      const total = amount(item.total, qty * price);
      const unitDiscount = Math.max(0, mrp - price);
      const discountPercent = mrp > 0
        ? Math.max(0, Math.round((unitDiscount / mrp) * 100))
        : 0;
      const variant = [item.size, item.color]
        .map((v) => text(v, ""))
        .filter(Boolean)
        .join(" / ");
      const itemName = `${text(item.name, "Product")}${variant ? ` (${variant})` : ""}`;

      page.drawText(itemName, {
        x: margin + thermalShiftX,
        y,
        size: itemFont,
        font: bold,
        color: thermalInk,
        maxWidth: contentWidth - (thermalMm === 58 ? 75 : 110),
      });

      const qtyText = qty.toFixed(qty % 1 === 0 ? 0 : 2);
      page.drawText(qtyText, {
        x: pageWidth - margin + thermalShiftX - (thermalMm === 58 ? 65 : 94),
        y, size: itemFont, font: bold, color: thermalInk,
      });

      if (thermalMm === 80) {
        const rateText = Math.round(price).toString();
        page.drawText(rateText, {
          x: pageWidth - margin + thermalShiftX - 68,
          y, size: itemFont, font: bold, color: thermalInk,
        });
      }

      const totalText = Math.round(total).toString();
      page.drawText(totalText, {
        x: pageWidth - margin + thermalShiftX - bold.widthOfTextAtSize(totalText, itemFont),
        y, size: itemFont, font: bold, color: thermalInk,
      });

      y -= 11;
      const detailParts = [
        `MRP ${money(mrp)}`,
        `Rate ${money(price)}`,
        discountPercent > 0 ? `Disc ${discountPercent}%` : "",
        item.barcode ? `Code ${text(item.barcode, "")}` : "",
      ].filter(Boolean);
      page.drawText(detailParts.join("  "), {
        x: margin + thermalShiftX,
        y,
        size: smallFont,
        font: regular,
        color: rgb(0.34, 0.34, 0.34),
        maxWidth: contentWidth,
      });

      y -= itemRowHeight - 11;
      page.drawLine({
        start: { x: margin + thermalShiftX, y: y + 8 },
        end: { x: pageWidth - margin + thermalShiftX, y: y + 8 },
        thickness: 0.35,
        color: rgb(0.86, 0.87, 0.89),
        dashArray: [1.5, 2],
      });
    }

    y -= 2;

    const drawMoneyRow = (
      labelText: string,
      value: number,
      emphasize = false,
    ) => {
      const size = emphasize
        ? thermalMm === 58
          ? 8
          : 9
        : thermalMm === 58
          ? 6.2
          : 7;

      page.drawText(labelText, {
        x: margin + thermalShiftX,
        y,
        size,
        font: bold,
        color: thermalInk,
      });

      const valueText = money(value);
      page.drawText(valueText, {
        x:
          pageWidth -
          margin +
          thermalShiftX -
          bold.widthOfTextAtSize(
            valueText,
            size,
          ),
        y,
        size,
        font: bold,
        color: thermalInk,
      });

      y -= emphasize ? 18 : 13;
    };

    page.drawText("Total Qty", {
      x: margin + thermalShiftX, y, size: thermalMm === 58 ? 6.2 : 7, font: bold, color: thermalInk,
    });
    const totalQtyText = totalQuantity.toFixed(totalQuantity % 1 === 0 ? 0 : 2);
    page.drawText(totalQtyText, {
      x: pageWidth - margin + thermalShiftX - bold.widthOfTextAtSize(totalQtyText, thermalMm === 58 ? 6.2 : 7),
      y, size: thermalMm === 58 ? 6.2 : 7, font: bold, color: thermalInk,
    });
    y -= 13;

    drawMoneyRow("Subtotal", subtotal);
    if (discountAmount > 0) {
      drawMoneyRow("Discount", -discountAmount);
    }
    if (taxAmount > 0) {
      drawMoneyRow("GST Included", taxAmount);
    }
    if (roundOff !== 0) {
      drawMoneyRow("Round Off", roundOff);
    }

    page.drawRectangle({
      x: margin + thermalShiftX,
      y: y - 5,
      width: contentWidth,
      height: thermalMm === 58 ? 24 : 28,
      color: BLUE,
    });

    page.drawText("NET AMOUNT", {
      x: margin + thermalShiftX + 7,
      y: y + (thermalMm === 58 ? 3 : 5),
      size: thermalMm === 58 ? 7.7 : 8.8,
      font: bold,
      color: GOLD,
    });

    const totalReceiptText = money(billAmount);
    page.drawText(totalReceiptText, {
      x:
        pageWidth -
        margin +
        thermalShiftX -
        7 -
        bold.widthOfTextAtSize(
          totalReceiptText,
          thermalMm === 58 ? 7.7 : 8.8,
        ),
      y: y + (thermalMm === 58 ? 3 : 5),
      size: thermalMm === 58 ? 7.7 : 8.8,
      font: bold,
      color: rgb(1, 1, 1),
    });

    y -= thermalMm === 58 ? 32 : 36;

    page.drawText(`Paid: ${money(paidAmount)}`, {
      x: margin + thermalShiftX,
      y,
      size: smallFont,
      font: bold,
      color: thermalInk,
    });
    y -= 11;

    if (dueAmount > 0) {
      page.drawText(`Due: ${money(dueAmount)}`, {
        x: margin + thermalShiftX,
        y,
        size: smallFont,
        font: bold,
        color: rgb(0.72, 0.12, 0.12),
      });
      y -= 12;
    }

    if (
      rewardPointsUsed > 0 ||
      rewardPointsEarned > 0 ||
      rewardClosingBalance > 0
    ) {
      y -= 2;
      page.drawLine({
        start: { x: margin + thermalShiftX, y },
        end: { x: pageWidth - margin + thermalShiftX, y },
        thickness: 0.45,
        color: rgb(0.82, 0.83, 0.86),
        dashArray: [2, 2],
      });
      y -= 11;
      centerText(
        `REWARDS  Earned ${rewardPointsEarned.toFixed(0)}  |  Balance ${rewardClosingBalance.toFixed(0)}`,
        thermalMm === 58 ? 5.3 : 6.1,
        bold,
        thermalInk,
      );
      y -= 10;
      if (rewardPointsUsed > 0 || rewardDiscount > 0) {
        centerText(
          `Used ${rewardPointsUsed.toFixed(0)} pts  |  Saved ${money(rewardDiscount)}`,
          thermalMm === 58 ? 4.9 : 5.6,
          regular,
          thermalInk,
        );
        y -= 10;
      }
    }

    if (reviewQrImage || invoiceQrImage) {
      y -= 4;
      page.drawLine({
        start: { x: margin + thermalShiftX, y },
        end: { x: pageWidth - margin + thermalShiftX, y },
        thickness: 0.5,
        color: rgb(0.82, 0.83, 0.86),
      });
      y -= 12;

      const qrSize = thermalMm === 58 ? 50 : 60;
      const hasBoth = Boolean(reviewQrImage && invoiceQrImage);
      const leftCenter = hasBoth
        ? pageWidth * 0.30 + thermalShiftX
        : pageWidth / 2 + thermalShiftX;
      const rightCenter = pageWidth * 0.70 + thermalShiftX;

      if (invoiceQrImage) {
        page.drawImage(invoiceQrImage, {
          x: leftCenter - qrSize / 2,
          y: y - qrSize,
          width: qrSize,
          height: qrSize,
        });
        page.drawText("VIEW INVOICE", {
          x: leftCenter - bold.widthOfTextAtSize("VIEW INVOICE", smallFont) / 2,
          y: y - qrSize - 9,
          size: smallFont,
          font: bold,
          color: thermalInk,
        });
      }

      if (reviewQrImage) {
        const reviewCenter = hasBoth ? rightCenter : leftCenter;
        page.drawImage(reviewQrImage, {
          x: reviewCenter - qrSize / 2,
          y: y - qrSize,
          width: qrSize,
          height: qrSize,
        });
        page.drawText("REVIEW US", {
          x: reviewCenter - bold.widthOfTextAtSize("REVIEW US", smallFont) / 2,
          y: y - qrSize - 9,
          size: smallFont,
          font: bold,
          color: thermalInk,
        });
      }

      y -= qrSize + 18;
      centerText(
        "Scan your bill or rate NEW CITY STYLE on Google",
        thermalMm === 58 ? 4.7 : 5.3,
        regular,
        thermalInk,
      );
      y -= 12;
    }

    y -= 3;
    drawCode39Barcode(
      page,
      billNumber,
      margin + thermalShiftX + 6,
      y - 26,
      contentWidth - 12,
      25,
    );
    y -= 35;
    centerText(
      billNumber,
      thermalMm === 58 ? 5.0 : 5.8,
      bold,
      thermalInk,
    );
    y -= 12;

    if (showUpiQr || showBank) {
      y -= 4;
      page.drawLine({
        start: { x: margin + thermalShiftX, y },
        end: { x: pageWidth - margin + thermalShiftX, y },
        thickness: 0.6,
        color: rgb(0.80, 0.81, 0.84),
      });
      y -= 13;

      if (upiQrImage) {
        const qrSize = thermalMm === 58 ? 62 : 76;
        page.drawImage(upiQrImage, {
          x: pageWidth / 2 + thermalShiftX - qrSize / 2,
          y: y - qrSize,
          width: qrSize,
          height: qrSize,
        });
        y -= qrSize + 9;
        centerText(
          "SCAN & PAY",
          thermalMm === 58 ? 6.4 : 7.4,
          bold,
          thermalInk,
        );
        y -= 10;
        centerText(
          upiId,
          thermalMm === 58 ? 5 : 5.6,
          bold,
          thermalInk,
        );
        y -= 11;
      }

      if (showBank) {
        const bankLines = [
          bankName,
          accountNumber ? `A/C ${accountNumber}` : "",
          ifscCode ? `IFSC ${ifscCode}` : "",
        ].filter(Boolean);

        for (const line of bankLines) {
          centerText(
            line,
            thermalMm === 58 ? 5 : 5.6,
            bold,
            thermalInk,
          );
          y -= 10;
        }
      }
    }

    if (showTerms && termsText) {
      y -= 4;
      page.drawLine({
        start: { x: margin + thermalShiftX, y },
        end: { x: pageWidth - margin + thermalShiftX, y },
        thickness: 0.5,
        color: rgb(0.84, 0.85, 0.87),
        dashArray: [2, 2],
      });
      y -= 12;
      centerText(
        termsText,
        thermalMm === 58 ? 5.2 : 6.0,
        bold,
        thermalInk,
      );
      y -= 18;
    }

    centerText(
      dueAmount > 0 ? "PAYMENT PARTIAL" : "PAYMENT RECEIVED",
      thermalMm === 58 ? 5.2 : 5.8,
      bold,
      thermalInk,
    );
    y -= 11;

    centerText(
      footerMessage,
      thermalMm === 58 ? 5.7 : 6.4,
      bold,
      thermalInk,
    );
    y -= 12;

    const reviewLinkLabel = "Tap to review us on Google";
    const reviewLinkSize = thermalMm === 58 ? 5.2 : 6.0;
    const reviewLinkWidth = bold.widthOfTextAtSize(
      reviewLinkLabel,
      reviewLinkSize,
    );
    const reviewLinkX = Math.max(
      margin + thermalShiftX,
      pageWidth / 2 + thermalShiftX - reviewLinkWidth / 2,
    );

    page.drawText(reviewLinkLabel, {
      x: reviewLinkX,
      y,
      size: reviewLinkSize,
      font: bold,
      color: thermalInk,
    });
    page.drawLine({
      start: { x: reviewLinkX, y: y - 1.5 },
      end: { x: reviewLinkX + reviewLinkWidth, y: y - 1.5 },
      thickness: 0.35,
      color: thermalInk,
    });
    addPdfLink(
      pdf,
      page,
      GOOGLE_REVIEW_URL,
      reviewLinkX - 2,
      y - 3,
      reviewLinkWidth + 4,
      reviewLinkSize + 6,
    );
    y -= 12;

    centerText(
      "Powered by NCS Billing",
      thermalMm === 58 ? 4.8 : 5.4,
      bold,
      thermalInk,
    );

    const thermalPdfBytes = await pdf.save();
    const thermalFileName = `${safeFileName(billNumber)}.pdf`;

    return {
      pdfBytes: new Uint8Array(thermalPdfBytes),
      fileName: thermalFileName,
      customerName,
      customerPhone,
      billNumber,
      billAmount,
      paidAmount,
      dueAmount,
      paymentMethod,
    };
  }

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 38;
  const footerHeight = 42;
  const headerHeight = 150;
  const tableTop = pageHeight - 292;
  const rowHeight = isCounterTheme ? 24 : 28;

  const themeTopColor = isMinimalTheme
    ? rgb(0.85, 0.86, 0.90)
    : isCounterTheme
      ? GOLD
      : BLUE;
  const themeTopHeight = isSignatureTheme
    ? 8
    : isCounterTheme
      ? 5
      : 3;

  const tableFill = rgb(1, 1, 1);
  const tableText = GRAY;
  const softRowFill = rgb(1, 1, 1);
  const summaryFill = rgb(1, 1, 1);

  let page = pdf.addPage([pageWidth, pageHeight]);
  let y = tableTop;

  const drawHeader = () => {
    // Premium editorial masthead: restrained, international and print-friendly.
    page.drawRectangle({
      x: 0,
      y: pageHeight - themeTopHeight,
      width: pageWidth,
      height: themeTopHeight,
      color: themeTopColor,
    });

    // Left identity block.
    const markSize = 48;
    const markX = margin;
    const markY = pageHeight - 78;

    page.drawRectangle({
      x: markX,
      y: markY,
      width: markSize,
      height: markSize,
      color: BLUE,
    });

    page.drawRectangle({
      x: markX + 4,
      y: markY + 4,
      width: markSize - 8,
      height: markSize - 8,
      borderColor: GOLD,
      borderWidth: 1,
    });

    page.drawText("NCS", {
      x: markX + 8,
      y: markY + 17,
      size: 15,
      font: bold,
      color: GOLD,
    });

    const brandX = markX + markSize + 16;

    page.drawText("NEW CITY STYLE", {
      x: brandX,
      y: pageHeight - 46,
      size: 22,
      font: bold,
      color: BLUE,
    });

    page.drawText("STYLE FOR EVERY FAMILY", {
      x: brandX,
      y: pageHeight - 61,
      size: 7,
      font: bold,
      color: GOLD,
    });

    page.drawText(
      "Main Road, Opp. Govt. MPDO Office • Sarubujjili • Srikakulam",
      {
        x: brandX,
        y: pageHeight - 77,
        size: 7,
        font: regular,
        color: GRAY,
      },
    );

    page.drawText(
      "Andhra Pradesh 532458 • +91 90100 14001 • newcitystyle.store",
      {
        x: brandX,
        y: pageHeight - 89,
        size: 7,
        font: regular,
        color: GRAY,
      },
    );

    // Right invoice identity.
    const rightX = pageWidth - margin - 150;

    page.drawText(
      studioMode === "whatsapp"
        ? "WHATSAPP INVOICE"
        : duplicateCopy
          ? "DUPLICATE INVOICE"
          : "RETAIL INVOICE",
      {
        x: rightX,
        y: pageHeight - 44,
        size: 12,
        font: bold,
        color: BLUE,
      },
    );

    page.drawText(
      isCounterTheme
        ? "Counter Compact"
        : isMinimalTheme
          ? "Clean Minimal"
          : "NCS Signature",
      {
        x: rightX,
        y: pageHeight - 59,
        size: 7,
        font: bold,
        color: GOLD,
      },
    );

    if (duplicateCopy) {
      page.drawRectangle({
        x: rightX,
        y: pageHeight - 86,
        width: 106,
        height: 18,
        color: rgb(1, 0.97, 0.84),
        borderColor: GOLD,
        borderWidth: 0.8,
      });

      page.drawText("DUPLICATE COPY", {
        x: rightX + 11,
        y: pageHeight - 81,
        size: 8,
        font: bold,
        color: BLUE,
      });
    }

    // Editorial divider.
    page.drawLine({
      start: { x: margin, y: pageHeight - 112 },
      end: { x: pageWidth - margin, y: pageHeight - 112 },
      thickness: 1,
      color: rgb(0.86, 0.88, 0.92),
    });

    page.drawLine({
      start: { x: margin, y: pageHeight - 115 },
      end: { x: margin + 122, y: pageHeight - 115 },
      thickness: 2,
      color: GOLD,
    });
  };

  const drawFooter = () => {
    page.drawLine({
      start: { x: margin, y: 42 },
      end: { x: pageWidth - margin, y: 42 },
      thickness: 0.7,
      color: rgb(0.87, 0.89, 0.92),
      dashArray: [2, 2],
    });

    const footerLabel =
      footerMessage ||
      "Thank you for shopping with NEW CITY STYLE.";

    page.drawText(footerLabel, {
      x:
        pageWidth / 2 -
        bold.widthOfTextAtSize(footerLabel, 8) / 2,
      y: 25,
      size: 8,
      font: bold,
      color: BLUE,
      maxWidth: pageWidth - margin * 2,
    });

    const reviewLinkLabel = "Tap to review NEW CITY STYLE on Google";
    const reviewLinkSize = 6.2;
    const reviewLinkWidth = bold.widthOfTextAtSize(
      reviewLinkLabel,
      reviewLinkSize,
    );
    const reviewLinkX = pageWidth / 2 - reviewLinkWidth / 2;

    page.drawText(reviewLinkLabel, {
      x: reviewLinkX,
      y: 13,
      size: reviewLinkSize,
      font: bold,
      color: BLUE,
    });
    page.drawLine({
      start: { x: reviewLinkX, y: 11.7 },
      end: { x: reviewLinkX + reviewLinkWidth, y: 11.7 },
      thickness: 0.4,
      color: BLUE,
    });
    addPdfLink(
      pdf,
      page,
      GOOGLE_REVIEW_URL,
      reviewLinkX - 3,
      9,
      reviewLinkWidth + 6,
      11,
    );

    page.drawText("Powered by NCS Billing", {
      x:
        pageWidth / 2 -
        regular.widthOfTextAtSize(
          "Powered by NCS Billing",
          5.2,
        ) /
          2,
      y: 4,
      size: 5.2,
      font: regular,
      color: GOLD,
    });
  };

  const drawInvoiceInfo = () => {
    const topY = pageHeight - headerHeight - 16;
    const gap = 12;
    const totalWidth = pageWidth - margin * 2;
    const leftWidth = totalWidth * 0.56;
    const rightWidth = totalWidth - leftWidth - gap;
    const cardHeight = 70;

    // Customer card.
    page.drawRectangle({
      x: margin,
      y: topY - cardHeight,
      width: leftWidth,
      height: cardHeight,
      color: rgb(0.975, 0.98, 0.99),
      borderColor: rgb(0.90, 0.91, 0.94),
      borderWidth: 0.7,
    });

    page.drawText("BILLED TO", {
      x: margin + 12,
      y: topY - 17,
      size: 6.5,
      font: bold,
      color: GOLD,
    });

    page.drawText(customerName, {
      x: margin + 12,
      y: topY - 34,
      size: 10,
      font: bold,
      color: BLUE,
      maxWidth: leftWidth - 24,
    });

    if (customerPhone && customerPhone !== "-") {
      page.drawText(customerPhone, {
        x: margin + 12,
        y: topY - 50,
        size: 7.5,
        font: regular,
        color: GRAY,
      });
    }

    // Bill meta card.
    const metaX = margin + leftWidth + gap;

    page.drawRectangle({
      x: metaX,
      y: topY - cardHeight,
      width: rightWidth,
      height: cardHeight,
      color: BLUE,
    });

    const formattedDate =
      formatIndiaDateTime(billDate);

    const metaRows = [
      ["INVOICE", billNumber],
      ["DATE", formattedDate],
      ["PAYMENT", paymentMethod],
    ];

    let rowY = topY - 17;

    metaRows.forEach(([labelText, valueText]) => {
      page.drawText(labelText, {
        x: metaX + 12,
        y: rowY,
        size: 5.8,
        font: bold,
        color: GOLD,
      });

      page.drawText(valueText, {
        x: metaX + 62,
        y: rowY,
        size: 6.7,
        font: bold,
        color: rgb(1, 1, 1),
        maxWidth: rightWidth - 74,
      });

      rowY -= 17;
    });
  };

  const columns = [
    { label: "ITEM", x: margin, width: 330 },
    { label: "QTY", x: margin + 336, width: 54 },
    { label: "AMOUNT", x: margin + 396, width: 123 },
  ];

  const drawTableHeader = () => {
    page.drawRectangle({
      x: margin,
      y: y - 14,
      width: pageWidth - margin * 2,
      height: 22,
      color: rgb(0.965, 0.97, 0.985),
    });

    page.drawLine({
      start: { x: margin, y: y + 8 },
      end: { x: pageWidth - margin, y: y + 8 },
      thickness: 0.8,
      color: GOLD,
    });

    columns.forEach((column, index) => {
      const labelWidth = bold.widthOfTextAtSize(
        column.label,
        6.4,
      );

      const x =
        index === 0
          ? column.x + 7
          : column.x + column.width - labelWidth - 7;

      page.drawText(column.label, {
        x,
        y: y - 5,
        size: 6.4,
        font: bold,
        color: BLUE,
      });
    });

    y -= 24;
  };

  const newPage = () => {
    drawFooter();
    page = pdf.addPage([pageWidth, pageHeight]);
    drawHeader();
    y = pageHeight - headerHeight - 50;
    drawTableHeader();
  };

  drawHeader();
  drawInvoiceInfo();
  drawTableHeader();

  for (let index = 0; index < items.length; index += 1) {
    if (y - rowHeight < 220) {
      newPage();
    }

    const item = items[index];
    const qty = Math.max(1, amount(item.quantity, 1));
    const price = amount(item.price);
    const total = amount(item.total, qty * price);

    const variant = [item.size, item.color]
      .map((value) => text(value, ""))
      .filter(Boolean)
      .join(" / ");

    const itemName = `${text(item.name, "Product")}${
      variant ? ` (${variant})` : ""
    }`;

    page.drawText(itemName, {
      x: columns[0].x,
      y: y - 8,
      size: 8,
      font: regular,
      color: CHARCOAL,
      maxWidth: columns[0].width - 8,
    });

    const qtyText = qty.toFixed(
      qty % 1 === 0 ? 0 : 2,
    );
    const amountText = money(total);

    page.drawText(qtyText, {
      x:
        columns[1].x +
        columns[1].width -
        regular.widthOfTextAtSize(qtyText, 8),
      y: y - 8,
      size: 8,
      font: regular,
      color: CHARCOAL,
    });

    page.drawText(amountText, {
      x:
        columns[2].x +
        columns[2].width -
        bold.widthOfTextAtSize(amountText, 8),
      y: y - 8,
      size: 8,
      font: bold,
      color: CHARCOAL,
    });

    page.drawLine({
      start: { x: margin, y: y - rowHeight + 6 },
      end: { x: pageWidth - margin, y: y - rowHeight + 6 },
      thickness: 0.35,
      color: rgb(0.89, 0.90, 0.92),
      dashArray: [2, 2],
    });

    y -= rowHeight;
  }

  if (y < 220) {
    newPage();
  }

  y -= 18;

  const summaryX = pageWidth - margin - 225;
  const summaryWidth = 225;

  const summaryRows: Array<
    [string, string, boolean]
  > = [
    ["Subtotal", money(subtotal), false],
    ["Discount", money(discountAmount), false],
  ];

  let summaryY = y;

  summaryRows.forEach(([label, value]) => {
    page.drawText(label, {
      x: summaryX,
      y: summaryY,
      size: 8,
      font: regular,
      color: CHARCOAL,
    });

    page.drawText(value, {
      x:
        summaryX +
        summaryWidth -
        regular.widthOfTextAtSize(value, 8),
      y: summaryY,
      size: 8,
      font: regular,
      color: CHARCOAL,
    });

    summaryY -= 17;
  });

  page.drawRectangle({
    x: summaryX,
    y: summaryY - 8,
    width: summaryWidth,
    height: 32,
    color: BLUE,
  });

  page.drawRectangle({
    x: summaryX,
    y: summaryY + 21,
    width: summaryWidth,
    height: 3,
    color: GOLD,
  });

  page.drawText("TOTAL PAID", {
    x: summaryX + 12,
    y: summaryY + 4,
    size: 8.5,
    font: bold,
    color: GOLD,
  });

  const grandText = money(billAmount);
  page.drawText(grandText, {
    x:
      summaryX +
      summaryWidth -
      12 -
      bold.widthOfTextAtSize(grandText, 9),
    y: summaryY + 4,
    size: 9,
    font: bold,
    color: rgb(1, 1, 1),
  });

  page.drawText(
    "GST, where applicable, is included in the selling price.",
    {
      x: summaryX,
      y: summaryY - 18,
      size: 6.5,
      font: regular,
      color: GRAY,
      maxWidth: summaryWidth,
    },
  );

  const footerTextY = Math.max(115, summaryY - 70);

  if (showTerms && termsText) {
    page.drawRectangle({
      x: margin,
      y: footerTextY - 6,
      width: pageWidth - margin * 2,
      height: 24,
      color: rgb(0.97, 0.975, 0.985),
    });

    page.drawText(termsText, {
      x: margin + 10,
      y: footerTextY + 2,
      size: 6.5,
      font: regular,
      color: GRAY,
      maxWidth: pageWidth - margin * 2 - 20,
    });
  }

  if (showUpiQr || showBank) {
    const payY = Math.max(
      150,
      footerTextY + (showTerms ? 38 : 8),
    );

    page.drawRectangle({
      x: margin,
      y: payY,
      width: 250,
      height: 88,
      color: rgb(1, 0.995, 0.96),
      borderColor: GOLD,
      borderWidth: 0.8,
    });

    let textX = margin + 92;

    if (upiQrImage) {
      page.drawImage(upiQrImage, {
        x: margin + 10,
        y: payY + 10,
        width: 68,
        height: 68,
      });
    } else if (showUpiQr && upiId) {
      page.drawText("UPI", {
        x: margin + 28,
        y: payY + 42,
        size: 12,
        font: bold,
        color: BLUE,
      });
    }

    if (showUpiQr && upiId) {
      page.drawText("Scan & Pay", {
        x: textX,
        y: payY + 56,
        size: 8,
        font: bold,
        color: BLUE,
      });

      page.drawText(upiId, {
        x: textX,
        y: payY + 42,
        size: 7,
        font: regular,
        color: GRAY,
        maxWidth: 145,
      });
    }

    if (showBank) {
      const bankLines = [
        bankName ? bankName : "",
        accountNumber ? `A/C ${accountNumber}` : "",
        ifscCode ? `IFSC ${ifscCode}` : "",
      ].filter(Boolean);

      let bankY = payY + (showUpiQr ? 28 : 58);

      for (const line of bankLines.slice(0, 3)) {
        page.drawText(line, {
          x: textX,
          y: bankY,
          size: 6.5,
          font: regular,
          color: GRAY,
          maxWidth: 145,
        });
        bankY -= 11;
      }
    }
  }

  // Digital invoice / Google review / bill barcode verification strip.
  const verifyY = 56;
  drawCode39Barcode(page, billNumber, margin, verifyY + 5, 220, 22);
  page.drawText(billNumber, {
    x: margin, y: verifyY - 4, size: 5.8, font: bold, color: CHARCOAL,
  });

  const a4QrSize = 42;
  let qrX = pageWidth - margin - a4QrSize;
  if (reviewQrImage) {
    page.drawImage(reviewQrImage, { x: qrX, y: verifyY, width: a4QrSize, height: a4QrSize });
    page.drawText("GOOGLE REVIEW", {
      x: qrX - 1, y: verifyY - 8, size: 4.8, font: bold, color: BLUE,
    });
    qrX -= a4QrSize + 12;
  }
  if (invoiceQrImage) {
    page.drawImage(invoiceQrImage, { x: qrX, y: verifyY, width: a4QrSize, height: a4QrSize });
    page.drawText("VIEW INVOICE", {
      x: qrX + 1, y: verifyY - 8, size: 4.8, font: bold, color: BLUE,
    });
  }

  if (rewardPointsUsed > 0 || rewardPointsEarned > 0 || rewardClosingBalance > 0) {
    page.drawText(
      `Rewards: Earned ${rewardPointsEarned.toFixed(0)} | Balance ${rewardClosingBalance.toFixed(0)}${
        rewardPointsUsed > 0 ? ` | Used ${rewardPointsUsed.toFixed(0)}` : ""
      }`,
      { x: margin, y: 92, size: 6.3, font: bold, color: BLUE, maxWidth: 260 },
    );
  }

  drawFooter();

  const pdfBytes = await pdf.save();
  const fileName = `${safeFileName(billNumber)}.pdf`;

  return {
    pdfBytes: new Uint8Array(pdfBytes),
    fileName,
    customerName,
    customerPhone,
    billNumber,
    billAmount,
    paidAmount,
    dueAmount,
    paymentMethod,
  };
}

async function uploadPdfToWhatsApp({
  pdfBytes,
  fileName,
  accessToken,
  phoneNumberId,
  apiVersion,
}: {
  pdfBytes: Uint8Array;
  fileName: string;
  accessToken: string;
  phoneNumberId: string;
  apiVersion: string;
}) {
  const formData = new FormData();

  const pdfArrayBuffer = new ArrayBuffer(pdfBytes.byteLength);
  new Uint8Array(pdfArrayBuffer).set(pdfBytes);

  formData.append("messaging_product", "whatsapp");
  formData.append("type", "application/pdf");
  formData.append(
    "file",
    new Blob([pdfArrayBuffer], {
      type: "application/pdf",
    }),
    fileName,
  );

  const uploadResponse = await fetch(
    `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/media`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: formData,
      cache: "no-store",
    },
  );

  const uploadData =
    (await uploadResponse.json()) as
      | MetaMediaUploadResponse
      | MetaErrorResponse;

  if (
    !uploadResponse.ok ||
    !("id" in uploadData) ||
    !uploadData.id
  ) {
    return {
      success: false as const,
      status: uploadResponse.status || 500,
      stage: "media_upload",
      ...buildMetaError(uploadData as MetaErrorResponse),
    };
  }

  return {
    success: true as const,
    mediaId: uploadData.id,
  };
}

async function sendInvoiceTemplate({
  recipientPhone,
  customerName,
  billNumber,
  billAmount,
  paidAmount,
  dueAmount,
  paymentMethod,
  mediaId,
  fileName,
  accessToken,
  phoneNumberId,
  apiVersion,
  templateName,
  templateLanguage,
}: {
  recipientPhone: string;
  customerName: string;
  billNumber: string;
  billAmount: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethod: string;
  mediaId?: string;
  fileName: string;
  accessToken: string;
  phoneNumberId: string;
  apiVersion: string;
  templateName: string;
  templateLanguage: string;
}) {
  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: recipientPhone,
    type: "template",
    template: {
      name: templateName,
      language: {
        code: templateLanguage,
      },
      components: [
        ...(mediaId
          ? [{
              type: "header",
              parameters: [{
                type: "document",
                document: {
                  id: mediaId,
                  filename: fileName,
                },
              }],
            }]
          : []),
        {
          type: "body",
          parameters: [
            {
              type: "text",
              text: customerName,
            },
            {
              type: "text",
              text: billNumber,
            },
            {
              type: "text",
              text: templateAmount(billAmount),
            },
            {
              type: "text",
              text: templateAmount(paidAmount),
            },
            {
              type: "text",
              text: templateAmount(dueAmount),
            },
            {
              type: "text",
              text: paymentMethod,
            },
          ],
        },
      ],
    },
  };

  const messageResponse = await fetch(
    `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    },
  );

  const messageData =
    (await messageResponse.json()) as
      | MetaMessageResponse
      | MetaErrorResponse;

  if (
    !messageResponse.ok ||
    !("messages" in messageData) ||
    !Array.isArray(messageData.messages) ||
    messageData.messages.length === 0
  ) {
    return {
      success: false as const,
      status: messageResponse.status || 500,
      stage: "template_message_send",
      ...buildMetaError(messageData as MetaErrorResponse),
    };
  }

  return {
    success: true as const,
    messageId: messageData.messages[0]?.id || null,
    messageStatus:
      messageData.messages[0]?.message_status || "accepted",
    recipientWhatsAppId:
      messageData.contacts?.[0]?.wa_id ||
      recipientPhone,
  };
}

export async function POST(request: NextRequest) {
  try {
    let body: InvoiceRequest;

    try {
      const contentType =
        request.headers.get("content-type") || "";

      if (contentType.includes("multipart/form-data")) {
        const formData = await request.formData();

        body = {
          to: String(formData.get("to") || ""),
          sendWhatsApp: true,
          customerName: String(
            formData.get("customerName") || "",
          ),
          customerPhone: String(
            formData.get("customerPhone") ||
              formData.get("to") ||
              "",
          ),
          saleId: String(formData.get("saleId") || ""),
          billNumber: String(
            formData.get("billNumber") || "",
          ),
          billDate: String(
            formData.get("billDate") || "",
          ),
          paymentMethod: String(
            formData.get("paymentMethod") || "Cash",
          ),
          subtotal: String(
            formData.get("subtotal") ||
              formData.get("billAmount") ||
              "0",
          ),
          discountAmount: String(
            formData.get("discountAmount") || "0",
          ),
          taxAmount: String(
            formData.get("taxAmount") || "0",
          ),
          roundOff: String(
            formData.get("roundOff") || "0",
          ),
          billAmount: String(
            formData.get("billAmount") || "0",
          ),
          paidAmount: String(
            formData.get("paidAmount") || "0",
          ),
          dueAmount: String(
            formData.get("dueAmount") || "0",
          ),
          rewardPointsUsed: String(formData.get("rewardPointsUsed") || "0"),
          rewardDiscount: String(formData.get("rewardDiscount") || "0"),
          rewardPointsEarned: String(formData.get("rewardPointsEarned") || "0"),
          rewardClosingBalance: String(formData.get("rewardClosingBalance") || "0"),
          whatsappLanguage: String(
            formData.get("whatsappLanguage") ||
              formData.get("language") ||
              "telugu",
          ),
          items: (() => {
            try {
              const raw = String(
                formData.get("itemsJson") || "[]",
              );
              const parsed = JSON.parse(raw);
              return Array.isArray(parsed)
                ? (parsed as InvoiceItem[])
                : [];
            } catch {
              return [];
            }
          })(),
          duplicateCopy:
            String(formData.get("duplicateCopy") || "")
              .trim()
              .toLowerCase() === "true",
          invoiceStudio: (() => {
            try {
              const raw = String(
                formData.get("invoiceStudioJson") || "",
              );
              if (!raw) return null;
              const parsed = JSON.parse(raw);
              return parsed &&
                typeof parsed === "object" &&
                !Array.isArray(parsed)
                ? (parsed as Record<string, unknown>)
                : null;
            } catch {
              return null;
            }
          })(),
        };
      } else {
        body = (await request.json()) as InvoiceRequest;
      }
    } catch {
      return NextResponse.json(
        {
          success: false,
          error:
            "Request body must be valid JSON or multipart form data.",
        },
        {
          status: 400,
        },
      );
    }

    const whatsappMode =
      body.whatsappMode === "text" ? "text" : "document";

    // Automatic POS billing sends an approved text template. Do not build a
    // PDF (or fetch QR images) for that path: PDF generation is only needed
    // for PDF downloads and explicit document-invoice sends.
    const invoiceDetails = {
      customerName: text(body.customerName, "Customer"),
      customerPhone: text(body.customerPhone || body.to, "-"),
      billNumber: text(body.billNumber, "NCS-INVOICE"),
      billAmount: amount(body.billAmount),
      paidAmount: amount(body.paidAmount),
      dueAmount: amount(
        body.dueAmount,
        Math.max(0, amount(body.billAmount) - amount(body.paidAmount)),
      ),
      paymentMethod: text(body.paymentMethod, "Cash"),
    };

    const invoice =
      !body.sendWhatsApp || whatsappMode === "document"
        ? await createInvoicePdf(body)
        : null;

    if (!body.sendWhatsApp) {
      if (!invoice) {
        throw new Error("Invoice PDF generation did not return a document.");
      }

      return new NextResponse(invoice.pdfBytes, {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `inline; filename="${invoice.fileName}"`,
          "Cache-Control": "no-store, max-age=0",
          "X-NCS-Invoice-Engine": "canonical-v3",
          "X-NCS-UPI-Enabled":
            studioBool(
              body.invoiceStudio || null,
              "show_upi_qr",
              false,
            )
              ? "1"
              : "0",
          "X-NCS-UPI-ID":
            studioText(
              body.invoiceStudio || null,
              "upi_id",
            ) || "missing",
          "X-NCS-Invoice-Theme":
            studioText(
              body.invoiceStudio || null,
              "theme",
            ) || "signature",
          "X-NCS-Invoice-Mode":
            studioText(
              body.invoiceStudio || null,
              "active_tab",
            ) || "a4",
          "X-NCS-Duplicate-Copy":
            body.duplicateCopy === true ? "1" : "0",
        },
      });
    }

    const recipientPhone = normalizePhone(
      body.to || body.customerPhone,
    );

    if (
      recipientPhone.length < 10 ||
      recipientPhone.length > 15
    ) {
      return NextResponse.json(
        {
          success: false,
          stage: "phone_validation",
          error:
            "A valid WhatsApp number with country code is required.",
          receivedPhone: recipientPhone,
        },
        {
          status: 400,
        },
      );
    }

    const accessToken =
      process.env.WHATSAPP_ACCESS_TOKEN?.trim();
    const phoneNumberId =
      process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
    const apiVersion =
      process.env.WHATSAPP_API_VERSION?.trim() ||
      "v25.0";
    const {
      templateName,
      templateLanguage,
      selectedLanguage,
    } = resolveInvoiceTemplate(body.whatsappLanguage);

    if (!accessToken || !phoneNumberId) {
      return NextResponse.json(
        {
          success: false,
          stage: "environment_validation",
          error:
            "Missing WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID.",
        },
        {
          status: 500,
        },
      );
    }

    const invoiceFileName =
      invoice?.fileName || `${safeFileName(invoiceDetails.billNumber)}.pdf`;
    const uploadResult =
      whatsappMode === "document"
        ? await uploadPdfToWhatsApp({
            pdfBytes: invoice!.pdfBytes,
            fileName: invoiceFileName,
            accessToken,
            phoneNumberId,
            apiVersion,
          })
        : { success: true as const, mediaId: undefined };

    if (!uploadResult.success) {
      return NextResponse.json(
        {
          ...uploadResult,
          whatsappPdfSent: false,
          whatsappTextSent: false,
          templateName,
          templateLanguage,
          selectedLanguage,
        },
        {
          status: uploadResult.status,
        },
      );
    }

    const sendResult = await sendInvoiceTemplate({
      recipientPhone,
      customerName: invoiceDetails.customerName,
      billNumber: invoiceDetails.billNumber,
      billAmount: invoiceDetails.billAmount,
      paidAmount: invoiceDetails.paidAmount,
      dueAmount: invoiceDetails.dueAmount,
      paymentMethod: invoiceDetails.paymentMethod,
      mediaId: uploadResult.mediaId,
      fileName: invoiceFileName,
      accessToken,
      phoneNumberId,
      apiVersion,
      templateName,
      templateLanguage,
    });

    if (!sendResult.success) {
      return NextResponse.json(
        {
          whatsappPdfSent: false,
          whatsappTextSent: false,
          templateName,
          templateLanguage,
          selectedLanguage,
          ...sendResult,
        },
        {
          status: sendResult.status,
        },
      );
    }

    return NextResponse.json(
      {
        success: true,
        /*
         * Keep whatsappPdfSent=true for compatibility with the existing
         * offline-sync caller, while the actual approved delivery is the
         * message-only TEXT template.
         */
        whatsappPdfSent: whatsappMode === "document",
        whatsappTextSent: true,
        message:
          "NEW CITY STYLE invoice PDF sent to WhatsApp successfully.",
        billNumber: invoiceDetails.billNumber,
        fileName: invoiceFileName,
        recipientPhone,
        messageMode:
          whatsappMode === "text"
            ? "TEXT_TEMPLATE"
            : "DOCUMENT_TEMPLATE",
        whatsappMessageId: sendResult.messageId,
        messageStatus: sendResult.messageStatus,
        recipientWhatsAppId:
          sendResult.recipientWhatsAppId,
        templateName,
        templateLanguage,
        selectedLanguage,
        invoiceItemCount:
          Array.isArray(body.items) ? body.items.length : 0,
      },
      {
        status: 200,
      },
    );
  } catch (error) {
    console.error(
      "NEW CITY STYLE invoice PDF route error:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        whatsappPdfSent: false,
        error:
          error instanceof Error
            ? error.message
            : "Unexpected invoice WhatsApp error.",
        stage: "invoice_route_error",
      },
      {
        status: 500,
      },
    );
  }
}

export async function GET() {
  return NextResponse.json({
    success: true,
    route: "/api/whatsapp/invoice-pdf",
    method: "POST",
    message:
      "NEW CITY STYLE premium PDF invoice generator and WhatsApp sender is ready.",
    englishTemplateName:
      process.env.WHATSAPP_INVOICE_TEMPLATE_ENGLISH?.trim() ||
      "new_city_style_invoice_document_v2",
    englishTemplateLanguage:
      process.env.WHATSAPP_INVOICE_TEMPLATE_ENGLISH_LANGUAGE?.trim() ||
      "en_US",
    teluguTemplateName:
      "new_city_style_bill_utility",
    teluguTemplateLanguage:
      "te",
    whatsappMode: "DOCUMENT_TEMPLATE",
  });
}