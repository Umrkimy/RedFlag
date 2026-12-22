"use client";

import { Check } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/button";
import { CaseSkeleton } from "@/components/case-skeleton";
import { ErrorText } from "@/components/error-text";
import { EvidenceBoard } from "@/components/evidence-board";
import { EvidenceViewer, type Evidence } from "@/components/evidence-viewer";
import { GuardedPage } from "@/components/guarded-page";
import { InterviewPanel } from "@/components/interview-panel";
import { LoadFeedback } from "@/components/load-feedback";
import { locationArt } from "@/components/location-art";
import { Toast, type Notice } from "@/components/toast";
import { api, type Schemas } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";
import { useCaseRoutes } from "@/lib/case-routes";
import { cn } from "@/lib/cn";
import { useApiData } from "@/lib/use-api-data";

type Location = Schemas["ExploreRequest"]["location"];
const locations = [
  { id: "aina_phone", label: "Aina’s phone" },
  { id: "aina_laptop", label: "Aina’s laptop" },
  { id: "desk", label: "Aina’s desk" },
] as const;
const tabs = ["Explore", "Evidence", "Interview", "Board"] as const;
type Tab = (typeof tabs)[number];

function readLocations(key: string): Location[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(saved) ? locations.map(({ id }) => id).filter((id) => saved.includes(id)) : [];
  } catch {
    return [];
  }
}

