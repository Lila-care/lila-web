import { COPY } from "./emailCampaignContent";
import { CampaignShell, ErrorMessage, InvalidLinkMessage } from "./CampaignShell";
import { useCampaignToken } from "./useCampaignToken";
import { useUnsubscribe } from "./useUnsubscribe";

export default function UnsubscribePage() {
  const token = useCampaignToken();
  const { status, confirm } = useUnsubscribe(token);

  if (!token || status === "invalid-link") {
    return (
      <CampaignShell title={COPY.invalidLinkTitle}>
        <InvalidLinkMessage missing={!token} />
      </CampaignShell>
    );
  }

  if (status === "done") {
    return <CampaignShell title={COPY.unsubscribeDone}>{null}</CampaignShell>;
  }

  return (
    <CampaignShell title={COPY.unsubscribeTitle}>
      <p className="text-base leading-6">{COPY.unsubscribeIntro}</p>
      {status === "error" && <ErrorMessage onRetry={() => void confirm()} />}
      <button
        type="button"
        disabled={status === "sending"}
        onClick={() => void confirm()}
        className="w-full rounded-full bg-[#7E3565] px-5 py-3 text-sm font-medium text-white disabled:opacity-60"
      >
        {status === "sending" ? COPY.unsubscribeSending : COPY.unsubscribeButton}
      </button>
    </CampaignShell>
  );
}
