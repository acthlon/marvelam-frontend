import { useMemo } from "react";
import { Check, Layers, Scale, Award } from "lucide-react";

const t = {
  heading: "text-[#F9FAFB]",
  body: "text-white/60",
  muted: "text-white/45",
  border: "border-white/10",
};

function DetailsGrid({ details }) {
  const isObjectDetails =
    details !== null && typeof details === "object" && !Array.isArray(details);

  const rawSpec = isObjectDetails ? details?.specification : {};

  const rawFeatures = isObjectDetails
    ? details?.key_features || ""
    : typeof details === "string"
      ? details
      : "";

  const featuresList = useMemo(() => {
    if (Array.isArray(rawFeatures)) {
      return rawFeatures.map((item) => String(item).trim()).filter(Boolean);
    }
    if (typeof rawFeatures === "string") {
      return rawFeatures
        .split(/[,\n]+/)
        .map((item) => item.trim())
        .filter(Boolean);
    }
    return [];
  }, [rawFeatures]);

  const specItems = useMemo(() => {
    if (!rawSpec || typeof rawSpec !== "object") return [];

    const items = [];

    if (rawSpec.product_line) {
      items.push({
        key: "product_line",
        label: "Product Line",
        value: rawSpec.product_line,
        icon: Award,
      });
    }

    if (rawSpec.material_type_display || rawSpec.material_type) {
      items.push({
        key: "material_type",
        label: "Material Heritage",
        value: rawSpec.material_type_display || rawSpec.material_type,
        badge:
          rawSpec.material_type &&
          rawSpec.material_type_display &&
          rawSpec.material_type !== rawSpec.material_type_display
            ? rawSpec.material_type
            : null,
        icon: Layers,
      });
    }

    if (
      rawSpec.weight !== undefined &&
      rawSpec.weight !== null &&
      rawSpec.weight !== ""
    ) {
      const weightStr = String(rawSpec.weight).trim();
      items.push({
        key: "weight",
        label: "Garment Weight",
        value: /kg$/i.test(weightStr) ? weightStr : `${weightStr} kg`,
        icon: Scale,
      });
    }

    return items;
  }, [rawSpec]);

  const hasFeatures = featuresList.length > 0;
  const hasSpecs = specItems.length > 0;

  if (!hasFeatures && !hasSpecs) {
    return (
      <p className={`font-sans text-sm italic ${t.muted}`}>
        Product details have not been added yet.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left Card: Key Features */}
      {hasFeatures && (
        <div
          className={`rounded-xl border bg-[#101010] p-5 sm:p-6 ${t.border} ${
            hasSpecs ? "lg:col-span-5" : "lg:col-span-12"
          }`}
        >
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-3.5">

            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[#FFB400]">
              Key Features
            </h3>
          </div>

          <ul className="mt-4 space-y-2.5">
            {featuresList.map((feature, index) => (
              <li
                key={`${feature}-${index}`}
                className="flex items-center gap-3 rounded-lg border border-white/5 bg-[#171717] px-3.5 py-2.5 transition-colors hover:border-[#FFB400]/30"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FFB400]/15 text-[#FFB400]">
                  <Check size={12} strokeWidth={2.5} />
                </span>
                <span className={`font-sans text-sm font-medium ${t.heading}`}>
                  {feature}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Right Card: Atelier Specifications Matrix */}
      {hasSpecs && (
        <div
          className={`rounded-xl border bg-[#101010] p-5 sm:p-6 ${t.border} ${
            hasFeatures ? "lg:col-span-7" : "lg:col-span-12"
          }`}
        >
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-3.5">

            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[#FFB400]">
              Specifications
            </h3>
          </div>

          <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {specItems.map(({ key, label, value, badge }) => (
              <div
                key={key}
                className="flex items-start gap-3 rounded-lg border border-white/5 bg-[#171717] p-3.5 transition-colors hover:border-white/15"
              >

                <div className="min-w-0 flex-1">
                  <dt
                    className={`font-sans text-[10px] font-semibold uppercase tracking-[0.16em] ${t.muted}`}
                  >
                    {label}
                  </dt>
                  <dd className="mt-1 flex flex-wrap items-center gap-2">
                    <span
                      className={`font-sans text-sm font-medium ${t.heading}`}
                    >
                      {value}
                    </span>
                    {badge && (
                      <span className="rounded border border-[#FFB400]/30 bg-[#FFB400]/10 px-1.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-[#FFB400]">
                        {badge}
                      </span>
                    )}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}

export default function InfoTab({ tab, description, details, fabricCare }) {
  if (tab === "Details") {
    return <DetailsGrid details={details} />;
  }

  const content = {
    Description: description || "No description available.",
    "Fabric & Care":
      fabricCare || "Fabric care instructions have not been added yet.",
    "Shipping & Returns":
      "Ships within 2–4 business days nationwide. Eligible for return or exchange within 7 days of delivery, unworn and with tags attached.",
  }[tab];

  return (
    <p
      className={`whitespace-pre-line font-sans text-sm leading-relaxed ${t.body}`}
    >
      {content}
    </p>
  );
}