function Investigation({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const { casePath, redirectFor } = useCaseRoutes(sessionId);
  const storageKey = "redflag_searched_" + sessionId;
  const loadEvidence = useCallback((signal: AbortSignal) => api.GET("/sessions/{session_id}/evidence", {
    params: { path: { session_id: sessionId } },
    signal,
  }), [sessionId]);
  const collected = useApiData(loadEvidence, "Couldn’t load the evidence. Try again.");
  const loadBoard = useCallback((signal: AbortSignal) => api.GET("/sessions/{session_id}/board", {
    params: { path: { session_id: sessionId } },
    signal,
  }), [sessionId]);
  const board = useApiData(loadBoard, "Couldn’t load the evidence board. Try again.");
  const [updatedBoard, setUpdatedBoard] = useState<Schemas["BoardOut"] | null>(null);
  const boardState = updatedBoard ?? board.data;
  const [searched, setSearched] = useState(() => readLocations(storageKey));
  const [discoveries, setDiscoveries] = useState<Evidence[]>([]);
  const [batch, setBatch] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searching, setSearching] = useState<Location | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("Explore");
  const reduceMotion = useReducedMotion();
  const [notice, setNotice] = useState<Notice | null>(null);
  const clearNotice = useCallback(() => setNotice(null), []);
  const notify = useCallback((text: string, tone?: Notice["tone"]) => setNotice({ id: Date.now(), text, tone }), []);
  const evidence = [...new Map([...(collected.data ?? []), ...discoveries].map((item) => [item.id, item])).values()];
  const selected = evidence.find((item) => item.id === selectedId) ?? evidence[0];

  useEffect(() => {
    if (collected.status === 409 || boardState?.finished) router.replace(casePath + "/result");
  }, [boardState?.finished, casePath, collected.status, router]);

  async function explore(location: Location) {
    setSearching(location);
    setError(null);
    try {
      const result = await api.POST("/sessions/{session_id}/explore", {
        params: { path: { session_id: sessionId } },
        body: { location },
      });
      if (result.data) {
        const nextSearched = [...new Set([...searched, location])];
        setSearched(nextSearched);
        try {
          localStorage.setItem(storageKey, JSON.stringify(nextSearched));
        } catch {
          // Keep the search state for this visit if storage is disabled.
        }
        const items = result.data;
        const known = new Set(evidence.map(({ id }) => id));
        const freshIds = items.filter(({ id }) => !known.has(id)).map(({ id }) => id);
        const fresh = freshIds.length;
        setBatch(freshIds);
        const place = locations.find(({ id }) => id === location)?.label ?? "this location";
        notify(fresh ? `Found ${fresh} new ${fresh === 1 ? "item" : "items"} on ${place}` : `Nothing new on ${place}`);
        setDiscoveries((previous) => [...new Map([...previous, ...items].map((item) => [item.id, item])).values()]);
      } else if (!redirectFor(result.response, result.error)) {
        setError(apiErrorMessage(result.error, "Couldn’t search this location. Try again."));
      }
    } catch {
      setError("Couldn’t reach RedFlag. Try again.");
    } finally {
      setSearching(null);
    }
  }

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl tracking-tight">The Nexora job</h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" aria-pressed={tab === "Board"} onClick={() => setTab(tab === "Board" ? "Explore" : "Board")}>
            {tab === "Board" ? "Back to investigation" : "Evidence board"}
          </Button>
          <Button onClick={() => router.push(casePath + "/report")}>Submit report</Button>
        </div>
      </header>
      {collected.loading
        ? <CaseSkeleton message="Loading collected evidence…" panels={3} />
        : <LoadFeedback {...collected} message="Loading collected evidence…" />}
      {collected.data && (
        <>
          <nav aria-label="Investigation views" className="grid grid-cols-4 gap-1 lg:hidden">
            {tabs.map((view) => (
              <Button key={view} className="px-1" variant={tab === view ? "primary" : "secondary"} aria-pressed={tab === view} onClick={() => setTab(view)}>
                {view}
              </Button>
            ))}
          </nav>
          {tab === "Board" && (
            <>
              {board.loading
                ? <CaseSkeleton message="Loading the evidence board…" />
                : <LoadFeedback {...board} message="Loading the evidence board…" />}
              {boardState && <EvidenceBoard sessionId={sessionId} board={boardState} evidence={evidence} onChange={setUpdatedBoard} />}
            </>
          )}
          <div className={cn("grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.65fr)_minmax(0,1.3fr)]", tab === "Board" && "hidden")}>
            <div className={cn("min-w-0 space-y-5 lg:block", tab !== "Explore" && "hidden")}>
              <h2 className="text-xl">Search Aina’s things</h2>
              <ul className="grid grid-cols-3 gap-2 lg:grid-cols-1">
                {locations.map(({ id, label }) => {
                  const Art = locationArt[id];
                  const done = searched.includes(id);
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        disabled={searching !== null}
                        aria-busy={searching === id || undefined}
                        onClick={() => void explore(id)}
                        className="group flex w-full flex-col items-center gap-1 rounded-sm border border-line/60 bg-[#1b1e24] p-2 text-center transition-colors hover:border-lamp/60 hover:bg-[#23272e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red disabled:cursor-wait lg:flex-row lg:gap-3 lg:text-left"
                      >
                        <span className={cn("block h-16 w-24 shrink-0 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 lg:h-14 lg:w-20", searching === id && "motion-safe:animate-pulse")}>
                          <Art />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold">{label}</span>
                          <span className="flex items-center justify-center gap-1 text-xs text-muted lg:justify-start">
                            {searching === id ? "Searching…" : done ? <><Check aria-hidden="true" className="size-3.5 text-[#7fbf95]" /> Searched</> : "Not searched"}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <ErrorText>{error}</ErrorText>
              <div>
                <h2 className="flex items-baseline justify-between text-xl">
                  Evidence
                  <span className="font-mono text-sm font-normal text-muted tabular">{evidence.length} found</span>
                </h2>
                {evidence.length === 0 && <p className="mt-2 text-sm text-muted">Search a location to find evidence.</p>}
                <ul className="mt-3 space-y-1.5">
                  <AnimatePresence initial={false}>
                    {evidence.map((item, index) => {
                      const active = selected?.id === item.id;
                      const order = batch.indexOf(item.id);
                      return (
                        <motion.li
                          key={item.id}
                          initial={reduceMotion ? false : { opacity: 0, x: -14, rotate: -1 }}
                          animate={{ opacity: 1, x: 0, rotate: 0 }}
                          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: order >= 0 ? order * 0.14 : 0 }}
                        >
                          <button
                            type="button"
                            aria-pressed={active}
                            onClick={() => { setSelectedId(item.id); setTab("Evidence"); }}
                            className={cn(
                              "paper flex min-h-11 w-full items-center gap-2 rounded-sm bg-paper px-3 py-2 text-left text-sm shadow-card transition-transform duration-200 ease-out hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red",
                              active && "translate-x-1 ring-2 ring-red",
                            )}
                          >
                            <span className="font-mono text-xs text-muted tabular">{String(index + 1).padStart(2, "0")}</span>
                            <span className="min-w-0 truncate">{item.title}</span>
                          </button>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              </div>
            </div>
            <div className={cn("min-w-0 lg:block", tab !== "Evidence" && "hidden")}>
              <EvidenceViewer evidence={selected} />
            </div>
            <div className={cn("min-w-0 lg:block", tab !== "Interview" && "hidden")}>
              <InterviewPanel sessionId={sessionId} evidence={evidence} onNotice={notify} />
            </div>
          </div>
        </>
      )}
      <Toast notice={notice} onDone={clearNotice} />
    </section>
  );
}

export default function InvestigationPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  return <GuardedPage>{() => <Investigation key={sessionId} sessionId={sessionId} />}</GuardedPage>;
}
