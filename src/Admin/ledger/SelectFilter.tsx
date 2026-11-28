import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@lila-care/design-system";
import chevronDownIcon from "@/assets/backoffice/chevron-down.svg";

export interface SelectFilterOption {
  value: string;
  label: string;
}

interface SelectFilterProps {
  // Visible prefix inside the trigger ("Plan:"), also the accessible name.
  label: string;
  value: string;
  options: SelectFilterOption[];
  onChange: (value: string) => void;
  testId: string;
}

// Figma Admin v4 filter select: white box, "Label: value" + chevron. Built on the design
// system's Radix Select (keyboard + aria for free); its built-in chevron is hidden in favor
// of the Figma asset.
export function SelectFilter({
  label,
  value,
  options,
  onChange,
  testId,
}: SelectFilterProps) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={`${label}`}
        className="h-auto w-full justify-between gap-2 rounded-md border-admin-divider bg-surface-default px-3 py-2.5 shadow-none data-[size=default]:h-auto sm:w-auto [&>svg]:hidden"
        data-testid={testId}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="type-admin-body text-text-secondary">{label}:</span>
          <span className="type-admin-label truncate text-text-primary">
            <SelectValue />
          </span>
        </span>
        <img src={chevronDownIcon} alt="" width={20} height={20} />
      </SelectTrigger>
      <SelectContent className="rounded-md border-admin-divider bg-surface-default shadow-none">
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            className="type-admin-body text-text-primary focus:bg-surface-muted focus:text-text-primary"
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
