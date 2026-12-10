import { API_BASE_URL } from "./client";

// ============================================================================
// SECTION 1: Backend API-to-SPA Route Mapping Table
// ============================================================================
// What this does: Maps Django DRF API URLs to internal React Router paths.
// In simple English: Translates backend mailroom addresses (like /api/v1/products/)
// into the matching frontend storefront room (like /ready-made).
const BACKEND_ROUTE_MAP = {
  "/api/v1/products": "/ready-made",
  "/api/v1/materials": "/fabrics",
  "/api/v1/fabrics": "/fabrics",
  "/api/v1/new-arrivals": "/new-arrivals",
};

const getApiHost = () => {
  try {
    return new URL(API_BASE_URL).hostname;
  } catch {
    return "";
  }
};

// ============================================================================
// SECTION 2: Shared Route Resolver
// ============================================================================
// What this does: Converts full backend URLs or relative paths into SPA routes,
// normalizing `?categories=<CODE>` into `?category=<CODE>`.
// In simple English: Strips off the backend domain, swaps API paths for React
// routes, and rewrites the plural `categories` query key to `category`.
export function resolveSpaRoute(rawUrl, fallback = "") {
  if (!rawUrl || typeof rawUrl !== "string") return fallback;

  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith("#")) return trimmed;

  const isAbsoluteHttp =
    trimmed.startsWith("http://") || trimmed.startsWith("https://");

  try {
    const parsed = new URL(trimmed, "http://localhost");
    const cleanPath = parsed.pathname.replace(/\/+$/, "") || "/";

    let targetPath = parsed.pathname;
    let matchedBackendPrefix = false;

    for (const [apiPrefix, spaPath] of Object.entries(BACKEND_ROUTE_MAP)) {
      if (cleanPath === apiPrefix || cleanPath.startsWith(`${apiPrefix}/`)) {
        targetPath = spaPath + cleanPath.slice(apiPrefix.length);
        matchedBackendPrefix = true;
        break;
      }
    }

    if (isAbsoluteHttp && !matchedBackendPrefix) {
      const apiHost = getApiHost();
      const currentHost =
        typeof window !== "undefined" ? window.location.hostname : "";
      const isKnownOrigin =
        parsed.hostname === currentHost ||
        (apiHost && parsed.hostname === apiHost) ||
        parsed.hostname.endsWith("marvelam.onrender.com");

      if (!isKnownOrigin) {
        return trimmed;
      }
    }

    const params = new URLSearchParams(parsed.search);
    if (params.has("categories") && !params.has("category")) {
      const code = params.get("categories");
      params.delete("categories");
      if (code) params.set("category", code);
    }

    const queryString = params.toString();
    return `${targetPath}${queryString ? `?${queryString}` : ""}${parsed.hash || ""}`;
  } catch {
    return fallback || trimmed;
  }
}

// ============================================================================
// SECTION 3: Category Link Resolver
// ============================================================================
// What this does: Resolves a backend category object to `/ready-made?category=...`
// or `/fabrics?category=...`, falling back to `category.name` if `link` lacks it.
// In simple English: Ensures every category card points to the right React page
// with its `?category=<CODE>` filter ticket attached.
export function resolveCategoryRoute(category, baseRoute) {
  const mapped = resolveSpaRoute(category?.link);
  if (mapped && mapped.startsWith("/") && mapped.includes("category=")) {
    return mapped;
  }

  const targetBase = mapped && mapped.startsWith("/") ? mapped : baseRoute;
  if (category?.name) {
    const separator = targetBase.includes("?") ? "&" : "?";
    return `${targetBase}${separator}category=${encodeURIComponent(category.name)}`;
  }

  return targetBase;
}
