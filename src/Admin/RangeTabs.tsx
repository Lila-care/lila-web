import { cn } from "@lila-care/design-system";
import type { DashboardRangeDays } from "@/api/dashboard";

const RANGE_OPTIONS: DashboardRangeDays[] = [7, 30, 90];

interface RangeTabsProps {
  value: DashboardRangeDays;
  onChange: (days: DashboardRangeDays) => void;
  // Only true during the very first load — the control stays interactive during a refetch.
  disabled: boolean;
}

// Segmented 7 / 30 / 90 days control.
export function RangeTabs({ value, onChange, disabled }: RangeTabsProps) {
  return (
    <div
      role="group"
      aria-label="Rango de fechas"
      className="flex shrink-0 gap-0.5 rounded-md bg-glass-surface p-1 backdrop-blur-[10px]"
      data-testid="range-tabs"
    >
      {RANGE_OPTIONS.map((days) => (
        <button
          key={days}
          type="button"
          onClick={() => onChange(days)}
          disabled={disabled}
          aria-pressed={days === value}
          className={cn(
            "rounded-[7px] px-3 py-1.5 disabled:opacity-60",
            days === value && "bg-primary",
          )}
          data-testid={`range-${days}`}
        >
          <span
            className={
              days === value
                ? "type-admin-label text-primary-foreground"
                : "type-admin-caption text-text-muted"
            }
          >
            {days} días
          </span>
        </button>
      ))}
    </div>
  );
}
