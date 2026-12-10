import { DefinitionTip } from "@/Admin/ledger/DefinitionTip";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { SummaryCard } from "@/Admin/SummaryLayout";

export interface UnavailableCardProps {
  title: string;
  subtitle: string;
  // What the card will show once the BE serves it (read by the ⓘ).
  definition: string;
  // Why it is empty today.
  reason: string;
  footnote?: string;
  // `<base>` is the card; `-title`, `-definition` and `-missing` hang from it.
  testIdBase: string;
}

// A chart card whose data the BE does not serve yet. It keeps its place, title and subtitle
// from the frame and says so, with no invented rows or figures.
export function UnavailableCard({
  title,
  subtitle,
  definition,
  reason,
  footnote,
  testIdBase,
}: UnavailableCardProps) {
  return (
    <SummaryCard
      id={`${testIdBase}-title`}
      title={title}
      subtitle={subtitle}
      aside={
        <DefinitionTip
          label={`¿Qué muestra ${title}?`}
          testId={`${testIdBase}-definition`}
          placement="end"
        >
          {definition}
        </DefinitionTip>
      }
      testId={testIdBase}
    >
      <div
        className="flex min-h-40 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border-default px-4 py-8 text-center"
        data-testid={`${testIdBase}-missing`}
      >
        <MissingValue label="No disponible aún" />
        <p className="type-body-sm text-text-muted">{reason}</p>
      </div>
      {footnote && <p className="type-body-sm text-text-muted">{footnote}</p>}
    </SummaryCard>
  );
}
