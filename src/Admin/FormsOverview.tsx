import type { LilaForm } from "@/api/forms";
import { AdminPageHeader } from "@/Admin/AdminPageHeader";
import { FormsCompletedBlock } from "@/Admin/FormsCompletedBlock";
import { FormsListCard } from "@/Admin/FormsListCard";
import { FormsUnavailableCard } from "@/Admin/FormsUnavailableCards";
import { RangeSelector } from "@/Admin/RangeSelector";
import { CHART_ROW_CLASS } from "@/Admin/SummaryLayout";
import { useDashboardStats } from "@/Admin/useDashboardStats";

interface FormsOverviewProps {
  forms: LilaForm[];
  formsLoading: boolean;
  formsError: string | null;
  onRetryForms: () => void;
  onSelect: (formId: string) => void;
  onCreate: () => void;
}

// The Formularios screen (Figma 1219:1467). The forms list is independent of the stats request:
// the range selector only moves the "Tasa de completado" KPI, so a failing stats call never
// hides the list a person needs to open or create a form.
export function FormsOverview({
  forms,
  formsLoading,
  formsError,
  onRetryForms,
  onSelect,
  onCreate,
}: FormsOverviewProps) {
  const stats = useDashboardStats();

  return (
    <>
      <AdminPageHeader
        title="Formularios"
        subtitle="¿Hasta dónde llegan? · abandono por pregunta y por fase"
        actions={
          <RangeSelector
            value={stats.days}
            onChange={stats.setDays}
            disabled={stats.isInitialLoading}
            loading={stats.isRefetching}
          />
        }
      />

      <FormsCompletedBlock
        days={stats.days}
        stats={{
          data: stats.stats,
          loading: stats.isInitialLoading,
          error: stats.error,
          retry: stats.refetch,
        }}
        forms={{
          data: formsError ? null : forms,
          loading: formsLoading,
          error: formsError,
          retry: onRetryForms,
        }}
      />

      <div className={CHART_ROW_CLASS}>
        <FormsUnavailableCard blockKey="abandonment" />
        <FormsListCard
          forms={forms}
          loading={formsLoading}
          error={formsError}
          onRetry={onRetryForms}
          onSelect={onSelect}
          onCreate={onCreate}
        />
      </div>

      <div className={CHART_ROW_CLASS}>
        <FormsUnavailableCard blockKey="phases" />
        <FormsUnavailableCard blockKey="exit" />
      </div>
    </>
  );
}
