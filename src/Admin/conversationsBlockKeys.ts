export type ConversationsBlockKey =
  | "usage"
  | "weekly"
  | "topics"
  | "funnel"
  | "review";

export const CONVERSATIONS_BLOCK_TITLES: Record<ConversationsBlockKey, string> = {
  usage: "Uso del chat",
  weekly: "Conversaciones por semana",
  topics: "Temas más frecuentes",
  funnel: "Del chat a Premium",
  review: "Respuestas a revisar",
};
