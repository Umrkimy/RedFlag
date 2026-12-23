"use client";

import { useQueryClient } from "@tanstack/react-query";
import { BookmarkPlus, Check, DoorOpen, FileStack, History, MessageCircleQuestion, Paperclip, Send, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";

import { NightCity } from "@/components/ambient/night-city";
import { Weather } from "@/components/ambient/weather";
import { ErrorText } from "@/components/error-text";
import type { Evidence } from "@/components/evidence-viewer";
import { LoadFeedback } from "@/components/load-feedback";
import { Portrait, type Mood } from "@/components/portrait";
import { api, type Schemas } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";
import { useCaseRoutes } from "@/lib/case-routes";
import { cn } from "@/lib/cn";
import { characters, suggestions, type Character } from "@/lib/desk-data";
import { useApiData } from "@/lib/use-api-data";

export const EVIDENCE_DRAG = "application/x-redflag-evidence";

type Message = Schemas["ChatMessage"] & { breakthrough?: boolean };
export type Pin = { who: string; text: string };
type Notify = (text: string, tone?: "find" | "break") => void;

const moodText: Record<Mood, string> = { calm: "Calm", nervous: "Nervous", caught: "Caught out" };
const ease = [0.16, 1, 0.3, 1] as const;

function shownTitle(text: string) {
  return text.match(/^\[(?:Presented|I show you the evidence): ([\s\S]+)\]$/)?.[1];
}

function Typewriter({ text, instant }: { text: string; instant: boolean }) {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (reduceMotion || instant) return;
    const timer = setInterval(() => setShown((count) => {
      if (count >= text.length) {
        clearInterval(timer);
        return count;
      }
      return count + 2;
    }), 22);
    return () => clearInterval(timer);
  }, [instant, reduceMotion, text]);

  const done = reduceMotion || instant || shown >= text.length;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {done ? text : text.slice(0, shown)}
        {!done && <span className="ml-1 inline-block h-5 w-2 translate-y-0.5 bg-current motion-safe:animate-pulse" />}
      </span>
    </>
  );
}

function Room({ lightsOn }: { lightsOn: boolean }) {
  const reduceMotion = useReducedMotion();
  return (
    <div aria-hidden="true" className="motion-loop pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,rgb(255_255_255/0.025)_0_1px,transparent_1px_12rem),linear-gradient(#2b2621,#1b1713_62%,#100d0b)]" />
      <div className="absolute top-[12%] left-[5%] hidden aspect-[4/3] w-[24%] overflow-hidden rounded-sm border-[8px] border-[#2f2b27] shadow-[inset_0_0_30px_rgb(0_0_0/0.8),0_10px_30px_rgb(0_0_0/0.5)] md:block">
        <NightCity className="absolute inset-0 size-full" />
        <Weather rain={70} className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-[#cfe0ff] opacity-0" style={{ animation: "lightning 13s 3s infinite" }} />
        <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_22%,#2f2b27_22%_24%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_30%,rgb(255_255_255/0.06)_38%,transparent_46%)]" />
      </div>
      <div className="absolute inset-0 bg-[url('/scenes/interrogation-room.png')] bg-cover bg-center" />
      <div className="absolute inset-0 bg-[rgb(190_210_255/0.12)] opacity-0" style={{ animation: "lightning 13s 3s infinite" }} />
      <div className="absolute top-0 left-1/2 h-full w-[70%] -translate-x-1/2 origin-top" style={reduceMotion ? undefined : { animation: "lamp-swing 6s ease-in-out infinite" }}>
        <div className="absolute top-0 left-1/2 h-[7%] w-px -translate-x-1/2 bg-[#5a4d40]" />
        <div className="absolute top-[7%] left-1/2 h-8 w-28 -translate-x-1/2 rounded-t-[50%] bg-[linear-gradient(#3d352c,#1e1a16)]" />
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: lightsOn ? [0, 0.7, 0.15, 0.9, 0.5, 1] : 0 }}
          transition={{ duration: 1.1, times: [0, 0.15, 0.3, 0.5, 0.65, 1] }}
          className="absolute inset-0"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_48%_62%_at_50%_6%,rgb(255_214_150/0.36),transparent_72%)]" style={{ animation: "lamp-flicker 9s infinite" }} />
        </motion.div>
      </div>
      <Weather dust={50} className="absolute inset-0 size-full" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_80%_at_50%_45%,transparent_45%,rgb(0_0_0/0.7))]" />
    </div>
  );
}

