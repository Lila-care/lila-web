import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import AndroidInviteConfirmation from "./AndroidInviteConfirmation";
import AndroidInviteForm from "./AndroidInviteForm";
import { CONFIRMATION_COPY, INVITE_COPY } from "./androidInviteContent";
import { useAndroidInvite, type InviteSource } from "./useAndroidInvite";

const TITLE_CLASS =
  "font-['Poppins'] text-[28px] font-semibold leading-9 text-brand-dark";

interface AndroidInviteFlowProps {
  source: InviteSource;
  /** The surface decides the heading element (dialog title or page h1). */
  renderTitle: (text: string, className: string, ref: RefObject<HTMLHeadingElement>) => ReactNode;
  /** The surface decides the intro element (dialog description or plain paragraph). */
  renderIntro: (text: string, className: string) => ReactNode;
  /** Called when a link inside the flow takes the user back to the download section. */
  onLeave: () => void;
}

/** Form, then confirmation: the same content in the modal and in `/android`. */
export default function AndroidInviteFlow({
  source,
  renderTitle,
  renderIntro,
  onLeave,
}: AndroidInviteFlowProps) {
  const { status, submitted, submit } = useAndroidInvite(source);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const confirmed = status === "success" && submitted !== null;

  // The form unmounts on success and focus would drop to <body>: move it to the new title.
  useEffect(() => {
    if (confirmed) titleRef.current?.focus();
  }, [confirmed]);

  if (confirmed) {
    return (
      <div className="flex flex-col gap-4">
        {renderTitle(CONFIRMATION_COPY.title(submitted.name), TITLE_CLASS, titleRef)}
        <AndroidInviteConfirmation email={submitted.email} onHome={onLeave} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        {renderTitle(INVITE_COPY.title, TITLE_CLASS, titleRef)}
        {renderIntro(INVITE_COPY.intro, "text-base leading-6 text-text-secondary")}
      </div>
      <AndroidInviteForm status={status} onSubmit={submit} onTestFlight={onLeave} />
    </div>
  );
}
