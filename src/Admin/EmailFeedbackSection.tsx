import { useEmailFeedbackSummary } from "@/Admin/useEmailFeedbackSummary";
import { SectionTitle } from "@/Admin/ledger/SectionTitle";
import { LedgerSkeleton } from "@/Admin/ledger/LedgerSkeleton";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import { LedgerEmptyState } from "@/Admin/ledger/LedgerEmptyState";
import { BreakdownLedgerRow } from "@/Admin/ledger/BreakdownLedgerRow";
import { QUESTIONS } from "@/EmailCampaign/emailCampaignContent";
import type { FeedbackSummaryDto } from "@/api/emailCampaign";

const TITLE_ID = "email-feedback-section-title";

function QuestionBlock({
  question,
  counts,
  total,
}: {
  question: (typeof QUESTIONS)[number];
  counts: Record<string, number>;
  total: number;
}) {
  return (
    <div
      className="flex min-w-0 flex-col gap-1"
      data-testid={`email-feedback-${question.key}`}
    >
      <h3 className="type-body-md-strong text-text-primary">{question.title}</h3>
      <ul>
        {question.options.map((option) => {
          const count = counts[option.value] ?? 0;
          return (
            <BreakdownLedgerRow
              key={option.value}
              label={option.label}
              count={count}
              ratio={total > 0 ? count / total : 0}
              testId={`email-feedback-${question.key}-${option.value}`}
            />
          );
        })}
      </ul>
    </div>
  );
}

function SummaryBody({ summary }: { summary: FeedbackSummaryDto }) {
  return (
    <div className="flex flex-col gap-6">
      {QUESTIONS.map((question) => (
        <QuestionBlock
          key={question.key}
          question={question}
          counts={summary[question.key]}
          total={summary.total}
        />
      ))}
      <p
        className="type-body-md text-text-primary"
        data-testid="email-feedback-interview"
      >
        Aceptaron entrevista: {summary.interviewAccepted}
      </p>
    </div>
  );
}

// Aggregates of the "nueva_version" email campaign; the endpoint gives no per-person data.
export default function EmailFeedbackSection() {
  const { summary, loading, failed, refetch } = useEmailFeedbackSummary();
  const isEmpty = !!summary && summary.total === 0;

  return (
    <section
      aria-labelledby={TITLE_ID}
      data-testid="email-feedback-section"
      className="flex min-w-0 flex-col gap-2"
    >
      <SectionTitle
        id={TITLE_ID}
        title="Respuestas del correo"
        caption={
          summary && !isEmpty ? `${summary.total} respuestas` : undefined
        }
      />

      {loading && <LedgerSkeleton rows={3} testId="email-feedback-loading" label="Cargando respuestas del correo…" />}

      {!loading && failed && (
        <LedgerError
          message="No pudimos cargar las respuestas del correo."
          onRetry={refetch}
          testId="email-feedback-error"
        />
      )}

      {!loading && !failed && isEmpty && (
        <LedgerEmptyState
          title="Aún no hay respuestas"
          testId="email-feedback-empty"
        />
      )}

      {!loading && !failed && summary && !isEmpty && (
        <SummaryBody summary={summary} />
      )}
    </section>
  );
}
