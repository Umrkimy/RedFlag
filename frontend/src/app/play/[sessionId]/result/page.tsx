"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { GuardedPage } from "@/components/guarded-page";
import { LoadFeedback } from "@/components/load-feedback";
import { api, type Schemas } from "@/lib/api/client";
import { clearCase } from "@/lib/case-progress";
import { cn } from "@/lib/cn";
import { useApiData } from "@/lib/use-api-data";

function requestDebrief(sessionId: string) {
  return api.GET("/sessions/{session_id}/debrief", { params: { path: { session_id: sessionId } } });
}

const pendingDebriefs = new Map<string, ReturnType<typeof requestDebrief>>();

function loadDebriefOnce(sessionId: string) {
  const pending = pendingDebriefs.get(sessionId);
  if (pending) return pending;

  // Let a restarted effect reuse the request while the server generates and stores the debrief.
  const request = requestDebrief(sessionId).finally(() => pendingDebriefs.delete(sessionId));
  pendingDebriefs.set(sessionId, request);
  return request;
}

function Score({ score }: { score: number }) {
  const reduced = useReducedMotion();
  const value = useMotionValue(0);
  const rounded = useTransform(value, (latest) => Math.round(latest));
  useEffect(() => {
    if (reduced) return;
    const animation = animate(value, score, { duration: 0.7, ease: "easeOut" });
    return () => animation.stop();
  }, [reduced, score, value]);

  return (
    <p className="my-3 font-mono text-5xl font-semibold tabular">
      <span className="sr-only">Score {score} out of 100</span>
      <span aria-hidden="true">{reduced ? score : <motion.span>{rounded}</motion.span>} <span className="text-lg text-muted">/ 100</span></span>
    </p>
  );
}

function Stamp({ rank }: { rank: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.p
      aria-hidden="true"
      initial={reduced ? false : { opacity: 0, scale: 2.4, rotate: -4 }}
      animate={{ opacity: 0.88, scale: 1, rotate: -11 }}
      transition={{ delay: 0.75, duration: 0.28, ease: [0.7, 0, 0.84, 0] }}
      className="pixel pointer-events-none absolute top-6 right-6 border-4 border-double border-red px-3 py-1 text-xl text-[#ff5a4f] uppercase sm:top-10 sm:right-10 sm:text-2xl"
    >
      {rank || "Case closed"}
    </motion.p>
  );
}

