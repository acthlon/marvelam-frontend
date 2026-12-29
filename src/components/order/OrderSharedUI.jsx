import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  Loader2,
  X,
} from "lucide-react";

import apiClient, { ENDPOINTS } from "../../utils/client";
import formatNaira from "../../utils/formatNaira";
import {
  extractPaymentAmounts,
  isCashOnDeliveryMethod,
} from "../../utils/paymentCallback";
import { focusRing } from "../../utils/theme";
import {
  formatMethodLabel,
  formatOrderDate,
  STATUS_STYLES,
} from "./orderHelpers";
import logo from "../../assets/logo.png"

// SECTION 1: DISMISSIBLE EMAIL REDIRECT NOTICE BANNER

// What this does: Renders a luxury dismissible banner for underpayment email redirect
// states (?status=already_paid, ?error=gateway_unavailable, ?error=invalid_or_expired_link,
// ?error=payment_not_found).
// In simple English: Shows a clear, reassuring or actionable concierge notice at the top
// of the order screen with a close button so the client always knows what happened.

const NOTICE_TONE_STYLES = Object.freeze({
  success: {
    icon: CheckCircle2,
    role: "status",
    container:
      "border-emerald-500/35 bg-gradient-to-r from-emerald-950/45 via-[#151515] to-[#151515]",
    badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    title: "text-emerald-300",
    body: "text-white/85",
  },
  warning: {
    icon: AlertTriangle,
    role: "alert",
    container:
      "border-amber-500/35 bg-gradient-to-r from-amber-950/45 via-[#151515] to-[#151515]",
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    title: "text-amber-300",
    body: "text-white/85",
  },
  error: {
    icon: AlertCircle,
    role: "alert",
    container:
      "border-red-500/35 bg-gradient-to-r from-red-950/45 via-[#151515] to-[#151515]",
    badge: "bg-red-500/15 text-red-400 border-red-500/30",
    title: "text-red-300",
    body: "text-white/85",
  },
});

export function OrderRedirectNotice({ notice, onDismiss, className = "" }) {
  if (!notice) return null;

  const tone = NOTICE_TONE_STYLES[notice.tone] || NOTICE_TONE_STYLES.warning;
  const ToneIcon = tone.icon;

  return (
    <div
      role={tone.role}
      className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3.5 shadow-lg sm:items-center sm:px-5 ${tone.container} ${className}`}
    >
      <div className="flex items-start gap-3 sm:items-center">
        <span
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border sm:mt-0 ${tone.badge}`}
        >
          <ToneIcon size={16} />
        </span>
        <div className="font-sans text-xs leading-relaxed">
          {notice.title && (
            <p className={`font-bold uppercase tracking-wider ${tone.title}`}>
              {notice.title}
            </p>
          )}
          <p className={`mt-0.5 text-xs sm:text-sm ${tone.body}`}>
            {notice.message}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className={`shrink-0 cursor-pointer rounded-lg p-1.5 text-white/50 transition-colors hover:bg-white/10 hover:text-white ${focusRing}`}
      >
        <X size={16} />
      </button>
    </div>
  );
}


// SECTION 2: REUSABLE ORDER STATUS BADGE

// What this does: Renders the luxury pill badge for any order lifecycle state.
// In simple English: Draws the color-coded status seal on the corner of an order card.

export function StatusBadge({ category, size = "sm" }) {
  const config = STATUS_STYLES[category] || STATUS_STYLES.Processing;
  const Icon = config.icon;
  const sizing =
    size === "md"
      ? "px-3.5 py-1.5 text-xs gap-2"
      : "px-3 py-1 text-[11px] gap-1.5";

  return (
    <span
      className={`inline-flex items-center rounded-full border font-sans font-semibold ${sizing} ${config.className}`}
    >
      <Icon size={size === "md" ? 13 : 12} />
      {config.label}
    </span>
  );
}


// SECTION 3: PRINTABLE OFFICIAL INVOICE MODAL

