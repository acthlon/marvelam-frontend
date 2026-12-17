import {
  Bell,
  Briefcase,
  Home,
  LayoutDashboard,
  MapPin,
  Package,
  Scissors,
  Shield,
  User,
  Wallet,
} from "lucide-react";
import { API_BASE_URL } from "../../utils/client";


export const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // Matches Django core.choices.MAX_FILE_SIZE (5MB)

export const NIGERIAN_STATES = [
  "Lagos",
  "Abuja (FCT)",
  "Rivers",
  "Oyo",
  "Kano",
  "Enugu",
  "Ogun",
  "Delta",
  "Edo",
  "Kaduna",
  "Anambra",
  "Akwa Ibom",
  "Imo",
  "Ondo",
  "Osun",
  "Kwara",
];

export const ADDRESS_TYPES = [
  { value: "HOME", label: "Home", icon: Home },
  { value: "WORK", label: "Work", icon: Briefcase },
  { value: "OTHERS", label: "Other", icon: MapPin },
];

export const NAV_ITEMS = [
  { id: "orders", label: "Orders", icon: Package, link: "/account/orders" },
  { id: "wallet", label: "My Wallet", icon: Wallet },
  { id: "profile", label: "Personal Details", icon: User },
  // { id: "measurements", label: "Bespoke Measurements", icon: Scissors, badge: "Atelier" },
  { id: "addresses", label: "Saved Addresses", icon: MapPin },
  { id: "security", label: "Security & Passwords", icon: Shield },
  // { id: "preferences", label: "Notifications & Style", icon: Bell },
];

export function createEmptyProfile(fallbackEmail = "") {
  return {
    firstName: "",
    lastName: "",
    username: "",
    email: fallbackEmail,
    phone: "",
    gender: "",
    address: "",
    city: "",
    state: "",
    country: "",
    avatarUrl: null,
  };
}

export function resolveMediaUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  if (
    rawUrl.startsWith("http://") ||
    rawUrl.startsWith("https://") ||
    rawUrl.startsWith("blob:")
  ) {
    return rawUrl;
  }
  return `${API_BASE_URL}${rawUrl.replace(/^\/+/, "")}`;
}

export function normalizeGender(raw) {
  const upper = String(raw || "").trim().toUpperCase();
  if (upper === "MALE" || upper === "M") return "MALE";
  if (upper === "FEMALE" || upper === "F") return "FEMALE";
  if (upper === "OTHERS" || upper === "OTHER") return "OTHERS";
  return "";
}

export function normalizeAddressType(raw) {
  const upper = String(raw || "HOME").trim().toUpperCase();
  if (upper === "OFFICE") return "WORK";
  if (upper === "OTHER" || upper === "STUDIO") return "OTHERS";
  if (ADDRESS_TYPES.some((t) => t.value === upper)) return upper;
  return "HOME";
}

export function mapProfileFromApi(data = {}, fallbackEmail = "") {
  return {
    firstName: data.first_name ?? "",
    lastName: data.last_name ?? "",
    username: data.username ?? "",
    email: data.email || fallbackEmail || "",
    phone: data.phone ?? data.phone_number ?? "",
    gender: normalizeGender(data.gender),
    address: data.address ?? data.street_address ?? "",
    city: data.city ?? "",
    state: data.state ?? "",
    country: data.country ?? "",
    avatarUrl: resolveMediaUrl(data.profile_image ?? data.avatar ?? null),
  };
}

export function extractDrfErrors(
  err,
  fallback = "Request failed. Please check your input and try again."
) {
  const statusCode = err?.response?.status;
  const data = err?.response?.data;
  const fieldErrors = {};
  let generalError = fallback;

  if (!data) {
    if (err?.message && !err?.response) {
      generalError = "Network error while contacting the server. Please check your connection.";
    }
    return { generalError, fieldErrors };
  }

  if (typeof data === "string") {
    const trimmed = data.trim();
    const isRawDump =
      statusCode >= 500 ||
      trimmed.length > 260 ||
      trimmed.includes("<html") ||
      trimmed.includes("<!doctype") ||
      trimmed.includes("Traceback (most recent call last)") ||
      trimmed.includes("OperationalError at ");
    return {
      generalError: isRawDump ? fallback : trimmed,
      fieldErrors,
    };
  }

  if (Array.isArray(data) && data.length > 0) {
    return { generalError: String(data[0]), fieldErrors };
  }

  const unwrap = (val) => (Array.isArray(val) ? val[0] : val);
  const topMsg =
    unwrap(data.detail) ||
    unwrap(data.message) ||
    unwrap(data.error) ||
    unwrap(data.non_field_errors);

  for (const [key, val] of Object.entries(data)) {
    if (["detail", "message", "error", "non_field_errors"].includes(key)) continue;
    fieldErrors[key] = Array.isArray(val) ? String(val[0]) : String(val);
  }

  if (topMsg) {
    generalError = String(topMsg);
  } else {
    const firstFieldKey = Object.keys(fieldErrors)[0];
    if (firstFieldKey) {
      generalError = `${firstFieldKey.replace(/_/g, " ")}: ${fieldErrors[firstFieldKey]}`;
    }
  }

  return { generalError, fieldErrors };
}

export function readScopedJson(storageKey, fallback) {
  if (!storageKey) return fallback;
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export const DEFAULT_MEASUREMENT_VALUES = {
  neck: "",
  chest: "",
  shoulder: "",
  sleeve: "",
  shirtLength: "",
  waist: "",
  hip: "",
  trouserLength: "",
  thigh: "",
  ankle: "",
  agbadaSpan: "",
  height: "",
  preferredFit: "Tailored Regular",
  atelierNotes: "",
};

export const DEFAULT_MEASUREMENT_PROFILES = {
  "Agbada Traditional": { ...DEFAULT_MEASUREMENT_VALUES },
  "Kaftan & Senator Cut": { ...DEFAULT_MEASUREMENT_VALUES },
  "Modern Suit / Blazer": { ...DEFAULT_MEASUREMENT_VALUES },
};
