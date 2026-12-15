
// ARCHITECTURE: Rendered on standard callback views whenever a buyer already
//               has money safely recorded on the order (amount_paid > 0 && remaining > 0)

import { ShieldCheck } from "lucide-react";
import formatNaira from "../../utils/formatNaira";

// SECTION 1: PRIOR-PAYMENT REASSURANCE STRIP
// What this does: Shows the buyer's prior verified payment and remaining balance.
// In simple English: Like a deposit receipt stamped at the top so the buyer knows their earlier payment wasn't lost.

export default function PriorPaymentStrip({ amountPaid = 0, remaining = 0 }) {
  if (!(amountPaid > 0 && remaining > 0)) return null;

  return (
    <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-left">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-sans">
        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
          <ShieldCheck size={15} className="shrink-0 text-emerald-400" />
          Previously Paid &amp; Safe: {formatNaira(amountPaid)}
        </span>
        <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-300">
          Remaining Balance: {formatNaira(remaining)}
        </span>
      </div>
      <p className="mt-1.5 font-sans text-xs text-white/70">
        Your earlier payment is safely recorded on this order. Only the remaining
        balance is due.
      </p>
    </div>
  );
}
