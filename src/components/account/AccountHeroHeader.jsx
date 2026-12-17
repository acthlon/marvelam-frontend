import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { focusRing } from "../../utils/theme";


export default function AccountHeroHeader({ firstName, isHydrating }) {
  return (
    <header className="mb-6 rounded-2xl border border-white/10 bg-[#151515] p-6 shadow-md">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FFB400]">
            <span>Marvelam Haute Couture Profile</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
            {isHydrating
              ? "Loading your profile..."
              : `Welcome back${firstName ? `, ${firstName}` : ""}`}
          </h1>
          <p className="mt-1 text-xs text-white/60 sm:text-sm">
            Review your orders, Atelier wallet balance, account settings, and address book.
          </p>
        </div>

        <Link
          to="/new-arrivals"
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#FFB400] px-4 py-2.5 font-sans text-xs font-bold text-[#0F0F0F] shadow-md shadow-[#FFB400]/20 transition-all hover:scale-105 hover:bg-[#FFB400]/90 ${focusRing}`}
        >
          <span>Explore New Arrivals</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </header>
  );
}
