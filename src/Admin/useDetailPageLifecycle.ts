import { useEffect, useRef, useState, type RefObject } from "react";

// Keys that already mean something inside these widgets: Escape must not also leave the ficha.
function escapeBelongsToWidget(target: EventTarget | null): boolean {
  if (document.querySelector('[role="dialog"]')) return true;
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target.closest("input, textarea, select")) return true;
  // The ⓘ buttons dismiss their own tooltip with Escape (WCAG 1.4.13).
  return target.closest("button[aria-describedby]") !== null;
}

// The ficha replaces the list in the same page: focus moves to it on open, Escape goes back,
// and on leaving, focus and scroll return to where the admin was (the list stays mounted, only
// hidden, so the opener is still there).
export function useDetailPageLifecycle(onBack: () => void): RefObject<HTMLDivElement> {
  const rootRef = useRef<HTMLDivElement>(null);
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  // Read during the first render: by the time effects run, the list is already hidden and the
  // browser has dropped the focus (and clamped the scroll) of the row that was opened.
  const [origin] = useState(() => ({
    opener: document.activeElement instanceof HTMLElement ? document.activeElement : null,
    scrollY: window.scrollY,
  }));

  useEffect(() => {
    const { opener, scrollY } = origin;
    rootRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (escapeBelongsToWidget(event.target)) return;
      onBackRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
      window.scrollTo(0, scrollY);
    };
  }, [origin]);

  return rootRef;
}
