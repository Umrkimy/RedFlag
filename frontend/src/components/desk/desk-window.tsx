"use client";

import { X } from "lucide-react";
import { motion, useDragControls, useReducedMotion } from "motion/react";
import type { ReactNode, RefObject } from "react";

import { cn } from "@/lib/cn";

export function DeskWindow({
  title, x, y, z, width, desk, free, onFocus, onClose, children, className, bodyClassName,
}: {
  title: string;
  x: number;
  y: number;
  z: number;
  width: string;
  desk: RefObject<HTMLDivElement | null>;
  free: boolean;
  onFocus: () => void;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  const controls = useDragControls();
  const reduceMotion = useReducedMotion();

  return (
    <motion.section
      aria-label={title}
      drag={free}
      dragListener={false}
      dragControls={controls}
      dragMomentum={false}
      dragElastic={0}
      dragConstraints={desk}
      initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      onPointerDownCapture={onFocus}
      onFocusCapture={onFocus}
      style={free ? { left: x, top: y, zIndex: z, width } : { zIndex: z }}
      className={cn(
        free ? "absolute" : "relative w-full",
        "flex max-h-[calc(100%-1rem)] flex-col overflow-hidden rounded-md shadow-lifted ring-1 ring-black/40",
        className,
      )}
    >
      <header
        onPointerDown={(event) => { if (free) controls.start(event); }}
        className={cn(
          "flex min-h-10 shrink-0 items-center justify-between gap-2 bg-[#2a2e36] pl-3 text-sm font-semibold text-[#ece5d6] select-none",
          free && "cursor-grab active:cursor-grabbing",
        )}
      >
        <span className="truncate">{title}</span>
        <button
          type="button"
          aria-label={"Close " + title}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={onClose}
          className="grid size-10 shrink-0 place-items-center hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </header>
      <div className={cn("min-h-0 flex-1 overflow-y-auto", bodyClassName)}>{children}</div>
    </motion.section>
  );
}
