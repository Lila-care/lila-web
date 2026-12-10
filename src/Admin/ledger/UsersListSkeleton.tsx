import { Skeleton } from "@lila-care/design-system";
import {
  USERS_TABLE_COLUMNS,
  USERS_TABLE_MIN_WIDTH,
} from "@/Admin/ledger/ledgerColumns";

const BAR = "h-2.5 rounded-xs bg-surface-brand-light";

// Loading state of the users table: flat bars on the same grid as `UsersTableRow`.
export function UsersListSkeleton({ rows, testId }: { rows: number; testId: string }) {
  return (
    <div className="w-fit min-w-full" role="status" data-testid={testId}>
      <span className="sr-only">Cargando usuarias…</span>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className={`grid ${USERS_TABLE_COLUMNS} ${USERS_TABLE_MIN_WIDTH} h-15 items-center border-b border-border-default px-4 last:border-b-0`}
        >
          <Skeleton className={`${BAR} w-48`} />
          <Skeleton className={`${BAR} w-20`} />
          <Skeleton className={`${BAR} w-24`} />
          <Skeleton className={`${BAR} w-16`} />
          <Skeleton className={`${BAR} w-16`} />
          <Skeleton className={`${BAR} w-16`} />
        </div>
      ))}
    </div>
  );
}