function CitationLinks({ citations }: { citations: Schemas["Citation"][] }) {
  const links = citations.filter(({ url }) => /^https?:\/\//i.test(url));
  if (!links.length) return null;
  return (
    <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm">
      {links.map((source) => (
        <li key={source.id}>
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="break-words text-[#9fd0ff] underline underline-offset-2 hover:text-white focus-visible:outline-2 focus-visible:outline-lamp"
          >
            {source.publisher} · {source.title}
          </a>
        </li>
      ))}
    </ol>
  );
}

function CaseDebrief({ sessionId, result }: { sessionId: string; result: Schemas["ResultOut"] }) {
  const loadDebrief = useCallback(() => loadDebriefOnce(sessionId), [sessionId]);
  const loadBoard = useCallback((signal: AbortSignal) => api.GET("/sessions/{session_id}/board", {
    params: { path: { session_id: sessionId } }, signal,
  }), [sessionId]);
  const debrief = useApiData(["debrief", sessionId], loadDebrief, "The sourced debrief couldn’t be prepared. You can retry or continue to the post-test.");
  const board = useApiData(["board", sessionId], loadBoard, "Couldn’t load the report answers.");
  const flags = debrief.data?.flags ?? result.flags;
  const questions = debrief.data?.questions ?? result.questions;

  function optionText(questionId: string, answer: string | null) {
    if (!answer) return "No answer";
    return board.data?.questions.find(({ id }) => id === questionId)?.options.find(({ id }) => id === answer)?.text ?? answer;
  }

  return (
    <div className="space-y-5">
      <Card>
        <h2 className="text-xl font-semibold">Red flags</h2>
        <LoadFeedback {...debrief} message="Preparing your debrief…" />
        <ul className="mt-4 divide-y divide-line">
          {flags.map((flag) => (
            <li key={flag.id} className="py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn("rounded-sm px-2 py-0.5 text-sm font-medium", flag.found ? "bg-[#1d3a26] text-[#8fe0a8]" : "bg-[#3a1614] text-[#ffb4ab]")}>
                  {flag.found ? "Found" : "Missed"}
                </span>
                <h3 className="font-semibold">{flag.label}</h3>
              </div>
              {"explanation" in flag && (
                <>
                  <p className="mt-2">{flag.explanation}</p>
                  {flag.evidence.length > 0 && <p className="mt-2 text-sm text-muted">Evidence · {flag.evidence.join(", ")}</p>}
                  <CitationLinks citations={flag.citations} />
                </>
              )}
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold">Report answers</h2>
        {board.error && <LoadFeedback {...board} message="Loading the report answers…" />}
        <ol className="mt-4 divide-y divide-line">
          {questions.map((question) => (
            <li key={question.id} className="space-y-2 py-3">
              <h3 className="font-semibold">{question.text}</h3>
              <p className={question.correct ? "text-green" : "text-red"}>Your answer · {optionText(question.id, question.your_answer)}</p>
              {!question.correct && <p>Correct answer · {optionText(question.id, question.answer)}</p>}
            </li>
          ))}
        </ol>
      </Card>
      {debrief.data?.advice && (
        <Card>
          <h2 className="text-xl font-semibold">What to do if you encounter a scam</h2>
          <p className="mt-3">{debrief.data.advice}</p>
          <CitationLinks citations={debrief.data.advice_citations} />
        </Card>
      )}
    </div>
  );
}

function CaseResult({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const loadResult = useCallback((signal: AbortSignal) => api.GET("/sessions/{session_id}/result", {
    params: { path: { session_id: sessionId } }, signal,
  }), [sessionId]);
  const result = useApiData(["result", sessionId], loadResult, "Couldn’t load the score. Try again.");
  const hasResult = Boolean(result.data);
  useEffect(() => {
    if (hasResult) clearCase(sessionId);
  }, [hasResult, sessionId]);

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-3xl tracking-tight">Case result</h1>
      <LoadFeedback {...result} message="Loading your score…" />
      {result.status === 404 && <Button variant="secondary" onClick={() => router.push("/play/" + sessionId)}>Back to investigation</Button>}
      {result.data && (
        <>
          <Card className="relative overflow-hidden">
            <Stamp rank={result.data.rank} />
            <p className="sr-only">Detective rank: {result.data.rank}</p>
            <h2 className="text-xl font-semibold">Investigation score</h2>
            <Score score={result.data.score} />
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              <div><dt className="text-muted">Flags found</dt><dd className="mt-1 font-mono font-semibold">{result.data.flags_found} / {result.data.flags_total}</dd></div>
              <div><dt className="text-muted">Wrong tags</dt><dd className="mt-1 font-mono font-semibold">{result.data.wrong_tags}</dd></div>
              <div><dt className="text-muted">Wrong bags</dt><dd className="mt-1 font-mono font-semibold">{result.data.wrong_bags}</dd></div>
              <div><dt className="text-muted">Report answers correct</dt><dd className="mt-1 font-mono font-semibold">{result.data.questions_correct} / {result.data.questions.length}</dd></div>
              {result.data.timeline_correct != null && (
                <div><dt className="text-muted">Timeline in the right place</dt><dd className="mt-1 font-mono font-semibold">{result.data.timeline_correct} / {result.data.timeline_total}</dd></div>
              )}
            </dl>
            <p className="mt-4 text-sm text-muted">Rank comes from your score. Five or more wrong tags and bags drop it one level.</p>
          </Card>
          {result.data.pins.length > 0 && (
            <Card>
              <h2 className="text-xl font-semibold">Statements you quoted</h2>
              <ul className="mt-3 space-y-2">
                {result.data.pins.map((pin, index) => (
                  <li key={index}><span className="font-semibold">{pin.who}:</span> “{pin.text}”</li>
                ))}
              </ul>
            </Card>
          )}
          <CaseDebrief sessionId={sessionId} result={result.data} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => router.push("/post-test")}>Continue to post-test</Button>
            <Button variant="secondary" onClick={() => router.push("/leaderboard")}>Leaderboard</Button>
          </div>
        </>
      )}
    </section>
  );
}

export default function ResultPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  return <GuardedPage>{() => <CaseResult key={sessionId} sessionId={sessionId} />}</GuardedPage>;
}
