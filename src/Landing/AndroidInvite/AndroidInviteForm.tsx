import { useRef, useState, type FormEvent } from "react";
import { Check, CircleAlert, Info, LoaderCircle } from "lucide-react";
import { Button, cn } from "@lila-care/design-system";
import { INVITE_COPY } from "./androidInviteContent";
import InviteField, { FieldError } from "./InviteField";
import type { InviteStatus } from "./useAndroidInvite";
import {
  firstInvalidField,
  validateInvite,
  type InviteErrors,
  type InviteField as InviteFieldName,
  type InviteValues,
} from "./validation";

interface AndroidInviteFormProps {
  status: InviteStatus;
  onSubmit: (values: InviteValues, honeypot: string) => void;
  onTestFlight: () => void;
}

const EMPTY_VALUES: InviteValues = { name: "", email: "", phone: "", consent: false };

/** Phone accepts digits and spaces while typing; anything else is dropped. */
function sanitizePhone(raw: string): string {
  return raw.replace(/[^\d\s]/g, "");
}

export default function AndroidInviteForm({
  status,
  onSubmit,
  onTestFlight,
}: AndroidInviteFormProps) {
  const [values, setValues] = useState<InviteValues>(EMPTY_VALUES);
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<InviteErrors>({});
  const [attempted, setAttempted] = useState(false);
  const refs = useRef<Partial<Record<InviteFieldName, HTMLInputElement | null>>>({});
  const submitting = status === "submitting";
  const { fields, errors: copy } = INVITE_COPY;

  function update(patch: Partial<InviteValues>) {
    const next = { ...values, ...patch };
    setValues(next);
    // Once the user has tried to submit, errors track the edits instead of lingering.
    if (attempted) setErrors(validateInvite(next));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const found = validateInvite(values);
    setAttempted(true);
    setErrors(found);
    const first = firstInvalidField(found);
    if (first) {
      refs.current[first]?.focus();
      return;
    }
    onSubmit(values, honeypot);
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      <InviteField
        label={fields.name.label}
        error={errors.name ? copy.name : undefined}
        inputRef={(el) => {
          refs.current.name = el;
        }}
        inputProps={{
          name: "name",
          type: "text",
          autoComplete: "given-name",
          placeholder: fields.name.placeholder,
          value: values.name,
          onChange: (e) => update({ name: e.target.value }),
        }}
      />
      <InviteField
        label={fields.email.label}
        help={fields.email.help}
        error={errors.email ? copy.email : undefined}
        inputRef={(el) => {
          refs.current.email = el;
        }}
        inputProps={{
          name: "email",
          type: "email",
          autoComplete: "email",
          inputMode: "email",
          placeholder: fields.email.placeholder,
          value: values.email,
          onChange: (e) => update({ email: e.target.value }),
        }}
      />
      <InviteField
        label={fields.phone.label}
        help={fields.phone.help}
        prefix={fields.phone.prefix}
        error={errors.phone ? copy.phone : undefined}
        inputRef={(el) => {
          refs.current.phone = el;
        }}
        inputProps={{
          name: "phone",
          type: "tel",
          autoComplete: "tel-national",
          inputMode: "tel",
          placeholder: fields.phone.placeholder,
          value: values.phone,
          onChange: (e) => update({ phone: sanitizePhone(e.target.value) }),
        }}
      />
      <ConsentCheckbox
        checked={values.consent}
        invalid={Boolean(errors.consent)}
        inputRef={(el) => {
          refs.current.consent = el;
        }}
        onChange={(consent) => update({ consent })}
      />
      <HoneypotField value={honeypot} onChange={setHoneypot} />
      <div className="flex flex-col gap-3">
        <SubmitFeedback status={status} />
        <Button
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
          className="h-[52px] w-full rounded-full bg-linear-to-r! from-[#9b72c8]! to-brand-dark! font-['Inter'] text-base font-semibold text-white"
        >
          {submitting && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}
          {INVITE_COPY.submit}
        </Button>
      </div>
      <p className="text-center text-sm leading-5 text-text-secondary">
        {INVITE_COPY.testFlightLead}{" "}
        <a
          href="/#descargar"
          onClick={onTestFlight}
          className="font-medium! text-brand-primary underline hover:text-brand-primary-dark!"
        >
          {INVITE_COPY.testFlightLink}
        </a>
      </p>
    </form>
  );
}

function ConsentCheckbox({
  checked,
  invalid,
  inputRef,
  onChange,
}: {
  checked: boolean;
  invalid: boolean;
  inputRef: (el: HTMLInputElement | null) => void;
  onChange: (checked: boolean) => void;
}) {
  const errorId = "android-invite-consent-error";
  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex cursor-pointer items-start gap-3">
        <span className="relative mt-0.5 size-6 shrink-0">
          <input
            ref={inputRef}
            type="checkbox"
            name="consent"
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? errorId : undefined}
            className="peer absolute inset-0 m-0 size-6 cursor-pointer opacity-0"
          />
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none flex size-6 items-center justify-center rounded-md border-[1.5px] bg-surface-default text-white peer-checked:border-brand-dark peer-checked:bg-brand-dark peer-focus-visible:ring-2 peer-focus-visible:ring-brand-primary/40",
              invalid ? "border-destructive" : "border-border-default",
            )}
          >
            {checked && <Check size={16} strokeWidth={3} />}
          </span>
        </span>
        <span className="min-w-0 text-sm leading-5 text-text-secondary">
          {INVITE_COPY.consentStart}{" "}
          {/* /terms is the page that contains the Privacy Policy. */}
          <a
            href="/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="font-normal! text-brand-primary underline hover:text-brand-primary-dark!"
          >
            {INVITE_COPY.privacyLink}
          </a>{" "}
          {INVITE_COPY.consentEnd}
        </span>
      </label>
      {invalid && <FieldError id={errorId}>{INVITE_COPY.errors.consent}</FieldError>}
    </div>
  );
}

/** Bots fill every input; people never see or reach this one. */
function HoneypotField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function SubmitFeedback({ status }: { status: InviteStatus }) {
  if (status === "error") {
    return (
      <div
        role="alert"
        className="flex items-start gap-2 rounded-lg border border-destructive bg-red-50 p-3 text-sm leading-5 text-destructive"
      >
        <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p className="min-w-0">{INVITE_COPY.errors.network}</p>
      </div>
    );
  }
  if (status === "duplicate") {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-xl border border-[#3b82f6] bg-[#eff6ff] p-3 text-sm leading-5 text-text-secondary"
      >
        <Info size={20} className="shrink-0 text-[#3b82f6]" aria-hidden="true" />
        <p className="min-w-0">{INVITE_COPY.errors.duplicate}</p>
      </div>
    );
  }
  return null;
}
