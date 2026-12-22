"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/button";
import { ErrorText } from "@/components/error-text";
import { GuardedPage } from "@/components/guarded-page";
import { LoadFeedback } from "@/components/load-feedback";
import type { Pin } from "@/components/desk/interview-room";
import { QuizForm, type QuizAnswers } from "@/components/quiz-form";
import { TimelinePuzzle } from "@/components/timeline-puzzle";
import { api } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";
import { clearCase } from "@/lib/case-progress";
import { useCaseRoutes } from "@/lib/case-routes";
import { useApiData } from "@/lib/use-api-data";
import { useStored } from "@/lib/use-stored";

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
  const [pins] = useStored<Pin[]>(`redflag_pins_${sessionId}`, []);
  const [timeline, setTimeline] = useState<string[] | null>(null);
  const order = timeline ?? board.data?.timeline.map(({ id }) => id) ?? [];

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
        body: { answers, timeline: order, pins },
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
          {board.data.timeline.length > 0 && <TimelinePuzzle events={board.data.timeline} order={order} onChange={setTimeline} />}
          <section aria-labelledby="pins-title" className="pixel-panel mt-4 p-5">
            <h2 id="pins-title" className="text-lg font-semibold">Statements you pinned</h2>
            {pins.length === 0 ? (
              <p className="mt-1 text-sm text-muted">You didn’t pin anything. Pin lines in interviews to quote them in your report.</p>
            ) : (
              <>
                <p className="mt-1 text-sm text-muted">These go into your report as quotes.</p>
                <ul className="mt-3 space-y-2">
                  {pins.map((pin, index) => (
                    <li key={index} className="text-sm"><span className="font-semibold">{pin.who}:</span> “{pin.text}”</li>
                  ))}
                </ul>
              </>
            )}
          </section>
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
