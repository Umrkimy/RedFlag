"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

import type { Schemas } from "@/lib/api/client";

type Event = Schemas["TimelineEvent"];

export function TimelinePuzzle({ events, order, onChange }: { events: Event[]; order: string[]; onChange: (next: string[]) => void }) {
  const reduceMotion = useReducedMotion();
  const byId = new Map(events.map((event) => [event.id, event]));

  function move(index: number, by: number) {
    const next = [...order];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    onChange(next);
  }

  return (
    <section aria-labelledby="timeline-title" className="pixel-panel mt-4 p-5">
      <h2 id="timeline-title" className="text-lg font-semibold">What happened, in order?</h2>
      <p className="mt-1 text-sm text-muted">Put the events of Aina’s case from first to last. Use the arrows to move them.</p>
      <ol className="mt-4 space-y-2">
        {order.map((id, index) => (
          <motion.li
            key={id}
            layout={!reduceMotion}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center gap-2 rounded-sm bg-soft p-2 shadow-card"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-sm bg-manila font-mono text-sm text-[#4a3d1f]">{index + 1}</span>
            <p className="flex-1 text-sm">{byId.get(id)?.text}</p>
            <span className="flex shrink-0 gap-1">
              <button
                type="button"
                aria-label={`Move “${byId.get(id)?.text}” earlier`}
                disabled={index === 0}
                onClick={() => move(index, -1)}
                className="grid size-10 place-items-center rounded-sm hover:bg-white/10 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-red"
              >
                <ArrowUp aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                aria-label={`Move “${byId.get(id)?.text}” later`}
                disabled={index === order.length - 1}
                onClick={() => move(index, 1)}
                className="grid size-10 place-items-center rounded-sm hover:bg-white/10 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-red"
              >
                <ArrowDown aria-hidden="true" className="size-4" />
              </button>
            </span>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
