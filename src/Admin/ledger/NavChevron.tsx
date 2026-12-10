import { ChevronRight } from "lucide-react";
import { cn } from "@lila-care/design-system";

// Right chevron of every navigable row/card: the "this leads somewhere" cue.
export function NavChevron({ className }: { className?: string }) {
  return (
    <ChevronRight
      className={cn("size-4 shrink-0 text-text-secondary", className)}
      aria-hidden="true"
      data-testid="nav-chevron"
    />
  );
}
