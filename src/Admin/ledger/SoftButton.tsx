import { ComponentPropsWithoutRef, forwardRef } from "react";
import { cn } from "@lila-care/design-system";

// Figma Admin v4 secondary button: brand-light fill, Inter label, optional icons.
export const SoftButton = forwardRef<
  HTMLButtonElement,
  ComponentPropsWithoutRef<"button">
>(function SoftButton({ className, children, type = "button", ...props }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-surface-brand-light px-3.5 py-2.25 disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <span className="type-admin-label inline-flex min-h-5 items-center gap-2 text-primary">
        {children}
      </span>
    </button>
  );
});
