import { Skeleton } from "@lila-care/design-system";

const BLOCK_HEIGHTS = ["h-28", "h-24", "h-72", "h-40"];

export function UserDetailSkeleton() {
  return (
    <div
      className="flex flex-col gap-5"
      aria-hidden="true"
      data-testid="user-detail-loading"
    >
      {BLOCK_HEIGHTS.map((height) => (
        <Skeleton
          key={height}
          className={`${height} w-full rounded-[20px] bg-surface-brand-light`}
        />
      ))}
    </div>
  );
}
