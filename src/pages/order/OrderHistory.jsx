import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import axios from "axios";
import {
  Package,
  MapPin,
  Settings,
  LogOut,
  Truck,
  CheckCircle2,
  XCircle,
  Clock,
  Download,
  Heart,
  Star,
  Search,
  AlertCircle,
  RefreshCw,
  ShoppingBag,
  RotateCcw,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  Printer,
  X,
  LayoutDashboard,
} from "lucide-react";

import { theme, focusRing } from "../../utils/theme";
import formatNaira from "../../utils/formatNaira";

/* ─────────────────────────── Navigation & Status Tokens ─────────────────────────── */

const ACCOUNT_NAV = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/account" },
  { label: "Orders", icon: Package, active: true, path: "/account/orders" },
  { label: "Wishlist", icon: Heart, path: "/ready-made" },
  { label: "Addresses", icon: MapPin, path: "/account" },
  { label: "Account Details", icon: Settings, path: "/account" },
];

export const STATUS_FILTERS = [
  "All Orders",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
  "Failed",
  "Returned",
];

export const STATUS_STYLES = {
  Processing: {
    icon: Clock,
    className: "border-[#FFB400]/40 bg-[#FFB400]/10 text-[#FFB400]",
    label: "Processing",
  },
  Shipped: {
    icon: Truck,
    className: "border-blue-400/40 bg-blue-400/10 text-blue-400",
    label: "Shipped",
  },
  Delivered: {
    icon: CheckCircle2,
    className: "border-emerald-500/40 bg-emerald-500/10 text-emerald-400",
    label: "Delivered",
  },
  Cancelled: {
    icon: XCircle,
    className: "border-neutral-500/40 bg-neutral-500/10 text-neutral-400",
    label: "Cancelled",
  },
  Failed: {
    icon: AlertCircle,
    className: "border-red-500/40 bg-red-500/10 text-red-400",
    label: "Failed",
  },
  Returned: {
    icon: RotateCcw,
    className: "border-purple-400/40 bg-purple-400/10 text-purple-400",
    label: "Returned",
  },
};

/* ─────────────────────────── Categorization & Helpers ─────────────────────────── */

export function getOrderCategory(order) {
  if (!order) return "Processing";

  const orderStatus = String(
    order.order_status || order.status || "",
  )
    .toUpperCase()
    .trim();

  const deliveryStatus = String(order.delivery_status || "")
    .toUpperCase()
    .trim()
    .replace(/_/g, " ");

  if (
    orderStatus === "FAILED" ||
    deliveryStatus === "FAILED" ||
    deliveryStatus === "FAILED DELIVERY"
  ) {
    return "Failed";
  }

  if (
    orderStatus === "CANCELED" ||
    orderStatus === "CANCELLED" ||
    deliveryStatus === "CANCELED" ||
    deliveryStatus === "CANCELLED"
  ) {
    return "Cancelled";
  }

  if (orderStatus === "RETURNED" || deliveryStatus === "RETURNED") {
    return "Returned";
  }

  if (
    deliveryStatus === "DELIVERED" ||
    orderStatus === "COMPLETED" ||
    Boolean(order.delivered_day)
  ) {
    return "Delivered";
  }

  if (deliveryStatus === "SHIPPED" || deliveryStatus === "OUT FOR DELIVERY") {
    return "Shipped";
  }

  if (
    (orderStatus === "CONFIRMED" ||
      orderStatus === "CREATED" ||
      orderStatus === "PAID" ||
      !orderStatus) &&
    (deliveryStatus === "PENDING" ||
      deliveryStatus === "WAITING TO BE SHIPPED" ||
      !deliveryStatus)
  ) {
    return "Processing";
  }

  if (order.delivered_day) return "Delivered";
  return "Processing";
}

