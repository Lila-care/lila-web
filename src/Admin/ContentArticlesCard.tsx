import { Plus, Sparkles } from "lucide-react";
import { REVIEW_STATUSES, type LearnArticle, type ReviewStatus } from "@/api/learn";
import { ContentArticleRow } from "@/Admin/ContentArticleRow";
import { REVIEW_STATUS_LABEL } from "@/Admin/contentLabels";
import { INPUT, PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/Admin/contentUi";
import { LedgerEmptyState } from "@/Admin/ledger/LedgerEmptyState";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import { LedgerSkeleton } from "@/Admin/ledger/LedgerSkeleton";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { SummaryCard } from "@/Admin/SummaryLayout";

export type CreateMode = "manual" | "ai";

interface ContentArticlesCardProps {
  articles: LearnArticle[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  statusFilter: ReviewStatus | null;
  onStatusFilterChange: (status: ReviewStatus | null) => void;
  // Only admins create; null while a creation form is open (the buttons step aside).
  onCreate: ((mode: CreateMode) => void) | null;
}

function emptyTitle(statusFilter: ReviewStatus | null): string {
  if (statusFilter === "IN_REVIEW") {
    return "No hay artículos pendientes de revisión.";
  }
  if (statusFilter) {
    return `No hay artículos en estado "${REVIEW_STATUS_LABEL[statusFilter]}".`;
  }
  return "Todavía no hay artículos.";
}

function plural(count: number): string {
  return count === 1 ? "1 artículo" : `${count} artículos`;
}

// Real counts of what the list loaded; reads and reviews of each article are not served yet.
function subtitle(articles: LearnArticle[], active: boolean): string {
  const published = articles.filter(({ status }) => status === "PUBLISHED").length;
  const counts = active
    ? plural(articles.length)
    : `${plural(articles.length)}, ${published} publicados`;
  return `${counts} · Toca uno para abrirlo y editarlo`;
}

function StatusFilter({
  value,
  onChange,
}: {
  value: ReviewStatus | null;
  onChange: (status: ReviewStatus | null) => void;
}) {
  return (
    <div className="w-full sm:w-48">
      <label
        htmlFor="content-status-filter"
        className="type-label-md mb-1 block text-text-secondary"
      >
        Estado
      </label>
      <select
        id="content-status-filter"
        value={value ?? ""}
        onChange={(event) =>
          onChange((event.target.value || null) as ReviewStatus | null)
        }
        className={INPUT}
        data-testid="content-status-filter"
      >
        <option value="">Todos</option>
        {REVIEW_STATUSES.map((status) => (
          <option key={status} value={status}>
            {status === "IN_REVIEW"
              ? "Pendientes de revisión"
              : REVIEW_STATUS_LABEL[status]}
          </option>
        ))}
      </select>
    </div>
  );
}

function CreateActions({ onCreate }: { onCreate: (mode: CreateMode) => void }) {
  return (
    <div className="flex flex-wrap gap-3 sm:ml-auto">
      <button
        type="button"
        onClick={() => onCreate("manual")}
        className={SECONDARY_BUTTON}
        data-testid="content-new-article"
      >
        <Plus className="size-4" aria-hidden="true" />
        Nuevo artículo
      </button>
      <button
        type="button"
        onClick={() => onCreate("ai")}
        className={PRIMARY_BUTTON}
        data-testid="content-generate-draft"
      >
        <Sparkles className="size-4" aria-hidden="true" />
        Generar borrador con IA
      </button>
    </div>
  );
}

function ListBody({
  articles,
  loading,
  error,
  onRetry,
  statusFilter,
  onCreate,
}: ContentArticlesCardProps) {
  if (loading) return <LedgerSkeleton rows={4} testId="content-loading" label="Cargando artículos…" />;
  if (error) {
    return (
      <LedgerError
        message="No pudimos cargar los artículos."
        detail={error}
        onRetry={onRetry}
        testId="content-error"
      />
    );
  }
  if (articles.length === 0) {
    return (
      <LedgerEmptyState
        testId="content-empty"
        title={emptyTitle(statusFilter)}
        description={
          onCreate && statusFilter === null
            ? "Creá uno a mano o generá un borrador con IA."
            : undefined
        }
      />
    );
  }
  return (
    <>
      <ul>
        {articles.map((article) => (
          <ContentArticleRow key={article.articleId} article={article} />
        ))}
      </ul>
      <p className="type-body-sm text-text-muted" data-testid="content-metrics-missing">
        Lectoras y lectura completa por artículo:{" "}
        <MissingValue label="No disponible aún" />
      </p>
      <p className="type-body-sm text-text-muted">
        Todo pasa por revisión médica antes de verse en la app.
      </p>
    </>
  );
}

// "Artículos": the door to open, edit and create content. Every row is real (title, status,
// phase, versions, dates); the reading figures of the frame are not served by the BE.
export function ContentArticlesCard(props: ContentArticlesCardProps) {
  const { articles, loading, error, statusFilter, onStatusFilterChange, onCreate } = props;
  return (
    <SummaryCard
      id="content-list-title"
      title="Artículos"
      subtitle={loading || error ? "Toca uno para abrirlo y editarlo" : subtitle(articles, statusFilter !== null)}
      testId="content-list"
    >
      <div className="flex flex-wrap items-end gap-3">
        <StatusFilter value={statusFilter} onChange={onStatusFilterChange} />
        {onCreate && <CreateActions onCreate={onCreate} />}
      </div>
      <ListBody {...props} />
    </SummaryCard>
  );
}
