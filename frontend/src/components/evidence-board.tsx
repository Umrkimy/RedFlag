"use client";

import { X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";

import { Button } from "@/components/button";
import { ErrorText } from "@/components/error-text";
import type { Evidence } from "@/components/evidence-viewer";
import { api, type Schemas } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";
import { useCaseRoutes } from "@/lib/case-routes";
import { cn } from "@/lib/cn";

type Board = Schemas["BoardOut"];

export function EvidenceBoard({
  sessionId, board, evidence, onChange,
}: {
  sessionId: string;
  board: Board;
  evidence: Evidence[];
  onChange: (board: Board) => void;
}) {
  const { redirectFor } = useCaseRoutes(sessionId);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();

  async function updateTag(evidenceId: string, flagId: string, remove: boolean) {
    setBusy(true);
    setError(null);
    try {
      const result = remove
        ? await api.DELETE("/sessions/{session_id}/tags/{evidence_id}/{flag_id}", {
          params: { path: { session_id: sessionId, evidence_id: evidenceId, flag_id: flagId } },
        })
        : await api.POST("/sessions/{session_id}/tags", {
          params: { path: { session_id: sessionId } },
          body: { evidence_id: evidenceId, flag_id: flagId },
        });

      if (result.data) {
        onChange(result.data);
        setEditingId(null);
      } else if (!redirectFor(result.response, result.error)) {
        setError(apiErrorMessage(result.error, "Couldn’t update the tag. Try again."));
      }
    } catch {
      setError("Couldn’t reach RedFlag. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="board-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="board-heading" className="text-2xl">Evidence board</h2>
          <p className="mt-1 max-w-[70ch] text-sm text-muted">
            Mark which red flag each piece of evidence proves. Each tag uses 1 investigation point, and
            removing a tag doesn’t give it back. A wrong tag also takes 2 marks off your final score.
          </p>
        </div>
        <p role="status" className="paper rounded-sm bg-paper px-3 py-2 font-mono text-sm shadow-card tabular">
          <span className="text-2xl font-medium">{board.points_left}</span> / {board.total_points} investigation points left
        </p>
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="cork min-h-[calc(100dvh-16rem)] rounded-sm p-5 sm:p-8 2xl:p-12">
        {evidence.length === 0 && <p className="paper w-fit rounded-sm bg-paper px-4 py-3 shadow-card">Search a location to add evidence to the board.</p>}
        <ul className="grid gap-x-8 gap-y-10 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {evidence.map((item, index) => {
            const tagged = board.tags.filter((tag) => tag.evidence_id === item.id);
            const available = board.flags.filter((flag) => !tagged.some((tag) => tag.flag_id === flag.id));
            const editing = item.id === editingId;
            return (
              <li key={item.id} className={cn("relative min-w-0", editing && "z-10")}>
                <svg viewBox="0 0 24 24" aria-hidden="true" className="absolute -top-2.5 left-1/2 z-10 size-6 -translate-x-1/2 drop-shadow">
                  <circle cx="12" cy="10" r="7" fill="#c3302a" />
                  <circle cx="9.5" cy="7.5" r="2.2" fill="#fff" opacity="0.45" />
                </svg>
                <div className={cn("paper h-full space-y-3 bg-paper p-4 pt-5 shadow-lifted sm:p-5 sm:pt-6", ["md:-rotate-1", "md:rotate-[0.7deg]", "md:-rotate-[0.4deg]"][index % 3])}>
                  <h3 className="font-semibold">{item.title}</h3>
                  <p className="line-clamp-4 whitespace-pre-wrap break-words text-sm text-muted">{item.content}</p>
                  {tagged.length > 0 && (
                    <ul className="flex flex-wrap gap-2">
                      {tagged.map(({ flag_id }, tagIndex) => {
                        const label = board.flags.find(({ id }) => id === flag_id)?.label ?? flag_id;
                        return (
                          <motion.li
                            key={flag_id}
                            initial={reduceMotion ? false : { opacity: 0, y: -18, scale: 1.12, rotate: -6 }}
                            animate={{ opacity: 1, y: 0, scale: 1, rotate: tagIndex % 2 ? 1.5 : -1.5 }}
                            transition={{ type: "spring", stiffness: 420, damping: 22 }}
                            className="inline-flex items-center gap-1 bg-note py-1 pr-1 pl-2.5 text-sm font-medium text-note-ink shadow-card"
                          >
                            <span>{label}</span>
                            <button
                              type="button"
                              aria-label={"Remove " + label + " from " + item.title}
                              disabled={busy}
                              className="grid size-8 shrink-0 place-items-center rounded-sm hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-red"
                              onClick={() => void updateTag(item.id, flag_id, true)}
                            >
                              <X aria-hidden="true" className="size-4" />
                            </button>
                          </motion.li>
                        );
                      })}
                    </ul>
                  )}
                  <Button
                    variant="secondary"
                    aria-expanded={editing}
                    disabled={busy || board.points_left <= 0 || !available.length}
                    onClick={() => setEditingId(editing ? null : item.id)}
                  >
                    {editing ? "Close flags" : "Tag red flag"}
                  </Button>
                  {editing && (
                    <ul aria-label={"Red flags for " + item.title} className="max-h-52 space-y-1 overflow-y-auto border-t border-line pt-2">
                      {available.map((flag) => (
                        <li key={flag.id}>
                          <Button
                            variant="ghost"
                            disabled={busy || board.points_left <= 0}
                            className="w-full justify-start text-left"
                            onClick={() => void updateTag(item.id, flag.id, false)}
                          >
                            {flag.label}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
