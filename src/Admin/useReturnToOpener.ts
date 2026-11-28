import { useEffect, useRef, useState } from "react";

// For a screen that temporarily covers a page: starts at the top with focus on its first
// control and, once gone, restores the page's scroll position and the focus on whatever
// opened it.
export function useReturnToOpener<T extends HTMLElement>() {
  const firstControlRef = useRef<T>(null);
  // Captured on first render, while the covered page is still the visible one.
  const [origin] = useState(() => ({
    opener:
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null,
    scrollY: window.scrollY,
  }));

  useEffect(() => {
    window.scrollTo(0, 0);
    firstControlRef.current?.focus({ preventScroll: true });
    return () => {
      requestAnimationFrame(() => {
        // Still hidden (or gone) means the page did not come back: leave it alone.
        if (!origin.opener?.getClientRects().length) return;
        window.scrollTo(0, origin.scrollY);
        origin.opener.focus({ preventScroll: true });
      });
    };
  }, [origin]);

  return firstControlRef;
}
