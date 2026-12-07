export interface InviteValues {
  name: string;
  email: string;
  phone: string;
  consent: boolean;
}

export type InviteField = "name" | "email" | "phone" | "consent";

export type InviteErrors = Partial<Record<InviteField, true>>;

/** Order of the fields in the form: the first one with an error receives focus. */
export const FIELD_ORDER: InviteField[] = ["name", "email", "phone", "consent"];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_MIN = 2;
const NAME_MAX = 40;
const EMAIL_MAX = 254;

/** Digits only: the phone input tolerates spaces while typing. */
export function phoneDigits(phone: string): string {
  return phone.replace(/\s+/g, "");
}

/** E.164 for Colombia, as the API expects it. */
export function toE164(phone: string): string {
  return `+57${phoneDigits(phone)}`;
}

export function validateInvite(values: InviteValues): InviteErrors {
  const errors: InviteErrors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  if (name.length < NAME_MIN || name.length > NAME_MAX) errors.name = true;
  if (!EMAIL_PATTERN.test(email) || email.length > EMAIL_MAX) errors.email = true;
  if (!/^\d{10}$/.test(phoneDigits(values.phone))) errors.phone = true;
  if (!values.consent) errors.consent = true;
  return errors;
}

export function firstInvalidField(errors: InviteErrors): InviteField | undefined {
  return FIELD_ORDER.find((field) => errors[field]);
}
