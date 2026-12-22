"use client";

import { useQueryClient } from "@tanstack/react-query";
import { BookmarkPlus, Check, History, Send } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";

import { Button } from "@/components/button";
import { CaseSkeleton } from "@/components/case-skeleton";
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

function clean(text: string) {
  return text.replace(/^\[I show you the evidence: ([\s\S]+)\]$/, "[Presented: $1]");
}

function Typewriter({ text }: { text: string }) {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = setInterval(() => setShown((count) => {
      if (count >= text.length) {
        clearInterval(timer);
        return count;
      }
      return count + 2;
    }), 18);
    return () => clearInterval(timer);
  }, [reduceMotion, text]);

  const done = reduceMotion || shown >= text.length;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {done ? text : text.slice(0, shown)}
        {!done && <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 bg-current motion-safe:animate-pulse" />}
      </span>
    </>
  );
}

export function InterviewRoom({
  sessionId, evidence, pins, onPin, onNotice,
}: {
  sessionId: string;
  evidence: Evidence[];
  pins: Pin[];
  onPin: (pin: Pin) => void;
  onNotice: Notify;
}) {
  const [character, setCharacter] = useState<Character>(characters[0]);
  const [sending, setSending] = useState(false);
  const [moods, setMoods] = useState<Record<string, Mood>>({});
  const setMood = useCallback((id: string, next: Mood) => setMoods((previous) => ({ ...previous, [id]: next })), []);

  return (
    <div className="flex h-full flex-col">
      <div role="group" aria-label="Who to interview" className="grid shrink-0 grid-cols-3 gap-2 p-3">
        {characters.map((person) => (
          <button
            key={person.id}
            type="button"
            disabled={sending}
            aria-pressed={character.id === person.id}
            onClick={() => setCharacter(person)}
            className="flex min-h-12 items-center gap-2 rounded-sm border border-line p-1.5 text-sm font-semibold transition-colors hover:bg-soft aria-pressed:border-red aria-pressed:bg-[#3a2422] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red disabled:cursor-not-allowed"
          >
            <Portrait name={person.name} mood={moods[person.id] ?? "calm"} className="aspect-square w-9 shrink-0 rounded-sm" />
            <span className="truncate">{person.name}</span>
          </button>
        ))}
      </div>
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
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const log = useRef<HTMLDivElement>(null);

  const conversation: Message[] = history.data ?? [];
  const last = [...conversation].reverse().find(({ role }) => role === "assistant");
  const lastAsked = [...conversation].reverse().find(({ role }) => role === "user");
  const asked = new Set(conversation.filter(({ role }) => role === "user").map(({ content }) => content));
  const have = new Set(evidence.map(({ id }) => id));
  const chips = suggestions[character.id].filter((chip) => (!chip.needs || have.has(chip.needs)) && !asked.has(chip.text));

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
        const { reply, breakthrough } = result.data;
        queryClient.setQueryData<Message[]>(["chat", sessionId, character.id], (previous = []) => [
          ...previous,
          { role: "user", content },
          { role: "assistant", content: reply, breakthrough },
        ]);
        if (!item && !text) setDraft("");
        if (breakthrough) {
          setMood("caught");
          onNotice(character.name + " changed their story", "break");
        }
      } else if (!redirectFor(result.response, result.error)) {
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
    const item = evidence.find(({ id }) => id === event.dataTransfer.getData(EVIDENCE_DRAG));
    if (item) void send(undefined, item);
  }

  const pinned = (text: string) => pins.some((pin) => pin.who === character.name && pin.text === text);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes(EVIDENCE_DRAG) || sending) return;
          event.preventDefault();
          setDropping(true);
        }}
        onDragLeave={() => setDropping(false)}
        onDrop={onDrop}
        className={cn(
          "relative mx-3 h-[22rem] shrink-0 overflow-hidden rounded-sm bg-[radial-gradient(ellipse_at_50%_25%,#3b3326,#16171b_70%)] ring-1 ring-line transition-shadow",
          dropping && "ring-4 ring-red",
        )}
      >
        <motion.div
          key={mood}
          initial={reduceMotion || mood !== "caught" ? false : { x: -8 }}
          animate={{ x: 0 }}
          transition={{ type: "spring", stiffness: 700, damping: 9 }}
          className="absolute inset-x-0 top-3 mx-auto aspect-[4/5] h-[15rem]"
        >
          <Portrait name={character.name} mood={mood} className={cn("size-full shadow-lifted", mood === "caught" && "ring-2 ring-red")} />
        </motion.div>
        <span className={cn("absolute top-3 right-3 rounded-sm px-2 py-0.5 text-xs font-semibold", mood === "caught" ? "bg-red text-white" : "bg-black/50 text-[#ece5d6]")}>
          {moodText[mood]}
        </span>
        {dropping && (
          <p className="absolute inset-x-0 top-1/3 text-center font-serif text-xl font-semibold text-white drop-shadow">Drop to show {character.name}</p>
        )}
        <div className="paper absolute inset-x-2 bottom-2 min-h-24 rounded-sm bg-paper/95 p-3 pt-4 shadow-lifted">
          <span className="absolute -top-3 left-3 rounded-sm bg-red px-2 py-0.5 font-serif text-sm font-semibold text-white">{character.name}</span>
          {history.loading ? <p className="text-sm text-muted">…</p> : pending ? (
            <p role="status" className="text-sm text-muted">{character.name} is thinking…</p>
          ) : last ? (
            <div className="flex items-start gap-2">
              <p className={cn("max-h-28 flex-1 overflow-y-auto text-[0.95rem] leading-relaxed", last.breakthrough && "font-medium text-red-ink")}>
                <Typewriter key={last.content} text={last.content} />
              </p>
              <button
                type="button"
                aria-label={pinned(last.content) ? "Pinned to notebook" : "Pin to notebook"}
                title={pinned(last.content) ? "Pinned" : "Pin to notebook"}
                disabled={pinned(last.content)}
                onClick={() => onPin({ who: character.name, text: last.content })}
                className="grid size-9 shrink-0 place-items-center rounded-sm text-muted hover:bg-soft hover:text-ink disabled:text-green focus-visible:outline-2 focus-visible:outline-red"
              >
                {pinned(last.content) ? <Check aria-hidden="true" className="size-4" /> : <BookmarkPlus aria-hidden="true" className="size-4" />}
              </button>
            </div>
          ) : (
            <p className="text-sm text-muted">{character.role}. Ask a question, or drag evidence here.</p>
          )}
          {lastAsked && !pending && <p className="mt-1 truncate text-xs text-muted">You: {clean(lastAsked.content)}</p>}
        </div>
      </div>
      {history.loading ? <div className="mx-3 mt-3"><CaseSkeleton message="Loading the interview…" /></div> : <div className="mx-3"><LoadFeedback {...history} message="Loading the interview…" /></div>}
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {chips.length > 0 && (
          <ul aria-label="Suggested questions" className="mb-3 flex flex-wrap gap-2">
            <AnimatePresence initial={false}>
              {chips.map((chip) => (
                <motion.li key={chip.text} initial={reduceMotion ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <button
                    type="button"
                    disabled={sending || !history.data}
                    onClick={() => void send(chip.text)}
                    className={cn(
                      "min-h-9 rounded-full border px-3 text-sm transition-colors hover:bg-soft focus-visible:outline-2 focus-visible:outline-red disabled:opacity-50",
                      chip.needs ? "border-lamp/70 text-lamp" : "border-line",
                    )}
                  >
                    {chip.text}
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
        <form onSubmit={(event) => { event.preventDefault(); void send(); }} className="flex gap-2">
          <label htmlFor="interview-message" className="sr-only">Ask {character.name}</label>
          <input
            id="interview-message"
            maxLength={500}
            autoComplete="off"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            disabled={sending || !history.data}
            placeholder={"Ask " + character.name + "…"}
            className="min-h-11 min-w-0 flex-1 rounded-sm border border-line bg-paper px-3 text-sm placeholder:text-muted focus-visible:outline-2 focus-visible:outline-red"
          />
          <Button type="submit" aria-label="Send" disabled={!draft.trim() || !history.data} loading={sending} className="px-3">
            {!sending && <Send aria-hidden="true" className="size-4" />}
          </Button>
        </form>
        <ErrorText>{error}</ErrorText>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button variant="secondary" disabled={sending || evidence.length === 0 || !history.data} aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
            Present evidence
          </Button>
          <Button variant="ghost" aria-expanded={showLog} onClick={() => setShowLog(!showLog)}>
            <History aria-hidden="true" className="size-4" /> {showLog ? "Hide log" : "Full log"}
          </Button>
        </div>
        {choosing && (
          <ul aria-label="Evidence to present" className="mt-2 max-h-48 space-y-1 overflow-y-auto rounded-sm border border-line p-1.5">
            {evidence.map((item) => (
              <li key={item.id}>
                <Button variant="ghost" className="w-full justify-start text-left" onClick={() => void send(undefined, item)}>{item.title}</Button>
              </li>
            ))}
          </ul>
        )}
        {showLog && (
          <div ref={log} role="log" aria-label={"Interview log with " + character.name} tabIndex={0} className="mt-3 max-h-72 space-y-2 overflow-y-auto rounded-sm border border-line p-2 focus-visible:outline-2 focus-visible:outline-red">
            {conversation.length === 0 && <p className="text-sm text-muted">Nothing said yet.</p>}
            {conversation.map((message, index) => (
              <div key={index} className={cn("group flex items-start gap-1", message.role === "user" && "justify-end")}>
                <p className={cn("w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-sm", message.role === "user" ? "bg-chat-me text-[#14202c]" : "paper bg-paper", message.breakthrough && "ring-2 ring-red")}>
                  <span className="sr-only">{message.role === "user" ? "You: " : character.name + ": "}</span>
                  {clean(message.content)}
                </p>
                {message.role === "assistant" && (
                  <button
                    type="button"
                    aria-label={pinned(message.content) ? "Pinned" : "Pin to notebook"}
                    disabled={pinned(message.content)}
                    onClick={() => onPin({ who: character.name, text: message.content })}
                    className="grid size-8 shrink-0 place-items-center rounded-sm text-muted hover:text-ink disabled:text-[#7fbf95] focus-visible:outline-2 focus-visible:outline-red"
                  >
                    {pinned(message.content) ? <Check aria-hidden="true" className="size-4" /> : <BookmarkPlus aria-hidden="true" className="size-4" />}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
