import { ReactNode, useState } from "react";
import { AttentionNavRow } from "@/Admin/ledger/AttentionNavRow";
import { CohortCell } from "@/Admin/ledger/CohortCell";
import { FilterChip } from "@/Admin/ledger/FilterChip";
import { FunnelNavRow } from "@/Admin/ledger/FunnelNavRow";
import { KpiInformative } from "@/Admin/ledger/KpiInformative";
import { KpiNavigable } from "@/Admin/ledger/KpiNavigable";
import { StatusBadge } from "@/Admin/ledger/StatusBadge";
import { UsersTableHeader } from "@/Admin/ledger/UsersTableHeader";
import { UsersTableRow } from "@/Admin/ledger/UsersTableRow";
import { UserSummaryRow } from "@/Admin/ledger/UserSummaryRow";
import { STATUS_VARIANTS } from "@/Admin/ledger/statusVariants";

// Development-only catalog (route `/admin/componentes`, registered only when
// `import.meta.env.DEV`): every KPI/row/table/chip component of Figma 1212:3 in its states.
// Destinations are query strings on this same route so navigating keeps the page mounted.

function Sample({
  title,
  testId,
  children,
}: {
  title: string;
  testId: string;
  children: ReactNode;
}) {
  return (
    <section
      className="flex min-w-0 flex-col gap-2"
      aria-label={title}
      data-testid={testId}
    >
      <h2 className="type-label-md text-text-muted">{title}</h2>
      <div className="min-w-0 rounded-md border border-dashed border-border-strong p-4">
        {children}
      </div>
    </section>
  );
}

const DEST = "/admin/componentes";

export default function ComponentCatalogPage() {
  const [chipActive, setChipActive] = useState(true);
  return (
    <main className="w-full min-w-0 bg-surface-warm px-4 py-8 sm:px-12 sm:py-12">
      <div className="flex max-w-6xl flex-col gap-10">
        <header className="flex flex-col gap-4">
          <h1 className="type-h2 text-brand-dark">
            Componentes · regla: informativo vs navegable
          </h1>
          <p className="type-body-sm text-text-secondary">
            INFORMATIVO = sin fondo, sin borde, sin chevron, sin hover · solo se lee
            (el ícono ⓘ explica la métrica).
            <br />
            NAVEGABLE = borde visible + chevron + texto de destino + hover con
            elevación · siempre lleva a una vista más amplia y conserva el contexto.
          </p>
        </header>

        <KpiInformative
          label="Retención D30"
          definition="Porcentaje de usuarias nuevas que volvieron a abrir Lila dentro de sus primeros 30 días."
          value="42 %"
          trend={{ direction: "up", text: "3 pts vs. periodo anterior" }}
          note="8 de 19 nuevas volvieron"
          testId="catalog-kpi-informative"
        />

        <Sample title="KPI/Navegable" testId="catalog-kpi-navigable">
          <div className="flex flex-wrap gap-4">
            <KpiNavigable
              status="at_risk"
              value="12"
              description="7–30 días sin actividad · 26 %"
              destinationLabel="Ver usuarios"
              href={`${DEST}?to=at-risk`}
              testId="catalog-kpi-navigable-card"
            />
          </div>
        </Sample>

        <Sample title="Estado/Badge" testId="catalog-badges">
          <div className="flex flex-wrap gap-3">
            {STATUS_VARIANTS.map((variant) => (
              <StatusBadge key={variant} variant={variant} />
            ))}
          </div>
        </Sample>

        <Sample title="Fila/Atención" testId="catalog-attention-row">
          <ul>
            <AttentionNavRow
              email="ana.torres@example.com"
              reason="Onboarding detenido en la pregunta 7 de 18"
              status="at_risk"
              when="hace 3 d"
              href={`${DEST}?to=attention`}
              testId="catalog-attention-row-item"
            />
          </ul>
        </Sample>

        <Sample title="Fila/Embudo" testId="catalog-funnel-row">
          <ul>
            <FunnelNavRow
              label="Onboarding completo"
              count={142}
              ratio={0.84}
              dropped={28}
              href={`${DEST}?to=funnel`}
              testId="catalog-funnel-row-item"
            />
          </ul>
        </Sample>

        <Sample title="Fila/Usuaria" testId="catalog-user-row">
          <div className="overflow-x-auto">
            <ul>
              <UserSummaryRow
                email="ana.torres@example.com"
                status="at_risk"
                plan="Free"
                onboarding="3 de 4 pasos"
                adherence="2 / semana"
                lastActivity="hace 12 d"
                contact={null}
                href={`${DEST}?to=user-summary`}
                testId="catalog-user-row-item"
              />
            </ul>
          </div>
        </Sample>

        <Sample title="Celda/Cohorte" testId="catalog-cohort">
          <div className="flex flex-wrap gap-2">
            <CohortCell ratio={0.4} testId="catalog-cohort-cell" />
            <CohortCell ratio={0.12} testId="catalog-cohort-cell-low" />
          </div>
        </Sample>

        <Sample title="Chip/Filtro" testId="catalog-chip">
          <div className="flex flex-wrap gap-3">
            <FilterChip
              label="En riesgo · 12"
              active={false}
              onToggle={() => undefined}
              testId="catalog-chip-inactive"
            />
            <FilterChip
              label="En riesgo · 12"
              active={chipActive}
              onToggle={() => setChipActive((current) => !current)}
              testId="catalog-chip-active"
            />
          </div>
        </Sample>

        <section
          className="flex min-w-0 flex-col gap-2"
          aria-label="Tabla de usuarias"
          data-testid="catalog-table"
        >
          <h2 className="type-label-md text-text-muted">
            Tabla/Encabezado y Tabla/Fila usuaria
          </h2>
          <div className="min-w-0 overflow-x-auto">
            <UsersTableHeader />
            <ul className="mt-2 rounded-md border border-dashed border-border-strong p-4">
              <UsersTableRow
                email="marta.silva@example.com"
                subtitle="Premium · desde el 5 oct"
                status="past_due"
                onboardingDone={4}
                onboardingTotal={4}
                adherence="3 por semana"
                lastActivity="hace 5 días"
                contactPending="Pendiente"
                href={`${DEST}?to=user-table`}
                testId="catalog-table-row"
              />
            </ul>
          </div>
        </section>
      </div>
    </main>
  );
}