// What this does: Renders a crisp, print-ready A4 Marvelam official invoice inside a
//   dark modal frame with live payment status seals, 3-column metadata, variant-aware
//   line items, and a complete settlement ledger.
// In simple English: Opens a real boutique receipt on clean white paper (so what you
//   see on screen is exactly what prints or saves to PDF, with zero dark-ink waste).

function resolveInvoicePaymentBadge({
  isCashOnDelivery,
  amountPaid,
  grandTotal,
  remaining,
  excess,
  discrepancy,
}) {
  if (discrepancy === "OVERPAID" || (excess > 0 && grandTotal > 0)) {
    return {
      label: "Overpaid",
      pill: "border-emerald-200 bg-emerald-50 text-emerald-700",
      dot: "bg-emerald-500",
      note: "A surplus payment was recorded on this order. Visit Order Details to credit your Atelier Wallet or request a refund.",
    };
  }
  if (isCashOnDelivery && amountPaid <= 0) {
    return {
      label: "Pay on Delivery",
      pill: "border-sky-200 bg-sky-50 text-sky-800",
      dot: "bg-sky-500",
      note: "Please have the exact balance ready for the courier upon delivery of your Marvelam parcel.",
    };
  }
  if (amountPaid >= grandTotal && grandTotal > 0) {
    return {
      label: "Paid in Full",
      pill: "border-emerald-200 bg-emerald-50 text-emerald-700",
      dot: "bg-emerald-500",
      note: "This invoice serves as official proof of purchase for your Marvelam order. Keep your order reference handy for tailoring inquiries or returns.",
    };
  }
  if (amountPaid > 0 && remaining > 0) {
    return {
      label: "Partial Payment",
      pill: "border-amber-200 bg-amber-50 text-amber-800",
      dot: "bg-amber-500",
      note: "Your order is temporarily on hold pending settlement of the remaining balance shown on this invoice.",
    };
  }
  return {
    label: "Awaiting Payment",
    pill: "border-amber-200 bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
    note: "Payment has not yet been confirmed for this order. Complete checkout from Order Details to initiate fulfillment.",
  };
}

