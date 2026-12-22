"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { ErrorText } from "@/components/error-text";
import { GuardedPage } from "@/components/guarded-page";
import { LoadFeedback } from "@/components/load-feedback";
import { ProgressRedirect } from "@/components/progress-redirect";
import { api, type Schemas } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";
import { useApiData } from "@/lib/use-api-data";

const choices = [
  { value: 1, label: "Strongly disagree" },
  { value: 2, label: "Disagree" },
  { value: 3, label: "Neutral" },
  { value: 4, label: "Agree" },
  { value: 5, label: "Strongly agree" },
];

function loadSurvey(signal: AbortSignal) {
  return api.GET("/assessment/sus", { signal });
}

function Survey() {
  const router = useRouter();
  const formId = useId();
  const survey = useApiData(["sus"], loadSurvey, "Couldn’t load the survey. Try again.");
  const [answers, setAnswers] = useState<Schemas["SusAnswers"]["answers"]>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const complete = Boolean(survey.data?.length && survey.data.every(({ id }) => answers[id]));

  async function submit() {
    if (!complete || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await api.POST("/assessment/sus", { body: { answers } });
      if (result.data || result.response.status === 409) {
        router.replace("/done");
        return;
      }
      if (result.response.status === 401) {
        router.replace("/login");
        return;
      }
      setError(apiErrorMessage(result.error, "Couldn’t submit the survey. Try again."));
    } catch {
      setError("Couldn’t reach RedFlag. Try again.");
    }
    setSubmitting(false);
  }

  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold">Usability survey</h1>
      <p className="mt-2 text-muted">Rate how much you agree with each statement about using RedFlag.</p>
      <LoadFeedback {...survey} message="Loading the survey…" />
      {survey.data && (
        <Card className="mt-5">
          <form onSubmit={(event) => { event.preventDefault(); void submit(); }}>
            <p className="mb-5 text-sm text-muted">1 means strongly disagree. 5 means strongly agree.</p>
            {survey.data.map(({ id, text }, index) => (
              <fieldset key={id} disabled={submitting} className="mb-5 border-b border-line pb-5">
                <legend className="mb-2 font-medium">{index + 1}. {text}</legend>
                <div className="grid max-w-sm grid-cols-5 gap-1 sm:gap-2">
                  {choices.map(({ value, label }) => (
                    <label key={value} className="relative grid min-h-11 cursor-pointer place-items-center rounded-md border border-line font-medium has-checked:border-red has-checked:bg-red-soft has-focus-visible:outline-2 has-focus-visible:outline-red" title={label}>
                      <input
                        type="radio"
                        name={formId + id}
                        className="sr-only"
                        aria-label={value + " · " + label}
                        checked={answers[id] === value}
                        onChange={() => setAnswers((previous) => ({ ...previous, [id]: value }))}
                        required
                      />
                      {value}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <ErrorText>{error}</ErrorText>
            <Button className="mt-3" type="submit" loading={submitting} disabled={!complete}>Submit survey</Button>
          </form>
        </Card>
      )}
    </section>
  );
}

export default function SusPage() {
  return (
    <GuardedPage>
      {(_user, status) => {
        if (status.sus) return <ProgressRedirect to="/done" />;
        if (!status.post_test) return <ProgressRedirect to="/post-test" />;
        return <Survey />;
      }}
    </GuardedPage>
  );
}
