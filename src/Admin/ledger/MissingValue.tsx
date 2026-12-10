interface MissingValueProps {
  // Spells the absence out when a dash would hide that the backend has no data yet.
  label?: string;
}

// Figma "missing-value" state (314:1261): an absent value renders as an em dash in secondary
// text instead of a fake zero or an empty cell. With `label` it states why ("No disponible aún").
export function MissingValue({ label }: MissingValueProps) {
  return (
    <span
      className={label ? "type-body-md text-text-secondary" : "text-text-secondary"}
      data-testid="missing-value"
    >
      {label ?? "—"}
    </span>
  );
}
