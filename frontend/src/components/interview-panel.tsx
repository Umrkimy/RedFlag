"use client";

import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { CaseSkeleton } from "@/components/case-skeleton";
import { ErrorText } from "@/components/error-text";
import type { Evidence } from "@/components/evidence-viewer";
import { LoadFeedback } from "@/components/load-feedback";
import { Portrait, type Mood } from "@/components/portrait";
import { api, type Schemas } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { useApiData } from "@/lib/use-api-data";
import { useCaseRoutes } from "@/lib/case-routes";

const characters = [
  { id: "victim", name: "Aina", role: "Student who applied for the job" },
  { id: "friend", name: "Danial", role: "Friend who shared the job ad" },
  { id: "group_member", name: "Mira", role: "Member of the task group" },
] as const;

type Character = (typeof characters)[number];
type Message = Schemas["ChatMessage"] & { breakthrough?: boolean };
type Notify = (text: string, tone?: "find" | "break") => void;

const moodText: Record<Mood, string> = { calm: "Calm", nervous: "Nervous", caught: "Caught out" };

export function InterviewPanel({ sessionId, evidence, onNotice }: { sessionId: string; evidence: Evidence[]; onNotice: Notify }) {
  const [character, setCharacter] = useState<Character>(characters[0]);
  const [sending, setSending] = useState(false);
  const [moods, setMoods] = useState<Record<string, Mood>>({});
  const reduceMotion = useReducedMotion();
  const mood = moods[character.id] ?? "calm";
  const setMood = useCallback((id: string, next: Mood) => setMoods((previous) => ({ ...previous, [id]: next })), []);

  return (
    <Card className="h-full min-w-0 p-4 sm:p-5">
      <h2 className="sr-only">Interview</h2>
      <div aria-label="Characters" role="group" className="mb-4 grid grid-cols-3 gap-2">
        {characters.map((person) => (
          <button
            key={person.id}
            type="button"
            disabled={sending}
            aria-pressed={character.id === person.id}
            className="flex min-h-11 flex-col items-center gap-1 rounded-sm border border-line p-1.5 text-xs font-semibold sm:flex-row sm:gap-2 sm:text-sm lg:flex-col lg:gap-1 lg:text-xs 2xl:flex-row 2xl:gap-2 2xl:text-sm transition-colors hover:bg-soft aria-pressed:border-red aria-pressed:bg-red-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red disabled:cursor-not-allowed"
            onClick={() => setCharacter(person)}
          >
            <Portrait name={person.name} mood={moods[person.id] ?? "calm"} className="aspect-square w-8 shrink-0 rounded-sm" />
            <span className="max-w-full truncate">{person.name}</span>
          </button>
        ))}
      </div>
      <div className="flex gap-4">
        <motion.div
          key={character.id + mood}
          initial={reduceMotion || mood !== "caught" ? false : { x: -6 }}
          animate={{ x: 0 }}
          transition={{ type: "spring", stiffness: 700, damping: 9 }}
          className="shrink-0"
        >
          <Portrait
            name={character.name}
            mood={mood}
            className={cn("aspect-[4/5] w-24 shadow-card ring-1 ring-line xl:w-28", mood === "caught" && "ring-2 ring-red")}
          />
        </motion.div>
        <div className="min-w-0 flex-1">
          <p className="font-serif text-2xl font-semibold">{character.name}</p>
          <p className="text-sm text-muted">{character.role}</p>
          <p className={cn("mt-2 inline-block rounded-sm px-2 py-0.5 text-xs font-semibold", mood === "caught" ? "bg-red text-white" : "bg-soft text-muted")}>
            {moodText[mood]}
          </p>
        </div>
      </div>
      <InterviewThread
        key={character.id}
        character={character}
        sessionId={sessionId}
        evidence={evidence}
        sending={sending}
        setSending={setSending}
        mood={mood}
        setMood={(next) => setMood(character.id, next)}
        onNotice={onNotice}
      />
    </Card>
  );
}

