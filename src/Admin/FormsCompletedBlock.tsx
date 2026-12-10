import type { ReactNode } from "react";
import type { DashboardStatsDto } from "@/api/dashboard";
import type { LilaForm } from "@/api/forms";
import { formatCount, formatPercent } from "@/Admin/dashboardFormat";
import { liveForms, onboardingCompletionShare } from "@/Admin/formsMetrics";
import { KpiInformative } from "@/Admin/ledger/KpiInformative";
import { KpiNavigable } from "@/Admin/ledger/KpiNavigable";
import { TextButton } from "@/Admin/ledger/LedgerButton";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { KPI_ROW_CLASS, SummarySection } from "@/Admin/SummaryLayout";

const UNAVAILABLE_LABEL = "No disponible aún";

export interface RemoteState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

interface FormsCompletedBlockProps {
  days: number;
  stats: RemoteState<DashboardStatsDto>;
  forms: RemoteState<LilaForm[]>;
}

function ValueSkeleton({ testId }: { testId: string }) {
  return (
    <span
      role="status"
      aria-label="Cargando"
      className="block h-8 w-24 animate-pulse rounded-xs bg-surface-brand-light"
      data-testid={testId}
    />
  );
}

function LoadFailure({
  message,
  onRetry,
  testId,
}: {
  message: string;
  onRetry?: () => void;
  testId: string;
}) {
  return (
    <span role="alert" className="flex flex-col items-start gap-1" data-testid={testId}>
      <span>{message}</span>
      {onRetry && <TextButton onClick={onRetry}>Reintentar</TextButton>}
    </span>
  );
}

function completionValue(stats: RemoteState<DashboardStatsDto>): {
  value: ReactNode;
  note: ReactNode;
} {
  if (stats.loading) {
    return { value: <ValueSkeleton testId="forms-completion-loading" />, note: null };
  }
  if (stats.error || !stats.data) {
    return {
      value: <MissingValue />,
      note: (
        <LoadFailure
          message="No pudimos cargar la tasa de completado."
          onRetry={stats.retry}
          testId="forms-completion-error"
        />
      ),
    };
  }
  const completion = onboardingCompletionShare(stats.data);
  const { days } = stats.data.range;
  return completion
    ? {
        value: formatPercent(completion.ratio),
        note: (
          <>
            <span>
              {formatCount(completion.part)} de {formatCount(completion.total)} terminaron
            </span>
            <span>Solo el onboarding</span>
          </>
        ),
      }
    : {
        value: <MissingValue />,
        note: `Nadie empezó el onboarding en los últimos ${days} días`,
      };
}

function activeValue(forms: RemoteState<LilaForm[]>): {
  value: ReactNode;
  note: ReactNode;
} {
  if (forms.loading) {
    return { value: <ValueSkeleton testId="forms-active-loading" />, note: null };
  }
  if (forms.error || !forms.data) {
    return {
      value: <MissingValue />,
      note: (
        <LoadFailure
          message="No pudimos cargar los formularios."
          testId="forms-active-error"
        />
      ),
    };
  }
  const live = liveForms(forms.data);
  return {
    value: formatCount(live.length),
    note:
      live.length > 0
        ? live.map((form) => form.name).join(", ")
        : "Ninguno publicado",
  };
}

// "Completado": three read-only KPIs and the "Abandonos esta semana" card. Only two have data in
// the BE (onboarding completion, and the count of published forms); the rest say so.
export function FormsCompletedBlock({ days, stats, forms }: FormsCompletedBlockProps) {
  const completion = completionValue(stats);
  const active = activeValue(forms);

  return (
    <SummarySection
      id="forms-completed-title"
      title="Completado"
      subtitle={`Últimos ${days} días`}
      testId="forms-completed"
    >
      <div className={KPI_ROW_CLASS}>
        <KpiInformative
          testId="kpi-forms-completion"
          label="Tasa de completado"
          definition="Usuarias registradas en el rango elegido que terminaron el onboarding, sobre las que lo empezaron. Solo mide el onboarding: el backend todavía no mide cuántas personas terminan los demás formularios."
          value={completion.value}
          variationUnavailable
          note={completion.note}
        />
        <KpiInformative
          testId="kpi-forms-time"
          label="Tiempo promedio"
          definition="Cuánto tarda una usuaria en completar un formulario, desde que lo abre hasta que lo termina. El backend todavía no guarda la hora de inicio de cada respuesta."
          value={<MissingValue label={UNAVAILABLE_LABEL} />}
          variationUnavailable
          note="Del inicio al final del formulario"
        />
        <KpiInformative
          testId="kpi-forms-active"
          label="Formularios activos"
          definition="Formularios con estado Publicado en este momento. Es una foto de hoy: no cambia con el rango elegido."
          value={active.value}
          variationUnavailable
          note={active.note}
        />
        <KpiNavigable
          testId="kpi-forms-abandoned"
          status="past_due"
          label="Abandonos esta semana"
          value={<MissingValue label={UNAVAILABLE_LABEL} />}
          description="Empezaron un formulario y no lo terminaron"
          destinationLabel="Ver usuarias"
          href={null}
          fluid
        />
      </div>
    </SummarySection>
  );
}