export function InvoiceModal({ order, isOpen, onClose }) {
  const invoiceSheetRef = useRef(null);
  const previewContainerRef = useRef(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [previewMetrics, setPreviewMetrics] = useState({ scale: 1, height: 0 });
  const [hydratedState, setHydratedState] = useState({
    orderNumber: "",
    data: null,
  });

  // Scale the fixed 780px A4 invoice cleanly to fit any phone viewport with zero scroll
  useEffect(() => {
    if (!isOpen) return undefined;

    const updateScale = () => {
      const container = previewContainerRef.current;
      const sheet = invoiceSheetRef.current;
      if (!container || !sheet) return;
      const nextScale = Math.min(1, container.clientWidth / 780);
      setPreviewMetrics({
        scale: nextScale,
        height: sheet.offsetHeight * nextScale,
      });
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    if (previewContainerRef.current) observer.observe(previewContainerRef.current);
    if (invoiceSheetRef.current) observer.observe(invoiceSheetRef.current);
    window.addEventListener("resize", updateScale);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, [isOpen, order, hydratedState]);

  // OrderHistory passes a summary object without shipping_address_snapshot or
  // payment_reference. Hydrate full real data from ORDER_DETAILS when opened there.
  const orderNumberKey = order?.order_number ? String(order.order_number) : "";
  const needsHydration = Boolean(
    isOpen &&
      order &&
      orderNumberKey &&
      (!order.shipping_address_snapshot ||
        !("payment_reference" in order) ||
        order.sub_total_amount === undefined)
  );

  useEffect(() => {
    if (!needsHydration) return undefined;
    let ignore = false;

    apiClient
      .get(ENDPOINTS.ORDER_DETAILS(encodeURIComponent(orderNumberKey)))
      .then((res) => {
        if (!ignore && res?.data) {
          setHydratedState({ orderNumber: orderNumberKey, data: res.data });
        }
      })
      .catch(() => {
        // Fallback to passed summary order silently if detail fetch fails
      });

    return () => {
      ignore = true;
    };
  }, [needsHydration, orderNumberKey]);

  if (!isOpen || !order) return null;

  const effectiveOrder =
    hydratedState.orderNumber === orderNumberKey && hydratedState.data
      ? { ...order, ...hydratedState.data }
      : order;

  // Strict unified format across desktop, mobile, and PDF filename:
  // Order Reference: #ORD-XXXX | Invoice Number: #INV-ORD-XXXX | File: INV-ORD-XXXX.pdf
  const rawOrderCode = String(
    effectiveOrder.order_number ||
      (effectiveOrder.id
        ? `ORD-${String(effectiveOrder.id).slice(0, 8)}`
        : "ORD-NA")
  )
    .trim()
    .replace(/^#+/, "")
    .replace(/^INV-/i, "")
    .toUpperCase();
  const normalizedOrderCode = rawOrderCode.startsWith("ORD-")
    ? rawOrderCode
    : `ORD-${rawOrderCode}`;
  const displayOrderNumber = normalizedOrderCode;
  const invoiceNumber = `INV-${normalizedOrderCode}`;

  // Generates a compact, print-identical A4 PDF (~120-250 KB) on both desktop and mobile
  const handleDownloadPdf = async () => {
    if (!invoiceSheetRef.current || isDownloading) return;
    setDownloadError("");
    setIsDownloading(true);
    const node = invoiceSheetRef.current;
    const previousTransform = node.style.transform;

    try {
      const [{ toJpeg }, { jsPDF }] = await Promise.all([
        import("html-to-image"),
        import("jspdf"),
      ]);

      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      // Remove scale() on the live node during capture so computed styles use true 1:1 780px metrics
      node.style.transform = "none";
      const captureWidth = 780;
      const captureHeight = node.scrollHeight;

      const dataUrl = await toJpeg(node, {
        width: captureWidth,
        height: captureHeight,
        pixelRatio: 1.5,
        quality: 0.85,
        backgroundColor: "#ffffff",
        cacheBust: true,
      });

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 8;
      const printableWidth = pageWidth - margin * 2;
      const printableHeight = pageHeight - margin * 2;

      // Scale proportionally to fit the entire invoice on a single standard A4 page
      const scale = Math.min(
        printableWidth / captureWidth,
        printableHeight / captureHeight
      );
      const imgWidth = captureWidth * scale;
      const imgHeight = captureHeight * scale;
      const xOffset = (pageWidth - imgWidth) / 2;

      pdf.addImage(
        dataUrl,
        "JPEG",
        xOffset,
        margin,
        imgWidth,
        imgHeight,
        undefined,
        "FAST"
      );
      pdf.save(`${invoiceNumber}.pdf`);
    } catch (err) {
      console.error("Invoice PDF download failed:", err);
      setDownloadError("Could not generate PDF. Please try again.");
    } finally {
      node.style.transform = previousTransform;
      setIsDownloading(false);
    }
  };
  const address = effectiveOrder.shipping_address_snapshot || {};
  const items = effectiveOrder.orderitems || effectiveOrder.items || [];

  const subtotal =
    parseFloat(effectiveOrder.sub_total_amount) ||
    items.reduce((sum, i) => {
      const itemPrice =
        parseFloat(i.sub_total) ||
        parseFloat(i.total_amount) ||
        (parseFloat(i.unit_price) || 0) * (Number(i.quantity) || 1);
      return sum + itemPrice;
    }, 0);

  const shippingFee = parseFloat(effectiveOrder.shipping_fee) || 0;
  const discount = parseFloat(effectiveOrder.total_discount) || 0;
  const grandTotal =
    parseFloat(effectiveOrder.total_amount) ||
    parseFloat(effectiveOrder.total_price) ||
    Math.max(0, subtotal + shippingFee - discount);

  const { amountPaid, walletAmountPaid, remaining, excess } =
    extractPaymentAmounts({
      ...effectiveOrder,
      total_amount: grandTotal,
    });

  const isCashOnDelivery = isCashOnDeliveryMethod({
    code: effectiveOrder.payment_method_name,
  });
  const discrepancy = String(effectiveOrder.payment_discrepancy || "")
    .toUpperCase()
    .trim();

  const statusBadge = resolveInvoicePaymentBadge({
    isCashOnDelivery,
    amountPaid,
    grandTotal,
    remaining,
    excess,
    discrepancy,
  });

  const totalPieceCount =
    Number(effectiveOrder.total_items) ||
    items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);

  // Payment method & reference label (handles split tender clearly)
  const gatewayPaid = Math.max(0, amountPaid - walletAmountPaid);
  const paymentMethodLabel =
    walletAmountPaid > 0 && gatewayPaid > 0
      ? `Wallet + ${formatMethodLabel(effectiveOrder.payment_method_name, "Online Payment")}`
      : walletAmountPaid > 0
        ? "Marvelam Atelier Wallet"
        : formatMethodLabel(effectiveOrder.payment_method_name, "Not Specified");

  const rawPaymentRef =
    effectiveOrder.payment_reference ||
    effectiveOrder.transaction_reference ||
    effectiveOrder.reference ||
    "";
  const transactionRef =
    rawPaymentRef ||
    (isCashOnDelivery && amountPaid <= 0 ? "Pending Delivery" : "—");

  const userEmail =
    address.email ||
    effectiveOrder.customer_email ||
    effectiveOrder.email ||
    localStorage.getItem("mac_user_email") ||
    sessionStorage.getItem("mac_user_email") ||
    "";

  const snapshotFullName =
    `${address.first_name || ""} ${address.last_name || ""}`.trim();
  const customerName =
    snapshotFullName ||
    effectiveOrder.customer_name ||
    effectiveOrder.user_full_name ||
    userEmail ||
    "—";

  const currencyCode = String(effectiveOrder.currency || "NGN").toUpperCase();
  const currencyDisplay =
    currencyCode === "NGN" ? "NGN (₦)" : currencyCode;

  const streetLine = address.delivery_address || address.address || "";
  const regionLine = [address.city, address.state, address.country]
    .filter(Boolean)
    .join(", ");

  const realCustomerNote = String(effectiveOrder.customer_note || "").trim();

  const balanceDue =
    isCashOnDelivery && amountPaid <= 0 ? grandTotal : remaining;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Official Invoice ${invoiceNumber}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="my-auto w-full max-w-[780px] space-y-3"
      >
        {/* Dark Modal Action Bar (hidden when printing) */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#141414]/95 px-4 py-2.5 shadow-lg print:hidden">
          <div className="flex items-center gap-2 text-xs text-white/75">
            <span className="font-display text-lg font-semibold text-[#FFB400]">
              Marvelam
            </span>
            <span className="text-white/30">&bull;</span>
            <span className="font-sans">Official Invoice Preview</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloading}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#FFB400] px-3.5 py-1.5 font-sans text-xs font-bold text-[#0F0F0F] transition-colors hover:bg-[#FFB400]/90 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
            >
              {isDownloading ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Downloading...</span>
                </>
              ) : (
                <>
                  <Download size={13} />
                  <span>Download PDF</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className={`cursor-pointer rounded-lg p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white ${focusRing}`}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {downloadError && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/30 bg-red-950/70 px-3.5 py-2 text-xs text-red-200 print:hidden"
          >
            {downloadError}
          </div>
        )}

        {/* Scale-to-fit preview: shows full desktop A4 receipt cleanly on phones with zero scroll */}
        <div
          ref={previewContainerRef}
          className="relative w-full overflow-hidden rounded-2xl shadow-2xl"
          style={
            previewMetrics.height > 0
              ? { height: `${previewMetrics.height}px` }
              : undefined
          }
        >
          <article
            ref={invoiceSheetRef}
            id="invoice-print-sheet"
            style={{
              transform: `scale(${previewMetrics.scale})`,
              transformOrigin: "top left",
            }}
            className="w-[780px] overflow-hidden rounded-2xl border border-neutral-200 bg-white font-sans text-neutral-900"
          >
            {/* Top Gold Accent Bar */}
            <div
              aria-hidden="true"
              className="h-1.5 w-full bg-gradient-to-r from-[#B8860B] via-[#FFB400] to-[#B8860B]"
            />

            <div className="space-y-6 p-8">
              {/* 1. Brand Letterhead & Invoice Seal */}
              <header className="flex flex-row items-start justify-between gap-6 border-b border-neutral-200 pb-5">
                <div className="space-y-2.5">
                  <div className="inline-flex items-center rounded-xl bg-[#0F0F0F] px-3.5 py-2">
                    <img
                      src={logo}
                      alt="Marvelam Apparel & Clothing"
                      decoding="async"
                      className="h-14 w-auto max-w-[260px] object-contain object-left"
                    />
                  </div>
                  <p className="pt-1 text-xs leading-relaxed text-neutral-500">
                    <span className="block whitespace-nowrap">
                      Plot 14, Admiralty Way, Lekki Phase 1, Lagos
                    </span>
                    <span className="block whitespace-nowrap">
                      concierge@marvelam.com &bull; +234 800 622 0000
                    </span>
                  </p>
                </div>

                <div className="shrink-0 space-y-2 text-right">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A6F04]">
                    Official Invoice
                  </p>
                  <p className="whitespace-nowrap font-mono text-xl font-bold tracking-tight text-neutral-900">
                    #{invoiceNumber}
                  </p>
                  <div className="flex justify-end pt-1">
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${statusBadge.pill}`}
                    >
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${statusBadge.dot}`}
                      />
                      <span>{statusBadge.label}</span>
                    </span>
                  </div>
                </div>
              </header>

              {/* 2. 3-Column Metadata Grid (locked desktop layout) */}
              <section className="grid grid-cols-3 gap-6 text-xs">
                {/* Bill To */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    Billed &amp; Shipped To
                  </p>
                  <p className="text-sm font-semibold text-neutral-900">
                    {customerName}
                  </p>
                  {(streetLine || regionLine) && (
                    <p className="leading-relaxed text-neutral-600">
                      {streetLine}
                      {streetLine && regionLine ? <br /> : null}
                      {regionLine}
                    </p>
                  )}
                  {(userEmail || address.phone_number) && (
                    <p className="pt-0.5 text-neutral-500">
                      {userEmail}
                      {userEmail && address.phone_number ? <br /> : null}
                      {address.phone_number}
                    </p>
                  )}
                </div>

                {/* Order Details */}
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    Order Details
                  </p>
                  <div className="space-y-1.5">
                    <div>
                      <span className="text-neutral-500">Order Reference</span>
                      <p className="font-mono font-semibold text-neutral-900">
                        #{displayOrderNumber}
                      </p>
                    </div>
                    <div>
                      <span className="text-neutral-500">Order Date</span>
                      <p className="font-medium text-neutral-900">
                        {formatOrderDate(
                          effectiveOrder.ordered_day || effectiveOrder.created_at
                        )}
                      </p>
                    </div>
                    {effectiveOrder.tracking_id && (
                      <div>
                        <span className="text-neutral-500">
                          Waybill / Tracking
                        </span>
                        <p className="font-mono font-medium text-neutral-700">
                          {effectiveOrder.tracking_id}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Payment Details */}
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    Payment Details
                  </p>
                  <div className="space-y-1.5">
                    <div>
                      <span className="text-neutral-500">Method</span>
                      <p className="font-medium text-neutral-900">
                        {paymentMethodLabel}
                      </p>
                    </div>
                    <div>
                      <span className="text-neutral-500">Transaction Ref</span>
                      <p className="break-all font-mono text-[11px] font-medium leading-snug text-neutral-700">
                        {transactionRef}
                      </p>
                    </div>
                    <div>
                      <span className="text-neutral-500">Currency</span>
                      <p className="font-medium text-neutral-900">
                        {currencyDisplay}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

            {/* 3. Itemized Order Table */}
            <section className="w-full">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-y border-neutral-200 bg-neutral-50 text-neutral-500">
                    <th className="py-2.5 pr-3 font-semibold uppercase tracking-wider">
                      Description
                    </th>
                    <th className="w-12 px-2 py-2.5 text-center font-semibold uppercase tracking-wider whitespace-nowrap">
                      Qty
                    </th>
                    <th className="w-28 px-2 py-2.5 text-right font-semibold uppercase tracking-wider whitespace-nowrap">
                      Unit Price
                    </th>
                    <th className="w-28 py-2.5 pl-2 text-right font-semibold uppercase tracking-wider whitespace-nowrap">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {items.map((item, idx) => {
                    const qty = Number(item.quantity) || 1;
                    const unitPrice = parseFloat(item.unit_price) || 0;
                    const lineSubtotal =
                      parseFloat(item.sub_total) || unitPrice * qty;
                    const itemDiscount = parseFloat(item.total_discount) || 0;
                    const itemTotal =
                      parseFloat(item.total_amount) ||
                      Math.max(0, lineSubtotal - itemDiscount);
                    const variantSize = item.variant_details?.size;
                    const variantColor = item.variant_details?.color;
                    const isMaterial = String(item.model_name || "")
                      .toLowerCase()
                      .includes("material");
                    const metaParts = [
                      isMaterial ? "Textile" : null,
                      variantSize ? `Size: ${variantSize}` : null,
                      variantColor ? `Color: ${variantColor}` : null,
                    ].filter(Boolean);

                    return (
                      <tr key={item.id || idx}>
                        <td className="py-3 pr-3">
                          <p className="text-sm font-semibold text-neutral-900">
                            {item.name || "Marvelam Bespoke Piece"}
                          </p>
                          {(metaParts.length > 0 || item.sku) && (
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] leading-normal text-neutral-500">
                              {metaParts.map((part, partIdx) => (
                                <span key={part}>
                                  {partIdx > 0 ? "• " : ""}
                                  {part}
                                </span>
                              ))}
                              {item.sku && (
                                <span className="font-mono whitespace-nowrap">
                                  {metaParts.length > 0 ? "• " : ""}SKU:{" "}
                                  {item.sku}
                                </span>
                              )}
                            </div>
                          )}
                          {itemDiscount > 0 && (
                            <p className="mt-1.5 text-[11px] font-medium leading-normal text-emerald-700 tabular-nums">
                              Item discount applied: -{formatNaira(itemDiscount)}
                            </p>
                          )}
                        </td>
                        <td className="px-2 py-3 text-center font-medium text-neutral-700 tabular-nums whitespace-nowrap">
                          {qty}
                        </td>
                        <td className="px-2 py-3 text-right text-neutral-700 tabular-nums whitespace-nowrap">
                          {formatNaira(unitPrice)}
                        </td>
                        <td className="py-3 pl-2 text-right font-semibold text-neutral-900 tabular-nums whitespace-nowrap">
                          {formatNaira(itemTotal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>

            {/* 4. Customer Note & Settlement Ledger (locked 2-column desktop layout) */}
            <section className="grid grid-cols-12 gap-6 pt-2">
              <div className="col-span-6 flex flex-col justify-end">
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs leading-relaxed">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-900">
                    Customer Note
                  </p>
                  {realCustomerNote && (
                    <p className="mb-2 font-medium text-neutral-800">
                      “{realCustomerNote}”
                    </p>
                  )}
                  <p className="text-neutral-600">{statusBadge.note}</p>
                </div>
              </div>

              <div className="col-span-6">
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-4">
                    <span className="whitespace-nowrap text-neutral-500">
                      Subtotal ({totalPieceCount}{" "}
                      {totalPieceCount === 1 ? "item" : "items"})
                    </span>
                    <span className="shrink-0 whitespace-nowrap font-medium text-neutral-900 tabular-nums">
                      {formatNaira(subtotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="whitespace-nowrap text-neutral-500">
                      Delivery &amp; Handling
                    </span>
                    <span className="shrink-0 whitespace-nowrap font-medium text-neutral-900 tabular-nums">
                      {formatNaira(shippingFee)}
                    </span>
                  </div>
                  {discount > 0 && (
                    <div className="flex items-center justify-between gap-4 text-emerald-700">
                      <span className="whitespace-nowrap">
                        Privilege Discount
                      </span>
                      <span className="shrink-0 whitespace-nowrap font-medium tabular-nums">
                        -{formatNaira(discount)}
                      </span>
                    </div>
                  )}

                  {/* Grand Total */}
                  <div className="mt-2 flex items-center justify-between gap-4 border-y-2 border-neutral-900 py-3">
                    <span className="whitespace-nowrap text-sm font-bold uppercase tracking-wide text-neutral-900">
                      Total
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-xl font-bold text-neutral-900 tabular-nums">
                      {formatNaira(grandTotal)}
                    </span>
                  </div>

                  {/* Settlement Breakdown */}
                  <div className="space-y-1.5 pt-1">
                    {walletAmountPaid > 0 && (
                      <div className="flex items-center justify-between gap-4">
                        <span className="whitespace-nowrap text-neutral-500">
                          Paid via Marvelam Wallet
                        </span>
                        <span className="shrink-0 whitespace-nowrap font-medium text-neutral-700 tabular-nums">
                          -{formatNaira(walletAmountPaid)}
                        </span>
                      </div>
                    )}
                    {gatewayPaid > 0 && (
                      <div className="flex items-center justify-between gap-4">
                        <span className="whitespace-nowrap text-neutral-500">
                          {walletAmountPaid > 0
                            ? "Paid via Gateway"
                            : "Verified Amount Paid"}
                        </span>
                        <span className="shrink-0 whitespace-nowrap font-medium text-neutral-700 tabular-nums">
                          {walletAmountPaid > 0
                            ? `-${formatNaira(gatewayPaid)}`
                            : formatNaira(amountPaid)}
                        </span>
                      </div>
                    )}
                    {excess > 0 && (
                      <div className="flex items-center justify-between gap-4 text-emerald-700">
                        <span className="whitespace-nowrap font-medium">
                          Surplus Recorded
                        </span>
                        <span className="shrink-0 whitespace-nowrap font-semibold tabular-nums">
                          +{formatNaira(excess)}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-4 pt-0.5">
                      <span className="whitespace-nowrap text-neutral-500">
                        {isCashOnDelivery && amountPaid <= 0
                          ? "Payable on Delivery"
                          : "Balance Due"}
                      </span>
                      <span
                        className={`shrink-0 whitespace-nowrap font-semibold tabular-nums ${balanceDue > 0 ? "text-amber-700" : "text-emerald-700"
                          }`}
                      >
                        {formatNaira(balanceDue)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 5. Editorial Footer */}
            <footer className="flex flex-row items-center justify-between gap-4 border-t border-neutral-200 pt-6 text-xs text-neutral-500">
              <p className="whitespace-nowrap">
                Thank you for choosing{" "}
                <span className="font-semibold text-neutral-900">Marvelam</span>{" "}
                Apparel &amp; Clothing.
              </p>
              <p className="whitespace-nowrap">
                Questions?{" "}
                <span className="font-medium text-neutral-900">
                  concierge@marvelam.com
                </span>
              </p>
            </footer>
          </div>
        </article>
        </div>
      </div>
    </div>
  );
}
