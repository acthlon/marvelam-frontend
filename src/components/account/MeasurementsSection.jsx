import { useState } from "react";
import { Plus, Scissors } from "lucide-react";
import { focusRing } from "../../utils/theme";
import { DEFAULT_MEASUREMENT_VALUES } from "./accountUtils";


const MEASUREMENT_FIELDS = [
  { key: "neck", label: "Neck / Collar" },
  { key: "chest", label: "Chest / Bust" },
  { key: "shoulder", label: "Shoulder Width" },
  { key: "sleeve", label: "Sleeve Length" },
  { key: "shirtLength", label: "Shirt / Top Length" },
  { key: "waist", label: "Waist Circumference" },
  { key: "hip", label: "Hip Circumference" },
  { key: "trouserLength", label: "Trouser Length" },
  { key: "thigh", label: "Thigh Width" },
  { key: "ankle", label: "Ankle Width" },
  { key: "agbadaSpan", label: "Agbada Wingspan", highlight: true },
  { key: "height", label: "Total Height" },
];

const FIT_OPTIONS = [
  {
    label: "Slim Fit",
    desc: "Tapered waist, snug chest, modern European drape.",
  },
  {
    label: "Tailored Regular",
    desc: "Balanced comfort, structured line, all-day ease.",
  },
  {
    label: "Traditional Loose",
    desc: "Full volume, majestic traditional drape.",
  },
];

