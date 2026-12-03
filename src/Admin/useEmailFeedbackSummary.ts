import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import { FeedbackSummaryDto, getFeedbackSummary } from "@/api/emailCampaign";

// One fetch on mount (plus manual retry), no polling: each call reads a partition in the BE.
export function useEmailFeedbackSummary() {
  const { token } = useAuth();
  const [summary, setSummary] = useState<FeedbackSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);
    getFeedbackSummary(token, controller.signal)
      .then(setSummary)
      .catch((e) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, reloadToken]);

  const refetch = useCallback(() => setReloadToken((t) => t + 1), []);

  return { summary, loading, failed, refetch };
}