export function InterviewScene({
  open, onClose, sessionId, evidence, pins, onPin, onNotice,
}: {
  open: boolean;
  onClose: () => void;
  sessionId: string;
  evidence: Evidence[];
  pins: Pin[];
  onPin: (pin: Pin) => void;
  onNotice: Notify;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const reduceMotion = useReducedMotion();
  const [character, setCharacter] = useState<Character>(characters[0]);
  const [sending, setSending] = useState(false);
  const [moods, setMoods] = useState<Record<string, Mood>>({});
  const setMood = useCallback((id: string, next: Mood) => setMoods((previous) => ({ ...previous, [id]: next })), []);

  useEffect(() => {
    const element = dialog.current;
    if (open && element && !element.open) element.showModal();
  }, [open]);

  return (
    <AnimatePresence onExitComplete={() => dialog.current?.close()}>
      {open && (
        <motion.dialog
          ref={dialog}
          aria-label="Interview room"
          onCancel={(event) => { event.preventDefault(); onClose(); }}
          initial={reduceMotion ? false : { opacity: 0, clipPath: "inset(48% 0 48% 0)" }}
          animate={{ opacity: 1, clipPath: "inset(0% 0 0% 0)" }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, clipPath: "inset(48% 0 48% 0)" }}
          transition={{ duration: 0.5, ease }}
          className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-[#100d0b] p-0 text-[#f3ead8] backdrop:bg-black"
        >
          <Room lightsOn={open} />
          <div className="relative grid h-full grid-rows-[auto_minmax(0,1fr)]">
            <header className="flex flex-wrap items-center gap-3 px-4 pt-3 sm:px-6">
              <p className="pixel chroma text-lg text-[#ffe9e4]">Interview room</p>
              <div role="group" aria-label="Who to interview" className="mx-auto flex gap-2">
                {characters.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    disabled={sending}
                    aria-pressed={character.id === person.id}
                    onClick={() => setCharacter(person)}
                    className="group flex min-h-14 items-center gap-2.5 rounded-sm border border-white/10 bg-black/40 py-1.5 pr-4 pl-1.5 text-left transition-colors hover:bg-black/60 aria-pressed:border-lamp aria-pressed:bg-[#3a2c1a]/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lamp disabled:cursor-not-allowed"
                  >
                    <Portrait name={person.name} mood={moods[person.id] ?? "calm"} className="aspect-square w-11 shrink-0 rounded-sm" />
                    <span>
                      <span className="block font-semibold">{person.name}</span>
                      <span className="block text-xs text-[#c9bca4] group-aria-pressed:text-lamp">{moodText[moods[person.id] ?? "calm"]}</span>
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex min-h-11 items-center gap-2 rounded-sm border border-white/15 bg-black/40 px-4 text-sm font-semibold hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-lamp"
              >
                <DoorOpen aria-hidden="true" className="size-4" /> Back to the desk
              </button>
            </header>
            <Thread
              key={character.id}
              character={character}
              sessionId={sessionId}
              evidence={evidence}
              sending={sending}
              setSending={setSending}
              mood={moods[character.id] ?? "calm"}
              setMood={(next) => setMood(character.id, next)}
              pins={pins}
              onPin={onPin}
              onNotice={onNotice}
            />
          </div>
          <div aria-hidden="true" className="crt pointer-events-none absolute inset-0 z-50" />
        </motion.dialog>
      )}
    </AnimatePresence>
  );
}

function Thread({
  character, sessionId, evidence, sending, setSending, mood, setMood, pins, onPin, onNotice,
}: {
  character: Character;
  sessionId: string;
  evidence: Evidence[];
  sending: boolean;
  setSending: (value: boolean) => void;
  mood: Mood;
  setMood: (mood: Mood) => void;
  pins: Pin[];
  onPin: (pin: Pin) => void;
  onNotice: Notify;
}) {
  const { redirectFor } = useCaseRoutes(sessionId);
  const reduceMotion = useReducedMotion();
  const loadHistory = useCallback((signal: AbortSignal) => api.GET("/sessions/{session_id}/chat/{character_id}", {
    params: { path: { session_id: sessionId, character_id: character.id } },
    signal,
  }), [character.id, sessionId]);
  const history = useApiData(["chat", sessionId, character.id], loadHistory, "Couldn’t load this interview. Try again.");
  const loadLeft = useCallback((signal: AbortSignal) => api.GET("/sessions/{session_id}/messages-left", {
    params: { path: { session_id: sessionId } },
    signal,
  }), [sessionId]);
  const left = useApiData(["messages-left", sessionId], loadLeft, "");
  const questionsLeft = left.data?.messages_left;
  const outOfQuestions = questionsLeft === 0;
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [skipped, setSkipped] = useState<string | null>(null);
  const [slam, setSlam] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const log = useRef<HTMLDivElement>(null);

  const conversation: Message[] = history.data ?? [];
  const last = [...conversation].reverse().find(({ role }) => role === "assistant");
  const lastAsked = [...conversation].reverse().find(({ role }) => role === "user");
  const youSaid = pending ?? lastAsked?.content;
  const youShowed = youSaid && shownTitle(youSaid);
  const asked = new Set(conversation.filter(({ role }) => role === "user").map(({ content }) => content));
  const byId = new Map(evidence.map((item) => [item.id, item]));
  const shown = new Set(conversation
    .filter(({ role }) => role === "user")
    .map(({ content }) => shownTitle(content))
    .filter(Boolean));
  const chips = suggestions[character.id].filter((chip) => (!chip.needs || byId.has(chip.needs)) && !asked.has(chip.text));

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [showLog, conversation.length]);

  async function send(text?: string, item?: Evidence) {
    const content = item ? "[Presented: " + item.title + "]" : (text ?? draft).trim();
    if (!content || sending) return;
    setError(null);
    setSending(true);
    setPending(content);
    setChoosing(false);
    if (item || mood === "caught") setMood("nervous");

    try {
      const params = { path: { session_id: sessionId } };
      const result = item
        ? await api.POST("/sessions/{session_id}/present", { params, body: { character_id: character.id, evidence_id: item.id } })
        : await api.POST("/sessions/{session_id}/chat", { params, body: { character_id: character.id, message: content } });

      if (result.data) {
        const { reply, breakthrough, messages_left } = result.data;
        queryClient.setQueryData(["messages-left", sessionId], { messages_left });
        queryClient.setQueryData<Message[]>(["chat", sessionId, character.id], (previous = []) => [
          ...previous,
          { role: "user", content },
          { role: "assistant", content: reply, breakthrough },
        ]);
        if (!item && !text) setDraft("");
        if (breakthrough) {
          setMood("caught");
          setSlam((count) => count + 1);
          onNotice(character.name + " changed their story", "break");
        }
      } else if (!redirectFor(result.response, result.error)) {
        if (result.response.status === 429) queryClient.setQueryData(["messages-left", sessionId], { messages_left: 0 });
        setError(apiErrorMessage(result.error, "Couldn’t get a reply. Try again."));
      }
    } catch {
      setError("Couldn’t reach RedFlag. Try again.");
    } finally {
      setPending(null);
      setSending(false);
    }
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDropping(false);
    const item = byId.get(event.dataTransfer.getData(EVIDENCE_DRAG));
    if (item) void send(undefined, item);
  }

  const pinned = (text: string) => pins.some((pin) => pin.who === character.name && pin.text === text);
  const ready = Boolean(history.data) && !sending;

  return (
    <div className="relative grid min-h-0 grid-rows-[minmax(0,1fr)_auto] gap-3 px-4 pb-4 sm:px-6 sm:pb-6">
      <div
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes(EVIDENCE_DRAG) || sending) return;
          event.preventDefault();
          setDropping(true);
        }}
        onDragLeave={() => setDropping(false)}
        onDrop={onDrop}
        className="relative min-h-0"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={character.id}
            initial={reduceMotion ? false : { opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -60 }}
            transition={{ duration: 0.35, ease }}
            className="absolute inset-x-0 bottom-0 mx-auto h-[min(100%,46rem)] w-fit"
          >
            <motion.div
              key={mood + slam}
              animate={reduceMotion ? undefined : mood === "caught" ? { x: [0, -14, 12, -8, 5, 0] } : mood === "nervous" ? { rotate: [0, -0.6, 0.6, 0] } : { scaleY: [1, 1.008, 1] }}
              transition={mood === "caught" ? { duration: 0.45 } : { duration: mood === "nervous" ? 2.2 : 4, repeat: Infinity, ease: "easeInOut" }}
              className="h-full origin-bottom"
            >
              <Portrait name={character.name} mood={mood} variant="sprite" className={cn("h-full aspect-[4/5] drop-shadow-[0_20px_40px_rgb(0_0_0/0.6)]", dropping && "brightness-125")} />
            </motion.div>
          </motion.div>
        </AnimatePresence>
        <div aria-hidden="true" className="absolute inset-x-[8%] bottom-0 h-[16%] max-h-28 rounded-t-sm bg-[linear-gradient(#5a5d60,#2c2e30_18%,#1b1c1e)] shadow-[0_-2px_0_rgb(255_255_255/0.12)_inset,0_-20px_40px_rgb(0_0_0/0.4)]" />
        {dropping && (
          <p className="absolute inset-x-0 top-1/3 text-center font-serif text-3xl font-semibold text-white drop-shadow-[0_2px_8px_rgb(0_0_0/0.8)]">Show {character.name} this</p>
        )}
        <AnimatePresence>
          {slam > 0 && mood === "caught" && (
            <motion.div key={slam} initial={{ opacity: 0.55 }} animate={{ opacity: 0 }} transition={{ duration: 0.9 }} className="pointer-events-none fixed inset-0 bg-red/40" />
          )}
        </AnimatePresence>
        {slam > 0 && mood === "caught" && (
          <motion.p
            key={"stamp" + slam}
            initial={reduceMotion ? false : { scale: 2.4, opacity: 0, rotate: -14 }}
            animate={{ scale: 1, opacity: 1, rotate: -8 }}
            transition={{ type: "spring", stiffness: 420, damping: 18 }}
            className="absolute top-[12%] left-[12%] border-4 border-double border-red px-4 py-1 font-serif text-3xl font-bold text-red uppercase sm:text-4xl"
          >
            Story changed
          </motion.p>
        )}
        <AnimatePresence>
          {showLog && (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              ref={log}
              role="log"
              aria-label={"Interview log with " + character.name}
              tabIndex={0}
              className="absolute top-2 bottom-2 left-0 w-[min(26rem,34vw)] space-y-2 overflow-y-auto rounded-sm border border-white/10 bg-black/80 p-3 focus-visible:outline-2 focus-visible:outline-lamp"
            >
              {conversation.length === 0 && <p className="text-sm text-[#c9bca4]">Nothing said yet.</p>}
              {conversation.map((message, index) => {
                const title = message.role === "user" ? shownTitle(message.content) : undefined;
                if (title) return (
                  <div key={index} className="ml-auto w-fit max-w-[88%] rounded-sm bg-manila px-3 py-2 text-sm text-[#3b2f17] shadow-card">
                    <p className="flex items-center gap-1.5 text-xs text-[#6b5429]">
                      <Paperclip aria-hidden="true" className="size-3.5 -rotate-12" /> You showed
                    </p>
                    <p className="font-semibold break-words">{title}</p>
                  </div>
                );
                return (
                <div key={index} className={cn("flex items-start gap-1", message.role === "user" && "justify-end")}>
                  <p className={cn("w-fit max-w-[88%] whitespace-pre-wrap break-words rounded-sm px-3 py-2 text-sm", message.role === "user" ? "bg-[#2b3442] text-[#e3ecf8]" : "bg-[#2a221a]", message.breakthrough && "ring-2 ring-red")}>
                    <span className="sr-only">{message.role === "user" ? "You: " : character.name + ": "}</span>
                    {message.content}
                  </p>
                  {message.role === "assistant" && (
                    <button
                      type="button"
                      aria-label={pinned(message.content) ? "Pinned" : "Pin to notebook"}
                      disabled={pinned(message.content)}
                      onClick={() => onPin({ who: character.name, text: message.content })}
                      className="grid size-8 shrink-0 place-items-center rounded-sm text-[#c9bca4] hover:text-white disabled:text-[#7fbf95] focus-visible:outline-2 focus-visible:outline-lamp"
                    >
                      {pinned(message.content) ? <Check aria-hidden="true" className="size-4" /> : <BookmarkPlus aria-hidden="true" className="size-4" />}
                    </button>
                  )}
                </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="mx-auto grid w-full max-w-[96rem] items-end gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,27rem)]">
      <div className="relative">
        <AnimatePresence>
          {choosing && (
            <motion.ul
              aria-label="Evidence to show"
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.22, ease }}
              className="absolute inset-x-0 bottom-full mb-3 flex gap-3 overflow-x-auto pb-1"
            >
              {evidence.map((item, index) => (
                <li key={item.id} className="shrink-0">
                  <button
                    type="button"
                    draggable
                    onDragStart={(event) => { event.dataTransfer.setData(EVIDENCE_DRAG, item.id); event.dataTransfer.effectAllowed = "copy"; }}
                    onClick={() => void send(undefined, item)}
                    disabled={!ready}
                    style={{ rotate: `${[-2, 1.5, -1, 2][index % 4]}deg` }}
                    className={cn("block w-44 cursor-grab rounded-sm p-3 pt-4 text-left text-sm font-semibold text-[#3b2f17] shadow-lifted transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lamp disabled:opacity-60", shown.has(item.title) ? "bg-[#cdbf9c]" : "bg-manila")}
                  >
                    <span className="mb-1 flex items-center justify-between">
                      <Paperclip aria-hidden="true" className="size-4 -rotate-12 text-[#7a6136]" />
                      {shown.has(item.title) && (
                        <span className="flex items-center gap-0.5 rounded-sm bg-[#2e6b45] px-1.5 py-0.5 text-[11px] text-white"><Check aria-hidden="true" className="size-3" /> Shown</span>
                      )}
                    </span>
                    <span className="line-clamp-3">{item.title}</span>
                  </button>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease, delay: 0.25 }}
          onClick={() => last && setSkipped(last.content)}
          className="relative rounded-sm border border-[#6b5639] bg-[#14100c]/92 px-6 pt-7 pb-4 shadow-[0_-10px_40px_rgb(0_0_0/0.5)] backdrop-blur-sm"
        >
          <span className="absolute -top-4 left-5 flex items-center gap-2">
            <span className="rounded-sm bg-red px-3 py-1 font-serif text-lg font-semibold text-white shadow-card">{character.name}</span>
            <span className={cn("rounded-sm px-2 py-0.5 text-xs font-semibold", mood === "caught" ? "bg-red/90 text-white" : "bg-black/70 text-[#e7dcc6]")}>{moodText[mood]}</span>
          </span>
          {youShowed ? (
            <p className="mb-2 flex items-center gap-2 text-sm text-[#a99d88]">
              <span className="shrink-0">You showed</span>
              <span className="flex min-w-0 -rotate-1 items-center gap-1.5 rounded-sm bg-manila px-2.5 py-1 font-semibold text-[#3b2f17] shadow-card">
                <Paperclip aria-hidden="true" className="size-3.5 shrink-0 -rotate-12 text-[#7a6136]" />
                <span className="truncate">{youShowed}</span>
              </span>
            </p>
          ) : youSaid && <p className="mb-1 truncate text-sm text-[#a99d88]">You: {youSaid}</p>}
          <div className="flex min-h-24 items-start gap-3">
            <div className="max-h-40 flex-1 overflow-y-auto text-xl leading-relaxed sm:text-2xl sm:leading-relaxed">
              {history.loading ? <p className="text-[#a99d88]">…</p> : pending ? (
                <p role="status" className="text-[#c9bca4] italic">{character.name} is thinking…</p>
              ) : last ? (
                <p className={cn(last.breakthrough && "text-[#ff9b8f]")}>
                  <Typewriter key={last.content} text={last.content} instant={skipped === last.content} />
                </p>
              ) : (
                <p className="text-[#c9bca4]">{character.role}. Ask a question, or show them something you found.</p>
              )}
            </div>
            {last && !pending && (
              <button
                type="button"
                aria-label={pinned(last.content) ? "Pinned to notebook" : "Pin to notebook"}
                title={pinned(last.content) ? "Pinned" : "Pin to notebook"}
                disabled={pinned(last.content)}
                onClick={(event) => { event.stopPropagation(); onPin({ who: character.name, text: last.content }); }}
                className="grid size-11 shrink-0 place-items-center rounded-sm text-[#c9bca4] hover:bg-white/10 hover:text-white disabled:text-[#7fbf95] focus-visible:outline-2 focus-visible:outline-lamp"
              >
                {pinned(last.content) ? <Check aria-hidden="true" className="size-5" /> : <BookmarkPlus aria-hidden="true" className="size-5" />}
              </button>
            )}
          </div>
          <LoadFeedback {...history} loading={false} message="" />
          <ErrorText>{error}</ErrorText>
          <div className="mt-3 flex flex-wrap gap-2 border-t border-white/10 pt-3" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              disabled={evidence.length === 0 || !ready}
              aria-expanded={choosing}
              onClick={() => setChoosing(!choosing)}
              className="flex min-h-11 items-center gap-2 rounded-sm bg-manila px-4 text-sm font-semibold text-[#3b2f17] hover:bg-[#ecdcb4] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lamp"
            >
              {choosing ? <X aria-hidden="true" className="size-4" /> : <FileStack aria-hidden="true" className="size-4" />}
              {choosing ? "Put evidence away" : `Show evidence (${evidence.length})`}
            </button>
            <button
              type="button"
              aria-expanded={showLog}
              onClick={() => setShowLog(!showLog)}
              className="flex min-h-11 items-center gap-2 rounded-sm border border-white/15 px-4 text-sm font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-lamp"
            >
              <History aria-hidden="true" className="size-4" /> {showLog ? "Hide log" : "Full log"}
            </button>
            {choosing && <p className="self-center text-sm text-[#c9bca4]">Click a card, or drag it onto {character.name}.</p>}
          </div>
        </motion.div>
      </div>
          <aside aria-label="Questions" className="flex max-h-[42vh] flex-col gap-2 overflow-y-auto rounded-sm border border-[#6b5639] bg-[#14100c]/92 p-4 shadow-[0_-10px_40px_rgb(0_0_0/0.5)] backdrop-blur-sm">
            <h2 className="flex items-center gap-2 text-lg"><MessageCircleQuestion aria-hidden="true" className="size-5 text-lamp" /> Ask {character.name}</h2>
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {chips.map((chip, index) => {
                  const source = chip.needs ? byId.get(chip.needs) : undefined;
                  return (
                    <motion.li key={chip.text} initial={reduceMotion ? false : { opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0, transition: { delay: index * 0.05 } }} exit={{ opacity: 0, x: 20 }}>
                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => void send(chip.text)}
                        className={cn(
                          "w-full rounded-sm border px-4 py-2.5 text-left text-base transition-colors focus-visible:outline-2 focus-visible:outline-lamp disabled:opacity-50",
                          source ? "border-lamp/60 bg-[#2e2416]/90 hover:bg-[#3d2f1b]" : "border-white/15 bg-black/55 hover:bg-black/75",
                        )}
                      >
                        {chip.text}
                        {source && (
                          <span className="mt-1 flex items-center gap-1.5 text-xs text-lamp">
                            <Paperclip aria-hidden="true" className="size-3.5" /> Unlocked by your evidence: {source.title}
                          </span>
                        )}
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
            <form onSubmit={(event) => { event.preventDefault(); void send(); }} className="flex gap-2">
              <label htmlFor="interview-message" className="sr-only">Ask {character.name} your own question</label>
              <input
                id="interview-message"
                maxLength={500}
                autoComplete="off"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                disabled={!ready || outOfQuestions}
                placeholder={outOfQuestions ? "No questions left" : "Your own question…"}
                className="min-h-11 min-w-0 flex-1 rounded-sm border border-white/15 bg-black/60 px-3 text-base text-[#f3ead8] placeholder:text-[#a99d88] focus-visible:outline-2 focus-visible:outline-lamp"
              />
              <button type="submit" aria-label="Ask" disabled={!draft.trim() || !ready || outOfQuestions} className="grid min-h-11 w-11 place-items-center rounded-sm bg-red text-white hover:bg-red/90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-lamp">
                <Send aria-hidden="true" className="size-4" />
              </button>
            </form>
            {questionsLeft !== undefined && questionsLeft <= 20 && (
              <p className="text-xs text-[#c9bda6]" aria-live="polite">
                {outOfQuestions ? "You’ve used all your interview questions. Finish the case with what you know." : `${questionsLeft} ${questionsLeft === 1 ? "question" : "questions"} left`}
              </p>
            )}
          </aside>
      </div>
    </div>
  );
}
