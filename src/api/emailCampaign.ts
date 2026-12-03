import { authFetch } from "./authFetch";
import { ApiError, handleResponse, jsonAuthHeaders } from "./http";

const BASE_URL = import.meta.env.VITE_API_URL;

// Mirrors the ms-lila DTOs of `POST /feedback` and `POST /email/unsubscribe` exactly.
export type FeedbackP1 =
  | "se_me_olvida"
  | "no_se_que_hacer"
  | "algo_no_funciona"
  | "no_registro_diario"
  | "otra";
export type FeedbackP2 = "si" | "no" | "no_sabia";
export type FeedbackP3 =
  | "recordatorios_fase"
  | "chat_lila"
  | "contenido_aprende"
  | "resumen_patrones";
export type FeedbackInterview = "si";

export interface FeedbackAnswers {
  p1?: FeedbackP1;
  p2?: FeedbackP2;
  p3?: FeedbackP3;
  interview?: FeedbackInterview;
}

export interface FeedbackPayload extends FeedbackAnswers {
  token: string;
}

export interface UnsubscribePayload {
  token: string;
}

export const INVALID_TOKEN_CODE = "INVALID_TOKEN";

// These endpoints are public (the signed token is the credential), so there is no session and no
// `authFetch`: plain fetch with JSON, no cookies, no Authorization header. Both answer 204.
async function postPublic(path: string, body: object): Promise<void> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.ok) return;
  const errorBody: unknown = await res.json().catch(() => null);
  const code =
    errorBody && typeof errorBody === "object" && "code" in errorBody
      ? String((errorBody as { code: unknown }).code)
      : "";
  throw new ApiError(res.status, code ? [code] : []);
}

export function sendFeedback(payload: FeedbackPayload): Promise<void> {
  return postPublic("/feedback", payload);
}

export function unsubscribeFromEmails(payload: UnsubscribePayload): Promise<void> {
  return postPublic("/email/unsubscribe", payload);
}

export function isInvalidTokenError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 401 &&
    error.messages.includes(INVALID_TOKEN_CODE)
  );
}

// Mirrors the ms-lila DTO of `GET /admin/email-campaigns/nueva_version/summary` exactly.
// Aggregates only: the endpoint serves no per-person data.
export interface FeedbackSummaryDto {
  campaign: "nueva_version";
  total: number;
  p1: Record<FeedbackP1, number>;
  p2: Record<FeedbackP2, number>;
  p3: Record<FeedbackP3, number>;
  interviewAccepted: number;
}

export async function getFeedbackSummary(
  token: string,
  signal?: AbortSignal,
): Promise<FeedbackSummaryDto> {
  const res = await authFetch(
    `${BASE_URL}/admin/email-campaigns/nueva_version/summary`,
    { headers: jsonAuthHeaders(token), signal },
  );
  return handleResponse<FeedbackSummaryDto>(res);
}
