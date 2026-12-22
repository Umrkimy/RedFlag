"use client";

import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, CircleHelp, FileStack, Lightbulb, Paperclip, Pin as PinIcon, Send, Users, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { DeskLamp } from "@/components/ambient/desk-lamp";
import { Weather } from "@/components/ambient/weather";
import { Button } from "@/components/button";
import { CaseSkeleton } from "@/components/case-skeleton";
import { DeskWindow } from "@/components/desk/desk-window";
import { EVIDENCE_DRAG, InterviewScene, type Pin } from "@/components/desk/interview-room";
import { Laptop } from "@/components/desk/laptop";
import { Papers } from "@/components/desk/papers";
import { Phone } from "@/components/desk/phone";
import { ErrorText } from "@/components/error-text";
import { EvidenceBoard } from "@/components/evidence-board";
import { EvidenceContent, type Evidence } from "@/components/evidence-viewer";
import { GuardedPage } from "@/components/guarded-page";
import { LoadFeedback } from "@/components/load-feedback";
import { locationArt } from "@/components/location-art";
import { Toast, type Notice } from "@/components/toast";
import { Tutorial, type TourStep } from "@/components/tutorial";
import { api, type Schemas } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";
import { useCaseRoutes } from "@/lib/case-routes";
import { cn } from "@/lib/cn";
import { phoneApps, type Spot } from "@/lib/desk-data";
import { useApiData } from "@/lib/use-api-data";
import { useStored } from "@/lib/use-stored";

const tour: TourStep[] = [
  { target: "desk", title: "This is Aina’s desk", text: "Aina lost money to a job offer. Open her phone, laptop and papers to look for clues." },
  { target: "tray", title: "Bag the evidence", text: "When something looks like part of the scam, bag it. It goes into your tray. Normal stuff is not evidence, and a wrong bag costs 1 investigation point." },
  { target: "interview", title: "Interview people", text: "Talk to Aina, Danial and Mira. Show them evidence to catch their lies. You have a limited number of questions." },
  { target: "board", title: "Tag red flags", text: "On the Evidence board, tag each piece of evidence with the red flag it proves. You need at least 3 tags to submit your report." },
  { target: "hint", title: "Stuck?", text: "The Hint button tells you where to look next. When you’re ready, press Submit report." },
];

type Location = Schemas["ExploreRequest"]["location"];
type WindowId = "phone" | "laptop" | "papers" | "evidence" | "notebook";

const layout: Record<WindowId, { x: number; y: number; width: number; height: number; minWidth: number; minHeight: number; keepRatio?: boolean; title: string }> = {
  phone: { x: 24, y: 128, width: 330, height: 690, minWidth: 260, minHeight: 540, keepRatio: true, title: "Aina’s phone" },
  laptop: { x: 200, y: 140, width: 620, height: 500, minWidth: 440, minHeight: 360, title: "Aina’s laptop" },
  papers: { x: 140, y: 170, width: 560, height: 480, minWidth: 360, minHeight: 320, title: "Papers on Aina’s desk" },
  evidence: { x: 380, y: 120, width: 440, height: 520, minWidth: 300, minHeight: 240, title: "Evidence" },
  notebook: { x: 300, y: 200, width: 400, height: 480, minWidth: 300, minHeight: 260, title: "Notebook" },
};

function startBox(id: WindowId, order: number) {
  const { width, height } = layout[id];
  const x = layout[id].x + order * 28;
  const y = layout[id].y + order * 24;
  const scale = typeof window !== "undefined" && window.innerWidth >= 1800 ? 1.3 : 1;
  return { x, y, width: Math.round(width * scale), height: Math.round(height * scale) };
}

const props: { id: "phone" | "laptop" | "papers"; label: string; art: keyof typeof locationArt }[] = [
  { id: "phone", label: "Phone", art: "aina_phone" },
  { id: "laptop", label: "Laptop", art: "aina_laptop" },
  { id: "papers", label: "Papers", art: "desk" },
];

