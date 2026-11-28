import type {
  PaymentListItemDto,
  PaymentMethodDto,
  PaymentStatus,
} from "@/api/payments";
import type { DotTone } from "@/Admin/ledger/dotTone";

export const PAYMENT_STATUS: Record<
  PaymentStatus,
  { label: string; tone: DotTone }
> = {
  APPROVED: { label: "Aprobado", tone: "success" },
  DECLINED: { label: "Fallido", tone: "error" },
  ERROR: { label: "Fallido", tone: "error" },
  VOIDED: { label: "Reembolsado", tone: "neutral" },
  PENDING: { label: "Pendiente", tone: "warning" },
};

// Wompi `payment_method_type` values with a name of their own.
const METHOD_LABELS: Record<string, string> = {
  CARD: "Tarjeta",
  NEQUI: "Nequi",
  PSE: "PSE",
  BANCOLOMBIA_TRANSFER: "Bancolombia",
};

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

// "Visa •••• 4417" / "Nequi" / "—".
export function formatPaymentMethod(method: PaymentMethodDto | null): string {
  if (!method) return "—";
  const name = method.brand
    ? capitalize(method.brand)
    : (METHOD_LABELS[method.type] ?? capitalize(method.type));
  return method.lastFour ? `${name} •••• ${method.lastFour}` : name;
}

export function describePayer(payment: PaymentListItemDto): string {
  return payment.email ?? "Cuenta eliminada";
}
