import { useCallback, useEffect, useRef, useState } from "react";
import { isInvalidTokenError, sendFeedback, type FeedbackAnswers } from "../api/emailCampaign";
import { parseAnswersFromParams } from "./emailCampaignContent";

export type FeedbackStatus = "idle" | "sending" | "saved" | "error" | "invalid-link";

// Read before the token hook scrubs the URL (state initializers run during the first render).
function readInitialAnswers(): FeedbackAnswers {
  return parseAnswersFromParams(new URLSearchParams(window.location.search));
}

export function useFeedback(token: string | null) {
  const [initialAnswers] = useState<FeedbackAnswers>(readInitialAnswers);
  const [answers, setAnswers] = useState<FeedbackAnswers>(initialAnswers);
  const [status, setStatus] = useState<FeedbackStatus>("idle");
  const pending = useRef<FeedbackAnswers | null>(null);
  const autoSent = useRef(false);

  const submit = useCallback(
    async (fields: FeedbackAnswers) => {
      if (!token) return;
      pending.current = fields;
      setAnswers((prev) => ({ ...prev, ...fields }));
      setStatus("sending");
      try {
        await sendFeedback({ token, ...fields });
        setStatus("saved");
      } catch (error) {
        setStatus(isInvalidTokenError(error) ? "invalid-link" : "error");
      }
    },
    [token],
  );

  useEffect(() => {
    // Guard: StrictMode double-invokes effects and the POST must go out once.
    if (autoSent.current || !token) return;
    autoSent.current = true;
    if (Object.keys(initialAnswers).length > 0) void submit(initialAnswers);
  }, [token, submit, initialAnswers]);

  const retry = useCallback(() => {
    if (pending.current) void submit(pending.current);
  }, [submit]);

  return { answers, status, submit, retry };
}
