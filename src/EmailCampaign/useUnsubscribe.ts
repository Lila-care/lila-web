import { useCallback, useState } from "react";
import { isInvalidTokenError, unsubscribeFromEmails } from "../api/emailCampaign";

export type UnsubscribeStatus = "idle" | "sending" | "done" | "error" | "invalid-link";

export function useUnsubscribe(token: string | null) {
  const [status, setStatus] = useState<UnsubscribeStatus>("idle");

  const confirm = useCallback(async () => {
    if (!token) return;
    setStatus("sending");
    try {
      await unsubscribeFromEmails({ token });
      setStatus("done");
    } catch (error) {
      setStatus(isInvalidTokenError(error) ? "invalid-link" : "error");
    }
  }, [token]);

  return { status, confirm };
}
