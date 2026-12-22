"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/button";
import { ErrorText } from "@/components/error-text";
import { GuardedPage } from "@/components/guarded-page";
import { LoadFeedback } from "@/components/load-feedback";
import { QuizForm, type QuizAnswers } from "@/components/quiz-form";
import { api } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";
import { clearCase } from "@/lib/case-progress";
import { useCaseRoutes } from "@/lib/case-routes";
import { useApiData } from "@/lib/use-api-data";

function Report({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const { casePath, redirectFor } = useCaseRoutes(sessionId);
  const loadBoard = useCallback((signal: AbortSignal) => api.GET("/sessions/{session_id}/board", {
    params: { path: { session_id: sessionId } },
    signal,
  }), [sessionId]);
  const board = useApiData(["board", sessionId], loadBoard, "Couldn’t load the report. Try again.");
  const dialog = useRef<HTMLDialogElement>(null);
  const [answers, setAnswers] = useState<QuizAnswers | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const finished = board.data?.finished;

  useEffect(() => {
    if (finished) {
      clearCase(sessionId);
      router.replace(casePath + "/result");
    }
  }, [casePath, finished, router, sessionId]);

  async function submitReport() {
    if (!answers || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await api.POST("/sessions/{session_id}/report", {
        params: { path: { session_id: sessionId } },
        body: { answers },
      });
      if (result.data) {
        clearCase(sessionId);
        dialog.current?.close();
        router.replace(casePath + "/result");
        return;
      }
      if (redirectFor(result.response, result.error)) return;
      if (result.response.status === 409) board.retry();
      setError(apiErrorMessage(result.error, "Couldn’t submit your report. Try again."));
    } catch {
      setError("Couldn’t reach RedFlag. Try again.");
    }
    setSubmitting(false);
  }

  return (
    <section className="mx-auto max-w-xl">
      <Button variant="ghost" onClick={() => router.push(casePath)}>Back to investigation</Button>
      <h1 className="mt-3 text-2xl font-semibold">Case report</h1>
      <LoadFeedback {...board} message="Loading report questions…" />
      {board.data && !finished && board.data.tags.length < board.data.min_tags && (
        <div className="pixel-panel mt-4 p-6">
          <p>Tag at least {board.data.min_tags} red flags on the Evidence board first. You have tagged {board.data.tags.length}.</p>
          <Button className="mt-4" onClick={() => router.push(casePath + "?board=1")}>Open Evidence board</Button>
        </div>
      )}
      {board.data && !finished && board.data.tags.length >= board.data.min_tags && (
        <>
          <p className="mt-2 text-muted">You tagged {board.data.tags.length} red {board.data.tags.length === 1 ? "flag" : "flags"}.</p>
          <QuizForm
            questions={board.data.questions}
            submitLabel="Review submission"
            submitting={submitting}
            onSubmit={(nextAnswers) => {
              setAnswers(nextAnswers);
              setError(null);
              dialog.current?.showModal();
            }}
          />
        </>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="confirm-report-title"
        onCancel={(event) => { if (submitting) event.preventDefault(); }}
        className="pixel-panel m-auto w-[min(90vw,27rem)] p-8 backdrop:bg-black/70"
      >
        <h2 id="confirm-report-title" className="text-lg font-semibold">Submit your report?</h2>
        <p className="my-4 text-muted">You can’t change anything after submitting.</p>
        <ErrorText>{error}</ErrorText>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" disabled={submitting} onClick={() => dialog.current?.close()}>Keep editing</Button>
          <Button loading={submitting} onClick={() => void submitReport()}>{submitting ? "Submitting…" : "Submit report"}</Button>
        </div>
      </dialog>
    </section>
  );
}

export default function ReportPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  return <GuardedPage>{() => <Report key={sessionId} sessionId={sessionId} />}</GuardedPage>;
}
