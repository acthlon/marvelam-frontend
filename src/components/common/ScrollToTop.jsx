import { useEffect } from "react";
import { useLocation } from "react-router";

// ============================================================================
// SECTION 1: ROUTE-CHANGE SCROLL RESET CONTROLLER
// ============================================================================
// What this does: Resets window scroll to the top on full page transitions unless
// the caller explicitly opts out via navigation state (`skipScrollReset: true`).
// In simple English: Like turning to page 1 when opening a new book, unless a
// bookmark tells us to stay focused on the exact section the reader just tapped.

export default function ScrollToTop() {
  const { pathname, search, state } = useLocation();

  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    // Allow in-page mobile account tab/dropdown switches to control their own scroll target
    if (state?.skipScrollReset) {
      return;
    }

    const resetScroll = () => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      document.documentElement.scrollTo({ top: 0, left: 0, behavior: "instant" });
      document.body.scrollTo({ top: 0, left: 0, behavior: "instant" });
    };

    resetScroll();

    const rafId = requestAnimationFrame(resetScroll);

    return () => cancelAnimationFrame(rafId);
  }, [pathname, search, state]);

  return null;
}
