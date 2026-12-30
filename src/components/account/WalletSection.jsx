import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  ShoppingBag,
  Wallet,
} from "lucide-react";

import apiClient, { ENDPOINTS } from "../../utils/client";
import formatNaira from "../../utils/formatNaira";
import { extractPaymentErrorMessage } from "../../utils/paymentCallback";
import { focusRing, theme } from "../../utils/theme";


const SOURCE_LABELS = {
  OVERPAYMENT: "Overpayment Credit",
  ORDER_PAYMENT: "Order Payment",
  INIT_FAILURE_REVERSAL: "Gateway Reversal",
  ORDER_CANCELLATION_REFUND: "Order Cancellation Refund",
  ADMIN_ADJUSTMENT: "Account Adjustment",
};

function formatTxDate(dateStr) {
  if (!dateStr) return "—";
  try {
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return String(dateStr);
    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return String(dateStr);
  }
}

function normalizeTransactionsPayload(rawTransactions) {
  if (Array.isArray(rawTransactions)) {
    return {
      results: rawTransactions,
      count: rawTransactions.length,
      hasNext: false,
      hasPrevious: false,
    };
  }
  if (rawTransactions && typeof rawTransactions === "object") {
    const results = Array.isArray(rawTransactions.results)
      ? rawTransactions.results
      : [];
    return {
      results,
      count: Number(rawTransactions.count ?? results.length) || 0,
      hasNext: Boolean(rawTransactions.next),
      hasPrevious: Boolean(rawTransactions.previous),
    };
  }
  return { results: [], count: 0, hasNext: false, hasPrevious: false };
}


