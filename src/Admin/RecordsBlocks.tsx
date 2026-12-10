import type { ReactNode } from "react";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import { LedgerSkeleton } from "@/Admin/ledger/LedgerSkeleton";
import { SummaryCard, SummarySection } from "@/Admin/SummaryLayout";
import {
  RECORDS_BLOCK_TITLES,
  type RecordsBlockKey,
} from "@/Admin/recordsBlockKeys";

// Figma 1219:667: the two chart rows split ~60/40 (648/440) and each card keeps its own height.
const CHART_ROW_CLASS = "grid min-w-0 items-start gap-6 xl:grid-cols-[3fr_2fr]";

// The Registros de ciclo layout, shared by the real blocks and by their loading / error
// placeholders so the page keeps its shape in every state.
export function RecordsBlocksLayout({
  render,
}: {
  render: (key: RecordsBlockKey) => ReactNode;
}) {
  return (
    <>
      {render("habit")}
      <div className={CHART_ROW_CLASS}>
        {render("weekly")}
        {render("symptoms")}
      </div>
      <div className={CHART_ROW_CLASS}>
        {render("phases")}
        {render("cycleLength")}
      </div>
    </>
  );
}

function PlaceholderBlock({
  blockKey,
  subtitle,
  children,
}: {
  blockKey: RecordsBlockKey;
  subtitle?: string;
  children: ReactNode;
}) {
  const title = RECORDS_BLOCK_TITLES[blockKey];
  const id = `records-${blockKey}-title`;
  const testId = `records-${blockKey}-block`;
  return blockKey === "habit" ? (
    <SummarySection id={id} title={title} subtitle={subtitle} testId={testId}>
      {children}
    </SummarySection>
  ) : (
    <SummaryCard id={id} title={title} subtitle={subtitle} testId={testId}>
      {children}
    </SummaryCard>
  );
}

export function RecordsBlockLoading({ blockKey }: { blockKey: RecordsBlockKey }) {
  return (
    <PlaceholderBlock blockKey={blockKey}>
      <LedgerSkeleton rows={3} testId={`records-${blockKey}-loading`} />
    </PlaceholderBlock>
  );
}

// Every block reads the same stats request, so each one retries that request.
export function RecordsBlockError({
  blockKey,
  onRetry,
}: {
  blockKey: RecordsBlockKey;
  onRetry: () => void;
}) {
  return (
    <PlaceholderBlock blockKey={blockKey}>
      <LedgerError
        message={`No pudimos cargar «${RECORDS_BLOCK_TITLES[blockKey]}».`}
        onRetry={onRetry}
        testId={`records-${blockKey}-error`}
      />
    </PlaceholderBlock>
  );
}
