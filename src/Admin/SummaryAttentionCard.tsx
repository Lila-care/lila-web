import { Link } from "wouter";
import { useAttentionUsers } from "@/Admin/useAttentionUsers";
import { formatRelativeDate } from "@/Admin/dashboardFormat";
import { attentionReferenceTime, describeAttentionReason } from "@/Admin/usersFormat";
import { ATTENTION_STATUS } from "@/Admin/summaryMetrics";
import { AttentionNavRow } from "@/Admin/ledger/AttentionNavRow";
import { LedgerSkeleton } from "@/Admin/ledger/LedgerSkeleton";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { ADMIN_ATTENTION_PATH } from "@/lib/adminRoles";
import { SummaryCard } from "@/Admin/SummaryLayout";

const ATTENTION_LIMIT = 5;

interface SummaryAttentionCardProps {
  hrefFor: (userId: string) => string;
}

// Fetches on its own (independent of the stats range): "who needs attention now". The BE
// returns only the first `limit` rows, so the total ("12 en total") is shown as unavailable
// instead of guessed.
export function SummaryAttentionCard({ hrefFor }: SummaryAttentionCardProps) {
  const { data, loading, error, refetch } = useAttentionUsers(ATTENTION_LIMIT);
  const rows = data.slice(0, ATTENTION_LIMIT);

  return (
    <SummaryCard
      id="summary-attention-title"
      title="Requieren atención"
      subtitle={
        rows.length > 0
          ? `Las primeras ${rows.length} de la lista de atención`
          : "Usuarias que necesitan seguimiento"
      }
      aside={
        <span className="type-body-sm text-text-secondary">
          Total: <MissingValue label="No disponible aún" />
        </span>
      }
      testId="attention-section"
    >
      {loading && <LedgerSkeleton rows={3} testId="attention-loading" label="Cargando «Requieren atención»…" />}

      {!loading && error && (
        <LedgerError
          message="No pudimos cargar las usuarias que requieren atención."
          onRetry={refetch}
          testId="attention-error"
        />
      )}

      {!loading && !error && rows.length === 0 && (
        <p
          className="type-body-md py-2 text-text-secondary"
          data-testid="attention-empty"
        >
          Nadie requiere atención
        </p>
      )}

      {!loading && !error && rows.length > 0 && (
        <ul>
          {rows.map((user) =>
            user.attentionReason ? (
              <AttentionNavRow
                key={user.userId}
                testId="attention-row"
                email={user.email ?? "Sin email"}
                reason={describeAttentionReason(user, user.attentionReason)}
                status={ATTENTION_STATUS[user.attentionReason]}
                when={formatRelativeDate(attentionReferenceTime(user))}
                href={hrefFor(user.userId)}
              />
            ) : null,
          )}
        </ul>
      )}

      {!loading && !error && rows.length > 0 && (
        <Link
          href={ADMIN_ATTENTION_PATH}
          className="type-caption-medium self-start rounded-xs focus-visible:outline-2 focus-visible:outline-teal-700"
          data-testid="attention-view-all"
        >
          <span className="text-brand-primary">Ver todas →</span>
        </Link>
      )}
    </SummaryCard>
  );
}
