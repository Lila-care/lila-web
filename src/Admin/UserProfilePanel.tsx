import { useState } from "react";
import { cn } from "@lila-care/design-system";
import type { DashboardUserDetailDto } from "@/api/users";
import {
  describeStage,
  describeUserPlan,
  stageTone,
} from "@/Admin/usersFormat";
import {
  describeProfileMeta,
  describeProfileNotes,
} from "@/Admin/userDetailFormat";
import { initialsOf } from "@/Admin/adminUser";
import { UserNotificationSender } from "@/Admin/UserNotificationSender";
import { GLASS_PANEL_CLASS } from "@/Admin/ledger/glass";
import { SidePanel } from "@/Admin/ledger/SidePanel";
import { SoftButton } from "@/Admin/ledger/SoftButton";
import { StatusDot } from "@/Admin/ledger/StatusDot";
import type { DotTone } from "@/Admin/ledger/dotTone";
import bellIcon from "@/assets/backoffice/bell.svg";
import successBadgeDot from "@/assets/backoffice/badge-dot-success.svg";

const BADGE_CLASS =
  "type-admin-badge inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.75";
const NOTIFY_BUTTON_ID = "user-detail-notify-button";

// Figma draws the badge for an active user; the other stages reuse the table's status dot.
function StageBadge({ tone, label }: { tone: DotTone; label: string }) {
  if (tone !== "success") {
    return (
      <span
        className={cn(BADGE_CLASS, "bg-surface-subtle text-text-secondary")}
      >
        <StatusDot tone={tone}>{label}</StatusDot>
      </span>
    );
  }
  return (
    <span
      className={cn(BADGE_CLASS, "bg-status-success-bg text-status-success")}
    >
      <img src={successBadgeDot} alt="" width={6} height={6} />
      {label}
    </span>
  );
}

function Identity({ user }: { user: DashboardUserDetailDto }) {
  const name = user.preferredName ?? user.email ?? "Sin email";
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <h1
          className="type-admin-subtitle min-w-0 break-all text-brand-dark"
          data-testid="user-detail-name"
        >
          {name}
        </h1>
        <span
          className={cn(BADGE_CLASS, "bg-surface-brand-light text-primary")}
          data-testid="user-detail-plan"
        >
          {describeUserPlan(user)}
        </span>
        <span data-testid="user-detail-stage">
          <StageBadge tone={stageTone(user)} label={describeStage(user)} />
        </span>
      </div>
      {user.preferredName && user.email && (
        <p className="type-admin-body break-all text-text-secondary">
          {user.email}
        </p>
      )}
      <p
        className="type-admin-body text-text-secondary"
        data-testid="user-detail-meta"
      >
        {describeProfileMeta(user)}
      </p>
      {describeProfileNotes(user).map((note) => (
        <p
          key={note.id}
          className="type-admin-caption text-text-muted"
          data-testid={`user-detail-note-${note.id}`}
        >
          {note.text}
        </p>
      ))}
    </div>
  );
}

export function UserProfilePanel({ user }: { user: DashboardUserDetailDto }) {
  const [notifying, setNotifying] = useState(false);
  const initials = initialsOf(user.preferredName ?? user.email ?? "");

  return (
    <div
      className={cn(
        GLASS_PANEL_CLASS,
        "flex flex-col items-start gap-5 p-4 md:p-6 lg:flex-row lg:items-center",
      )}
    >
      <span
        className="type-admin-heading flex size-16 shrink-0 items-center justify-center rounded-full bg-surface-brand-light text-primary"
        aria-hidden="true"
      >
        {initials}
      </span>
      <Identity user={user} />
      <SoftButton
        id={NOTIFY_BUTTON_ID}
        onClick={() => setNotifying(true)}
        data-testid="user-detail-notify"
      >
        <img src={bellIcon} alt="" width={20} height={20} />
        Enviar notificación
      </SoftButton>
      {notifying && (
        <SidePanel
          title="Enviar notificación"
          titleId="user-notify-title-heading"
          onRequestClose={() => setNotifying(false)}
          fallbackFocusId={NOTIFY_BUTTON_ID}
          testId="user-notify-panel"
        >
          <UserNotificationSender userId={user.userId} email={user.email} />
        </SidePanel>
      )}
    </div>
  );
}
