import type { ReactNode } from "react";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import { LedgerSkeleton } from "@/Admin/ledger/LedgerSkeleton";
import { SummaryCard, SummarySection } from "@/Admin/SummaryLayout";

export type SummaryBlockKey =
  | "health"
  | "weekly"
  | "attention"
  | "funnel"
  | "sources"
  | "revenue";

interface BlockDefinition {
  title: string;
  // Page-level blocks are plain sections; the panels of the two middle rows are cards.
  kind: "section" | "card";
}

const BLOCKS: Record<SummaryBlockKey, BlockDefinition> = {
  health: { title: "Salud de Lila", kind: "section" },
  weekly: { title: "Usuarias activas por semana", kind: "card" },
  attention: { title: "Requieren atención", kind: "card" },
  funnel: { title: "Embudo general", kind: "card" },
  sources: { title: "¿De dónde llegan?", kind: "card" },
  revenue: { title: "Ingresos", kind: "section" },
};

// Figma 1213:14: the activity row splits ~even (528/560), the funnel row ~60/40 (648/440).
const ACTIVITY_ROW_CLASS = "grid min-w-0 gap-6 xl:grid-cols-2";
const FUNNEL_ROW_CLASS = "grid min-w-0 gap-6 xl:grid-cols-[3fr_2fr]";

// The Resumen layout (Figma 1213:14), shared by the real blocks and by their loading / error
// placeholders so the page keeps its shape in every state.
export function SummaryBlocksLayout({
  render,
}: {
  render: (key: SummaryBlockKey) => ReactNode;
}) {
  return (
    <>
      {render("health")}
      <div className={ACTIVITY_ROW_CLASS}>
        {render("weekly")}
        {render("attention")}
      </div>
      <div className={FUNNEL_ROW_CLASS}>
        {render("funnel")}
        {render("sources")}
      </div>
      {render("revenue")}
    </>
  );
}

function PlaceholderBlock({
  blockKey,
  children,
}: {
  blockKey: SummaryBlockKey;
  children: ReactNode;
}) {
  const { title, kind } = BLOCKS[blockKey];
  const id = `summary-${blockKey}-title`;
  const testId = `summary-${blockKey}-block`;
  return kind === "section" ? (
    <SummarySection id={id} title={title} testId={testId}>
      {children}
    </SummarySection>
  ) : (
    <SummaryCard id={id} title={title} testId={testId}>
      {children}
    </SummaryCard>
  );
}

// Each block keeps its title and shows its own placeholder lines while the stats load.
export function SummaryBlockLoading({ blockKey }: { blockKey: SummaryBlockKey }) {
  return (
    <PlaceholderBlock blockKey={blockKey}>
      <LedgerSkeleton
        rows={3}
        testId={`summary-${blockKey}-loading`}
        label={`Cargando «${BLOCKS[blockKey].title}»…`}
      />
    </PlaceholderBlock>
  );
}

// The stats blocks share one request, so each one retries it; the attention card fetches its own.
export function SummaryBlockError({
  blockKey,
  onRetry,
}: {
  blockKey: SummaryBlockKey;
  onRetry: () => void;
}) {
  return (
    <PlaceholderBlock blockKey={blockKey}>
      <LedgerError
        message={`No pudimos cargar «${BLOCKS[blockKey].title}».`}
        onRetry={onRetry}
        testId={`summary-${blockKey}-error`}
      />
    </PlaceholderBlock>
  );
}
