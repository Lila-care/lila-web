import { formatRelativeDate } from "@/Admin/dashboardFormat";
import { attentionReferenceTime, describeAttentionReason } from "@/Admin/usersFormat";
import { AttentionNavRow } from "@/Admin/ledger/AttentionNavRow";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { StatusDot } from "@/Admin/ledger/StatusDot";
import type { AttentionGroup } from "@/Admin/attentionGroups";

interface AttentionGroupSectionProps {
  group: AttentionGroup;
  hrefFor: (userId: string) => string;
}

function AttentionGroupSection({ group, hrefFor }: AttentionGroupSectionProps) {
  const { definition, available, users } = group;
  const titleId = `attention-group-${definition.id}-title`;

  return (
    <section
      aria-labelledby={titleId}
      data-testid={`attention-group-${definition.id}`}
      className="flex flex-col gap-2 border-t border-border-default pt-5 first:border-t-0 first:pt-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex min-w-0 items-center gap-2.5">
          <StatusDot variant={definition.status} className="size-2.5" />
          <h3
            id={titleId}
            className="font-[Poppins] text-base leading-6 font-medium text-brand-dark"
          >
            {definition.title}
          </h3>
          <span
            className="type-caption-medium rounded-full bg-surface-muted px-2 py-0.5 text-text-secondary"
            data-testid={`attention-group-${definition.id}-count`}
          >
            {available ? users.length : <MissingValue />}
          </span>
        </div>
        <p className="type-body-sm min-w-0 text-text-secondary">
          Acción sugerida: {definition.suggestedAction}
        </p>
      </div>

      {!available && (
        <p
          className="type-body-md py-2 text-text-secondary"
          data-testid={`attention-group-${definition.id}-unavailable`}
        >
          <MissingValue label="No disponible aún" /> · el backend todavía no marca a
          estas usuarias en la lista de atención.
        </p>
      )}

      {available && (
        <ul>
          {users.map((user) =>
            user.attentionReason ? (
              <AttentionNavRow
                key={user.userId}
                testId="attention-page-row"
                email={user.email ?? "Sin email"}
                reason={describeAttentionReason(user, user.attentionReason)}
                status={definition.status}
                when={formatRelativeDate(attentionReferenceTime(user))}
                href={hrefFor(user.userId)}
              />
            ) : null,
          )}
        </ul>
      )}
    </section>
  );
}

interface AttentionGroupsCardProps {
  groups: AttentionGroup[];
  hrefFor: (userId: string) => string;
}

// White card of the frame: the users grouped by reason, groups in urgency order. A group with
// nobody in it is left out (its count is already 0 in "Por motivo"); "Premium inactiva" stays
// because it is the group the BE cannot fill.
export function AttentionGroupsCard({ groups, hrefFor }: AttentionGroupsCardProps) {
  const visible = groups.filter((group) => !group.available || group.users.length > 0);
  return (
    <div
      className="flex min-w-0 flex-col gap-5 rounded-2xl bg-surface-default p-6"
      data-testid="attention-groups"
    >
      {visible.map((group) => (
        <AttentionGroupSection key={group.definition.id} group={group} hrefFor={hrefFor} />
      ))}
    </div>
  );
}
