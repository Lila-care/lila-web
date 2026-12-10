export type RecordsBlockKey =
  | "habit"
  | "weekly"
  | "symptoms"
  | "phases"
  | "cycleLength";

export const RECORDS_BLOCK_TITLES: Record<RecordsBlockKey, string> = {
  habit: "Hábito de registro",
  weekly: "Registros por semana",
  symptoms: "Síntomas más reportados",
  phases: "Usuarias por fase hoy",
  cycleLength: "Duración de ciclo reportada",
};
