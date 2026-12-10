export type FormsUnavailableKey = "abandonment" | "phases" | "exit";

export const FORMS_BLOCK_TITLES: Record<FormsUnavailableKey, string> = {
  abandonment: "Abandono por pregunta · Onboarding",
  phases: "Completados por fase del ciclo",
  exit: "Motivos de salida",
};