export default function MeasurementsSection({
  measurementState,
  storageKey,
  onMeasurementStateChange,
  showToast,
}) {
  const [newProfilePromptOpen, setNewProfilePromptOpen] = useState(false);
  const [newProfileName, setNewProfileName] = useState("");

  const activeMeasurements = {
    ...DEFAULT_MEASUREMENT_VALUES,
    ...(measurementState.profiles[measurementState.activeProfile] || {}),
  };

  const updateActiveMeasurement = (field, value) => {
    onMeasurementStateChange((prev) => ({
      ...prev,
      profiles: {
        ...prev.profiles,
        [prev.activeProfile]: {
          ...(prev.profiles[prev.activeProfile] || DEFAULT_MEASUREMENT_VALUES),
          [field]: value,
        },
      },
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (storageKey) {
      localStorage.setItem(storageKey, JSON.stringify(measurementState));
    }
    showToast(`Measurements for "${measurementState.activeProfile}" saved on this device.`);
  };

  const handleCreateProfile = (e) => {
    e.preventDefault();
    const trimmed = newProfileName.trim();
    if (!trimmed) return;

    onMeasurementStateChange((prev) => {
      const next = {
        ...prev,
        activeProfile: trimmed,
        profiles: {
          ...prev.profiles,
          [trimmed]: prev.profiles[trimmed] || { ...DEFAULT_MEASUREMENT_VALUES },
        },
      };
      if (storageKey) {
        localStorage.setItem(storageKey, JSON.stringify(next));
      }
      return next;
    });

    setNewProfileName("");
    setNewProfilePromptOpen(false);
    showToast(`Fit profile "${trimmed}" added on this device.`);
  };

  return (
    <article className="rounded-2xl border border-white/10 bg-[#151515] p-6 sm:p-8 shadow-md">
      <div className="border-b border-white/10 pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-2xl font-bold text-white">
              Bespoke Measurements Hub
            </h3>
            <span className="rounded-full bg-[#FFB400]/15 px-2.5 py-0.5 text-xs font-bold text-[#FFB400]">
              Tailored Fit
            </span>
            <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-white/60">
              Saved on this device
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-white/60">
            Record your anatomical measurements for custom agbadas, kaftans, and couture garments.
            Stored locally on this device for your reference.
          </p>
        </div>

        {/* Unit Toggle */}
        <div className="inline-flex items-center rounded-xl border border-white/10 bg-[#1A1A1A] p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() =>
              onMeasurementStateChange((prev) => ({ ...prev, unit: "inches" }))
            }
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              measurementState.unit === "inches"
                ? "bg-[#FFB400] text-[#0F0F0F] shadow-sm"
                : "text-white/60 hover:text-white"
            }`}
          >
            Inches (in)
          </button>
          <button
            type="button"
            onClick={() => onMeasurementStateChange((prev) => ({ ...prev, unit: "cm" }))}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              measurementState.unit === "cm"
                ? "bg-[#FFB400] text-[#0F0F0F] shadow-sm"
                : "text-white/60 hover:text-white"
            }`}
          >
            Centimeters (cm)
          </button>
        </div>
      </div>

      {/* Profile Selector Pills */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider mr-2 text-white/50">
          Active Profile:
        </span>
        {Object.keys(measurementState.profiles).map((prof) => (
          <button
            key={prof}
            type="button"
            onClick={() =>
              onMeasurementStateChange((prev) => ({ ...prev, activeProfile: prof }))
            }
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
              measurementState.activeProfile === prof
                ? "bg-[#FFB400] text-[#0F0F0F] shadow-sm"
                : "border border-white/10 bg-[#1C1C1C] text-white/70 hover:border-[#FFB400]/40"
            }`}
          >
            {prof}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setNewProfilePromptOpen((prev) => !prev)}
          className="flex items-center gap-1 rounded-xl border border-dashed border-[#FFB400]/50 px-3 py-2 text-xs font-semibold text-[#FFB400] hover:bg-[#FFB400]/10 transition-colors cursor-pointer"
        >
          <Plus size={14} />
          <span>Add Fit Profile</span>
        </button>
      </div>

      {newProfilePromptOpen && (
        <form
          onSubmit={handleCreateProfile}
          className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#1C1C1C] p-3"
        >
          <input
            type="text"
            required
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
            placeholder="e.g. Wedding Agbada"
            className="flex-1 min-w-[180px] rounded-lg border border-white/15 bg-[#151515] px-3 py-2 text-xs text-white focus:border-[#FFB400] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#FFB400] px-4 py-2 text-xs font-bold text-[#0F0F0F] cursor-pointer"
          >
            Create
          </button>
          <button
            type="button"
            onClick={() => setNewProfilePromptOpen(false)}
            className="rounded-lg px-3 py-2 text-xs text-white/60 hover:text-white cursor-pointer"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Measurements Form Grid */}
      <form onSubmit={handleSave} className="mt-8 space-y-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {MEASUREMENT_FIELDS.map((field) => (
            <div key={field.key}>
              <label
                className={`block text-xs font-semibold mb-1.5 ${
                  field.highlight ? "text-[#FFB400]" : "text-white/70"
                }`}
              >
                {field.label} (
                {field.key === "height"
                  ? "ft/cm"
                  : measurementState.unit === "inches"
                  ? "in"
                  : "cm"}
                )
              </label>
              <input
                type="text"
                value={activeMeasurements[field.key] || ""}
                onChange={(e) => updateActiveMeasurement(field.key, e.target.value)}
                placeholder="—"
                className={`w-full rounded-xl border bg-[#1C1C1C] px-3.5 py-2.5 text-sm font-medium text-white focus:border-[#FFB400] focus:outline-none ${
                  field.highlight ? "border-[#FFB400]/40" : "border-white/15"
                }`}
              />
            </div>
          ))}
        </div>

        {/* Fit Style Radio Options */}
        <div className="pt-4 border-t border-white/10">
          <label className="block text-xs font-semibold uppercase tracking-wider mb-3 text-white/70">
            Preferred Cut &amp; Silhouette
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {FIT_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => updateActiveMeasurement("preferredFit", opt.label)}
                className={`text-left cursor-pointer rounded-xl border p-4 transition-all ${
                  activeMeasurements.preferredFit === opt.label
                    ? "border-[#FFB400] bg-[#FFB400]/10"
                    : "border-white/10 bg-[#1C1C1C] hover:border-white/30"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{opt.label}</span>
                  <div
                    className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                      activeMeasurements.preferredFit === opt.label
                        ? "border-[#FFB400] bg-[#FFB400]"
                        : "border-neutral-500"
                    }`}
                  >
                    {activeMeasurements.preferredFit === opt.label && (
                      <div className="h-1.5 w-1.5 rounded-full bg-[#0F0F0F]" />
                    )}
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-white/50">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Tailoring Notes */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-white/70">
            Special Tailor Instructions &amp; Posture Notes
          </label>
          <textarea
            rows={2}
            value={activeMeasurements.atelierNotes || ""}
            onChange={(e) => updateActiveMeasurement("atelierNotes", e.target.value)}
            placeholder="e.g. Keep armholes roomy for traditional inner kaftan layering."
            className="w-full rounded-xl border border-white/15 bg-[#1C1C1C] p-4 text-sm font-medium text-white focus:border-[#FFB400] focus:outline-none"
          />
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-4 border-t border-white/10">
          <button
            type="submit"
            className={`inline-flex items-center gap-2 rounded-xl bg-[#FFB400] px-6 py-3 font-sans text-xs font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 hover:scale-[1.02] active:scale-[0.98] shadow-md shadow-[#FFB400]/20 cursor-pointer ${focusRing}`}
          >
            <Scissors size={15} />
            <span>Save Measurements</span>
          </button>
        </div>
      </form>
    </article>
  );
}
