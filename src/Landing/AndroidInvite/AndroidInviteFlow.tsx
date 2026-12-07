import type { ReactNode } from "react";
import AndroidInviteConfirmation from "./AndroidInviteConfirmation";
import AndroidInviteForm from "./AndroidInviteForm";
import { CONFIRMATION_COPY, INVITE_COPY } from "./androidInviteContent";
import { useAndroidInvite, type InviteSource } from "./useAndroidInvite";

const TITLE_CLASS =
  "font-['Poppins'] text-[28px] font-semibold leading-9 text-brand-dark";

interface AndroidInviteFlowProps {
  source: InviteSource;
  /** The surface decides the heading element (dialog title or page h1). */
  renderTitle: (text: string, className: string) => ReactNode;
  /** Called when a link inside the flow takes the user back to the download section. */
  onLeave: () => void;
}

/** Form, then confirmation: the same content in the modal and in `/android`. */
export default function AndroidInviteFlow({
  source,
  renderTitle,
  onLeave,
}: AndroidInviteFlowProps) {
  const { status, submitted, submit } = useAndroidInvite(source);

  if (status === "success" && submitted) {
    return (
      <div className="flex flex-col gap-4">
        {renderTitle(CONFIRMATION_COPY.title(submitted.name), TITLE_CLASS)}
        <AndroidInviteConfirmation email={submitted.email} onHome={onLeave} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        {renderTitle(INVITE_COPY.title, TITLE_CLASS)}
        <p className="text-base leading-6 text-text-secondary">{INVITE_COPY.intro}</p>
      </div>
      <AndroidInviteForm status={status} onSubmit={submit} onTestFlight={onLeave} />
    </div>
  );
}
