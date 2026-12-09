// "▬▬▬▬ 4 de 4": one dash per onboarding step, filled up to the steps done. The text carries the
// same information, so the dashes are decorative.
export function StepDashes({ done, total }: { done: number; total: number }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="flex shrink-0 gap-0.5" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={`h-0.75 w-3.5 rounded-full ${
              index < done ? "bg-brand-primary" : "bg-surface-brand-medium"
            }`}
          />
        ))}
      </span>
      <span className="type-body-sm text-text-secondary">
        {done} de {total}
      </span>
    </span>
  );
}
