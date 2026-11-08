import toTitleCase from "../../utils/textFormatter";
import axios from "axios";
import { Link } from "react-router";
import {
  Search,
  Truck,
  CheckCircle2,
  Clock,
  MapPin,
  Calendar,
  Copy,
  Check,
  Mail,
  MessageCircle,
  ChevronRight,
  ArrowRight,
  Box,
  Share2,
  X,
  AlertTriangle,
} from "lucide-react";
import { Header } from "../../components/layout/Header";
import Footer from "../../components/layout/Footer";
import { useState, useRef } from "react";

const STANDARD_STAGES = [
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PENDING", label: "Pending" },
  { key: "WAITING_TO_BE_SHIPPED", label: "Waiting To Be Shipped" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "OUT_FOR_DELIVERY", label: "Out For Delivery" },
  { key: "DELIVERED", label: "Delivered" },
];

// 1. Helper to handle spaces vs underscores and case-sensitivity
const normalize = (key = "") => key.replace(/[\s_]+/g, "_").toUpperCase();

export default function TrackingPage() {
  const inputRef = useRef(null);
  const [timeLine, setTimeLine] = useState([]);
  const [trackingId, setTrackingId] = useState("");
  const [data, setData] = useState("");

  // Base future stages to append IF the order is still active
  const FUTURE_STAGES = [
    { key: "SHIPPED", label: "Shipped" },
    { key: "OUT_FOR_DELIVERY", label: "Out For Delivery" },
    { key: "DELIVERED", label: "Delivered" },
  ];

  // 2. Identify the terminal state
  const isDelivered = timeLine.some(
    (t) => normalize(t.step_key) === "DELIVERED",
  );
  const isCanceled = timeLine.some((t) =>
    normalize(t.step_key).includes("CANCEL"),
  );

  // Current active stage
  const currentMilestone =
    timeLine.find((t) => t.is_current) || timeLine[timeLine.length - 1];
  const currentStatusLabel = currentMilestone
    ? currentMilestone.title || toTitleCase(currentMilestone.step_key)
    : "Pending";

  // 3. Build the display stages dynamically
  let stagesToDisplay = timeLine.map((t) => {
    const key = normalize(t.step_key);
    return {
      key: key,
      label: t.title || t.step_key,
      date: t.date,
      isCompleted: t.is_completed ?? true,
      isCurrent: t.is_current ?? false,
      isCanceled: key.includes("CANCEL"),
      isFailed: key.includes("FAIL"), // Catches FAILED_DELIVERY
    };
  });

  // 4. If order is STILL IN TRANSIT (not delivered and not canceled),
  // append any remaining future milestones that haven't occurred yet:
  if (!isDelivered && !isCanceled) {
    const existingKeys = stagesToDisplay.map((s) => s.key);

    FUTURE_STAGES.forEach((future) => {
      if (!existingKeys.includes(future.key)) {
        stagesToDisplay.push({
          key: future.key,
          label: future.label,
          date: "Pending",
          isCompleted: false,
          isCurrent: false,
          isCanceled: false,
          isFailed: false,
        });
      }
    });
  }

  // 5. Calculate progress
  const completedCount = stagesToDisplay.filter((s) => s.isCompleted).length;
  const totalCount = stagesToDisplay.length;
  const progressPercentage = isDelivered
    ? 100
    : Math.round((completedCount / totalCount) * 100);

  const fetchTimeLine = async (e) => {
    e.preventDefault(); // prevent the page from reloading

    const id = inputRef.current.value.trim();
    if (!id) return;
    setTrackingId(id);

    const response = await axios.get(`api/v1/orders/track/${id}/`);
    setTimeLine(response.data.timeline);
    setData(response.data);
  };

  return (
    <div className="min-h-screen font-sans antialiased transition-colors duration-300 bg-[#0F0F0F] text-white">
      <Header />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-8">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex items-center gap-2 font-sans text-xs text-white/50"
        >
          <Link to="/" className="hover:text-[#FFB400] transition-colors">
            Home
          </Link>
          <ChevronRight size={12} aria-hidden="true" />
          <Link
            to="/ready-made"
            className="hover:text-[#FFB400] transition-colors"
          >
            Shop
          </Link>
          <ChevronRight size={12} aria-hidden="true" />
          <span className="text-[#FFB400]">Track Order</span>
          <ChevronRight size={12} aria-hidden="true" />
          <span className="text-white/80">#{trackingId}</span>
        </nav>

        {/* Page Hero Header */}
        <section className="mb-10 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB400]/40 bg-[#FFB400]/10 px-4 py-1 font-sans text-xs font-semibold uppercase tracking-[0.2em] text-[#FFB400] mb-3">
            <Truck size={14} /> Real-Time Package Dispatch
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F9FAFB]">
            Track Your Marvelam Shipment
          </h1>
          <p className="mx-auto mt-3 max-w-xl font-sans text-sm sm:text-base leading-relaxed text-white/60">
            Enter your order number or waybill tracking ID below to check live
            logistics progress, delivery rider updates, and expected arrival
            window.
          </p>

          {/* Search Card */}
          <div className="mx-auto mt-8 max-w-3xl rounded-2xl border p-5 sm:p-6 shadow-xl transition-all duration-200 border-white/10 bg-[#161616] shadow-black/40">
            <form
              onSubmit={fetchTimeLine}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40"
                />
                <input
                  type="text"
                  ref={inputRef}
                  placeholder="e.g. MAC-82914 or MLM-TRK-82914-NG"
                  className="w-full rounded-xl border py-3.5 pl-11 pr-4 font-sans text-sm focus:border-[#FFB400] focus:outline-none transition-colors border-white/15 bg-[#202020] text-white placeholder:text-white/35"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFB400] px-7 py-3.5 font-sans text-sm font-semibold text-[#0F0F0F] transition-all duration-200 hover:bg-[#FFB400]/90 hover:scale-[1.01] active:scale-[0.99] shadow-md shadow-[#FFB400]/20 cursor-pointer"
              >
                Track Package
                <ArrowRight size={16} />
              </button>
            </form>

            {/* Quick Demo Preview Pills */}
            {/* <div className="mt-4 flex flex-wrap items-center justify-center gap-2 pt-3 border-t border-dashed border-white/10 sm:justify-start">
              <span className="text-[11px] font-medium text-white/45">
                Sample Orders:
              </span>
              <button
                type="button"
                className="rounded-full border px-3 py-1 font-sans text-[11px] font-semibold transition-all duration-150 border-[#FFB400] bg-[#FFB400] text-[#0F0F0F]"
              >
                MAC-82914 &middot; Out for Delivery
              </button>
              <button
                type="button"
                className="rounded-full border px-3 py-1 font-sans text-[11px] font-semibold transition-all duration-150 border-white/15 bg-[#1F1F1F] text-white/70 hover:border-[#FFB400]/60 hover:text-[#FFB400]"
              >
                MAC-74019 &middot; In Transit
              </button>
              <button
                type="button"
                className="rounded-full border px-3 py-1 font-sans text-[11px] font-semibold transition-all duration-150 border-white/15 bg-[#1F1F1F] text-white/70 hover:border-[#FFB400]/60 hover:text-[#FFB400]"
              >
                MAC-91204 &middot; Delivered
              </button>
            </div> */}
          </div>
        </section>

        {/* Tracking Details Showcase */}
        {trackingId === data.tracking_id && (
          <div className="space-y-8">
            {/* Top Overview Banner Card */}
            <div className="rounded-2xl border p-6 sm:p-8 transition-all border-white/10 bg-[#161616] shadow-xl shadow-black/30">
              {/* Header: Order Number, Status Badge & Action */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-white/10">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-white">
                    Order #{trackingId}
                  </h1>
                  <span
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold ${
                      isCanceled
                        ? "border-red-500/40 bg-red-500/10 text-red-400"
                        : "border-[#FFB400]/40 bg-[#FFB400]/10 text-[#FFB400]"
                    }`}
                  >
                    <span className="relative flex h-2 w-2">
                      <span
                        className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                          isCanceled ? "bg-red-400" : "bg-[#FFB400]"
                        }`}
                      />
                      <span
                        className={`relative inline-flex h-2 w-2 rounded-full ${
                          isCanceled ? "bg-red-400" : "bg-[#FFB400]"
                        }`}
                      />
                    </span>
                    {currentStatusLabel}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white/80 transition-all hover:border-[#FFB400] hover:text-[#FFB400] hover:bg-[#FFB400]/10 cursor-pointer"
                  >
                    <Share2 size={13} />
                    <span>Share Tracking</span>
                  </button>
                </div>
              </div>

              {/* Meta Information Strip */}
              <div className="grid grid-cols-2 gap-4 py-6 sm:grid-cols-4 sm:gap-6 border-b border-white/10">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-white/40">
                    Tracking Number
                  </p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <span className="font-mono text-xs sm:text-sm font-semibold text-[#FFB400]">
                      {trackingId}
                    </span>
                    <button
                      type="button"
                      title="Copy Tracking ID"
                      className="rounded p-0.5 text-white/40 transition-colors hover:text-white cursor-pointer"
                    >
                      <Copy size={13} />
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-white/40">
                    Estimated Arrival
                  </p>
                  <p className="mt-1.5 text-xs sm:text-sm font-semibold text-white">
                    {data.estimated_delivery_day}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-white/40">
                    Carrier & Service
                  </p>
                  <p className="mt-1.5 text-xs sm:text-sm font-semibold text-white">
                    Marvelam Express Priority
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-white/40">
                    Destination
                  </p>
                  <p className="mt-1.5 text-xs sm:text-sm font-semibold text-white">
                    {data.delivery_address}
                  </p>
                </div>
              </div>

              {/* Dynamic Progress Bar */}
              <div className="pt-6">
                {/* Progress Bar Header */}
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-medium text-white/60">
                    Shipment Progress
                  </span>
                  <span
                    className={`font-semibold ${isCanceled ? "text-red-400" : "text-[#FFB400]"}`}
                  >
                    {isCanceled
                      ? "Order Canceled"
                      : isDelivered
                        ? "Delivered (100%)"
                        : `${completedCount} of ${totalCount} Milestones (${progressPercentage}%)`}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#252525]">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ease-out ${
                      isCanceled
                        ? "bg-red-500"
                        : "bg-gradient-to-r from-[#FFB400] to-[#E5A100]"
                    }`}
                    style={{ width: `${progressPercentage}%` }}
                  />
                </div>

                {/* Stepper: flex-nowrap with overflow-x-auto keeps everything on 1 line */}
                <div className="mt-6 flex items-start justify-between gap-2 overflow-x-auto pb-2">
                  {stagesToDisplay.map((stage) => {
                    return (
                      <div
                        key={stage.key}
                        className="flex flex-1 min-w-[80px] flex-col items-center text-center px-1"
                      >
                        {/* Milestone Circle */}
                        <div
                          className={`mb-2.5 flex h-9 w-9 items-center justify-center rounded-full border transition-all ${
                            stage.isCanceled
                              ? "border-red-500 bg-red-500 text-white shadow-red-500/30"
                              : stage.isFailed
                                ? "border-amber-500 bg-amber-500 text-[#0F0F0F] shadow-amber-500/30"
                                : stage.isCompleted
                                  ? "border-[#FFB400] bg-[#FFB400] text-[#0F0F0F] shadow-[#FFB400]/25"
                                  : "border-white/20 bg-[#202020] text-white/40"
                          } ${stage.isCurrent && !stage.isCanceled ? "ring-2 ring-[#FFB400] ring-offset-2 ring-offset-[#0F0F0F]" : ""}`}
                        >
                          {stage.isCanceled ? (
                            <X size={16} className="stroke-[3]" />
                          ) : stage.isFailed ? (
                            <AlertTriangle size={16} className="stroke-[2.5]" />
                          ) : stage.isCompleted ? (
                            <Check size={16} className="stroke-[3]" />
                          ) : (
                            <div className="h-2 w-2 rounded-full bg-white/30" />
                          )}
                        </div>

                        {/* Title / Label */}
                        <p
                          className={`font-sans text-xs font-semibold ${
                            stage.isCanceled
                              ? "text-red-400"
                              : stage.isFailed
                                ? "text-amber-400"
                                : stage.isCompleted
                                  ? "text-white"
                                  : "text-white/40"
                          }`}
                        >
                          {stage.label}
                        </p>

                        {/* Date */}
                        <p className="mt-1 text-[11px] font-normal text-white/50">
                          {stage.date}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Two-Column Layout: Timeline Activity & Shipment Details */}
            <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
              {/* Left Column: Live Activity Checkpoint Log */}
              <div className="rounded-2xl border p-6 sm:p-8 transition-colors border-white/10 bg-[#161616]">
                <div className="flex items-center justify-between pb-5 border-b border-white/10">
                  <div className="flex items-center gap-2.5">
                    <Clock size={18} className="text-[#FFB400]" />
                    <h2 className="font-display text-xl font-semibold">
                      Checkpoint Activity Log
                    </h2>
                  </div>
                  <span className="text-xs text-white/45">Live updates</span>
                </div>

                <div className="mt-6 space-y-6">
                  {timeLine.length === 0 ? (
                    <p className="text-xs text-white/40 italic">
                      No checkpoint activity logs recorded yet.
                    </p>
                  ) : (
                    timeLine.map((log, index) => {
                      const key = normalize(log.step_key);
                      const isCanceledStep = key.includes("CANCEL");
                      const isFailedStep = key.includes("FAIL");
                      const isLast = index === timeLine.length - 1;

                      return (
                        <div key={index} className="relative flex gap-4">
                          {/* Connecting vertical line */}
                          {!isLast && (
                            <div
                              className={`absolute left-4 top-8 -bottom-6 w-0.5 ${
                                isCanceledStep
                                  ? "bg-red-500/50"
                                  : isFailedStep
                                    ? "bg-amber-500/50"
                                    : "bg-[#FFB400]/70"
                              }`}
                            />
                          )}

                          {/* Status Icon */}
                          <div
                            className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
                              isCanceledStep
                                ? "border-red-500 bg-red-500 text-white shadow-sm shadow-red-500/30"
                                : isFailedStep
                                  ? "border-amber-500 bg-amber-500 text-[#0F0F0F] shadow-sm shadow-amber-500/30"
                                  : log.is_completed
                                    ? "border-[#FFB400] bg-[#FFB400] text-[#0F0F0F] shadow-sm shadow-[#FFB400]/25"
                                    : "border-white/20 bg-[#202020] text-white/40"
                            }`}
                          >
                            {isCanceledStep ? (
                              <X size={14} className="stroke-[3]" />
                            ) : isFailedStep ? (
                              <AlertTriangle
                                size={14}
                                className="stroke-[2.5]"
                              />
                            ) : log.is_completed ? (
                              <Check size={14} className="stroke-[3]" />
                            ) : (
                              <div className="h-2 w-2 rounded-full bg-white/40" />
                            )}
                          </div>

                          {/* Checkpoint Details */}
                          <div className="flex-1 pb-2">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                              <h3 className="font-sans text-sm font-semibold text-white flex items-center gap-2">
                                {log.title || toTitleCase(log.step_key)}
                                {log.is_current && !isCanceledStep && (
                                  <span className="inline-flex items-center rounded-full bg-[#FFB400]/20 px-2 py-0.5 text-[10px] font-bold text-[#FFB400]">
                                    Current Stage
                                  </span>
                                )}
                              </h3>
                              <span
                                className={`font-sans text-xs font-medium ${
                                  isCanceledStep
                                    ? "text-red-400"
                                    : isFailedStep
                                      ? "text-amber-400"
                                      : "text-[#FFB400]"
                                }`}
                              >
                                {log.date}
                              </span>
                            </div>

                            {log.description && (
                              <p className="mt-1 font-sans text-xs leading-relaxed text-white/70">
                                {log.description}
                              </p>
                            )}

                            {log.location && (
                              <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#FFB400]/90">
                                <MapPin size={12} />
                                <span>{log.location}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right Column: Destination, Items & Support */}
              <div className="space-y-6">
                {/* Delivery Snapshot */}
                {/* <div className="rounded-2xl border p-6 transition-colors border-white/10 bg-[#161616]">
                  <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/10">
                    <MapPin size={16} className="text-[#FFB400]" />
                    <h3 className="font-sans text-sm font-semibold uppercase tracking-wider text-[#FFB400]">
                      Shipping Destination
                    </h3>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <p className="font-semibold text-sm">Amina Yusuf</p>
                    <p className="text-white/70">
                      14 Admiralty Way, Lekki Phase 1
                    </p>
                    <p className="text-white/70">Lagos, Lagos State</p>
                    <p className="pt-1 text-white/60">
                      Contact: +234 803 291 0021
                    </p>
                  </div>
                </div> */}

                {/* Items in Package */}
                {/* <div className="rounded-2xl border p-6 transition-colors border-white/10 bg-[#161616]">
                  <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/10">
                    <Box size={16} className="text-[#FFB400]" />
                    <h3 className="font-sans text-sm font-semibold uppercase tracking-wider text-[#FFB400]">
                      Items in Package (2)
                    </h3>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <img
                        src="https://picsum.photos/seed/mac-abaya-gold/160/200"
                        alt="Royal Gold Embroidered Silk Abaya"
                        className="h-14 w-12 rounded-lg object-cover bg-neutral-800"
                      />
                      <div className="flex-1 min-w-0 text-xs">
                        <p className="font-medium text-white truncate">
                          Royal Gold Embroidered Silk Abaya
                        </p>
                        <p className="text-white/50 text-[11px]">
                          Size: M &middot; Qty: 1
                        </p>
                        <p className="font-semibold text-[#FFB400] mt-0.5">
                          ₦48,000
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-3 border-t border-white/5">
                      <img
                        src="https://picsum.photos/seed/mac-scarf-champagne/160/200"
                        alt="Champagne Luxury Silk Scarf"
                        className="h-14 w-12 rounded-lg object-cover bg-neutral-800"
                      />
                      <div className="flex-1 min-w-0 text-xs">
                        <p className="font-medium text-white truncate">
                          Champagne Luxury Silk Scarf
                        </p>
                        <p className="text-white/50 text-[11px]">
                          Size: One Size &middot; Qty: 1
                        </p>
                        <p className="font-semibold text-[#FFB400] mt-0.5">
                          ₦15,000
                        </p>
                      </div>
                    </div>
                  </div>
                </div> */}

                {/* Support & Courier Contact Card */}
                <div className="rounded-2xl border p-6 transition-colors border-white/10 bg-[#161616]">
                  <h3 className="font-sans text-sm font-semibold uppercase tracking-wider text-[#FFB400]">
                    Need Help with Delivery?
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/60">
                    Need to reschedule your delivery, update delivery
                    instructions, or change address? Contact our dedicated
                    logistics concierge team.
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <a
                      href="https://wa.me/2348000000000"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-green-500/30 bg-green-500/10 py-2.5 px-3 font-sans text-xs font-semibold text-green-400 transition-colors hover:bg-green-500/20"
                    >
                      <MessageCircle size={14} /> WhatsApp
                    </a>
                    <a
                      href="mailto:concierge@marvelam.com"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border py-2.5 px-3 font-sans text-xs font-semibold transition-colors border-white/15 bg-white/5 text-white/80 hover:bg-white/10"
                    >
                      <Mail size={14} /> Email Us
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* FAQ Section */}
        <section className="mt-16 border-t border-white/10 pt-12">
          <div className="text-center max-w-xl mx-auto mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 font-sans text-xs sm:text-sm text-white/60">
              Everything you need to know about delivery times, shipping
              partners, and tracking.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 max-w-5xl mx-auto">
            <div className="rounded-xl border p-5 border-white/10 bg-[#161616]">
              <h4 className="font-sans text-sm font-semibold text-[#FFB400]">
                How long does delivery take?
              </h4>
              <p className="mt-2 font-sans text-xs leading-relaxed text-white/60">
                Standard Lagos orders take 1 – 2 business days. Nationwide
                deliveries (Abuja, Port Harcourt, Kano, etc.) take 3 – 5
                business days from completion of tailoring.
              </p>
            </div>

            <div className="rounded-xl border p-5 border-white/10 bg-[#161616]">
              <h4 className="font-sans text-sm font-semibold text-[#FFB400]">
                Where can I find my tracking ID?
              </h4>
              <p className="mt-2 font-sans text-xs leading-relaxed text-white/60">
                Your tracking ID was sent to your email right after order
                confirmation. You can also view it in your Marvelam account
                under Order History.
              </p>
            </div>

            <div className="rounded-xl border p-5 border-white/10 bg-[#161616]">
              <h4 className="font-sans text-sm font-semibold text-[#FFB400]">
                What if I am unavailable for delivery?
              </h4>
              <p className="mt-2 font-sans text-xs leading-relaxed text-white/60">
                Our courier will attempt contact up to three times. You can also
                reach our dispatch desk to arrange for a neighbor or
                receptionist handover.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
