"use client";

import { Pin, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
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
    <section aria-labelledby="board-heading" className="rounded-lg border border-line bg-soft p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="board-heading" className="text-xl font-semibold">Evidence board</h2>
        <p role="status" className="rounded-md border border-line bg-paper px-3 py-2 font-mono text-sm">
          Investigation points: {board.points_left} / {board.total_points}
        </p>
      </div>
      <p className="mb-4 text-sm text-muted">
        Each tag costs one investigation point. Wrong tags cost two points from your score.
        Removing a tag does not refund the investigation point.
      </p>
      <ErrorText>{error}</ErrorText>
      {evidence.length === 0 && <p className="text-muted">Search a location to add evidence to the board.</p>}
      <ul className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {evidence.map((item, index) => {
          const tagged = board.tags.filter((tag) => tag.evidence_id === item.id);
          const available = board.flags.filter((flag) => !tagged.some((tag) => tag.flag_id === flag.id));
          const editing = item.id === editingId;
          return (
            <li key={item.id} className="min-w-0">
              <Card className={cn("h-full space-y-3 p-4 sm:p-5", ["md:-rotate-1", "md:rotate-1", ""][index % 3])}>
                <div className="flex items-start gap-2">
                  <Pin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-red" />
                  <h3 className="font-semibold">{item.title}</h3>
                </div>
                <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm text-muted">{item.content}</p>
                {tagged.length > 0 && (
                  <ul className="flex flex-wrap gap-2">
                    {tagged.map(({ flag_id }) => {
                      const label = board.flags.find(({ id }) => id === flag_id)?.label ?? flag_id;
                      return (
                        <motion.li
                          key={flag_id}
                          initial={reduceMotion ? false : { opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="inline-flex items-center gap-1 rounded-sm bg-note px-2 py-1 text-sm text-note-ink shadow-card"
                        >
                          <span>{label}</span>
                          <button
                            type="button"
                            aria-label={"Remove " + label + " from " + item.title}
                            disabled={busy}
                            className="grid size-8 shrink-0 place-items-center rounded focus-visible:outline-2 focus-visible:outline-red"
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
                  <ul aria-label={"Red flags for " + item.title} className="max-h-48 space-y-1 overflow-y-auto border-t border-line pt-2">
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
              </Card>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
