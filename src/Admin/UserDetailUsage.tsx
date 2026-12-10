import type { ReactNode } from "react";
import type { DashboardUserDetailDto, TimelineMilestoneKey } from "@/api/users";
import { formatCount, formatCurrency, formatRelativeDate, formatShortDate } from "@/Admin/dashboardFormat";
import { DefinitionTip } from "@/Admin/ledger/DefinitionTip";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { SUBSCRIPTION_STATUS_LABELS } from "@/Admin/usersFormat";
import { SummaryCard } from "@/Admin/SummaryLayout";
import type { DetailAlertKind } from "@/Admin/userDetailAlertRules";

const UNAVAILABLE = "No disponible aún";

interface UsageStatProps {
  id: string;
  label: string;
  definition: string;
  value: ReactNode;
  lines: ReactNode[];
  testId: string;
  // The frame paints the situation's own figure in the danger color.
  emphasis?: boolean;
}

function UsageStat({ id, label, definition, value, lines, testId, emphasis }: UsageStatProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5" data-testid={testId}>
      <div className="relative flex items-center gap-1">
        <span className="type-label-md text-text-secondary">{label}</span>
        <DefinitionTip label={`¿Qué es ${label}?`} testId={`${id}-definition`} placement="block">
          {definition}
        </DefinitionTip>
      </div>
      <span className={`type-kpi-value break-words ${emphasis ? "text-status-danger-text" : "text-brand-dark"}`} data-testid={`${id}-value`}>
        {value}
      </span>
      {lines.map((line, index) => (
        <span key={index} className="type-body-sm break-words text-text-secondary">
          {line}
        </span>
      ))}
    </div>
  );
}

function reachedAt(user: DashboardUserDetailDto, key: TimelineMilestoneKey): string | null {
  return user.timeline.find((milestone) => milestone.key === key)?.reachedAt ?? null;
}

function firstLine(label: "Primero" | "Primera", iso: string | null, count: number, never: string): string {
  return count > 0 && iso ? `${label}: ${formatShortDate(iso)}` : never;
}

// A dash keeps the line to one row; the full words stay for assistive tech and the tooltip.
function unavailableAverage(): ReactNode {
  return (
    <span title={UNAVAILABLE}>
      Promedio activas: <span aria-hidden="true">—</span>
      <span className="sr-only">{UNAVAILABLE}</span>
    </span>
  );
}

// The fourth column of the frame changes with the situation (Monto pendiente, Onboarding,
// Correos rebotados, Renovación, Notificaciones). Only the onboarding one has real data.
function fourthStat(user: DashboardUserDetailDto, kind: DetailAlertKind | null): UsageStatProps {
  const plan = user.summary.plan?.name ?? "Sin plan";
  const missing = <MissingValue label={UNAVAILABLE} />;
  const base = { id: "usage-extra", testId: "usage-extra" };
  switch (kind) {
    case "past_due": {
      const { lastPayment } = user.summary;
      return {
        ...base,
        label: "Monto pendiente",
        definition: "Lo que debe la usuaria por la renovación vencida. El backend aún no entrega ese monto.",
        value: missing,
        lines: [plan, lastPayment ? `Último pago: ${formatCurrency(lastPayment.amountInCents)} · ${formatShortDate(lastPayment.paidAt)}` : "Sin pagos registrados"],
      };
    }
    case "onboarding_stalled": {
      const { onboarding } = user;
      return {
        ...base,
        emphasis: !!onboarding,
        label: "Onboarding",
        definition: "Hasta qué pregunta del formulario de onboarding llegó y cuándo respondió por última vez.",
        value: onboarding ? `${onboarding.currentQuestionIndex} de ${onboarding.totalQuestions}` : <MissingValue />,
        lines: onboarding
          ? [`Se detuvo ${formatRelativeDate(onboarding.updatedAt)}`, `Pregunta ${onboarding.currentQuestionIndex} de ${onboarding.totalQuestions}`]
          : ["Sin respuestas registradas"],
      };
    }
    case "unconfirmed_email":
      return {
        ...base,
        label: "Correos rebotados",
        definition: "Cuántos correos de confirmación rebotaron. El backend aún no guarda ese dato.",
        value: missing,
        lines: ["Estado de la cuenta: sin confirmar"],
      };
    case "premium_inactive":
      return {
        ...base,
        label: "Renovación",
        definition: "Fecha de la próxima renovación de la suscripción. El backend aún no la entrega.",
        value: missing,
        lines: [plan, `Suscripción: ${SUBSCRIPTION_STATUS_LABELS[user.summary.subscriptionStatus].toLowerCase()}`],
      };
    default:
      return {
        ...base,
        label: "Notificaciones",
        definition: "Si la usuaria tiene las notificaciones del teléfono activadas. El backend aún no lo informa.",
        value: missing,
        lines: [],
      };
  }
}

interface UserDetailUsageProps {
  user: DashboardUserDetailDto;
  alertKind: DetailAlertKind | null;
}

// Figma "Uso en los últimos 30 días". The counts the BE gives are totals since sign-up, not a
// 30-day window, so the card says so instead of borrowing the frame's title.
export function UserDetailUsage({ user, alertKind }: UserDetailUsageProps) {
  const { summary } = user;
  const extra = fourthStat(user, alertKind);
  return (
    <SummaryCard
      id="user-usage-title"
      title="Uso de la cuenta"
      subtitle="Conteos totales desde el registro · por privacidad no se muestra contenido del diario, del chat ni datos de salud"
      testId="user-usage"
      className="@container"
    >
      <div className="grid grid-cols-2 gap-x-6 gap-y-6 @xl:grid-cols-4">
        <UsageStat
          id="usage-cycle"
          testId="summary-cycle-reports"
          label="Registros de ciclo"
          definition="Cantidad total de registros de ciclo de la usuaria desde que se registró."
          value={formatCount(summary.cycleReports)}
          lines={[unavailableAverage(), firstLine("Primero", reachedAt(user, "first_cycle_report"), summary.cycleReports, "Nunca ha registrado")]}
        />
        <UsageStat
          id="usage-diary"
          testId="usage-diary"
          label="Entradas de diario"
          definition="Cantidad de entradas de diario. El backend aún no entrega este conteo."
          value={<MissingValue label={UNAVAILABLE} />}
          lines={[unavailableAverage()]}
        />
        <UsageStat
          id="usage-conversations"
          testId="summary-conversations"
          label="Conversaciones"
          definition="Cantidad total de conversaciones con Lila (no de mensajes). No incluye el contenido de los mensajes."
          value={formatCount(summary.conversations)}
          lines={[firstLine("Primera", reachedAt(user, "first_conversation"), summary.conversations, "Nunca ha conversado")]}
        />
        <UsageStat {...extra} />
      </div>
    </SummaryCard>
  );
}