function subscribeWide(callback: () => void) {
  const query = window.matchMedia("(min-width: 1024px)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function useWide() {
  return useSyncExternalStore(subscribeWide, () => window.matchMedia("(min-width: 1024px)").matches, () => true);
}

function Investigation({ sessionId, username }: { sessionId: string; username: string }) {
  const router = useRouter();
  const { casePath, redirectFor } = useCaseRoutes(sessionId);
  const wide = useWide();
  const reduceMotion = useReducedMotion();
  const desk = useRef<HTMLDivElement>(null);
  const key = (name: string) => `redflag_${name}_${sessionId}`;

  const loadEvidence = useCallback((signal: AbortSignal) => api.GET("/sessions/{session_id}/evidence", {
    params: { path: { session_id: sessionId } }, signal,
  }), [sessionId]);
  const collected = useApiData(["evidence", sessionId], loadEvidence, "Couldn’t load the evidence. Try again.");
  const loadBoard = useCallback((signal: AbortSignal) => api.GET("/sessions/{session_id}/board", {
    params: { path: { session_id: sessionId } }, signal,
  }), [sessionId]);
  const board = useApiData(["board", sessionId], loadBoard, "Couldn’t load the evidence board. Try again.");
  const queryClient = useQueryClient();
  const boardState = board.data;
  const tagCount = boardState?.tags.length ?? 0;
  const minTags = boardState?.min_tags ?? 3;
  const canReport = tagCount >= minTags;

  const [discoveries, setDiscoveries] = useState<Evidence[]>([]);
  const [spotItems, setSpotItems] = useState<Record<string, Evidence[]>>({});
  const [lockedSpots, setLockedSpots] = useState<Spot[]>([]);
  const [misbagged, setMisbagged] = useStored<string[]>(key("misbag"), []);
  const [openedApps, setOpenedApps] = useStored<Spot[]>(key("apps"), []);
  const [read, setRead] = useStored<string[]>(key("read"), []);
  const [laptopCode, setLaptopCode] = useStored<string | null>(key("laptop"), null);
  const [pins, setPins] = useStored<Pin[]>(key("pins"), []);
  const [theory, setTheory] = useStored<string>(key("theory"), "");
  const [windows, setWindows] = useState<Partial<Record<WindowId, number>>>({});
  const [topZ, setTopZ] = useState(10);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [trayChoice, setTrayChoice] = useState<boolean | null>(null);
  const trayOpen = trayChoice ?? wide;
  const [roomOpen, setRoomOpen] = useState(false);
  const [showBoard, setShowBoard] = useState(useSearchParams().get("board") === "1");
  const [hintOpen, setHintOpen] = useState(false);
  const [tourRun, setTourRun] = useState(0);
  const [loadingSpot, setLoadingSpot] = useState<Spot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const clearNotice = useCallback(() => setNotice(null), []);
  const notify = useCallback((text: string, tone?: Notice["tone"]) => setNotice({ id: Date.now(), text, tone }), []);

  const evidence = [...new Map([...(collected.data ?? []), ...discoveries].map((item) => [item.id, item])).values()];
  const selected = evidence.find(({ id }) => id === selectedId);
  const bagged = evidence.map(({ id }) => id);
  const bagging = { bagged, misbagged, onBag: bag };

  useEffect(() => {
    if (collected.status === 409 || boardState?.finished) router.replace(casePath + "/result");
  }, [boardState?.finished, casePath, collected.status, router]);

  function focusWindow(id: WindowId) {
    setTopZ((z) => z + 1);
    setWindows((previous) => ({ ...previous, [id]: topZ + 1 }));
    if (!wide && !(id in windows)) {
      requestAnimationFrame(() => document.getElementById("window-" + id)?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }));
    }
  }

  function closeWindow(id: WindowId) {
    setWindows((previous) => {
      const next = { ...previous };
      delete next[id];
      return next;
    });
  }

  async function explore(location: Location, spot?: Spot, code?: string): Promise<boolean> {
    setError(null);
    try {
      const result = await api.POST("/sessions/{session_id}/explore", {
        params: { path: { session_id: sessionId } },
        body: { location, spot, code },
      });
      if (result.data) {
        const found = result.data;
        setSpotItems((previous) => {
          const next = { ...previous };
          if (spot) next[spot] = found.filter((item) => item.spot === spot);
          else for (const item of found) next[item.spot] = [...(next[item.spot] ?? []).filter(({ id }) => id !== item.id), item];
          return next;
        });
        if (spot) setLockedSpots((previous) => previous.filter((entry) => entry !== spot));
        return true;
      }
      if (result.response.status === 403) {
        if (spot) setLockedSpots((previous) => [...new Set([...previous, spot])]);
        return false;
      }
      if (!redirectFor(result.response, result.error)) setError(apiErrorMessage(result.error, "Couldn’t search there. Try again."));
    } catch {
      setError("Couldn’t reach RedFlag. Try again.");
    }
    return false;
  }

  async function openApp(spot: Spot) {
    setLoadingSpot(spot);
    if (await explore("aina_phone", spot)) setOpenedApps((previous) => [...new Set([...previous, spot])]);
    setLoadingSpot(null);
  }

  async function unlockSpot(spot: Spot, code: string) {
    const ok = await explore("aina_phone", spot, code);
    if (ok) {
      setOpenedApps((previous) => [...new Set([...previous, spot])]);
      notify(phoneApps.find((entry) => entry.spot === spot)?.label + " unlocked");
    }
    return ok;
  }

  function openProp(id: "phone" | "laptop" | "papers") {
    focusWindow(id);
    if (id === "papers") {
      void explore("desk").then((ok) => { if (ok) setOpenedApps((previous) => [...new Set([...previous, "papers" as Spot])]); });
    }
    if (id === "laptop" && laptopCode) void explore("aina_laptop");
  }

  async function unlock(code: string) {
    const ok = await explore("aina_laptop", undefined, code);
    if (ok) {
      setLaptopCode(code);
      notify("Laptop unlocked");
    }
    return ok;
  }

  async function search(query: string): Promise<Evidence[] | null> {
    try {
      const result = await api.POST("/sessions/{session_id}/search", {
        params: { path: { session_id: sessionId } },
        body: { query },
      });
      if (result.data) {
        const found = result.data;
        if (found.length) setSpotItems((previous) => ({ ...previous, browser: [...(previous.browser ?? []).filter(({ id }) => !found.some((hit) => hit.id === id)), ...found] }));
        return found;
      }
      if (!redirectFor(result.response, result.error)) setError(apiErrorMessage(result.error, "Couldn’t search. Try again."));
    } catch {
      setError("Couldn’t reach RedFlag. Try again.");
    }
    return null;
  }

  async function bag(item: Evidence) {
    try {
      const result = await api.POST("/sessions/{session_id}/collect", {
        params: { path: { session_id: sessionId } },
        body: { evidence_id: item.id },
      });
      if (result.data) {
        if (result.data.correct) {
          setDiscoveries((previous) => [...previous.filter(({ id }) => id !== item.id), item]);
          notify("Bagged: " + item.title);
        } else {
          setMisbagged((previous) => [...new Set([...previous, item.id])]);
          notify("Not evidence: nothing suspicious there. −1 investigation point", "break");
        }
        void queryClient.invalidateQueries({ queryKey: ["board", sessionId] });
        return;
      }
      if (!redirectFor(result.response, result.error)) setError(apiErrorMessage(result.error, "Couldn’t bag that. Try again."));
    } catch {
      setError("Couldn’t reach RedFlag. Try again.");
    }
  }

  function markRead(item: Evidence) {
    setRead((previous) => (previous.includes(item.id) ? previous : [...previous, item.id]));
  }

  function showEvidence(item: Evidence) {
    setSelectedId(item.id);
    markRead(item);
    focusWindow("evidence");
  }

  function pin(next: Pin) {
    setPins((previous) => [...previous, next]);
    notify("Pinned to your notebook");
  }

  const has = (id: string) => bagged.includes(id);
  const hints: [boolean, string][] = [
    [openedApps.length === 0, "Start with Aina’s phone. Open her apps and read everything carefully."],
    [!openedApps.includes("whatsapp"), "Open WhatsApp on her phone. Who was Aina talking to about the job?"],
    [bagged.length === 0, "Not everything is evidence. Bag only things that look like part of the scam: asking for money, pressure, or secrets."],
    [!openedApps.includes("telegram"), "The Telegram group is private. The recruiter gave Aina an invite code. Read the WhatsApp chat again."],
    [!laptopCode, "Her laptop password is something only Aina would know. Look at the papers on her desk."],
    [!openedApps.includes("bank"), "The bank app wants a 6-digit PIN. Her student ID card has a long number on it."],
    [!has("ev_ssm_search"), "Is Nexora Media a real company? Search for it in Safari on her laptop."],
    [has("ev_payout_history") && !has("ev_vip_upgrade_receipt"), "Mira says she earns a lot. Show her the Telegram withdrawal records in the Interview room, then check Photos again."],
    [!has("ev_payout_history"), "Look inside the Telegram group. Do the members really earn what they claim?"],
    [!canReport, `Open the Evidence board and tag each piece of evidence with the red flag it proves. You need at least ${minTags} tags to submit.`],
  ];
  const hint = hints.find(([needed]) => needed)?.[1] ?? "You have the key evidence. Interview everyone, tag the red flags, then submit your report.";

  const appsLeft = phoneApps.filter(({ spot }) => !openedApps.includes(spot)).length;
  const status: Record<string, string> = {
    phone: appsLeft ? `${appsLeft} apps not opened` : "All apps checked",
    laptop: laptopCode ? "Unlocked" : "Locked",
    papers: openedApps.includes("papers") ? "Searched" : "Not searched",
  };

  const windowBody: Record<WindowId, () => ReactNode> = {
    phone: () => (
      <div className="h-full bg-[#17120e] p-4">
        <Phone spotItems={spotItems} locked={lockedSpots} opened={openedApps} read={read} loadingSpot={loadingSpot} onOpenApp={(spot) => void openApp(spot)} onUnlock={unlockSpot} onRead={markRead} {...bagging} />
      </div>
    ),
    laptop: () => (
      <div className="h-full bg-[radial-gradient(ellipse_at_50%_0%,#3a3b40,#1c1d20_70%)] p-4">
        <Laptop unlocked={Boolean(laptopCode)} pages={spotItems.browser ?? []} read={read} onUnlock={unlock} onSearch={search} onRead={markRead} {...bagging} />
      </div>
    ),
    papers: () => <Papers papers={spotItems.papers ?? []} read={read} onRead={markRead} {...bagging} />,
    evidence: () => (
      <div className="paper min-h-full bg-paper p-4">
        {selected ? (
          <>
            <h3 className="mb-3 font-serif text-lg font-semibold">{selected.title}</h3>
            <EvidenceContent evidence={selected} />
          </>
        ) : <p className="text-sm text-muted">Pick something from your evidence list.</p>}
      </div>
    ),
    notebook: () => (
      <div className="paper space-y-4 min-h-full bg-[repeating-linear-gradient(#e9dfc8_0_27px,#cdbf9f_27px_28px)] p-4">
        <section>
          <h3 className="font-serif text-lg font-semibold">Pinned statements</h3>
          {pins.length === 0 && <p className="text-sm text-muted">Pin what people say in interviews to compare their stories.</p>}
          <ul className="mt-2 space-y-2">
            {pins.map((entry, index) => (
              <li key={index} className="flex items-start gap-2 text-sm">
                <p className="flex-1"><span className="font-semibold">{entry.who}:</span> “{entry.text}”</p>
                <button
                  type="button"
                  aria-label={"Remove pin from " + entry.who}
                  onClick={() => setPins((previous) => previous.filter((_, i) => i !== index))}
                  className="grid size-8 shrink-0 place-items-center rounded-sm hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-red"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <label htmlFor="theory" className="font-serif text-lg font-semibold">My theory</label>
          <textarea
            id="theory"
            rows={4}
            value={theory}
            onChange={(event) => setTheory(event.target.value)}
            placeholder="Who is lying? What doesn’t add up?"
            className="mt-1 w-full resize-y rounded-sm border border-line bg-white/60 p-2 text-sm focus-visible:outline-2 focus-visible:outline-red"
          />
        </section>
      </div>
    ),
  };

  const openIds = (Object.keys(windows) as WindowId[]).sort((a, b) => (windows[a] ?? 0) - (windows[b] ?? 0));

  return (
    <section className="space-y-4">
      <header className="relative flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-3 text-2xl tracking-tight sm:text-3xl">
          <span className="pixel rounded-sm bg-manila px-2 py-1 text-xs text-[#4a3d1f]">Case 01</span>
          <span className="pixel chroma text-[#ffe9e4]">The Nexora job</span>
        </h1>
        <div className="flex flex-wrap gap-2">
          <Button data-tour="tray" variant="secondary" aria-pressed={trayOpen} onClick={() => setTrayChoice(!trayOpen)}>
            <FileStack aria-hidden="true" className="size-4" /> Tray <span className="font-mono tabular">{evidence.length}</span>
          </Button>
          <Button data-tour="hint" variant="secondary" aria-expanded={hintOpen} onClick={() => setHintOpen(!hintOpen)}>
            <Lightbulb aria-hidden="true" className="size-4" /> Hint
          </Button>
          <Button variant="secondary" onClick={() => setTourRun((run) => run + 1)}>
            <CircleHelp aria-hidden="true" className="size-4" /> Tour
          </Button>
          <span aria-hidden="true" className="mx-1 hidden w-px self-stretch bg-line sm:block" />
          <Button data-tour="interview" variant="secondary" aria-haspopup="dialog" onClick={() => setRoomOpen(true)} className="bg-[#2d5f8a] text-white">
            <Users aria-hidden="true" className="size-4" /> Interview
          </Button>
          <Button variant="secondary" aria-pressed={"notebook" in windows} className="bg-[#3f6e4a] text-white" onClick={() => ("notebook" in windows ? closeWindow("notebook") : focusWindow("notebook"))}>
            <BookOpen aria-hidden="true" className="size-4" /> Notebook
          </Button>
          <Button data-tour="board" variant="secondary" aria-pressed={showBoard} onClick={() => { setShowBoard(!showBoard); setTourRun(0); }} className="bg-manila text-[#3a2f17]">
            <PinIcon aria-hidden="true" className="size-4" /> {showBoard ? "Back to the desk" : "Evidence board"}
          </Button>
          <Button disabled={!canReport} aria-describedby={canReport ? undefined : "report-needs-tags"} onClick={() => router.push(casePath + "/report")}>
            <Send aria-hidden="true" className="size-4" /> Submit report
          </Button>
        </div>
        {boardState && !canReport && (
          <div id="report-needs-tags" className="flex w-full flex-wrap items-center justify-end gap-3 text-sm text-muted">
            <p>Tag at least {minTags} red flags on the Evidence board first <span className="font-mono tabular">({tagCount}/{minTags})</span></p>
            {!showBoard && <Button variant="ghost" onClick={() => { setShowBoard(true); setTourRun(0); }}>Open Evidence board</Button>}
          </div>
        )}
        <AnimatePresence>
          {hintOpen && (
            <motion.div
              role="status"
              initial={reduceMotion ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="pixel-panel absolute top-full right-0 z-30 mt-2 flex w-[min(26rem,90vw)] items-start gap-3 p-5"
            >
              <Lightbulb aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-lamp" />
              <p className="flex-1 text-base leading-relaxed">{hint}</p>
              <button type="button" aria-label="Close hint" onClick={() => setHintOpen(false)} className="grid size-8 shrink-0 place-items-center hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-lamp">
                <X aria-hidden="true" className="size-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      {collected.loading ? <CaseSkeleton message="Loading collected evidence…" panels={3} /> : <LoadFeedback {...collected} message="Loading collected evidence…" />}
      <ErrorText>{error}</ErrorText>
      {collected.data && showBoard && (
        <>
          {board.loading ? <CaseSkeleton message="Loading the evidence board…" /> : <LoadFeedback {...board} message="Loading the evidence board…" />}
          {boardState && <EvidenceBoard sessionId={sessionId} board={boardState} evidence={evidence} onChange={(next) => queryClient.setQueryData(["board", sessionId], next)} />}
        </>
      )}
      {collected.data && (
        <div className={cn("flex flex-col gap-3 lg:flex-row lg:items-stretch", showBoard && "hidden")}>
          <AnimatePresence initial={false}>
            {trayOpen && (
              <motion.aside
                key="tray"
                aria-label="Evidence collected"
                initial={reduceMotion ? false : { opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -20 }}
                className="shrink-0 rounded-md border border-line/70 bg-[#1c1712] p-3 lg:w-60 2xl:w-72"
              >
                <h2 className="text-lg">Evidence</h2>
                <p className="mb-3 text-xs text-muted">Click to read. Show them to people in the Interview room.</p>
                {evidence.length === 0 && <p className="text-sm text-muted">Open Aina’s things and bag anything suspicious.</p>}
                <ul className="space-y-1.5">
                  <AnimatePresence initial={false}>
                    {evidence.map((item) => (
                      <motion.li key={item.id} initial={reduceMotion ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
                        <button
                          type="button"
                          draggable
                          onDragStart={(event) => {
                            event.dataTransfer.setData(EVIDENCE_DRAG, item.id);
                            event.dataTransfer.effectAllowed = "copy";
                          }}
                          onClick={() => showEvidence(item)}
                          className={cn(
                            "flex min-h-11 w-full cursor-grab items-start gap-2 rounded-sm bg-soft px-2.5 py-2 text-left text-sm shadow-card transition-[transform,background-color] hover:bg-[#3a3027] duration-200 ease-out hover:translate-x-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red active:cursor-grabbing",
                            selectedId === item.id && "evidence" in windows && "ring-2 ring-red",
                          )}
                        >
                          <Paperclip aria-hidden="true" className="mt-0.5 size-4 shrink-0 -rotate-12 text-manila-edge" />
                          <span className="line-clamp-2 min-w-0 flex-1">{item.title}</span>
                          {!read.includes(item.id) && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-red"><span className="sr-only">Not read</span></span>}
                        </button>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </motion.aside>
            )}
          </AnimatePresence>
          <div
            ref={desk}
            data-tour="desk"
            className="desk-area desk-wood relative min-w-0 flex-1 overflow-hidden rounded-md p-4 lg:min-h-[max(46rem,calc(100dvh-10rem))]"
          >
            <DeskLamp />
            <Weather dust={60} className="absolute inset-0 size-full" />
            <ul aria-label="Aina’s things" className="relative z-0 flex flex-wrap gap-3">
              {props.map(({ id, label, art }) => {
                const Art = locationArt[art];
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => openProp(id)}
                      aria-pressed={id in windows}
                      className="group relative flex w-36 flex-col items-center rounded-sm p-2 text-center transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red aria-pressed:bg-white/5"
                    >
                      {id === "phone" && openedApps.length === 0 && openIds.length === 0 && (
                        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-sm ring-2 ring-lamp/70 motion-safe:animate-pulse" />
                      )}
                      <span className="block h-20 w-32 transition-transform duration-300 ease-out group-hover:-translate-y-1"><Art /></span>
                      <span className="text-sm font-semibold">{label}</span>
                      <span className="text-xs text-muted">{status[id]}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {openIds.length === 0 && (
              <p className="pointer-events-none absolute inset-x-0 top-1/2 hidden text-center font-serif text-2xl text-ink/80 lg:block">
                Start with Aina’s phone. Her laptop and papers are here too.
              </p>
            )}
            <div className={wide ? "pointer-events-none absolute inset-0 *:pointer-events-auto" : "mt-4 space-y-4"}>
              <AnimatePresence>
                {openIds.map((id) => (
                  <DeskWindow
                    key={id}
                    anchor={"window-" + id}
                    title={layout[id].title}
                    box={startBox(id, openIds.indexOf(id))}
                    minWidth={layout[id].minWidth}
                    minHeight={layout[id].minHeight}
                    keepRatio={layout[id].keepRatio}
                    z={windows[id] ?? 1}
                    desk={desk}
                    free={wide}
                    onFocus={() => { if (windows[id] !== topZ) focusWindow(id); }}
                    onClose={() => closeWindow(id)}
                  >
                    {windowBody[id]()}
                  </DeskWindow>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>
      )}
      <InterviewScene open={roomOpen} onClose={() => setRoomOpen(false)} sessionId={sessionId} evidence={evidence} pins={pins} onPin={pin} onNotice={notify} />
      <Toast notice={notice} onDone={clearNotice} />
      {collected.data && !showBoard && <Tutorial key={tourRun} steps={tour} user={username} replay={tourRun > 0} onClose={() => setTourRun(0)} />}
    </section>
  );
}

export default function InvestigationPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  return <GuardedPage wide>{(user) => <Investigation key={sessionId} sessionId={sessionId} username={user.username} />}</GuardedPage>;
}
