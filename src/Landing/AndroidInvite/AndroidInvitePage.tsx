import { ArrowLeft } from "lucide-react";
import AndroidInviteFlow from "./AndroidInviteFlow";
import { DOWNLOAD_SECTION_HREF, INVITE_COPY } from "./androidInviteContent";

const noop = () => undefined;

/** `/android`: mobile surface (Figma 1356:628), also what desktop shows on a direct visit. */
export default function AndroidInvitePage() {
  return (
    <div className="min-h-dvh w-full bg-[#faf6f0] font-['Inter',sans-serif] text-text-primary">
      <main className="mx-auto flex w-full max-w-[520px] flex-col gap-6 px-6 pb-10 pt-6">
        <a
          href={DOWNLOAD_SECTION_HREF}
          className="flex h-11 w-fit items-center gap-2 text-base font-medium! text-brand-dark! no-underline hover:text-brand-dark!"
        >
          <ArrowLeft size={24} aria-hidden="true" />
          {INVITE_COPY.back}
        </a>
        <AndroidInviteFlow
          source="landing-page"
          onLeave={noop}
          renderTitle={(text, className, ref) => (
            <h1 ref={ref} tabIndex={-1} className={`${className} outline-none`}>
              {text}
            </h1>
          )}
          renderIntro={(text, className) => <p className={className}>{text}</p>}
        />
      </main>
    </div>
  );
}
