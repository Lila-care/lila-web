import { useId, type ReactNode, type Ref } from "react";
import { cn } from "@lila-care/design-system";

interface InviteFieldProps {
  label: string;
  help?: string;
  error?: string;
  prefix?: string;
  inputRef: Ref<HTMLInputElement>;
  inputProps: Omit<React.ComponentProps<"input">, "id" | "ref" | "className">;
}

/** Labelled input with help and error text wired through aria-describedby. */
export default function InviteField({
  label,
  help,
  error,
  prefix,
  inputRef,
  inputProps,
}: InviteFieldProps) {
  const id = useId();
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const describedBy = [help && helpId, error && errorId].filter(Boolean).join(" ");
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium leading-5 text-brand-dark">
        {label}
      </label>
      <div
        className={cn(
          "flex h-[52px] items-center gap-2 rounded-lg border bg-surface-default px-4 focus-within:ring-2 focus-within:ring-brand-primary/40",
          error ? "border-[1.5px] border-destructive" : "border-border-default",
        )}
      >
        {prefix && (
          <span className="shrink-0 text-base leading-6 text-text-secondary">{prefix}</span>
        )}
        <input
          {...inputProps}
          id={id}
          ref={inputRef}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className="h-full min-w-0 flex-1 bg-transparent text-base leading-6 text-text-primary outline-none placeholder:text-[#828282]"
        />
      </div>
      {help && (
        <p id={helpId} className="text-[13px] leading-[18px] text-text-secondary">
          {help}
        </p>
      )}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}

export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="text-[13px] leading-[18px] text-destructive">
      {children}
    </p>
  );
}
