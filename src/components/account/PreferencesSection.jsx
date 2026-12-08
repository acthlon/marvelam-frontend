import { useState } from "react";
import { readScopedJson } from "./accountUtils";


const DEFAULT_NOTIFICATIONS = {
  orderUpdatesWhatsapp: true,
  orderUpdatesSms: true,
  exclusiveDrops: true,
  fabricRestockAlerts: false,
  atelierNewsletter: false,
};

const PREFERENCE_ITEMS = [
  {
    key: "orderUpdatesWhatsapp",
    title: "WhatsApp Dispatch & Delivery Updates",
    desc: "Real-time notifications when your bespoke order is cut, sewn, and out for courier delivery.",
  },
  {
    key: "orderUpdatesSms",
    title: "SMS Order Status Alerts",
    desc: "Receive critical tracking milestones directly to your mobile phone number.",
  },
  {
    key: "exclusiveDrops",
    title: "VIP Early Access & Haute Couture Drops",
    desc: "Be the first to browse limited-edition collections before general public release.",
  },
  {
    key: "fabricRestockAlerts",
    title: "Rare Fabric & Silk Restock Alerts",
    desc: "Alerts when imported Swiss Voile, Italian Cashmere, or French Lace arrive.",
  },
  {
    key: "atelierNewsletter",
    title: "The Marvelam Editorial Journal",
    desc: "Weekly style essays, cultural insights, and modest luxury tailoring chronicles.",
  },
];

export default function PreferencesSection({ userId, showToast }) {
  const storageKey = userId ? `mac_prefs_${userId}` : null;
  const [notifications, setNotifications] = useState(() =>
    readScopedJson(storageKey, DEFAULT_NOTIFICATIONS)
  );

  const handleToggle = (key) => {
    setNotifications((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (storageKey) {
        localStorage.setItem(storageKey, JSON.stringify(next));
      }
      return next;
    });
    showToast("Preference saved on this device.");
  };

  return (
    <article className="rounded-2xl border border-white/10 bg-[#151515] p-6 sm:p-8 shadow-md">
      <div className="border-b border-white/10 pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold text-white">
            Communication &amp; Style Preferences
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-white/60">
            Select your preferred alert channels for dispatches and new fabric drops.
          </p>
        </div>
        <span className="self-start sm:self-auto rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-white/60">
          Saved on this device
        </span>
      </div>

      <div className="mt-6 space-y-6">
        {PREFERENCE_ITEMS.map((pref) => (
          <div
            key={pref.key}
            className="flex items-start justify-between gap-4 pb-4 border-b border-white/10 last:border-b-0"
          >
            <div className="max-w-xl">
              <p className="text-sm font-semibold text-white">{pref.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-white/50">{pref.desc}</p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={Boolean(notifications[pref.key])}
              onClick={() => handleToggle(pref.key)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                notifications[pref.key] ? "bg-[#FFB400]" : "bg-neutral-600"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  notifications[pref.key] ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        ))}
      </div>
    </article>
  );
}
