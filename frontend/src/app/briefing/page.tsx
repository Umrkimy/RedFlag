"use client";

import { ChevronLeft, ChevronRight, LockKeyhole, PhoneIncoming } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";

import { Button } from "@/components/button";
import { ErrorText } from "@/components/error-text";
import { GuardedPage } from "@/components/guarded-page";
import { Portrait } from "@/components/portrait";
import { api } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";
import { saveCase, savedCase } from "@/lib/case-progress";
import { cn } from "@/lib/cn";

const slides = [
  { id: "case1", label: "Case 01" },
  { id: "case2", label: "Case 02" },
  { id: "case3", label: "Case 03" },
  { id: "live", label: "Live Call" },
] as const;

function CaseOne({ username }: { username: string }) {
  const router = useRouter();
  const [sessionId, setSessionId] = useState(() => savedCase(username));
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // next.js keeps hidden pages alive, so refresh the buttons when leaving
  useLayoutEffect(() => () => {
    setStarting(false);
    setSessionId(savedCase(username));
  }, [username]);

  async function startCase() {
    setStarting(true);
    setError(null);
    try {
      const result = await api.POST("/sessions", { body: { case_id: "case1" } });
      if (result.data) {
        saveCase(username, result.data.id);
        router.push("/play/" + result.data.id);
        return;
      }
      if (result.response.status === 401) {
        router.replace("/login");
        return;
      }
      setError(apiErrorMessage(result.error, "Couldn’t start the investigation. Try again."));
    } catch {
      setError("Couldn’t reach RedFlag. Try again.");
    }
    setStarting(false);
  }

  return (
    <div>
      <div className="pixel ml-6 inline-block rounded-t-md bg-manila px-5 pt-2.5 pb-1.5 text-sm text-[#4a3d1f]">
        Case 01 · Nexora Media
      </div>
      <div className="rounded-sm rounded-tl-none bg-manila p-3 shadow-lifted sm:p-4">
        <article className="paper relative grid gap-8 bg-paper p-7 shadow-card sm:grid-cols-[minmax(0,1fr)_16rem] sm:p-12">
          <div>
            <h1 className="text-4xl tracking-tight sm:text-5xl">The Nexora job</h1>
            <div className="mt-6 max-w-[62ch] space-y-5 text-lg leading-relaxed">
              <p>
                Aina, a university student, saw an Instagram job ad from Nexora Media Sdn Bhd promising
                RM300–RM800 a day working from home. Her friend Danial shared the ad too. Aina signed up and
                paid money. Now the recruiter has stopped replying.
              </p>
            </div>
            <ol className="mt-5 max-w-[62ch] space-y-2 text-base leading-relaxed">
              {[
                ["Search", "Open Aina’s phone, laptop and papers. Some things are locked: look for clues."],
                ["Bag evidence", "Bag only what looks suspicious. Bagging something normal wastes 1 investigation point."],
                ["Interview", "Question Aina, Danial and Mira, and show them your evidence."],
                ["Tag red flags", "On the Evidence board, mark which warning sign each piece of evidence proves. Each tag uses 1 point; a wrong tag also takes 2 marks off your score."],
                ["Report", "Submit your case report when you’re ready."],
              ].map(([step, text], index) => (
                <li key={step} className="flex gap-3">
                  <span className="pixel grid size-7 shrink-0 place-items-center bg-[#3b2f17] text-xs text-manila">{index + 1}</span>
                  <span><strong>{step}.</strong> <span className="text-muted">{text}</span></span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm text-muted">You have 15 investigation points for the whole case.</p>
            <div className="mt-8 space-y-4">
              <ErrorText>{error}</ErrorText>
              <div className="flex flex-wrap gap-3">
                {sessionId && (
                  <Button disabled={starting} onClick={() => router.push("/play/" + sessionId)} className="min-h-13 px-6 text-base">
                    Continue investigation
                  </Button>
                )}
                <Button variant={sessionId ? "secondary" : "primary"} loading={starting} onClick={startCase} className="min-h-13 px-6 text-base">
                  {starting ? "Opening the case…" : sessionId ? "Start a new investigation" : "Open the case"}
                </Button>
              </div>
            </div>
          </div>
          <figure className="order-first w-52 rotate-2 self-start bg-[#f1e9d6] p-2.5 pb-3 ring-1 ring-black/10 shadow-card sm:order-none sm:w-64">
            <Portrait name="Aina" className="aspect-[4/5]" />
            <figcaption className="mt-2 text-center text-base text-[#3b372f]">Aina</figcaption>
          </figure>
        </article>
      </div>
    </div>
  );
}

function ComingSoon({ kind }: { kind: "case2" | "case3" | "live" }) {
  const live = kind === "live";
  return (
    <div className="pixel-panel grid min-h-[36rem] place-items-center p-10 text-center">
      <div className="space-y-6">
        <div className={cn("mx-auto grid size-28 place-items-center", live ? "motion-safe:animate-[ring_1.4s_steps(2)_infinite]" : "")}>
          {live ? (
            <PhoneIncoming aria-hidden="true" strokeWidth={1.5} className="size-24 text-[#7fe0a0]" />
          ) : (
            <LockKeyhole aria-hidden="true" strokeWidth={1.5} className="size-24 text-manila" />
          )}
        </div>
        <h2 className="pixel chroma text-4xl text-[#ffe9e4] sm:text-6xl">{live ? "Live Call" : kind === "case2" ? "Case 02" : "Case 03"}</h2>
        <p className="pixel text-2xl text-lamp motion-safe:animate-[blink-window_2.4s_steps(1)_infinite] sm:text-3xl">Coming soon</p>
        <p className="mx-auto max-w-md text-lg text-[#d9ccb3]">
          {live
            ? "Your phone rings. A scammer is on the line, talking to you by voice. Can you spot the tricks before you hang up?"
            : "A new scam, new people, new evidence. Finish Case 01 while you wait."}
        </p>
      </div>
    </div>
  );
}

function Briefing({ username }: { username: string }) {
  const reduceMotion = useReducedMotion();
  const [[index, direction], setPage] = useState<[number, number]>([0, 0]);
  const slide = slides[index];

  function go(step: number) {
    setPage(([current]) => [Math.min(slides.length - 1, Math.max(0, current + step)), step]);
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <section aria-roledescription="carousel" aria-label="Cases" className="relative z-10 mx-auto grid min-h-[calc(100dvh-12rem)] max-w-6xl content-center gap-6">
      <div className="flex items-center gap-3 sm:gap-6">
        <button
          type="button"
          aria-label="Previous case"
          disabled={index === 0}
          onClick={() => go(-1)}
          className="pixel-btn grid size-14 shrink-0 place-items-center bg-[#3a3027] text-[#f3ead8] disabled:opacity-30"
        >
          <ChevronLeft aria-hidden="true" className="size-7" />
        </button>
        <div className="relative min-w-0 flex-1 overflow-hidden p-1">
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.div
              key={slide.id}
              custom={direction}
              initial={reduceMotion ? false : { x: direction >= 0 ? "60%" : "-60%", opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { x: direction >= 0 ? "-60%" : "60%", opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              drag={reduceMotion ? false : "x"}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.25}
              onDragEnd={(_, info) => { if (info.offset.x < -80) go(1); else if (info.offset.x > 80) go(-1); }}
              role="group"
              aria-roledescription="slide"
              aria-label={`${slide.label}, ${index + 1} of ${slides.length}`}
            >
              {slide.id === "case1" ? <CaseOne username={username} /> : <ComingSoon kind={slide.id} />}
            </motion.div>
          </AnimatePresence>
        </div>
        <button
          type="button"
          aria-label="Next case"
          disabled={index === slides.length - 1}
          onClick={() => go(1)}
          className="pixel-btn grid size-14 shrink-0 place-items-center bg-[#3a3027] text-[#f3ead8] disabled:opacity-30"
        >
          <ChevronRight aria-hidden="true" className="size-7" />
        </button>
      </div>
      <div role="tablist" aria-label="Choose a case" className="flex justify-center gap-2">
        {slides.map((item, position) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={position === index}
            onClick={() => setPage([position, position > index ? 1 : -1])}
            className={cn(
              "pixel min-h-10 px-3 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lamp",
              position === index ? "bg-manila text-[#3b2f17]" : "bg-black/50 text-[#cfc3ad] hover:bg-black/70",
            )}
          >
            {item.label}
            {item.id !== "case1" && <span className="sr-only"> (coming soon)</span>}
          </button>
        ))}
      </div>
    </section>
  );
}

export default function BriefingPage() {
  return <GuardedPage>{(user) => <Briefing key={user.username} username={user.username} />}</GuardedPage>;
}
