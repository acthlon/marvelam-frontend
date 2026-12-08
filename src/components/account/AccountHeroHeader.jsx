import { Link } from "react-router";
import { ArrowRight} from "lucide-react";
import { focusRing } from "../../utils/theme";
import { NAV_ITEMS } from "./accountUtils";


export default function AccountHeroHeader({
  firstName,
  city,
  state,
  country,
  isHydrating,
  orderStats,
  addresses,
  fitProfilesCount,
  activeTab,
  onSelectTab,
}) {
  const defaultAddress = addresses.find((a) => Boolean(a.is_default)) || null;

  return (
    <>
      <header className="mb-6 rounded-2xl border border-white/10 bg-[#151515] p-6 shadow-md">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#FFB400] uppercase">
              
              <span>Marvelam Haute Couture Profile</span>
            </div>
            <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl text-white">
              {isHydrating
                ? "Loading your profile..."
                : `Welcome back${firstName ? `, ${firstName}` : ""}`}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-white/60">
              Review your account settings, bespoke measurement profiles, and address book.
            </p>
          </div>

          <Link
            to="/new-arrivals"
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#FFB400] px-4 py-2.5 font-sans text-xs font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 hover:scale-105 shadow-md shadow-[#FFB400]/20 ${focusRing}`}
          >
            <span>Explore New Arrivals</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {/* 4 Real Stat Cards */}
        {/* <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-xl border border-white/5 bg-[#1C1C1C] p-3.5">
            <p className="text-[11px] font-medium text-white/50">Total Orders</p>
            <p className="mt-1 font-display text-xl font-bold text-[#FFB400]">
              {isHydrating
                ? "—"
                : `${orderStats.total} ${orderStats.total === 1 ? "Order" : "Orders"}`}
            </p>
            <p className="mt-0.5 text-[10px] text-emerald-500 font-medium">
              {isHydrating
                ? "Syncing..."
                : orderStats.inTransit > 0
                ? `${orderStats.inTransit} in transit`
                : `${orderStats.completed} delivered`}
            </p>
          </div>

          <div className="rounded-xl border border-white/5 bg-[#1C1C1C] p-3.5">
            <p className="text-[11px] font-medium text-white/50">Saved Addresses</p>
            <p className="mt-1 font-display text-xl font-bold text-[#FFB400]">
              {isHydrating ? "—" : `${addresses.length} Saved`}
            </p>
            <p className="mt-0.5 text-[10px] text-white/40 truncate">
              {defaultAddress ? `Default: ${defaultAddress.city}` : "No default set"}
            </p>
          </div>

          <div className="rounded-xl border border-white/5 bg-[#1C1C1C] p-3.5">
            <p className="text-[11px] font-medium text-white/50">Fit Profiles</p>
            <p className="mt-1 font-display text-xl font-bold text-[#FFB400]">
              {fitProfilesCount} Saved
            </p>
            <p className="mt-0.5 text-[10px] text-white/40 font-medium">
              Saved on this device
            </p>
          </div>

          <div className="rounded-xl border border-white/5 bg-[#1C1C1C] p-3.5">
            <p className="text-[11px] font-medium text-white/50">Primary City</p>
            <p className="mt-1 font-display text-xl font-bold truncate text-[#FFB400]">
              {isHydrating ? "—" : city || "Not set"}
            </p>
            <p className="mt-0.5 text-[10px] truncate text-white/40">
              {isHydrating
                ? "Syncing..."
                : state || country || "Complete your address"}
            </p>
          </div>
        </div> */}
      </header>

      {/* Mobile Tab Scroller */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1 lg:hidden">
        {NAV_ITEMS.filter((i) => !i.link).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
              activeTab === item.id
                ? "bg-[#FFB400] text-[#0F0F0F] shadow-sm"
                : "bg-[#181818] text-white/70 hover:bg-[#202020]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </>
  );
}
