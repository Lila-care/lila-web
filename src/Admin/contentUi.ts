// Class recipes shared by the Content section. Explicit radii on purpose: the design-system
// package builds rounded-sm/md/lg/xl from an undefined `--radius`, so those render square.
export const PRIMARY_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-[10px] bg-primary px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

export const SECONDARY_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-[10px] border border-border-strong bg-surface-default px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50";

export const SUCCESS_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-[10px] bg-status-success-text px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

export const DANGER_TEXT_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-[10px] px-3 py-2 text-sm font-medium text-status-danger-text transition hover:bg-status-danger-bg disabled:cursor-not-allowed disabled:opacity-50";

export const ICON_BUTTON =
  "inline-flex size-8 items-center justify-center rounded-[8px] text-text-muted transition hover:bg-surface-muted hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-30";

export const INPUT =
  "w-full rounded-[8px] border border-border-strong bg-surface-default px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-surface-muted disabled:text-text-muted";

export const LABEL = "mb-1 block text-sm font-medium text-text-secondary";

export const CARD = "rounded-[12px] border border-border-default bg-surface-default p-4 md:p-6";
