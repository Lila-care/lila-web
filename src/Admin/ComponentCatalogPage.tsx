import { ReactNode, useState } from "react";
import { AdminPageHeader } from "@/Admin/AdminPageHeader";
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
// `import.meta.env.DEV`). Same order and copy as Figma frame 1212:3: informative KPI, navigable
// KPI (resting + hover), badges, attention, funnel, user row, cohort cell, chips, table. The
// "hover" copies use `previewHover` to paint the state statically. Destinations are query
// strings on this same route so navigating keeps the page mounted.

function Box({
  label,
  testId,
  className = "",
  children,
}: {
  label: string;
  testId: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className={`min-w-0 max-w-full rounded-md border border-dashed border-border-strong ${className}`}
      data-testid={testId}
    >
      {children}
    </section>
  );
}

const DEST = "/admin/componentes";

export default function ComponentCatalogPage() {
  const [chipInactive, setChipInactive] = useState(false);
  const [chipActive, setChipActive] = useState(true);
  return (
    <main className="w-full min-w-0 bg-surface-warm px-4 py-12 sm:px-12">
      <div className="flex max-w-6xl flex-col items-start gap-10">
        <header className="flex flex-col gap-11">
          <h1 className="font-[Poppins] text-2xl leading-8 font-semibold text-brand-dark">
            Componentes · regla: informativo vs navegable
          </h1>
          <p className="type-body-sm leading-4 text-text-secondary">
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

        <Box
          label="KPI/Navegable"
          testId="catalog-kpi-navigable"
          className="flex flex-wrap gap-3 p-4"
        >
          <KpiNavigable
            status="at_risk"
            value="12"
            description="7–30 días sin actividad · 26 %"
            destinationLabel="Ver usuarios"
            href={`${DEST}?to=at-risk`}
            testId="catalog-kpi-navigable-card"
          />
          <KpiNavigable
            status="at_risk"
            value="12"
            description="7–30 días sin actividad · 26 %"
            destinationLabel="Ver usuarios"
            href={`${DEST}?to=at-risk-hover`}
            testId="catalog-kpi-navigable-card-hover"
            previewHover
          />
        </Box>

        <Box
          label="Estado/Badge"
          testId="catalog-badges"
          className="flex flex-wrap gap-3 px-4.5 py-3.75"
        >
          {STATUS_VARIANTS.map((variant) => (
            <StatusBadge key={variant} variant={variant} />
          ))}
        </Box>

        <Box
          label="Fila/Atención"
          testId="catalog-attention-row"
          className="w-138.5 p-4"
        >
          <ul className="flex flex-col gap-3">
            <AttentionNavRow
              email="ana.torres@example.com"
              reason="Onboarding detenido en la pregunta 7 de 18"
              status="at_risk"
              when="hace 3 d"
              href={`${DEST}?to=attention`}
              testId="catalog-attention-row-item"
            />
            <AttentionNavRow
              email="ana.torres@example.com"
              reason="Onboarding detenido en la pregunta 7 de 18"
              status="at_risk"
              when="hace 3 d"
              href={`${DEST}?to=attention-hover`}
              testId="catalog-attention-row-item-hover"
              previewHover
            />
          </ul>
        </Box>

        <Box
          label="Fila/Embudo"
          testId="catalog-funnel-row"
          className="w-163.5 p-4"
        >
          <ul className="flex flex-col gap-3.5">
            <FunnelNavRow
              label="Onboarding completo"
              count={142}
              ratio={0.84}
              barRatio={0.74}
              dropped={28}
              href={`${DEST}?to=funnel`}
              testId="catalog-funnel-row-item"
            />
            <FunnelNavRow
              label="Onboarding completo"
              count={142}
              ratio={0.84}
              barRatio={0.74}
              dropped={28}
              href={`${DEST}?to=funnel-hover`}
              testId="catalog-funnel-row-item-hover"
              previewHover
            />
          </ul>
        </Box>

        <Box
          label="Fila/Usuaria"
          testId="catalog-user-row"
          className="w-274.5 overflow-x-auto p-4"
        >
          <ul className="flex flex-col gap-3">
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
            <UserSummaryRow
              email="ana.torres@example.com"
              status="at_risk"
              plan="Free"
              onboarding="3 de 4 pasos"
              adherence="2 / semana"
              lastActivity="hace 12 d"
              contact={null}
              href={`${DEST}?to=user-summary-hover`}
              testId="catalog-user-row-item-hover"
              previewHover
            />
          </ul>
        </Box>

        <CohortCell ratio={0.4} testId="catalog-cohort-cell" />

        <Box
          label="Chip/Filtro"
          testId="catalog-chip"
          className="flex flex-wrap gap-3 p-4"
        >
          <FilterChip
            label="En riesgo · 12"
            active={chipInactive}
            onToggle={() => setChipInactive((current) => !current)}
            testId="catalog-chip-inactive"
          />
          <FilterChip
            label="En riesgo · 12"
            active={chipActive}
            onToggle={() => setChipActive((current) => !current)}
            testId="catalog-chip-active"
          />
        </Box>

        <section
          className="flex w-full min-w-0 flex-col gap-6 overflow-x-auto"
          aria-label="Tabla de usuarias"
          data-testid="catalog-table"
        >
          <UsersTableHeader />
          <Box
            label="Tabla/Fila usuaria"
            testId="catalog-table-box"
            className="w-274.5 p-4"
          >
            <ul className="flex flex-col gap-3">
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
              <UsersTableRow
                email="marta.silva@example.com"
                subtitle="Premium · desde el 5 oct"
                status="past_due"
                onboardingDone={4}
                onboardingTotal={4}
                adherence="3 por semana"
                lastActivity="hace 5 días"
                contactPending="Pendiente"
                href={`${DEST}?to=user-table-hover`}
                testId="catalog-table-row-hover"
                previewHover
              />
            </ul>
          </Box>
        </section>

        <div className="w-full min-w-0" data-testid="catalog-page-header">
          <AdminPageHeader
            title="Resumen"
            headingLevel="h2"
            subtitle="¿Cómo va Lila? Crecimiento, activación, retención e ingresos"
            actions={<button type="button" className="type-body-sm">30 días</button>}
          />
        </div>
      </div>
    </main>
  );
}
