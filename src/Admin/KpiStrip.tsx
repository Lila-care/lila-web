import type { Kpi, KpiDelta } from "@/Admin/kpiMetrics";

const TREND = {
  up: { mark: "▲", label: "Subió", className: "text-status-success" },
  down: { mark: "▼", label: "Bajó", className: "text-status-error" },
  flat: { mark: "", label: "Sin cambio:", className: "text-text-muted" },
};

function DeltaValue({ delta }: { delta: KpiDelta | null }) {
  if (!delta) {
    return (
      <span className="text-text-muted">
        <span className="sr-only">Sin base de comparación </span>—
      </span>
    );
  }
  const { mark, label, className } = TREND[delta.trend];
  return (
    <span className={className}>
      <span className="sr-only">{label} </span>
      {mark && <span aria-hidden="true">{mark} </span>}
      {delta.text}
    </span>
  );
}

export function KpiStrip({ kpis, days }: { kpis: Kpi[]; days: number }) {
  return (
    <dl className="grid gap-6 sm:grid-cols-3" data-testid="kpi-strip">
      {kpis.map(({ id, label, value, delta }) => (
        <div
          key={id}
          className="flex min-w-0 flex-col items-center gap-2 px-4 py-1 text-center md:px-6"
          data-testid={`kpi-${id}`}
        >
          <dt className="type-admin-caption text-text-muted">{label}</dt>
          <dd
            className="type-admin-display text-brand-dark"
            data-testid={`kpi-${id}-value`}
          >
            {value}
          </dd>
          <dd
            className="type-admin-caption flex flex-wrap justify-center gap-1"
            data-testid={`kpi-${id}-delta`}
          >
            <DeltaValue delta={delta} />
            <span className="text-text-muted">vs. {days} días anteriores</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
