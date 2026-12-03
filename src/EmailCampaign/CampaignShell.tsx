import type { ReactNode } from "react";
import { COPY } from "./emailCampaignContent";

export function CampaignShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen w-full items-start justify-center bg-[#FBF9F0] px-4 py-10 font-['Inter',sans-serif] text-[#5A4E63] sm:items-center">
      <section className="flex w-full min-w-0 max-w-[480px] flex-col gap-6 rounded-2xl border border-[#D4BEE0] bg-white p-6 sm:p-8">
        <img src="/sello_vinotinto.svg" alt="Lila" className="h-12 w-12" />
        <h1 className="font-['Poppins'] text-2xl font-semibold leading-8 text-[#3D2B50]">
          {title}
        </h1>
        {children}
      </section>
    </main>
  );
}

export function InvalidLinkMessage({ missing }: { missing?: boolean }) {
  return (
    <div role="alert" data-testid="invalid-link" className="flex flex-col gap-3">
      <p className="text-base leading-6">{missing ? COPY.missingToken : COPY.invalidLink}</p>
      <a
        href={`mailto:${COPY.contactEmail}`}
        className="break-words text-sm text-[#7E3565] underline font-normal! hover:text-[#7E3565]!"
      >
        {COPY.contactEmail}
      </a>
    </div>
  );
}

export function ErrorMessage({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" data-testid="generic-error" className="flex flex-col items-start gap-3">
      <p className="text-sm leading-5 text-[#7E3565]">{COPY.genericError}</p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-full border border-[#7E3565] px-5 py-2 text-sm font-medium text-[#7E3565]"
      >
        {COPY.retry}
      </button>
    </div>
  );
}
