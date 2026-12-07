import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useLocation } from "wouter";
import AndroidInviteModal from "./AndroidInvite/AndroidInviteModal";
import { ANDROID_INVITE_PATH, ANDROID_NOTE } from "./AndroidInvite/androidInviteContent";
import { useIsDesktop } from "./AndroidInvite/useIsDesktop";
import InstallIphoneCard from "./InstallIphoneCard";
import { DOWNLOAD_COPY, STORE_LINKS } from "./landingContent";
import { SectionContainer } from "./LandingPrimitives";
import StoreButton from "./StoreButton";

/** Target of every landing CTA (`#descargar`). No overflow-hidden: the store halos must not clip. */
export default function Download() {
  const [, navigate] = useLocation();
  const isDesktop = useIsDesktop();
  const [inviteOpen, setInviteOpen] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const androidButtonRef = useRef<HTMLAnchorElement>(null);

  // Arriving from /android with `/#descargar`: the browser tried to scroll before React
  // rendered this section, so do it once it exists.
  useEffect(() => {
    if (window.location.hash === "#descargar") sectionRef.current?.scrollIntoView();
  }, []);

  function handleAndroid(event: MouseEvent<HTMLAnchorElement>) {
    // Modified or non-primary clicks keep the native link behaviour (new tab/window).
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    if (isDesktop) setInviteOpen(true);
    else navigate(ANDROID_INVITE_PATH);
  }

  return (
    <section ref={sectionRef} id="descargar" aria-labelledby="download-title" className="bg-brand-bg">
      <SectionContainer className="flex flex-col items-center gap-4 px-6 pb-[72px] pt-16 text-center md:gap-6 md:pb-28 md:pt-24">
        <h2
          id="download-title"
          className="font-['Poppins'] text-[32px] font-semibold leading-10 text-brand-dark md:text-[44px] md:leading-[1.18] md:tracking-[-0.44px]"
        >
          {DOWNLOAD_COPY.title}
        </h2>
        <p className="max-w-[560px] text-base leading-6 text-text-secondary">
          {DOWNLOAD_COPY.subtitle}
        </p>
        <div className="flex w-full flex-col items-center gap-3 py-4 sm:w-auto sm:flex-row sm:justify-center sm:gap-5">
          <StoreButton store="testFlight" href={STORE_LINKS.testFlight} />
          <StoreButton
            ref={androidButtonRef}
            store="android"
            href={ANDROID_INVITE_PATH}
            onClick={handleAndroid}
          />
        </div>
        <p className="max-w-[560px] text-sm leading-5 text-text-secondary">{ANDROID_NOTE}</p>
        <InstallIphoneCard />
        <p className="text-xs leading-4 text-text-muted">{DOWNLOAD_COPY.note}</p>
      </SectionContainer>
      {inviteOpen && (
        <AndroidInviteModal
          onClose={() => setInviteOpen(false)}
          returnFocusTo={androidButtonRef}
        />
      )}
    </section>
  );
}
