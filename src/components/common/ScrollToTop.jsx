import { useEffect } from "react";
import { useLocation } from "react-router";

export default function ScrollToTop() {
  const { pathname, search } = useLocation();

  useEffect(() => {
  
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

 
    const resetScroll = () => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      document.documentElement.scrollTo({ top: 0, left: 0, behavior: "instant" });
      document.body.scrollTo({ top: 0, left: 0, behavior: "instant" });
    };

    resetScroll();

    const rafId = requestAnimationFrame(resetScroll);

    return () => cancelAnimationFrame(rafId);
  }, [pathname, search]);

  return null;
}
