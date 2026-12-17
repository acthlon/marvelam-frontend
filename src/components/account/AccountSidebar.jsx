import { Link } from "react-router";
import {
  Camera,
  ChevronRight,
  ExternalLink,
  Loader2,
  LogOut,
  Scissors,
} from "lucide-react";
import formatNaira from "../../utils/formatNaira";
import { focusRing } from "../../utils/theme";
import { NAV_ITEMS } from "./accountUtils";


export default function AccountSidebar({
  personalInfo,
  isHydrating,
  orderTotal,
  addressCount,
  walletBalance = null,
  activeTab,
  onSelectTab,
  onAvatarChange,
  onLogout,
}) {
  const fullName = `${personalInfo.firstName} ${personalInfo.lastName}`.trim();
  const userInitials = (
    `${personalInfo.firstName?.[0] || ""}${personalInfo.lastName?.[0] || ""}` ||
    personalInfo.email?.[0] ||
    "M"
  ).toUpperCase();

  return (
    <aside className="w-full shrink-0 lg:w-72">
      <div className="sticky top-28 space-y-6">
        {/* Identity Card */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#151515] shadow-lg shadow-black/40">
          <div className="h-16 bg-gradient-to-r from-[#FFB400]/20 via-[#FFB400]/40 to-[#FFB400]/10 border-b border-[#FFB400]/20" />

          <div className="relative px-6 pb-6 pt-0">
            {/* Avatar with Camera Overlay */}
            <div className="-mt-10 relative mb-4 inline-block">
              {personalInfo.avatarUrl ? (
                <img
                  src={personalInfo.avatarUrl}
                  alt={fullName || "Client avatar"}
                  className="h-20 w-20 rounded-full border-4 border-[#151515] object-cover shadow-md"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#151515] bg-[#FFB400]/15 font-display text-2xl font-bold text-[#FFB400] shadow-md">
                  {isHydrating ? <Loader2 size={20} className="animate-spin" /> : userInitials}
                </div>
              )}

              <label
                htmlFor="avatar-upload"
                className="absolute bottom-0 right-0 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#FFB400] text-[#0F0F0F] shadow transition-transform hover:scale-110 active:scale-95"
                title="Upload profile photo"
              >
                <Camera size={13} className="stroke-[2.5]" />
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={onAvatarChange}
                />
              </label>
            </div>

            {/* Customer Name & Email */}
            {isHydrating ? (
              <div className="space-y-2">
                <div className="h-6 w-40 animate-pulse rounded bg-white/10" />
                <div className="h-3.5 w-48 animate-pulse rounded bg-white/5" />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-xl font-bold leading-tight text-white truncate">
                    {fullName || "Marvelam Member"}
                  </h2>
                </div>
                <p className="mt-1 truncate font-sans text-xs text-white/50">
                  {personalInfo.email || "—"}
                </p>
              </>
            )}

            {/* Real Account Overview Box */}
            <div className="mt-4 rounded-xl border border-white/5 bg-[#1C1C1C] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-white/70">Total Orders</span>
                <span className="font-semibold text-[#FFB400]">
                  {isHydrating ? "—" : orderTotal}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs border-t border-white/5 pt-2">
                <span className="font-medium text-white/70">Saved Addresses</span>
                <span className="font-semibold text-white">
                  {isHydrating ? "—" : addressCount}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onSelectTab("wallet")}
                className="mt-2 flex w-full items-center justify-between border-t border-white/5 pt-2 text-xs transition-colors hover:text-[#FFB400] cursor-pointer"
              >
                <span className="font-medium text-white/70">Wallet Balance</span>
                <span className="font-semibold text-[#FFB400]">
                  {isHydrating || walletBalance === null
                    ? "—"
                    : formatNaira(walletBalance)}
                </span>
              </button>
            </div>
          </div>

          {/* Tab Navigation List */}
          <nav aria-label="Account Tabs" className="border-t border-white/10 px-3 py-3">
            <ul className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;

                if (item.link) {
                  return (
                    <li key={item.id}>
                      <Link
                        to={item.link}
                        className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${focusRing} ${
                          isActive
                            ? "bg-[#FFB400]/15 text-[#FFB400] font-semibold"
                            : "text-white/70 hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Icon
                            size={17}
                            className={
                              isActive
                                ? "text-[#FFB400]"
                                : "text-neutral-400 group-hover:text-[#FFB400] transition-colors"
                            }
                          />
                          <span>{item.label}</span>
                        </div>
                        {isActive ? (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#FFB400]" />
                        ) : (
                          <ChevronRight size={14} className="opacity-40" />
                        )}
                      </Link>
                    </li>
                  );
                }

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all cursor-pointer ${focusRing} ${
                        isActive
                          ? "bg-[#FFB400]/15 text-[#FFB400] font-semibold"
                          : "text-white/70 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon
                          size={17}
                          className={
                            isActive
                              ? "text-[#FFB400]"
                              : "text-neutral-400 group-hover:text-[#FFB400] transition-colors"
                          }
                        />
                        <span>{item.label}</span>
                      </div>

                      {item.badge ? (
                        <span className="rounded-full bg-[#FFB400]/20 px-2 py-0.5 text-[10px] font-bold text-[#FFB400]">
                          {item.badge}
                        </span>
                      ) : (
                        isActive && <span className="h-1.5 w-1.5 rounded-full bg-[#FFB400]" />
                      )}
                    </button>
                  </li>
                );
              })}

              {/* Sign Out Button */}
              <li className="pt-2">
                <button
                  type="button"
                  onClick={onLogout}
                  className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer ${focusRing}`}
                >
                  <LogOut
                    size={17}
                    className="transition-transform group-hover:-translate-x-0.5"
                  />
                  <span>Sign Out</span>
                </button>
              </li>
            </ul>
          </nav>
        </div>

        {/* Master Stylist Concierge Box */}
        <div className="rounded-2xl border border-[#FFB400]/20 bg-gradient-to-b from-[#1C180E] to-[#151515] p-5 shadow-lg">
          <div className="flex items-center gap-2 text-[#FFB400] font-display text-base font-semibold">
            <Scissors size={16} />
            <span>Personal Atelier Tailor</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-white/60">
            Need bespoke fitting adjustments or advice on premium fabric selections for your next
            occasion?
          </p>
          <Link
            to="/support"
            className={`mt-3.5 inline-flex items-center gap-2 rounded-lg bg-[#FFB400] px-3.5 py-2 text-xs font-semibold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 hover:scale-[1.02] shadow-sm ${focusRing}`}
          >
            <span>Contact Atelier Concierge</span>
            <ExternalLink size={12} />
          </Link>
        </div>
      </div>
    </aside>
  );
}