function InterviewThread({
  character, sessionId, evidence, sending, setSending, mood, setMood, onNotice,
}: {
  character: Character;
  sessionId: string;
  evidence: Evidence[];
  sending: boolean;
  setSending: (value: boolean) => void;
  mood: Mood;
  setMood: (mood: Mood) => void;
  onNotice: Notify;
}) {
  const { redirectFor } = useCaseRoutes(sessionId);
  const loadHistory = useCallback((signal: AbortSignal) => api.GET("/sessions/{session_id}/chat/{character_id}", {
    params: { path: { session_id: sessionId, character_id: character.id } },
    signal,
  }), [character.id, sessionId]);
  const history = useApiData(loadHistory, "Couldn’t load this interview. Try again.");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [history.data, messages, pending]);

  async function send(item?: Evidence) {
    const content = item ? "[Presented: " + item.title + "]" : draft.trim();
    if (!content || sending) return;
    setError(null);
    setSending(true);
    setPending(content);
    setChoosing(false);
    if (item || mood === "caught") setMood("nervous");

    try {
      const params = { path: { session_id: sessionId } };
      const result = item
        ? await api.POST("/sessions/{session_id}/present", {
          params,
          body: { character_id: character.id, evidence_id: item.id },
        })
        : await api.POST("/sessions/{session_id}/chat", {
          params,
          body: { character_id: character.id, message: content },
        });

      if (result.data) {
        const { reply, breakthrough } = result.data;
        setMessages((previous) => [...previous, { role: "user", content }, { role: "assistant", content: reply, breakthrough }]);
        if (breakthrough) {
          setMood("caught");
          onNotice(character.name + " changed their story", "break");
        }
        if (!item) setDraft("");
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

  const conversation: Message[] = [...(history.data ?? []), ...messages];
  if (pending) conversation.push({ role: "user", content: pending });

  return (
    <>
      {history.loading ? (
        <div className="mt-4"><CaseSkeleton message="Loading the interview…" /></div>
      ) : <LoadFeedback {...history} message="Loading the interview…" />}
      <div
        ref={log}
        role="log"
        aria-label={"Interview with " + character.name}
        tabIndex={0}
        className="my-4 min-h-44 max-h-80 space-y-2 overflow-y-auto rounded-md border border-line bg-soft p-3 focus-visible:outline-2 focus-visible:outline-red"
      >
        {history.data && conversation.length === 0 && <p className="text-sm text-muted">Ask {character.name} about the job.</p>}
        {conversation.map((message, index) => (
          <p
            key={index}
            className={cn(
              "w-fit max-w-[90%] whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-sm",
              message.role === "user" ? "ml-auto bg-chat-me" : "bg-paper",
              message.breakthrough && "bg-red-soft ring-2 ring-red",
            )}
          >
            <span className="sr-only">{message.role === "user" ? "You: " : character.name + ": "}</span>
            {message.breakthrough && <span className="mb-1 block text-xs font-semibold text-red-ink">New admission</span>}
            {message.content.replace(/^\[I show you the evidence: ([\s\S]+)\]$/, "[Presented: $1]")}
          </p>
        ))}
        {pending && <p role="status" className="text-sm text-muted">{character.name} is typing…</p>}
      </div>
      <form onSubmit={(event) => { event.preventDefault(); void send(); }} className="space-y-3">
        <label htmlFor="interview-message" className="block text-sm font-medium">Message</label>
        <textarea
          id="interview-message"
          rows={2}
          maxLength={500}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          disabled={sending || !history.data}
          className="w-full resize-y rounded-md border border-line bg-paper px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-red"
        />
        <ErrorText>{error}</ErrorText>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!draft.trim() || !history.data} loading={sending}>Send</Button>
          <Button
            variant="secondary"
            disabled={sending || evidence.length === 0 || !history.data}
            aria-expanded={choosing}
            onClick={() => setChoosing(!choosing)}
          >
            Present evidence
          </Button>
        </div>
      </form>
      {choosing && (
        <ul aria-label="Evidence to present" className="mt-3 max-h-48 space-y-1 overflow-y-auto rounded-md border border-line p-2">
          {evidence.map((item) => (
            <li key={item.id}>
              <Button variant="ghost" className="w-full justify-start text-left" onClick={() => void send(item)}>
                {item.title}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
