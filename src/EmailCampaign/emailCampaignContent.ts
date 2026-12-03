import type { FeedbackAnswers, FeedbackP1, FeedbackP2, FeedbackP3 } from "../api/emailCampaign";

export interface QuestionOption<V extends string> {
  value: V;
  label: string;
}

export interface Question<K extends "p1" | "p2" | "p3", V extends string> {
  key: K;
  title: string;
  options: QuestionOption<V>[];
}

export const QUESTIONS = [
  {
    key: "p1",
    title: "¿Qué te impide entrar a Lila cada día?",
    options: [
      { value: "se_me_olvida", label: "Se me olvida" },
      { value: "no_se_que_hacer", label: "No sé qué hacer en la app cada día" },
      { value: "algo_no_funciona", label: "Algo no me funciona bien" },
      { value: "no_registro_diario", label: "No me interesa registrar a diario" },
      { value: "otra", label: "Otra razón" },
    ],
  } satisfies Question<"p1", FeedbackP1>,
  {
    key: "p2",
    title: "¿Te llegan las notificaciones de Lila?",
    options: [
      { value: "si", label: "Sí" },
      { value: "no", label: "No" },
      { value: "no_sabia", label: "No sabía que había notificaciones" },
    ],
  } satisfies Question<"p2", FeedbackP2>,
  {
    key: "p3",
    title: "¿Qué te haría abrir Lila más seguido?",
    options: [
      { value: "recordatorios_fase", label: "Recordatorios según mi fase" },
      { value: "chat_lila", label: "Hablar con Lila" },
      { value: "contenido_aprende", label: "Contenido nuevo en Aprende" },
      { value: "resumen_patrones", label: "Ver un resumen de mis patrones del mes" },
    ],
  } satisfies Question<"p3", FeedbackP3>,
];

export const COPY = {
  feedbackTitle: "Gracias por contarnos",
  feedbackIntro: "Tu respuesta nos ayuda a mejorar Lila. Puedes cambiarla cuando quieras.",
  saved: "Guardamos tu respuesta.",
  sending: "Guardando tu respuesta…",
  interviewPrompt: "¿Nos regalas 10 minutos por WhatsApp para contarnos más?",
  interviewButton: "Sí, escríbanme",
  interviewDone: "Listo, te escribiremos por WhatsApp. Gracias.",
  unsubscribeTitle: "Darte de baja de estos correos",
  unsubscribeIntro: "Si no quieres recibir más correos como este, puedes darte de baja aquí.",
  unsubscribeButton: "Darme de baja",
  unsubscribeSending: "Procesando…",
  unsubscribeDone: "Listo, no te enviaremos más correos como este.",
  invalidLinkTitle: "Este enlace no funciona",
  invalidLink:
    "Este enlace ya no es válido o venció. Si quieres, escríbenos y te ayudamos.",
  missingToken:
    "Este enlace está incompleto. Abre de nuevo el correo y toca el botón desde ahí. Si quieres, escríbenos y te ayudamos.",
  genericError: "No pudimos completar esto ahora. Intenta de nuevo en un momento.",
  retry: "Intentar de nuevo",
  contactEmail: "contacto@lilacareapp.com",
} as const;

const OPTION_VALUES = Object.fromEntries(
  QUESTIONS.map((q) => [q.key, q.options.map((o) => o.value as string)]),
);

/** Reads the answers that the email button put in the query string, ignoring unknown values. */
export function parseAnswersFromParams(params: URLSearchParams): FeedbackAnswers {
  const answers: Record<string, string> = {};
  for (const key of ["p1", "p2", "p3"] as const) {
    const value = params.get(key);
    if (value && OPTION_VALUES[key].includes(value)) answers[key] = value;
  }
  if (params.get("interview") === "si") answers.interview = "si";
  return answers as FeedbackAnswers;
}
