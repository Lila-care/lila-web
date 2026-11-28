import type { MilestoneTone } from "@/Admin/userDetailFormat";
import successDot from "@/assets/backoffice/timeline-dot-success.svg";
import primaryDot from "@/assets/backoffice/timeline-dot-primary.svg";
import secondaryDot from "@/assets/backoffice/timeline-dot-secondary.svg";

const DOT_SRC: Record<MilestoneTone, string> = {
  success: successDot,
  primary: primaryDot,
  secondary: secondaryDot,
};

interface TimelineItemProps {
  title: string;
  date: string;
  tone: MilestoneTone;
  isLast: boolean;
  testId: string;
}

// A reached milestone: 10px dot over a rail that runs down to the next one.
export function TimelineItem({
  title,
  date,
  tone,
  isLast,
  testId,
}: TimelineItemProps) {
  return (
    <li className="flex gap-3" data-testid={testId} data-state="done">
      <div className="flex w-3 shrink-0 flex-col items-center gap-1">
        <img src={DOT_SRC[tone]} alt="" width={10} height={10} />
        {!isLast && (
          <span
            className="w-[1.5px] flex-1 bg-admin-border-subtle"
            aria-hidden="true"
          />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 pb-4.5">
        <span className="type-admin-label break-words text-text-primary">
          {title}
        </span>
        <span className="type-admin-caption text-text-muted">{date}</span>
      </div>
    </li>
  );
}
