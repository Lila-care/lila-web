import { authFetch } from "@/api/authFetch";
import { handleResponse, jsonAuthHeaders } from "@/api/http";

const BASE_URL = import.meta.env.VITE_API_URL;

// --- Types (mirror the ms-lila payments / revenue-history contract exactly) ---

export type PaymentStatus =
  | "PENDING"
  | "APPROVED"
  | "DECLINED"
  | "VOIDED"
  | "ERROR";

export interface PaymentMethodDto {
  type: string;
  brand?: string;
  lastFour?: string;
}

export interface PaymentListItemDto {
  transactionId: string;
  createdAt: string;
  userId: string;
  // null when the account was deleted.
  email: string | null;
  planId: string;
  planName: string;
  amountInCents: number;
  status: PaymentStatus;
  paymentMethod: PaymentMethodDto | null;
}

export interface ListPaymentsResponse {
  items: PaymentListItemDto[];
  nextCursor: string | null;
}

export interface MonthlyRevenueDto {
  // Bogotá calendar month, "YYYY-MM".
  month: string;
  collectedInCents: number;
}

const MAX_PAGE_SIZE = 100;

// --- API functions ---

// Newest first.
export async function fetchPayments(
  token: string,
  limit: number,
  cursor?: string | null,
  signal?: AbortSignal,
): Promise<ListPaymentsResponse> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.set("cursor", cursor);
  const res = await authFetch(
    `${BASE_URL}/admin/subscription/payments?${params}`,
    { headers: jsonAuthHeaders(token), signal },
  );
  return handleResponse<ListPaymentsResponse>(res);
}

// Walks every page in sequence (each cursor comes from the previous response).
export async function fetchAllPayments(
  token: string,
): Promise<PaymentListItemDto[]> {
  const payments: PaymentListItemDto[] = [];
  let cursor: string | null = null;
  do {
    const page: ListPaymentsResponse = await fetchPayments(
      token,
      MAX_PAGE_SIZE,
      cursor,
    );
    payments.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  return payments;
}

export async function fetchRevenueHistory(
  token: string,
  months: number,
  signal?: AbortSignal,
): Promise<MonthlyRevenueDto[]> {
  const res = await authFetch(
    `${BASE_URL}/admin/subscription/revenue-history?months=${months}`,
    { headers: jsonAuthHeaders(token), signal },
  );
  const body = await handleResponse<{ months: MonthlyRevenueDto[] }>(res);
  return body.months;
}
