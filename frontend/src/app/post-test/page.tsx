"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { GuardedPage } from "@/components/guarded-page";
import { LoadFeedback } from "@/components/load-feedback";
import { ProgressRedirect } from "@/components/progress-redirect";
import { QuizForm, type QuizAnswers } from "@/components/quiz-form";
import { api, type Schemas } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";
import { useApiData } from "@/lib/use-api-data";

function loadQuestions(signal: AbortSignal) {
  return api.GET("/assessment/post-test", { signal });
}

function PostTest() {
  const router = useRouter();
  const questions = useApiData(["post-test"], loadQuestions, "Couldn’t load the post-test. Try again.");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [comparison, setComparison] = useState<Schemas["ComparisonOut"] | null>(null);

  async function submit(answers: QuizAnswers) {
    setSubmitting(true);
    setError(null);
    try {
      const result = await api.POST("/assessment/post-test", { body: { answers } });
      if (result.data) setComparison(result.data);
      else if (result.response.status === 401) router.replace("/login");
      else if (result.response.status === 409) router.replace("/sus");
      else setError(apiErrorMessage(result.error, "Couldn’t submit the post-test. Try again."));
    } catch {
      setError("Couldn’t reach RedFlag. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-xl">
      <h1 className="text-2xl font-semibold">Post-test</h1>
      {comparison ? (
        <Card className="mt-5 space-y-5">
          <h2 className="text-lg font-semibold">Your scores</h2>
          <dl className="grid grid-cols-2 gap-4">
            <div className="rounded-md bg-soft p-4"><dt>Pre-test</dt><dd className="mt-1 font-mono text-2xl font-semibold">{comparison.pre_score} / {comparison.max_score}</dd></div>
            <div className="rounded-md bg-soft p-4"><dt>Post-test</dt><dd className="mt-1 font-mono text-2xl font-semibold">{comparison.post_score} / {comparison.max_score}</dd></div>
          </dl>
          <Button onClick={() => router.push("/sus")}>Continue</Button>
        </Card>
      ) : (
        <>
          <p className="mt-2 text-muted">Answer a few questions about what you learned.</p>
          <LoadFeedback {...questions} message="Loading questions…" />
          {questions.data && <QuizForm questions={questions.data} error={error} submitting={submitting} onSubmit={submit} />}
        </>
      )}
    </section>
  );
}

export default function PostTestPage() {
  return (
    <GuardedPage>
      {(_user, status) => {
        if (status.post_test) return <ProgressRedirect to={status.sus ? "/done" : "/sus"} />;
        if (!status.case_finished) return <ProgressRedirect to="/briefing" />;
        return <PostTest />;
      }}
    </GuardedPage>
  );
}
