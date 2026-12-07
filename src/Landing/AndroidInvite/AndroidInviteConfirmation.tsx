import { Check } from "lucide-react";
import { CONFIRMATION_COPY, DOWNLOAD_SECTION_HREF } from "./androidInviteContent";

interface AndroidInviteConfirmationProps {
  email: string;
  onHome: () => void;
}

export default function AndroidInviteConfirmation({
  email,
  onHome,
}: AndroidInviteConfirmationProps) {
  return (
    <div className="flex flex-col gap-6" data-testid="android-invite-confirmation">
      <div className="flex flex-col gap-4">
        <span
          aria-hidden="true"
          className="flex size-[72px] items-center justify-center rounded-full bg-[#f0fdf4] text-[#16a34a]"
        >
          <Check size={36} strokeWidth={2.5} />
        </span>
        <p className="break-words text-base leading-6 text-text-secondary">
          {CONFIRMATION_COPY.body(email)}
        </p>
      </div>
      <div className="flex flex-col gap-4 rounded-2xl bg-[#faf6f0] p-5">
        <h3 className="font-['Poppins'] text-[17px] font-medium leading-6 text-brand-dark">
          {CONFIRMATION_COPY.nextTitle}
        </h3>
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {CONFIRMATION_COPY.steps.map((step, index) => (
            <li key={step} className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-brand-light text-[13px] font-medium leading-[18px] text-brand-primary"
              >
                {index + 1}
              </span>
              <span className="min-w-0 pt-0.5 text-sm leading-5 text-text-secondary">
                {step}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <p className="text-sm leading-5 text-text-secondary">{CONFIRMATION_COPY.spam}</p>
      <a
        href={DOWNLOAD_SECTION_HREF}
        onClick={onHome}
        className="flex h-[52px] items-center justify-center rounded-full border-[1.5px] border-brand-dark bg-transparent font-['Inter'] text-base font-semibold text-brand-dark! no-underline hover:text-brand-dark!"
      >
        {CONFIRMATION_COPY.home}
      </a>
    </div>
  );
}
