import { ReactNode } from "react";
import primaryDot from "@/assets/backoffice/dot-primary.svg";
import secondaryDot from "@/assets/backoffice/dot-secondary.svg";
import successDot from "@/assets/backoffice/dot-success.svg";
import warningDot from "@/assets/backoffice/dot-warning.svg";
import errorDot from "@/assets/backoffice/dot-error.svg";
import neutralDot from "@/assets/backoffice/dot-neutral.svg";
import type { DotTone } from "@/Admin/ledger/dotTone";

const DOT_SRC: Record<DotTone, string> = {
  primary: primaryDot,
  secondary: secondaryDot,
  success: successDot,
  warning: warningDot,
  error: errorDot,
  neutral: neutralDot,
};

// 8px dot + label: the label carries the meaning, the color only reinforces it.
export function StatusDot({
  tone,
  children,
}: {
  tone: DotTone;
  children: ReactNode;
}) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2 align-top">
      <img
        src={DOT_SRC[tone]}
        alt=""
        width={8}
        height={8}
        className="shrink-0"
      />
      <span className="min-w-0">{children}</span>
    </span>
  );
}
