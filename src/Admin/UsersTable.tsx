import { Link } from "wouter";
import { cn } from "@lila-care/design-system";
import type { DashboardUserListItemDto, UsersSortKey } from "@/api/users";
import {
  describeStage,
  describeUserEmail,
  describeUserPlan,
  stageTone,
} from "@/Admin/usersFormat";
import { formatLastActivity, formatShortDate } from "@/Admin/dashboardFormat";
import {
  DEFAULT_ORDER,
  DEFAULT_SORT,
  type UsersFilters,
} from "@/Admin/usersFilters";
import { AdminTableHeader, StackedRow } from "@/Admin/ledger/AdminTable";
import {
  USERS_TABLE_COLUMNS,
  ROW_BORDER_CLASS,
  rowCellsClass,
} from "@/Admin/ledger/adminColumns";
import { StatusDot } from "@/Admin/ledger/StatusDot";
import chevronIcon from "@/assets/backoffice/chevron-right.svg";

const SORTABLE_COLUMNS: { key: UsersSortKey; label: string }[] = [
  { key: "stage", label: "Etapa" },
  { key: "createdAt", label: "Registrada" },
  { key: "lastActivityAt", label: "Última actividad" },
];

interface SortHeaderProps {
  column: { key: UsersSortKey; label: string };
  filters: UsersFilters;
  onChange: (partial: Partial<UsersFilters>) => void;
}

// Same column again flips the direction; a new column starts descending — except email, where
// A→Z is the natural first click. The arrow shows only once the admin changed the order.
function SortHeader({ column, filters, onChange }: SortHeaderProps) {
  const active = filters.sort === column.key;
  const isDefault =
    filters.sort === DEFAULT_SORT && filters.order === DEFAULT_ORDER;
  const nextOrder = column.key === "email" ? "asc" : "desc";

  return (
    <button
      type="button"
      onClick={() =>
        onChange(
          active
            ? { order: filters.order === "asc" ? "desc" : "asc" }
            : { sort: column.key, order: nextOrder },
        )
      }
      aria-pressed={active}
      className="type-admin-caption min-w-0 rounded-sm text-center"
      data-testid={`users-sort-${column.key}`}
    >
      {column.label}
      {active && !isDefault && (
        <span aria-hidden="true">{filters.order === "asc" ? " ↑" : " ↓"}</span>
      )}
    </button>
  );
}

function UserRow({
  user,
  href,
  selected,
}: {
  user: DashboardUserListItemDto;
  href: string;
  selected: boolean;
}) {
  const email = describeUserEmail(user);
  const plan = describeUserPlan(user);
  const stage = (
    <StatusDot tone={stageTone(user)}>{describeStage(user)}</StatusDot>
  );
  const lastActivity = formatLastActivity(user.lastActivityAt);

  return (
    <li className={ROW_BORDER_CLASS}>
      <Link
        href={href}
        aria-current={selected ? "true" : undefined}
        className={cn("block rounded-sm", selected && "bg-surface-brand-light")}
        data-testid="user-row"
      >
        <StackedRow
          title={email}
          aside={plan}
          summary={
            <>
              {stage}
              <span>{lastActivity}</span>
            </>
          }
        />
        <span className={rowCellsClass(USERS_TABLE_COLUMNS)}>
          <span className="type-admin-label min-w-0 break-words text-text-primary">
            {email}
          </span>
          <span className="type-admin-body min-w-0 break-words text-text-primary">
            {plan}
          </span>
          <span className="type-admin-body min-w-0 text-text-primary">
            {stage}
          </span>
          <span className="type-admin-body text-text-secondary">
            {formatShortDate(user.createdAt)}
          </span>
          <span className="type-admin-body text-text-secondary">
            {lastActivity}
          </span>
          <img src={chevronIcon} alt="" width={20} height={20} />
        </span>
      </Link>
    </li>
  );
}

interface UsersTableProps {
  users: DashboardUserListItemDto[];
  filters: UsersFilters;
  onChange: (partial: Partial<UsersFilters>) => void;
  hrefFor: (userId: string) => string;
  selectedUserId: string | null;
}

export function UsersTable({
  users,
  filters,
  onChange,
  hrefFor,
  selectedUserId,
}: UsersTableProps) {
  return (
    <div className="min-w-0" data-testid="users-list">
      <AdminTableHeader columnsClass={USERS_TABLE_COLUMNS}>
        <SortHeader
          column={{ key: "email", label: "Usuaria" }}
          filters={filters}
          onChange={onChange}
        />
        <span>Plan</span>
        {SORTABLE_COLUMNS.map((column) => (
          <SortHeader
            key={column.key}
            column={column}
            filters={filters}
            onChange={onChange}
          />
        ))}
        <span />
      </AdminTableHeader>
      <ul>
        {users.map((user) => (
          <UserRow
            key={user.userId}
            user={user}
            href={hrefFor(user.userId)}
            selected={user.userId === selectedUserId}
          />
        ))}
      </ul>
    </div>
  );
}
