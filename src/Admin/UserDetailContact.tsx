import { FIELD_CONTROL_CLASS, FormField } from "@/Admin/ledger/FormField";
import { LedgerButton } from "@/Admin/ledger/LedgerButton";
import { SummaryCard } from "@/Admin/SummaryLayout";

const DISABLED_CONTROL = `${FIELD_CONTROL_CLASS} disabled:opacity-60`;

// Figma "Seguimiento de contacto": channel / result / reason / note + "Guardar contacto". The BE
// has no contact log, so the form keeps the frame's shape but every control is disabled and
// the card says so. No options are invented for the selects.
export function UserDetailContact() {
  return (
    <SummaryCard
      id="user-contact-title"
      title="Seguimiento de contacto"
      subtitle="Queda registrado para que cualquiera del equipo pueda continuar"
      testId="user-contact"
    >
      <p className="type-body-md-strong text-text-secondary" role="note" data-testid="user-contact-unavailable">
        No disponible aún
      </p>
      <form className="flex flex-col gap-3" onSubmit={(event) => event.preventDefault()}>
        <FormField label="Canal" htmlFor="user-contact-channel">
          <select id="user-contact-channel" disabled className={DISABLED_CONTROL}>
            <option>Seleccionar canal…</option>
          </select>
        </FormField>
        <FormField label="Resultado" htmlFor="user-contact-result">
          <select id="user-contact-result" disabled className={DISABLED_CONTROL}>
            <option>Seleccionar resultado…</option>
          </select>
        </FormField>
        <FormField label="Motivo de abandono" htmlFor="user-contact-reason">
          <select id="user-contact-reason" disabled className={DISABLED_CONTROL}>
            <option>Seleccionar motivo…</option>
          </select>
        </FormField>
        <FormField label="Nota" htmlFor="user-contact-note">
          <input id="user-contact-note" disabled placeholder="Escribe una nota corta…" className={DISABLED_CONTROL} />
        </FormField>
        <LedgerButton disabled type="submit" className="w-full rounded-full py-2.5" data-testid="user-contact-save">
          Guardar contacto
        </LedgerButton>
      </form>
    </SummaryCard>
  );
}
