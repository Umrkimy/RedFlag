"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { Button } from "@/components/button";
import { useStored } from "@/lib/use-stored";

export type TourStep = { target?: string; title: string; text: string };

type Rect = { top: number; left: number; width: number; height: number };

export function Tutorial({ steps, user, replay = false, onClose }: { steps: TourStep[]; user: string; replay?: boolean; onClose?: () => void }) {
  const reduceMotion = useReducedMotion();
  const [seen, setSeen] = useStored(`redflag_tutorial_done_${user}`, false);
  const [show] = useState(() => replay || !seen);
  const [closed, setClosed] = useState(false);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const next = useRef<HTMLButtonElement>(null);
  const step = steps[index];
  const open = show && !closed && Boolean(step);
  const setDone = useCallback(() => {
    setClosed(true);
    onClose?.();
  }, [onClose]);

  useEffect(() => {
    if (show) setSeen(true);
  }, [show, setSeen]);

  useLayoutEffect(() => {
    if (!open) return;
    function measure() {
      const element = step.target ? document.querySelector(`[data-tour="${step.target}"]`) : null;
      if (!element) return setRect(null);
      let box = element.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) {
        element.scrollIntoView({ block: "center" });
        box = element.getBoundingClientRect();
      }
      setRect({ top: box.top - 6, left: box.left - 6, width: box.width + 12, height: box.height + 12 });
    }
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    next.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setDone();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, open, setDone]);

  if (!open) return null;
  const last = index === steps.length - 1;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text">
      <div className={rect ? "absolute inset-0" : "absolute inset-0 bg-black/55"} onClick={() => setDone()} />
      {rect && (
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={rect}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none fixed rounded-md ring-4 ring-lamp shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]"
        />
      )}
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
          className="pixel-panel fixed inset-x-4 bottom-6 mx-auto max-w-md p-5 sm:bottom-10"
        >
          <p className="font-mono text-xs text-muted">Step {index + 1} of {steps.length}</p>
          <h2 id="tour-title" className="mt-1 text-lg font-semibold">{step.title}</h2>
          <p id="tour-text" className="mt-2 leading-relaxed">{step.text}</p>
          <div className="mt-4 flex flex-wrap justify-between gap-2">
            <Button variant="ghost" onClick={() => setDone()}>Skip tutorial</Button>
            <div className="flex gap-2">
              {index > 0 && <Button variant="secondary" onClick={() => setIndex(index - 1)}>Back</Button>}
              <Button ref={next} onClick={() => (last ? setDone() : setIndex(index + 1))}>{last ? "Start investigating" : "Next"}</Button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
