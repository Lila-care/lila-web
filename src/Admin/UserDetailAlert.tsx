import { LedgerButton } from "@/Admin/ledger/LedgerButton";
import { EMAIL_TYPO_HINT } from "@/Admin/usersFormat";
import type { DetailAlert, DetailAlertTone } from "@/Admin/userDetailAlertRules";

// Tints per tone, all from the `status-*` tokens (a tinted border is the dot color at 30 %).
const TONE_CLASSES: Record<
  DetailAlertTone | "ok",
  { box: string; dot: string; title: string }
> = {
  danger: {
    box: "border-status-danger-dot/30 bg-status-danger-bg",
    dot: "bg-status-danger-dot",
    title: "text-status-danger-text",
  },
  warning: {
    box: "border-status-warning-dot/30 bg-status-warning-bg",
    dot: "bg-status-warning-dot",
    title: "text-status-warning-text",
  },
  info: {
    box: "border-status-info-dot/30 bg-status-info-bg",
    dot: "bg-status-info-dot",
    title: "text-status-info-text",
  },
  muted: {
    box: "border-border-default bg-surface-muted",
    dot: "bg-text-muted",
    title: "text-status-onboarding-text",
  },
  ok: {
    box: "border-status-success-dot/30 bg-status-success-bg",
    dot: "bg-status-success-dot",
    title: "text-teal-700",
  },
};

const ALERT_TITLE = "Por qué está en “Requieren atención”";

function Body({ alert }: { alert: DetailAlert }) {
  if (!alert.mentionsTypo) return <>{alert.body}</>;
  // The hint is tagged on its own so the typo is findable by tests and assistive tech.
  const [before, after] = alert.body.split(EMAIL_TYPO_HINT);
  return (
    <>
      {before}
      <span data-testid="user-panel-typo">{EMAIL_TYPO_HINT}</span>
      {after}
    </>
  );
}

// Figma 04a–04d: tinted block with the reason, what the data says and the suggested action.
// No BE endpoint runs any of the suggested actions yet, so the button is shown disabled and
// says why instead of pretending to work.
export function UserDetailAlert({ alert }: { alert: DetailAlert }) {
  const tone = TONE_CLASSES[alert.tone];
  return (
    <section
      aria-labelledby="user-alert-title"
      className={`flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between ${tone.box}`}
      data-testid="user-alert"
      data-alert-kind={alert.kind}
      data-alert-tone={alert.tone}
    >
      <div className="flex min-w-0 gap-3">
        <span
          className={`mt-1.5 size-2.5 shrink-0 rounded-full ${tone.dot}`}
          aria-hidden="true"
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2
            id="user-alert-title"
            className={`type-label-sm-strong ${tone.title}`}
          >
            {ALERT_TITLE}
          </h2>
          <p
            className="type-body-md break-words text-text-secondary"
            data-testid="user-alert-body"
          >
            <Body alert={alert} />
          </p>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3">
        <span
          id="user-alert-action-note"
          className="type-caption text-text-secondary sm:order-first"
          data-testid="user-alert-action-note"
        >
          No disponible aún
        </span>
        <LedgerButton
          disabled
          aria-describedby="user-alert-action-note"
          className="rounded-full px-5"
          data-testid="user-alert-action"
        >
          {alert.actionLabel}
        </LedgerButton>
      </div>
    </section>
  );
}

// Figma 04e shows a green "Sin alertas" line. It is NOT the alert block (no reason, no action):
// it only says there is nothing to attend, and uses its own test id.
export function UserDetailAllClear() {
  const tone = TONE_CLASSES.ok;
  return (
    <section
      aria-labelledby="user-no-alerts-title"
      className={`flex gap-3 rounded-2xl border p-5 ${tone.box}`}
      data-testid="user-no-alerts"
    >
      <span
        className={`mt-1.5 size-2.5 shrink-0 rounded-full ${tone.dot}`}
        aria-hidden="true"
      />
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 id="user-no-alerts-title" className={`type-label-sm-strong ${tone.title}`}>
          Sin alertas
        </h2>
        <p className="type-body-md text-text-secondary">
          No hay ningún motivo de atención para esta usuaria.
        </p>
      </div>
    </section>
  );
}
