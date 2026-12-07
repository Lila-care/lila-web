import { useRef, useState } from "react";
import { ApiError } from "../../api/http";
import {
  requestAndroidInvite,
  type AndroidInviteErrorCode,
} from "../../api/androidInvite";
import { toE164, type InviteValues } from "./validation";

export type InviteStatus = "idle" | "submitting" | "success" | "duplicate" | "error";

export type InviteSource = "landing-modal" | "landing-page";

const SOURCE_MAX = 100;
const ALREADY_REGISTERED: AndroidInviteErrorCode = "ANDROID_INVITE_ALREADY_REGISTERED";

/** `utm_source` wins over the surface the request came from. */
function resolveSource(fallback: InviteSource): string {
  const utm = new URLSearchParams(window.location.search).get("utm_source")?.trim();
  return (utm || fallback).slice(0, SOURCE_MAX);
}

export function useAndroidInvite(source: InviteSource) {
  const [status, setStatus] = useState<InviteStatus>("idle");
  const [submitted, setSubmitted] = useState<{ name: string; email: string } | null>(null);
  // A ref, not the state: two taps in the same frame must not send two requests.
  const inFlight = useRef(false);

  async function submit(values: InviteValues, honeypot: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setStatus("submitting");
    const name = values.name.trim();
    const email = values.email.trim();
    try {
      await requestAndroidInvite({
        name,
        email,
        phone: toE164(values.phone),
        consent: true,
        source: resolveSource(source),
        website: honeypot,
      });
      setSubmitted({ name, email });
      setStatus("success");
    } catch (error) {
      const duplicate =
        error instanceof ApiError &&
        error.status === 409 &&
        error.messages.includes(ALREADY_REGISTERED);
      setStatus(duplicate ? "duplicate" : "error");
    } finally {
      inFlight.current = false;
    }
  }

  return { status, submitted, submit };
}
