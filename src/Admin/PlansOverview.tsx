import type { ReactNode } from "react";
import type { DashboardStatsDto } from "@/api/dashboard";
import { BlockError, BlockLoading } from "@/Admin/BlockPlaceholders";
import { PlansByPlanCard } from "@/Admin/PlansByPlanCard";
import { PlansFunnelCard } from "@/Admin/PlansFunnelCard";
import { PlansRevenueBlock } from "@/Admin/PlansRevenueBlock";
import { CHART_ROW_CLASS } from "@/Admin/SummaryLayout";
import { UnavailableCard } from "@/Admin/UnavailableCard";

type OverviewBlockKey = "revenue" | "mrr" | "byPlan" | "funnel" | "overdue";

// Blocks that read `/admin/dashboard/stats`; the other two have no data behind them yet.
const BLOCK_TITLES = {
  revenue: "Ingresos",
  byPlan: "Suscriptoras por plan",
  funnel: "De Free a pago",
} as const;

type StatsBlockKey = keyof typeof BLOCK_TITLES;

function isStatsBlock(key: OverviewBlockKey): key is StatsBlockKey {
  return key in BLOCK_TITLES;
}

// Figma 1220:1698: Ingresos, then two 60/40 rows (MRR por mes | por plan, De Free a pago |
// Pagos vencidos). The same layout serves the real blocks and their loading / error shapes.
function OverviewLayout({ render }: { render: (key: OverviewBlockKey) => ReactNode }) {
  return (
    <>
      {render("revenue")}
      <div className={CHART_ROW_CLASS}>
        {render("mrr")}
        {render("byPlan")}
      </div>
      <div className={CHART_ROW_CLASS}>
        {render("funnel")}
        {render("overdue")}
      </div>
    </>
  );
}

function UnavailableBlock({ blockKey }: { blockKey: "mrr" | "overdue" }) {
  if (blockKey === "mrr") {
    return (
      <UnavailableCard
        title="MRR por mes"
        subtitle="Pesos colombianos"
        definition="El MRR al cierre de cada mes, para ver cómo crece el ingreso recurrente."
        reason="El backend no guarda todavía el MRR de cada mes."
        testIdBase="plans-mrr-history"
      />
    );
  }
  return (
    <UnavailableCard
      title="Pagos vencidos"
      subtitle="Quiénes deben un pago, con el motivo y hace cuánto"
      definition="La lista de suscriptoras con el pago vencido, con el motivo del fallo y los días desde el cobro."
      reason="El backend no entrega todavía el motivo ni la fecha del cobro fallido. Mientras tanto, mirá la pestaña Suscriptoras."
      testIdBase="plans-overdue-list"
    />
  );
}

function StatsBlock({ blockKey, stats }: { blockKey: StatsBlockKey; stats: DashboardStatsDto }) {
  if (blockKey === "revenue") return <PlansRevenueBlock stats={stats} />;
  if (blockKey === "byPlan") return <PlansByPlanCard stats={stats} />;
  return <PlansFunnelCard stats={stats} />;
}

interface PlansOverviewProps {
  stats: DashboardStatsDto | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function PlansOverview({ stats, loading, error, onRetry }: PlansOverviewProps) {
  return (
    <div className="flex flex-col gap-8" data-testid="plans-overview">
      <OverviewLayout
        render={(key) => {
          if (!isStatsBlock(key)) return <UnavailableBlock blockKey={key} />;
          const placeholder = {
            prefix: "plans-overview",
            blockKey: key,
            title: BLOCK_TITLES[key],
            asSection: key === "revenue",
          };
          if (stats) return <StatsBlock blockKey={key} stats={stats} />;
          if (error && !loading) return <BlockError {...placeholder} onRetry={onRetry} />;
          return <BlockLoading {...placeholder} />;
        }}
      />
    </div>
  );
}
