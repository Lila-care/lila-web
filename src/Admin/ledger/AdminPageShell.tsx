import { ReactNode } from "react";
import { cn } from "@lila-care/design-system";
import glowTop from "@/assets/backoffice/glow-top.svg";
import glowBottom from "@/assets/backoffice/glow-bottom.svg";

interface AdminPageShellProps {
  // Figma places the lower glow at a different height on each screen.
  bottomGlowClass: string;
  testId: string;
  children: ReactNode;
}

// The two blurred ellipses behind a page. Each SVG is drawn 140px larger than its Figma box on
// every side (room for the blur), hence the negative offsets.
function BackgroundGlow({ bottomClass }: { bottomClass: string }) {
  return (
    <div
      className="pointer-events-none absolute inset-0 -z-10 overflow-clip"
      aria-hidden="true"
    >
      <img
        src={glowTop}
        alt=""
        width={900}
        height={740}
        className="absolute top-10 left-[492px] max-w-none"
      />
      <img
        src={glowBottom}
        alt=""
        width={840}
        height={700}
        className={cn("absolute -left-[300px] max-w-none", bottomClass)}
      />
    </div>
  );
}

export function AdminPageShell({
  bottomGlowClass,
  testId,
  children,
}: AdminPageShellProps) {
  return (
    <div
      className="relative isolate flex min-w-0 flex-1 flex-col gap-6 px-4 pt-6 pb-10 md:px-6 md:pt-9 md:pb-12 lg:px-10"
      data-testid={testId}
    >
      <BackgroundGlow bottomClass={bottomGlowClass} />
      {children}
    </div>
  );
}

interface AdminPageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  // Lets a side panel return focus to the title when its opener is gone.
  titleId?: string;
  actions?: ReactNode;
}

export function AdminPageHeader({
  title,
  subtitle,
  titleId,
  actions,
}: AdminPageHeaderProps) {
  return (
    <header className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <h1
          id={titleId}
          tabIndex={titleId ? -1 : undefined}
          className="type-admin-title text-brand-dark focus:outline-none"
        >
          {title}
        </h1>
        {subtitle && (
          <p className="type-admin-body text-text-secondary">{subtitle}</p>
        )}
      </div>
      {actions}
    </header>
  );
}
