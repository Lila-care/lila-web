import type { RefObject } from "react";
import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import AndroidInviteFlow from "./AndroidInviteFlow";
import { INVITE_COPY } from "./androidInviteContent";

/** Desktop surface (Figma 1362:697): 520px card over a scrim, closed by X, outside click or Esc. */
export default function AndroidInviteModal({
  onClose,
  returnFocusTo,
}: {
  onClose: () => void;
  /** The modal has no Dialog.Trigger (the button lives outside), so focus is returned by hand. */
  returnFocusTo: RefObject<HTMLElement>;
}) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocusTo.current?.focus();
          }}
          data-testid="android-invite-modal"
          className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-32px)] w-[calc(100vw-32px)] max-w-[520px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[24px] bg-surface-default p-10 shadow-[0_24px_64px_rgba(41,26,51,0.25)] focus:outline-none"
        >
          <Dialog.Close
            aria-label={INVITE_COPY.close}
            className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-full text-brand-dark hover:bg-surface-muted"
          >
            <X size={24} aria-hidden="true" />
          </Dialog.Close>
          <AndroidInviteFlow
            source="landing-modal"
            onLeave={onClose}
            renderTitle={(text, className, titleRef) => (
              <Dialog.Title ref={titleRef} tabIndex={-1} className={`${className} pr-10 outline-none`}>
                {text}
              </Dialog.Title>
            )}
            renderIntro={(text, className) => (
              <Dialog.Description className={className}>{text}</Dialog.Description>
            )}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
