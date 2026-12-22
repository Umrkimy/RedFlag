"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { GuardedPage } from "@/components/guarded-page";
import { LoadFeedback } from "@/components/load-feedback";
import { QuizForm, type QuizAnswers } from "@/components/quiz-form";
import { api } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";
import { useApiData } from "@/lib/use-api-data";

function loadQuestions(signal: AbortSignal) {
  return api.GET("/assessment/pre-test", { signal });
}

function PreTest({ complete }: { complete: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (complete) router.replace("/briefing");
  }, [complete, router]);

  if (complete) return <p role="status" className="text-muted">Opening the briefing…</p>;
  return <PreTestQuiz />;
}

function PreTestQuiz() {
  const router = useRouter();
  const questions = useApiData(["pre-test"], loadQuestions, "Couldn’t load the pre-test. Try again.");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(answers: QuizAnswers) {
    setSubmitting(true);
    setError(null);
    try {
      const result = await api.POST("/assessment/pre-test", { body: { answers } });
      if (result.data || result.response.status === 409) {
        router.replace("/briefing");
        return;
      }
      if (result.response.status === 401) {
        router.replace("/login");
        return;
      }
      setError(apiErrorMessage(result.error, "Couldn’t submit your answers. Try again."));
    } catch {
      setError("Couldn’t reach RedFlag. Try again.");
    }
    setSubmitting(false);
  }

  return (
    <section className="mx-auto max-w-xl">
      <h1 className="text-2xl font-semibold">Pre-test</h1>
      <p className="mt-2 text-muted">Answer a few questions about scams before starting the case.</p>
      <LoadFeedback {...questions} message="Loading questions…" />
      {questions.data && (
        <QuizForm questions={questions.data} submitting={submitting} error={error} onSubmit={submit} />
      )}
    </section>
  );
}

export default function PreTestPage() {
  return (
    <GuardedPage needPreTest={false}>
      {(_user, status) => <PreTest complete={status.pre_test} />}
    </GuardedPage>
  );
}