function formatOrderDate(dateStr) {
  if (!dateStr) return "N/A";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

/* ─────────────────────────── Component: Invoice Modal ─────────────────────────── */

function InvoiceModal({ order, isOpen, onClose }) {
  if (!isOpen || !order) return null;

  const displayOrderNumber =
    order.order_number || (order.id ? String(order.id).slice(0, 8) : "N/A");
  const invoiceNumber = `INV-${displayOrderNumber.replace(/^#/, "")}`;
  const address = order.shipping_address_snapshot || {};
  const items = order.orderitems || order.items || [];

  const subtotal =
    parseFloat(order.sub_total_amount) ||
    items.reduce((sum, i) => {
      const itemPrice =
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

  const userEmail =
    order.customer_email ||
    order.email ||
    localStorage.getItem("mac_user_email") ||
    "customer@marvelam.com";

  const customerName =
    order.customer_name ||
    (address.first_name || address.last_name
      ? `${address.first_name || ""} ${address.last_name || ""}`.trim()
      : "Marvelam Valued Client");

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className={`relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border p-6 sm:p-8 ${theme.card}`}>
        {/* Modal Controls */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <span className="font-display text-xl text-[#FFB400]">Marvelam</span>
            <span className={`font-sans text-xs ${theme.muted}`}>&bull; Official Invoice</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className={`flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 font-sans text-xs text-white hover:border-[#FFB400] hover:text-[#FFB400] ${focusRing}`}
            >
              <Printer size={13} /> Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`rounded-md p-1.5 text-white/50 hover:bg-white/10 hover:text-white ${focusRing}`}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Invoice Metadata */}
        <div className="mt-6 grid grid-cols-2 gap-4 text-xs">
          <div>
            <p className={theme.muted}>Invoice Number:</p>
            <p className="font-mono font-semibold text-white">{invoiceNumber}</p>
            <p className={`mt-2 ${theme.muted}`}>Order ID:</p>
            <p className="font-mono font-semibold text-white">#{displayOrderNumber}</p>
            <p className={`mt-2 ${theme.muted}`}>Order Date:</p>
            <p className="font-sans text-white">{formatOrderDate(order.ordered_day || order.created_at)}</p>
          </div>
          <div className="text-right">
            <p className={theme.muted}>Billed To:</p>
            <p className="font-sans font-semibold text-white">{customerName}</p>
            <p className={`mt-1 font-sans ${theme.muted}`}>{userEmail}</p>
            {address.address && (
              <p className={`mt-1 font-sans ${theme.muted}`}>
                {address.address}, {address.city || address.state}
              </p>
            )}
          </div>
        </div>

        {/* Itemized Table */}
        <div className="mt-6 overflow-hidden rounded-lg border border-white/10">
          <table className="w-full text-left font-sans text-xs">
            <thead className="border-b border-white/10 bg-white/5">
              <tr>
                <th className="p-3 text-white">Item</th>
                <th className="p-3 text-center text-white">Qty</th>
                <th className="p-3 text-right text-white">Unit Price</th>
                <th className="p-3 text-right text-white">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {items.map((item, idx) => {
                const qty = Number(item.quantity) || 1;
                const unitPrice = parseFloat(item.unit_price) || 0;
                const itemTotal = parseFloat(item.total_amount) || unitPrice * qty;
                return (
                  <tr key={item.id || idx}>
                    <td className="p-3 text-white/90">{item.name || "Custom Apparel"}</td>
                    <td className="p-3 text-center text-white/70">{qty}</td>
                    <td className="p-3 text-right text-white/70">{formatNaira(unitPrice)}</td>
                    <td className="p-3 text-right font-semibold text-[#FFB400]">{formatNaira(itemTotal)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Totals Summary */}
        <div className="mt-6 flex justify-end">
          <div className="w-64 space-y-2 font-sans text-xs">
            <div className="flex justify-between">
              <span className={theme.muted}>Subtotal:</span>
              <span className="text-white">{formatNaira(subtotal)}</span>
            </div>
            {shippingFee > 0 && (
              <div className="flex justify-between">
                <span className={theme.muted}>Shipping Fee:</span>
                <span className="text-white">{formatNaira(shippingFee)}</span>
              </div>
            )}
            {discount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount:</span>
                <span>-{formatNaira(discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-bold">
              <span className="text-white">Grand Total:</span>
              <span className="text-[#FFB400]">{formatNaira(grandTotal)}</span>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center font-sans text-[11px] text-white/40">
          Thank you for choosing Marvelam Luxury Apparel & Textiles.
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────── Component: Account Sidebar ─────────────────────────── */

function AccountSidebar() {
  const navigate = useNavigate();
  const userEmail =
    localStorage.getItem("mac_user_email") || "customer@marvelam.com";
  const userInitial = userEmail.slice(0, 2).toUpperCase();

  const handleLogout = (e) => {
    e.preventDefault();
    localStorage.removeItem("mac_auth_token");
    localStorage.removeItem("token");
    localStorage.removeItem("mac_user_email");
    sessionStorage.removeItem("mac_auth_token");
    navigate("/");
  };

  return (
    <aside className="hidden w-64 shrink-0 lg:block">
      <div className={`rounded-xl border p-5 ${theme.card}`}>
        <div className="flex items-center gap-3 border-b border-white/10 pb-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FFB400]/15 font-sans text-sm font-semibold text-[#FFB400]">
            {userInitial}
          </span>
          <div className="min-w-0">
            <p className="truncate font-sans text-sm font-semibold text-white">
              Marvelam Customer
            </p>
            <p className={`truncate font-sans text-xs ${theme.muted}`}>
              {userEmail}
            </p>
          </div>
        </div>

        <ul className="mt-3 space-y-1 font-sans text-sm">
          {ACCOUNT_NAV.map(({ label, icon: Icon, active, path }) => (
            <li key={label}>
              <Link
                to={path || "#"}
                className={`flex items-center gap-3 rounded-md px-3 py-2.5 transition-colors duration-150 ${
                  active
                    ? "bg-[#FFB400]/10 font-semibold text-[#FFB400]"
                    : "text-white/70 hover:bg-white/5 hover:text-[#FFB400]"
                }`}
              >
                <Icon size={16} />
                {label}
              </Link>
            </li>
          ))}
          <li className="pt-2">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-left text-red-500 transition-colors duration-150 hover:bg-red-500/10"
            >
              <LogOut size={16} />
              Logout
            </button>
          </li>
        </ul>
      </div>
    </aside>
  );
}

/* ─────────────────────────── Component: Status Badge ─────────────────────────── */

function StatusBadge({ category }) {
  const config = STATUS_STYLES[category] || STATUS_STYLES.Processing;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-sans text-[11px] font-semibold ${config.className}`}
    >
      <Icon size={12} />
      {config.label}
    </span>
  );
}

/* ─────────────────────────── Component: Order Card ─────────────────────────── */

function OrderCard({ order }) {
  const [expanded, setExpanded] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const items = order.orderitems || order.items || [];

  const category = getOrderCategory(order);

  const totalItemCount = items.reduce(
    (sum, i) => sum + (Number(i.quantity) || 1),
    0,
  );

  const totalAmount =
    parseFloat(order.total_amount) ||
    parseFloat(order.total_price) ||
    parseFloat(order.grand_total) ||
    items.reduce((sum, i) => {
      const itemTotal =
        parseFloat(i.total_amount) ||
        parseFloat(i.unit_price) * (Number(i.quantity) || 1) ||
        0;
      return sum + itemTotal;
    }, 0);

  const displayOrderNumber =
    order.order_number || (order.id ? String(order.id).slice(0, 8) : "N/A");

  return (
    <article
      className={`rounded-xl border transition-colors duration-200 hover:border-white/20 ${theme.card}`}
    >
      {/* Top Header Row */}
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {/* Thumbnails preview */}
          <div className="-space-x-3 flex shrink-0">
            {items.slice(0, 3).map((item, idx) => (
              <img
                key={item.id || idx}
                src={
                  item.image ||
                  `https://picsum.photos/seed/${item.id || idx}/80/100`
                }
                alt={item.name || "Order Item"}
                onError={(e) => {
                  e.target.src = "https://picsum.photos/seed/marvelam/80/100";
                }}
                className="h-12 w-10 rounded-md border-2 border-[#151515] bg-neutral-900 object-cover"
              />
            ))}
            {items.length === 0 && (
              <div className="flex h-12 w-10 items-center justify-center rounded-md border-2 border-[#151515] bg-[#222] text-white/40">
                <Package size={16} />
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <p className="font-display text-sm font-bold text-white">
                Order #{displayOrderNumber}
              </p>
              {items.length > 0 && (
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white/70">
                  {totalItemCount} {totalItemCount === 1 ? "item" : "items"}
                </span>
              )}
            </div>

            <p className={`mt-0.5 font-sans text-xs ${theme.muted}`}>
              Placed on {formatOrderDate(order.ordered_day || order.created_at)}
              {order.delivered_day && (
                <span> &middot; Delivered on {formatOrderDate(order.delivered_day)}</span>
              )}
            </p>
          </div>
        </div>

        {/* Status Badge & Total Price */}
        <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end sm:gap-1.5">
          <StatusBadge category={category} />
          <div className="text-right">
            <p className="font-display text-xl font-bold text-[#FFB400]">
              {formatNaira(totalAmount)}
            </p>
            <p className={`font-sans text-[11px] ${theme.faint}`}>Total Price</p>
          </div>
        </div>
      </div>

      {/* Expandable Items Breakdown Table */}
      {items.length > 0 && (
        <div className="border-t border-white/5 bg-[#121212] px-5 py-3">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className={`flex items-center gap-1.5 font-sans text-xs font-medium transition-colors hover:text-[#FFB400] ${theme.body} ${focusRing}`}
          >
            <span>{expanded ? "Hide" : "View"} Item Breakdown ({items.length})</span>
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          {expanded && (
            <div className="mt-3 space-y-3 pt-2">
              {items.map((item, idx) => {
                const qty = Number(item.quantity) || 1;
                const uPrice = parseFloat(item.unit_price) || 0;
                const itemTotal = parseFloat(item.total_amount) || uPrice * qty;

                return (
                  <div
                    key={item.id || idx}
                    className="flex flex-col gap-3 rounded-lg border border-white/5 bg-[#181818] p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          item.image ||
                          `https://picsum.photos/seed/${item.id || idx}/80/100`
                        }
                        alt={item.name || "Item"}
                        onError={(e) => {
                          e.target.src = "https://picsum.photos/seed/marvelam/80/100";
                        }}
                        className="h-12 w-10 shrink-0 rounded-md border border-white/10 object-cover"
                      />
                      <div>
                        <p className="font-sans text-xs font-semibold text-white/90">
                          {item.name || "Custom Item"}
                        </p>
                        <p className={`font-sans text-[11px] ${theme.muted}`}>
                          Qty: {qty} &times; {formatNaira(uPrice)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      {item.item_create_review_url && (
                        <a
                          href={item.item_create_review_url}
                          className="flex items-center gap-0.5 font-sans text-[11px] text-white/60 hover:text-[#FFB400]"
                        >
                          <Star size={11} /> Review
                        </a>
                      )}
                      <p className="font-sans text-xs font-bold text-[#FFB400]">
                        {formatNaira(itemTotal)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Bottom Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-3">
        <Link
          to={`/orders/${order.order_number || order.id}`}
          className="flex items-center gap-1 font-sans text-xs font-semibold text-[#FFB400] hover:underline"
        >
          View Full Details <ChevronRight size={13} />
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {/* Functional Track Order button linking to /track */}
          <Link
            to="/track"
            state={{
              trackingId: order.tracking_id || order.order_number,
              orderNumber: order.order_number,
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#FFB400] bg-[#FFB400]/10 px-3.5 py-1.5 font-sans text-xs font-semibold text-[#FFB400] transition-colors duration-200 hover:bg-[#FFB400] hover:text-[#0F0F0F]"
          >
            <Truck size={13} /> Track Order
          </Link>

          {category !== "Cancelled" && category !== "Failed" && (
            <button
              type="button"
              onClick={() => setShowInvoice(true)}
              className={`flex cursor-pointer items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 font-sans text-xs text-white/75 transition-colors duration-200 hover:border-[#FFB400] hover:text-[#FFB400] ${focusRing}`}
            >
              <Download size={12} /> Invoice
            </button>
          )}

          {category !== "Cancelled" && category !== "Failed" && (
            <Link
              to="/ready-made"
              className="rounded-md bg-[#FFB400] px-3.5 py-1.5 font-sans text-xs font-semibold text-[#0F0F0F] transition-transform duration-200 hover:scale-105"
            >
              Reorder
            </Link>
          )}
        </div>
      </div>

      {/* Interactive Printable Invoice Modal */}
      <InvoiceModal
        order={order}
        isOpen={showInvoice}
        onClose={() => setShowInvoice(false)}
      />
    </article>
  );
}

/* ─────────────────────────── Component: Orders List Panel ─────────────────────────── */

function OrdersPanel() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [activeFilter, setActiveFilter] = useState("All Orders");
  const [query, setQuery] = useState("");

  const authToken =
    localStorage.getItem("mac_auth_token") ||
    localStorage.getItem("token") ||
    sessionStorage.getItem("mac_auth_token");

  const authenticated = Boolean(authToken);

  const fetchOrders = async (page = 1) => {
    if (!authenticated) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const headers = authToken ? { Authorization: `Bearer ${authToken}` } : {};
      const res = await axios.get("/api/v1/orders/index/", {
        params: { page },
        headers,
      });

      if (res?.data) {
        if (Array.isArray(res.data.results)) {
          setOrders(res.data.results);
          setTotalCount(res.data.count ?? res.data.results.length);
        } else if (Array.isArray(res.data)) {
          setOrders(res.data);
          setTotalCount(res.data.length);
        } else {
          setOrders([]);
          setTotalCount(0);
        }
      }
    } catch (err) {
      console.error("Failed to fetch order history:", err);
      if (err.response?.status === 401) {
        setError("Your session has expired. Please sign in again.");
      } else {
        setError(
          err.response?.data?.detail ||
            err.message ||
            "Could not retrieve orders from the server.",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders(currentPage);
  }, [currentPage, authenticated]);

  const categoryCounts = useMemo(() => {
    const counts = {
      "All Orders": orders.length,
      Processing: 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0,
      Failed: 0,
      Returned: 0,
    };

    orders.forEach((o) => {
      const cat = getOrderCategory(o);
      if (counts[cat] !== undefined) {
        counts[cat]++;
      }
    });

    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const orderNumber = String(
        order.order_number || order.id || "",
      ).toLowerCase();
      const items = order.orderitems || order.items || [];
      const category = getOrderCategory(order);

      const matchesCategory =
        activeFilter === "All Orders" || category === activeFilter;

      const matchesQuery =
        query.trim() === "" ||
        orderNumber.includes(query.toLowerCase()) ||
        items.some((i) =>
          String(i.name || "").toLowerCase().includes(query.toLowerCase()),
        );

      return matchesCategory && matchesQuery;
    });
  }, [orders, activeFilter, query]);

  const pageSize = 10;
  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  if (!authenticated) {
    return (
      <section className="flex-1">
        <div className={`rounded-xl border p-12 text-center ${theme.card}`}>
          <Package size={44} className="mx-auto text-[#FFB400]" />
          <h2 className="mt-4 font-display text-2xl text-white">
            Sign in to view your orders
          </h2>
          <p className={`mx-auto mt-2 max-w-md font-sans text-sm ${theme.muted}`}>
            Please log in to your account to view past orders, track deliveries,
            and view price breakdowns.
          </p>
          <div className="mt-6 flex justify-center gap-4">
            <button
              type="button"
              onClick={() => navigate("/ready-made")}
              className="rounded-lg bg-[#FFB400] px-6 py-2.5 font-sans text-sm font-semibold text-[#0F0F0F] transition-colors hover:bg-[#e09e00]"
            >
              Browse Collections
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="flex-1">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl text-[#F9FAFB]">Order History</h1>
          <p className={`mt-1 font-sans text-sm ${theme.muted}`}>
            Track past orders, view invoices, and manage purchases ({totalCount}{" "}
            recorded)
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by order or item..."
            className={`w-full rounded-full border py-2.5 pl-4 pr-10 font-sans text-sm focus:border-[#FFB400] focus:outline-none ${theme.field}`}
          />
          <Search
            size={15}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mt-5 flex flex-wrap gap-2 border-b border-white/10 pb-4">
        {STATUS_FILTERS.map((status) => {
          const count = categoryCounts[status] ?? 0;
          const isActive = activeFilter === status;

          return (
            <button
              key={status}
              type="button"
              onClick={() => setActiveFilter(status)}
              aria-pressed={isActive}
              className={`flex items-center gap-1.5 rounded-full border px-4 py-1.5 font-sans text-xs font-semibold transition-colors duration-150 ${
                isActive
                  ? "border-[#FFB400] bg-[#FFB400] text-[#0F0F0F]"
                  : "border-white/15 text-white/65 hover:border-white/30"
              }`}
            >
              <span>{status}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  isActive
                    ? "bg-[#0F0F0F]/20 text-[#0F0F0F]"
                    : "bg-white/10 text-white/60"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Content States */}
      {loading ? (
        <div className="mt-10 py-16 text-center">
          <RefreshCw size={30} className="mx-auto animate-spin text-[#FFB400]" />
          <p className={`mt-3 font-sans text-sm ${theme.body}`}>
            Fetching orders from backend...
          </p>
        </div>
      ) : error ? (
        <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-8 text-center">
          <AlertCircle size={32} className="mx-auto text-red-400" />
          <p className="mt-2 font-sans text-sm text-red-300">{error}</p>
          <button
            type="button"
            onClick={() => fetchOrders(currentPage)}
            className="mt-4 rounded-md bg-red-500/20 px-4 py-2 font-sans text-xs font-semibold text-red-200 hover:bg-red-500/30"
          >
            Try Again
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {filteredOrders.length > 0 ? (
            filteredOrders.map((order) => (
              <OrderCard key={order.id || order.order_number} order={order} />
            ))
          ) : (
            <div className={`rounded-xl border p-12 text-center ${theme.card}`}>
              <ShoppingBag size={38} className="mx-auto text-white/25" />
              <p className="mt-3 font-display text-xl text-white">
                No {activeFilter !== "All Orders" ? activeFilter.toLowerCase() : ""} orders found
              </p>
              <p className={`mx-auto mt-1 max-w-sm font-sans text-sm ${theme.muted}`}>
                {query || activeFilter !== "All Orders"
                  ? `There are currently no orders under the "${activeFilter}" filter.`
                  : "You have not placed any orders yet. Discover our exclusive bespoke clothing and fabrics."}
              </p>
              <div className="mt-6 flex justify-center gap-3">
                {activeFilter !== "All Orders" && (
                  <button
                    type="button"
                    onClick={() => setActiveFilter("All Orders")}
                    className="rounded-lg border border-white/20 px-4 py-2 font-sans text-xs font-semibold text-white hover:border-[#FFB400]"
                  >
                    View All Orders
                  </button>
                )}
                <Link
                  to="/ready-made"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#FFB400] px-5 py-2.5 font-sans text-sm font-semibold text-[#0F0F0F] hover:bg-[#e09e00]"
                >
                  Explore Catalog
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <nav
          aria-label="Pagination"
          className="mt-8 flex items-center justify-center gap-2 font-sans text-sm"
        >
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-white/15 text-white/70 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronLeft size={15} />
          </button>
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i + 1}
              type="button"
              onClick={() => setCurrentPage(i + 1)}
              className={`flex h-9 w-9 items-center justify-center rounded-md border font-semibold ${
                currentPage === i + 1
                  ? "border-[#FFB400] bg-[#FFB400] text-[#0F0F0F]"
                  : "border-white/15 text-white/70 hover:border-[#FFB400] hover:text-[#FFB400]"
              }`}
            >
              {i + 1}
            </button>
          ))}
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            aria-label="Next page"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-white/15 text-white/70 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronRight size={15} />
          </button>
        </nav>
      )}
    </section>
  );
}

/* ─────────────────────────── Main Page Component ─────────────────────────── */

export default function OrderHistory() {
  return (
    <div className={`min-h-screen font-sans antialiased ${theme.page}`}>
      <main className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-8">
        <nav
          aria-label="Breadcrumb"
          className={`mb-5 flex items-center gap-2 font-sans text-xs ${theme.muted}`}
        >
          <Link to="/" className="hover:text-[#FFB400]">
            Home
          </Link>
          <ChevronRight size={12} aria-hidden="true" />
          <span className="text-white/60">My Account</span>
          <ChevronRight size={12} aria-hidden="true" />
          <span className="text-[#FFB400]">Order History</span>
        </nav>

        <div className="flex flex-col gap-8 lg:flex-row">
          <AccountSidebar />
          <OrdersPanel />
        </div>
      </main>
    </div>
  );
}
