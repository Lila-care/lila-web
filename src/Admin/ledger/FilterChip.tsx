import { X } from "lucide-react";

interface FilterChipProps {
  label: string;
  active: boolean;
  onToggle: () => void;
  testId: string;
}

// Figma Chip/Filtro (1212:3): inactive = outlined pill, active = plum pill with a ×. A toggle
// button: pressing the active chip clears the filter.
export function FilterChip({ label, active, onToggle, testId }: FilterChipProps) {
  const stateClass = active
    ? "border-brand-primary bg-brand-primary text-text-on-brand"
    : "border-border-default bg-surface-default text-text-primary hover:border-brand-primary";
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onToggle}
      className={`type-label-md inline-flex h-8 items-center gap-2 rounded-full border px-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${stateClass}`}
      data-testid={testId}
    >
      {label}
      {active && <X className="size-3" aria-hidden="true" />}
    </button>
  );
}
