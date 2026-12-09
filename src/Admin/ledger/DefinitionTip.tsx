import { useId, useState } from "react";
import { Info } from "lucide-react";

// Where the tooltip opens: "start" hangs from the ⓘ's left edge, "end" from its right edge
// (for an ⓘ at the right of a card) and "block" spans the nearest positioned ancestor, so the
// tooltip can never poke out of it (the KPI blocks, where the ⓘ sits mid-row on a phone).
type TipPlacement = "start" | "end" | "block";

const PLACEMENT_CLASS: Record<TipPlacement, string> = {
  start: "left-0 w-56",
  end: "right-0 w-56",
  block: "left-0 w-full max-w-56",
};

interface DefinitionTipProps {
  label: string;
  children: string;
  testId: string;
  placement?: TipPlacement;
}

// Hover AND keyboard-focus tooltip (the trigger is a real button), so the definition is not a
// mouse-only affordance. The tooltip stays open while the pointer is over it (group-hover),
// can be dismissed with Escape (WCAG 1.4.13) and is hidden with `invisible` (not display:none)
// so the aria-describedby text stays available to screen readers.
export function DefinitionTip({
  label,
  children,
  testId,
  placement = "start",
}: DefinitionTipProps) {
  const tipId = useId();
  const [dismissed, setDismissed] = useState(false);
  const reset = () => setDismissed(false);
  return (
    <span
      className={`group inline-flex ${placement === "block" ? "" : "relative"}`}
      onKeyDown={(event) => {
        if (event.key === "Escape") setDismissed(true);
      }}
      onMouseLeave={reset}
      onBlur={reset}
    >
      <button
        type="button"
        aria-label={label}
        aria-describedby={tipId}
        className="inline-flex size-5 items-center justify-center rounded-xs text-text-secondary hover:text-text-primary focus-visible:outline-2 focus-visible:outline-teal-700"
        data-testid={`${testId}-trigger`}
      >
        <Info className="size-3.5" aria-hidden="true" />
      </button>
      <span
        id={tipId}
        role="tooltip"
        className={`type-body-sm absolute top-full z-10 mt-1 rounded-sm border border-border-default bg-surface-default p-2 text-text-primary ${PLACEMENT_CLASS[placement]} ${
          dismissed
            ? "invisible"
            : "invisible group-focus-within:visible group-hover:visible"
        }`}
        data-testid={testId}
      >
        {children}
      </span>
    </span>
  );
}
