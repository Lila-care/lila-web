import type { ReactNode } from "react";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import { LedgerSkeleton } from "@/Admin/ledger/LedgerSkeleton";
import { SummaryCard, SummarySection } from "@/Admin/SummaryLayout";

interface BlockPlaceholderProps {
  // `<prefix>-<blockKey>-block`, `-title`, `-loading` and `-error` are derived from these.
  prefix: string;
  blockKey: string;
  title: string;
  // A full-width section (h2) instead of a card (h3).
  asSection?: boolean;
}

function Frame({
  prefix,
  blockKey,
  title,
  asSection,
  children,
}: BlockPlaceholderProps & { children: ReactNode }) {
  const id = `${prefix}-${blockKey}-title`;
  const testId = `${prefix}-${blockKey}-block`;
  return asSection ? (
    <SummarySection id={id} title={title} testId={testId}>
      {children}
    </SummarySection>
  ) : (
    <SummaryCard id={id} title={title} testId={testId}>
      {children}
    </SummaryCard>
  );
}

// Keeps the page shape while a stats-backed block loads: its title and a skeleton.
export function BlockLoading(props: BlockPlaceholderProps) {
  return (
    <Frame {...props}>
      <div role="status">
        <span className="sr-only">Cargando «{props.title}»…</span>
        <LedgerSkeleton
          rows={3}
          testId={`${props.prefix}-${props.blockKey}-loading`}
        />
      </div>
    </Frame>
  );
}

// Every block of a page reads the same stats request, so each one retries that request.
export function BlockError({
  onRetry,
  ...props
}: BlockPlaceholderProps & { onRetry: () => void }) {
  return (
    <Frame {...props}>
      <LedgerError
        message={`No pudimos cargar «${props.title}».`}
        onRetry={onRetry}
        testId={`${props.prefix}-${props.blockKey}-error`}
      />
    </Frame>
  );
}
