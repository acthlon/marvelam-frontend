import { AlertCircle, AlertTriangle, CheckCircle2, Printer, X } from "lucide-react";

import formatNaira from "../../utils/formatNaira";
import { extractPaymentAmounts } from "../../utils/paymentCallback";
import { focusRing, theme } from "../../utils/theme";
import { formatOrderDate, STATUS_STYLES } from "./orderHelpers";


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

// What this does: Renders an itemized, print-ready Marvelam official invoice dialog.
// In simple English: Opens a formal boutique receipt showing every piece, wallet credit,
// discount, and amount paid so the client can print or save it as PDF.

export function InvoiceModal({ order, isOpen, onClose }) {
  if (!isOpen || !order) return null;

  const displayOrderNumber =
    order.order_number || (order.id ? String(order.id).slice(0, 8) : "N/A");
  const invoiceNumber = `INV-${String(displayOrderNumber).replace(/^#/, "")}`;
  const address = order.shipping_address_snapshot || {};
  const items = order.orderitems || order.items || [];

  const subtotal =
    parseFloat(order.sub_total_amount) ||
    items.reduce((sum, i) => {
      const itemPrice =
        parseFloat(i.sub_total) ||
        parseFloat(i.total_amount) ||
        (parseFloat(i.unit_price) || 0) * (Number(i.quantity) || 1);
      return sum + itemPrice;
    }, 0);

  const shippingFee = parseFloat(order.shipping_fee) || 0;
  const discount = parseFloat(order.total_discount) || 0;
  const grandTotal =
    parseFloat(order.total_amount) ||
    parseFloat(order.total_price) ||
    subtotal + shippingFee - discount;

  const { amountPaid, walletAmountPaid, remaining } = extractPaymentAmounts({
    ...order,
    total_amount: grandTotal,
  });

  const userEmail =
    address.email ||
    order.customer_email ||
    order.email ||
    localStorage.getItem("mac_user_email") ||
    sessionStorage.getItem("mac_user_email") ||
    "client@marvelam.com";

  const customerName =
    order.customer_name ||
    (address.first_name || address.last_name
      ? `${address.first_name || ""} ${address.last_name || ""}`.trim()
      : "Marvelam Valued Client");

  const streetLine = address.delivery_address || address.address || "";
  const regionLine = [address.city, address.state, address.country]
    .filter(Boolean)
    .join(", ");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Official Invoice ${invoiceNumber}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
    >
      <div
        className={`relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-6 shadow-2xl sm:p-8 ${theme.card}`}
      >
        {/* Modal Header & Print Controls */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <span className="font-display text-2xl font-semibold text-[#FFB400]">
              Marvelam
            </span>
            <span className={`font-sans text-xs ${theme.muted}`}>
              &bull; Official Atelier Invoice
            </span>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className={`flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 font-sans text-xs font-medium text-white transition-colors hover:border-[#FFB400] hover:text-[#FFB400] ${focusRing}`}
            >
              <Printer size={13} /> Print
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className={`cursor-pointer rounded-lg p-1.5 text-white/50 transition-colors hover:bg-white/10 hover:text-white ${focusRing}`}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Invoice Metadata */}
        <div className="mt-6 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
          <div>
            <p className={theme.muted}>Invoice Number</p>
            <p className="font-mono font-semibold text-white">{invoiceNumber}</p>
            <p className={`mt-2.5 ${theme.muted}`}>Order Reference</p>
            <p className="font-mono font-semibold text-white">
              #{displayOrderNumber}
            </p>
            <p className={`mt-2.5 ${theme.muted}`}>Order Date</p>
            <p className="font-sans text-white">
              {formatOrderDate(order.ordered_day || order.created_at)}
            </p>
          </div>
          <div className="sm:text-right">
            <p className={theme.muted}>Billed &amp; Consigned To</p>
            <p className="font-sans font-semibold text-white">{customerName}</p>
            <p className={`mt-1 font-sans ${theme.muted}`}>{userEmail}</p>
            {address.phone_number && (
              <p className={`mt-0.5 font-sans ${theme.muted}`}>
                {address.phone_number}
              </p>
            )}
            {streetLine && (
              <p className={`mt-1 font-sans ${theme.muted}`}>
                {streetLine}
                {regionLine ? `, ${regionLine}` : ""}
              </p>
            )}
          </div>
        </div>

        {/* Itemized Table */}
        <div className="mt-6 overflow-hidden rounded-xl border border-white/10">
          <table className="w-full text-left font-sans text-xs">
            <thead className="border-b border-white/10 bg-white/[0.04]">
              <tr>
                <th className="p-3 font-semibold text-white">Piece</th>
                <th className="p-3 text-center font-semibold text-white">Qty</th>
                <th className="p-3 text-right font-semibold text-white">
                  Unit Price
                </th>
                <th className="p-3 text-right font-semibold text-white">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {items.map((item, idx) => {
                const qty = Number(item.quantity) || 1;
                const unitPrice = parseFloat(item.unit_price) || 0;
                const itemTotal =
                  parseFloat(item.total_amount) || unitPrice * qty;
                return (
                  <tr key={item.id || idx}>
                    <td className="p-3 text-white/90">
                      <p className="font-medium">
                        {item.name || "Marvelam Bespoke Piece"}
                      </p>
                      {item.sku && (
                        <p className="mt-0.5 font-mono text-[10px] text-white/45">
                          SKU: {item.sku}
                        </p>
                      )}
                    </td>
                    <td className="p-3 text-center text-white/70">{qty}</td>
                    <td className="p-3 text-right text-white/70">
                      {formatNaira(unitPrice)}
                    </td>
                    <td className="p-3 text-right font-semibold text-[#FFB400]">
                      {formatNaira(itemTotal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Financial Ledger Summary */}
        <div className="mt-6 flex justify-end">
          <div className="w-full max-w-xs space-y-2 font-sans text-xs">
            <div className="flex justify-between">
              <span className={theme.muted}>Subtotal</span>
              <span className="text-white">{formatNaira(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className={theme.muted}>Delivery &amp; Handling</span>
              <span className="text-white">
                {shippingFee > 0 ? formatNaira(shippingFee) : formatNaira(0)}
              </span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Privilege Discount</span>
                <span>-{formatNaira(discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-white/10 pt-2.5 text-sm font-bold">
              <span className="text-white">Grand Total</span>
              <span className="text-[#FFB400]">{formatNaira(grandTotal)}</span>
            </div>
            {walletAmountPaid > 0 && (
              <div className="flex justify-between text-[11px] text-white/65">
                <span>Paid via Atelier Wallet</span>
                <span>{formatNaira(walletAmountPaid)}</span>
              </div>
            )}
            {amountPaid > 0 && (
              <div className="flex justify-between text-[11px] text-white/65">
                <span>Verified Amount Paid</span>
                <span>{formatNaira(amountPaid)}</span>
              </div>
            )}
            {remaining > 0 && amountPaid > 0 && (
              <div className="flex justify-between text-[11px] font-semibold text-amber-300">
                <span>Remaining Balance</span>
                <span>{formatNaira(remaining)}</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 border-t border-white/5 pt-4 text-center font-sans text-[11px] text-white/40">
          Thank you for choosing Marvelam Luxury Apparel &amp; Textiles.
        </div>
      </div>
    </div>
  );
}
