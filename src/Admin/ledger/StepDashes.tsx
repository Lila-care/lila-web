// "▬▬▬▬ 4 de 4": one dash per onboarding step, filled up to the steps done. The text carries the
// same information, so the dashes are decorative.
export function StepDashes({
  done,
  total,
  label,
}: {
  done: number;
  total: number;
  // Replaces "<done> de <total>" when the dashes are a coarse view of a longer form ("7 de 18").
  label?: string;
}) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="flex shrink-0 gap-1" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={`h-1 w-3.75 rounded-full ${
              index < done ? "bg-brand-primary" : "bg-surface-brand-medium"
            }`}
          />
        ))}
      </span>
      <span className="type-body-sm text-text-secondary">
        {label ?? `${done} de ${total}`}
      </span>
    </span>
  );
}
