import { QUESTIONS, COPY } from "./emailCampaignContent";
import { CampaignShell, ErrorMessage, InvalidLinkMessage } from "./CampaignShell";
import { useCampaignToken } from "./useCampaignToken";
import { useFeedback } from "./useFeedback";

const PILL_BASE =
  "w-full min-w-0 rounded-full border px-5 py-3 text-left text-sm font-medium leading-5 text-[#3D2B50] transition-colors disabled:opacity-60";

export default function FeedbackPage() {
  const token = useCampaignToken();
  const { answers, status, submit, retry } = useFeedback(token);

  if (!token || status === "invalid-link") {
    return (
      <CampaignShell title={COPY.invalidLinkTitle}>
        <InvalidLinkMessage missing={!token} />
      </CampaignShell>
    );
  }

  const sending = status === "sending";

  return (
    <CampaignShell title={COPY.feedbackTitle}>
      <p className="text-base leading-6">{COPY.feedbackIntro}</p>
      <div role="status" aria-live="polite" className="min-h-5 text-sm text-[#7E6B8A]">
        {sending && COPY.sending}
        {status === "saved" && COPY.saved}
      </div>
      {status === "error" && <ErrorMessage onRetry={retry} />}

      {QUESTIONS.map((question) => (
        <fieldset key={question.key} className="flex min-w-0 flex-col gap-2 border-0 p-0">
          <legend className="mb-2 font-['Poppins'] text-base font-semibold leading-6 text-[#3D2B50]">
            {question.title}
          </legend>
          {question.options.map((option) => {
            const selected = answers[question.key] === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                disabled={sending}
                onClick={() => void submit({ [question.key]: option.value })}
                className={`${PILL_BASE} ${
                  selected ? "border-[#7E3565] bg-[#F6ECF4]" : "border-[#D4BEE0] bg-white"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </fieldset>
      ))}

      <div className="flex flex-col gap-3 border-t border-[#D4BEE0] pt-6">
        <p className="font-['Poppins'] text-base font-semibold leading-6 text-[#3D2B50]">
          {COPY.interviewPrompt}
        </p>
        <button
          type="button"
          aria-pressed={answers.interview === "si"}
          disabled={sending}
          onClick={() => void submit({ interview: "si" })}
          className={`${PILL_BASE} text-center ${
            answers.interview === "si" ? "border-[#7E3565] bg-[#F6ECF4]" : "border-[#7E3565] bg-white"
          }`}
        >
          {COPY.interviewButton}
        </button>
        {answers.interview === "si" && status === "saved" && (
          <p className="text-sm text-[#7E6B8A]">{COPY.interviewDone}</p>
        )}
      </div>
    </CampaignShell>
  );
}
