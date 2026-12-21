import { useCallback, useEffect, useState } from "react";

// ============================================================================
// SECTION 1: REDIRECT QUERY PARAM LATCH & CLEANUP HOOK (O(1))
// ============================================================================
// What this does: Latches an incoming ?status= or ?error= redirect notice into component
// memory on arrival, then strips ONLY that parameter from the URL using { replace: true }.
// In simple English: Like peeling a sticky note off an envelope and pinning it to your
// desk — the message stays readable on screen until you dismiss it, while the envelope
// (browser address bar) is cleaned immediately so hitting Refresh never repeats the note.
//
// Why `canStripUrl` exists:
// When a signed-out client opens an email redirect on /account/orders?error=..., child
// effects run BEFORE parent AccountLayout's auth-redirect effect. Waiting until
// `canStripUrl` (authenticated) is true guarantees the query param survives the trip
// through /login and is displayed + cleaned once the user lands back on their orders.

export function useOrderRedirectNotice({
  searchParams,
  setSearchParams,
  resolveNotice,
  canStripUrl = true,
}) {
  const liveNotice = resolveNotice(searchParams);
  const liveKey = liveNotice ? `${liveNotice.paramKey}:${liveNotice.id}` : "";

  const [latchedState, setLatchedState] = useState(() => ({
    seenKey: liveKey,
    notice: liveNotice,
  }));

  // Render-time synchronization if a new redirect query param arrives while already mounted
  if (liveKey && liveKey !== latchedState.seenKey) {
    setLatchedState({
      seenKey: liveKey,
      notice: liveNotice,
    });
  }

  useEffect(() => {
    if (!canStripUrl || !liveNotice) return;

    const next = new URLSearchParams(searchParams);
    next.delete(liveNotice.paramKey);
    setSearchParams(next, { replace: true });
  }, [canStripUrl, liveNotice, searchParams, setSearchParams]);

  const dismissNotice = useCallback(() => {
    setLatchedState((prev) =>
      prev.notice ? { ...prev, notice: null } : prev
    );

    const currentMatch = resolveNotice(searchParams);
    if (currentMatch) {
      const next = new URLSearchParams(searchParams);
      next.delete(currentMatch.paramKey);
      setSearchParams(next, { replace: true });
    }
  }, [resolveNotice, searchParams, setSearchParams]);

  return {
    notice: latchedState.notice,
    dismissNotice,
  };
}