export default function WalletSection({ initialBalance = null, onSyncWalletBalance }) {
  const [page, setPage] = useState(1);
  const [balance, setBalance] = useState(() =>
    typeof initialBalance === "number" ? initialBalance : 0
  );
  const [currency, setCurrency] = useState("NGN");
  const [walletStatus, setWalletStatus] = useState("ACTIVE");
  const [txPage, setTxPage] = useState({
    results: [],
    count: 0,
    hasNext: false,
    hasPrevious: false,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [fetchNonce, setFetchNonce] = useState(0);

  useEffect(() => {
    let ignore = false;

    apiClient
      .get(ENDPOINTS.WALLET, { params: { page } })
      .then((response) => {
        if (ignore) return;
        const payload = response?.data?.data || response?.data || {};
        const parsedBalance = Math.max(0, parseFloat(payload.balance) || 0);

        const resolvedStatus = String(
          payload.status || (payload.is_active === false ? "INACTIVE" : "ACTIVE")
        )
          .toUpperCase()
          .trim();

        setBalance(parsedBalance);
        setCurrency(payload.currency || "NGN");
        setWalletStatus(resolvedStatus || "ACTIVE");
        setTxPage(normalizeTransactionsPayload(payload.transactions));
        setError("");
        onSyncWalletBalance?.(parsedBalance);
      })
      .catch((err) => {
        if (ignore) return;
        setError(
          extractPaymentErrorMessage(
            err,
            "Unable to load your Atelier Wallet right now. Please try again."
          )
        );
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [page, fetchNonce, onSyncWalletBalance]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setError("");
    setFetchNonce((n) => n + 1);
  }, []);

  return (
    <div className="space-y-6">

      <div className="rounded-2xl border border-white/10 bg-[#151515] p-6 shadow-md">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB400]/35 bg-[#FFB400]/10 px-3 py-1 font-sans text-[11px] font-semibold uppercase tracking-wider text-[#FFB400]">
                <Wallet size={12} /> Atelier Wallet
              </span>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-sans text-[10px] font-semibold text-white/65">
                {currency}
              </span>
              {walletStatus !== "ACTIVE" && (
                <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 font-sans text-[10px] font-semibold text-amber-300">
                  {walletStatus === "INACTIVE" ? "Inactive" : walletStatus}
                </span>
              )}
            </div>

            <p className="mt-4 font-sans text-xs uppercase tracking-wider text-white/45">
              Available Store Credit
            </p>
            {loading ? (
              <div className="mt-2 h-10 w-44 animate-pulse rounded-lg bg-white/10" />
            ) : (
              <p className="mt-1 font-sans text-3xl font-bold tracking-tight text-white tabular-nums sm:text-4xl">
                {formatNaira(balance)}
              </p>
            )}
            <p className="mt-2 max-w-md font-sans text-xs leading-relaxed text-white/60">
              Apply your wallet balance toward any order at checkout — pay in
              full or combine a custom amount with online checkout.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={refreshing || loading}
              onClick={handleRefresh}
              className={`inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 font-sans text-xs font-semibold text-white/80 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] disabled:opacity-50 cursor-pointer ${focusRing}`}
            >
              <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
              <span>Refresh</span>
            </button>

            <Link
              to="/ready-made"
              className={`inline-flex items-center gap-1.5 rounded-xl bg-[#FFB400] px-4 py-2.5 font-sans text-xs font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 ${focusRing}`}
            >
              <ShoppingBag size={13} />
              <span>Spend at Checkout</span>
            </Link>
          </div>
        </div>
      </div>

      <div className={`rounded-2xl border p-6 shadow-md ${theme.card}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Transaction History
            </h2>
            <p className="mt-0.5 font-sans text-xs text-white/55">
              Immutable ledger of wallet credits, checkout payments, and reversals
              {txPage.count > 0 ? ` (${txPage.count} recorded)` : ""}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <Loader2 size={26} className="animate-spin text-[#FFB400]" />
            <p className="mt-3 font-sans text-xs text-white/60">
              Loading your wallet statement...
            </p>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="mt-5 flex flex-col items-center justify-center rounded-xl border border-red-500/25 bg-red-500/10 p-7 text-center"
          >
            <AlertCircle size={26} className="text-red-400" />
            <p className="mt-2 font-sans text-xs text-red-300">{error}</p>
            <button
              type="button"
              onClick={handleRefresh}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#FFB400] px-4 py-2 font-sans text-xs font-bold text-[#0F0F0F] hover:bg-[#FFB400]/90 cursor-pointer"
            >
              <RefreshCw size={13} /> Try Again
            </button>
          </div>
        ) : txPage.results.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-white/40">
              <Wallet size={20} />
            </div>
            <p className="mt-3 font-display text-lg text-white">
              No wallet activity yet
            </p>
            <p className="mx-auto mt-1 max-w-sm font-sans text-xs leading-relaxed text-white/55">
              When you credit an order overpayment to your wallet or apply
              wallet balance at checkout, every transaction appears here.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-4 divide-y divide-white/5">
              {txPage.results.map((tx, idx) => {
                const isCredit =
                  String(tx.transaction_type || "").toUpperCase() === "CREDIT";
                const sourceKey = String(tx.source || "").toUpperCase();
                const sourceLabel =
                  SOURCE_LABELS[sourceKey] || tx.source || "Wallet Activity";
                const amountVal = Math.abs(parseFloat(tx.amount) || 0);
                const balanceAfterVal = parseFloat(tx.balance_after);

                return (
                  <div
                    key={tx.id || tx.reference || idx}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                          isCredit
                            ? "border-[#FFB400]/30 bg-[#FFB400]/10 text-[#FFB400]"
                            : "border-white/15 bg-white/5 text-white/70"
                        }`}
                      >
                        {isCredit ? (
                          <ArrowDownLeft size={15} />
                        ) : (
                          <ArrowUpRight size={15} />
                        )}
                      </span>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-sans text-sm font-semibold text-white">
                            {sourceLabel}
                          </p>
                          {tx.order_number && (
                            <span className="rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 font-sans text-[10px] font-semibold text-white/70">
                              #{tx.order_number}
                            </span>
                          )}
                        </div>
                        {tx.description && (
                          <p className="mt-0.5 font-sans text-xs text-white/60">
                            {tx.description}
                          </p>
                        )}
                        <div className="mt-1 flex flex-wrap items-center gap-2 font-sans text-[11px] text-white/45">
                          <span>{formatTxDate(tx.created_at)}</span>
                          {tx.reference && (
                            <>
                              <span>&middot;</span>
                              <span className="font-mono">{tx.reference}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="pl-12 text-left sm:pl-0 sm:text-right">
                      <p
                        className={`font-sans text-base font-bold tabular-nums ${
                          isCredit ? "text-[#FFB400]" : "text-white"
                        }`}
                      >
                        {isCredit ? "+" : "-"}
                        {formatNaira(amountVal)}
                      </p>
                      {Number.isFinite(balanceAfterVal) && (
                        <p className="mt-0.5 font-sans text-[11px] text-white/45">
                          Balance: {formatNaira(balanceAfterVal)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {(txPage.hasPrevious || txPage.hasNext) && (
              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                <button
                  type="button"
                  disabled={!txPage.hasPrevious || loading}
                  onClick={() => {
                    setLoading(true);
                    setPage((p) => Math.max(1, p - 1));
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 font-sans text-xs font-semibold text-white/75 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] disabled:pointer-events-none disabled:opacity-35 cursor-pointer"
                >
                  <ChevronLeft size={14} /> Previous
                </button>
                <span className="font-sans text-xs text-white/50">
                  Page {page}
                </span>
                <button
                  type="button"
                  disabled={!txPage.hasNext || loading}
                  onClick={() => {
                    setLoading(true);
                    setPage((p) => p + 1);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 font-sans text-xs font-semibold text-white/75 transition-colors hover:border-[#FFB400] hover:text-[#FFB400] disabled:pointer-events-none disabled:opacity-35 cursor-pointer"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
