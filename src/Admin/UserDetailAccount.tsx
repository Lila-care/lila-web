import type { ReactNode } from "react";
import type { DashboardUserDetailDto } from "@/api/users";
import { formatCurrency, formatShortDate } from "@/Admin/dashboardFormat";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { SummaryCard } from "@/Admin/SummaryLayout";
import {
  ACCOUNT_STATUS_LABELS,
  describeTiers,
  PROVIDER_LABELS,
  SUBSCRIPTION_STATUS_LABELS,
} from "@/Admin/usersFormat";

function Row({ label, testId, children }: { label: string; testId: string; children: ReactNode }) {
  return (
    <div className="flex min-h-8 items-start justify-between gap-4" data-testid={testId}>
      <dt className="type-body-md shrink-0 text-text-muted">{label}</dt>
      <dd className="type-body-md min-w-0 break-words text-right text-text-primary">{children}</dd>
    </div>
  );
}

function describeLastPayment(summary: DashboardUserDetailDto["summary"]): string {
  if (!summary.lastPayment) return "—";
  const { amountInCents, paidAt } = summary.lastPayment;
  return `${formatCurrency(amountInCents)} · ${formatShortDate(paidAt)}`;
}

// Figma "Cuenta". The frame's Origen and Dispositivo have no data in the BE (marked as such);
// the real account facts the old panel showed (subscription, last payment, provider, tiers)
// stay here.
export function UserDetailAccount({ user }: { user: DashboardUserDetailDto }) {
  const { summary } = user;
  const accountNote =
    user.accountStatus === "confirmed" ? null : ACCOUNT_STATUS_LABELS[user.accountStatus];
  return (
    <SummaryCard id="user-account-title" title="Cuenta" testId="user-account">
      <dl className="flex flex-col gap-1">
        <Row label="Plan" testId="summary-plan">{summary.plan?.name ?? "Sin plan"}</Row>
        <Row label="Suscripción" testId="summary-subscription">{SUBSCRIPTION_STATUS_LABELS[summary.subscriptionStatus]}</Row>
        <Row label="Último pago" testId="summary-last-payment">{describeLastPayment(summary)}</Row>
        <Row label="Origen" testId="account-origin"><MissingValue label="No disponible aún" /></Row>
        <Row label="Dispositivo" testId="account-device"><MissingValue label="No disponible aún" /></Row>
        <Row label="Fase del ciclo" testId="account-phase">No se muestra (privacidad)</Row>
      </dl>
      <p className="type-body-sm text-text-secondary" data-testid="user-panel-meta">
        Ingresó con {PROVIDER_LABELS[user.provider]} · {describeTiers(user.tiers)}
        {accountNote && ` · ${accountNote}`}
      </p>
    </SummaryCard>
  );
}
