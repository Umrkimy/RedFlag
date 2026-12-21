"use client";

import { Archive, Check, Laptop, Smartphone } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { CaseSkeleton } from "@/components/case-skeleton";
import { ErrorText } from "@/components/error-text";
import { EvidenceBoard } from "@/components/evidence-board";
import { EvidenceViewer, type Evidence } from "@/components/evidence-viewer";
import { GuardedPage } from "@/components/guarded-page";
import { InterviewPanel } from "@/components/interview-panel";
import { LoadFeedback } from "@/components/load-feedback";
import { api, type Schemas } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";
import { useCaseRoutes } from "@/lib/case-routes";
import { cn } from "@/lib/cn";
import { useApiData } from "@/lib/use-api-data";

type Location = Schemas["ExploreRequest"]["location"];
const locations = [
  { id: "aina_phone", label: "Aina’s phone", Icon: Smartphone },
  { id: "aina_laptop", label: "Aina’s laptop", Icon: Laptop },
  { id: "desk", label: "Aina’s desk", Icon: Archive },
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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searching, setSearching] = useState<Location | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("Explore");
  const reduceMotion = useReducedMotion();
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
        <div>
          <p className="font-mono text-sm text-red">CASE 01</p>
          <h1 className="text-2xl font-semibold">Job scam investigation</h1>
        </div>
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
            <Card className={cn("min-w-0 space-y-4 p-4 sm:p-5 lg:block", tab !== "Explore" && "hidden")}>
              <h2 className="text-lg font-semibold">Locations</h2>
              <div className="space-y-2">
                {locations.map(({ id, label, Icon }) => (
                  <Button
                    key={id}
                    variant="secondary"
                    className="w-full justify-start text-left"
                    loading={searching === id}
                    disabled={searching !== null}
                    onClick={() => void explore(id)}
                  >
                    {searching !== id && <Icon aria-hidden="true" className="size-4 shrink-0" />}
                    {label}
                    {searched.includes(id) && <Check aria-label="Searched" className="ml-auto size-4 shrink-0 text-green" />}
                  </Button>
                ))}
              </div>
              <ErrorText>{error}</ErrorText>
              <h2 className="border-t border-line pt-4 text-lg font-semibold">Collected evidence</h2>
              {evidence.length === 0 && <p className="text-sm text-muted">Search a location to find evidence.</p>}
              <ul className="space-y-1">
                <AnimatePresence initial={false}>
                  {evidence.map((item) => (
                    <motion.li key={item.id} initial={reduceMotion ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}>
                      <Button
                        variant={selected?.id === item.id ? "secondary" : "ghost"}
                        className="w-full justify-start text-left"
                        aria-pressed={selected?.id === item.id}
                        onClick={() => { setSelectedId(item.id); setTab("Evidence"); }}
                      >
                        {item.title}
                      </Button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </Card>
            <div className={cn("min-w-0 lg:block", tab !== "Evidence" && "hidden")}>
              <EvidenceViewer evidence={selected} />
            </div>
            <div className={cn("min-w-0 lg:block", tab !== "Interview" && "hidden")}>
              <InterviewPanel sessionId={sessionId} evidence={evidence} />
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export default function InvestigationPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  return <GuardedPage>{() => <Investigation key={sessionId} sessionId={sessionId} />}</GuardedPage>;
}
