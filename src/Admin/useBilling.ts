import { fetchPayments, fetchRevenueHistory } from "@/api/payments";
import { useAdminResource } from "@/Admin/useAdminResource";

const REVENUE_MONTHS = 6;
const RECENT_PAYMENTS_LIMIT = 5;

function loadRevenue(token: string, signal: AbortSignal) {
  return fetchRevenueHistory(token, REVENUE_MONTHS, signal);
}

function loadRecentPayments(token: string, signal: AbortSignal) {
  return fetchPayments(token, RECENT_PAYMENTS_LIMIT, null, signal);
}

export function useRevenueHistory() {
  return useAdminResource(
    loadRevenue,
    "No pudimos cargar los ingresos cobrados.",
  );
}

export function useRecentPayments() {
  return useAdminResource(
    loadRecentPayments,
    "No pudimos cargar los pagos recientes.",
  );
}
