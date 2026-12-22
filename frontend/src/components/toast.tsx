"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect } from "react";

export type Notice = { id: number; text: string; tone?: "find" | "break" };

export function Toast({ notice, onDone }: { notice: Notice | null; onDone: () => void }) {
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(onDone, 3800);
    return () => clearTimeout(timer);
  }, [notice, onDone]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      <AnimatePresence>
        {notice && (
          <motion.p
            key={notice.id}
            initial={reduceMotion ? false : { opacity: 0, y: 16, rotate: -1.5 }}
            animate={{ opacity: 1, y: 0, rotate: -1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className={
              notice.tone === "break"
                ? "rounded-sm bg-red px-4 py-2.5 font-medium text-white shadow-lifted"
                : "rounded-sm bg-note px-4 py-2.5 font-medium text-note-ink shadow-lifted"
            }
          >
            {notice.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
