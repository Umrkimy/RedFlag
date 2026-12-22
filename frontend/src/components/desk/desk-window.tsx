"use client";

import { Maximize2, Minimize2, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type ReactNode, type RefObject } from "react";
import { Rnd } from "react-rnd";

import { cn } from "@/lib/cn";

type Box = { x: number; y: number; width: number; height: number };

const grip = (
  <span aria-hidden="true" className="absolute inset-0 grid place-items-center">
    <svg viewBox="0 0 10 10" className="size-2.5 text-[#8c8577]">
      <path d="M9 1 1 9M9 5 5 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  </span>
);

function fit(box: Box, area: HTMLElement | null, minHeight: number, keepRatio?: boolean): Box {
  if (!area) return box;
  const y = Math.min(box.y, Math.max(8, area.clientHeight - minHeight - 8));
  const room = area.clientHeight - y - 8;
  if (box.height <= room) return { ...box, y };
  const height = Math.max(room, minHeight);
  const width = keepRatio ? Math.round((box.width * height) / box.height) : box.width;
  return { ...box, y, width, height };
}

export function DeskWindow({
  anchor, title, box, minWidth, minHeight, keepRatio, z, desk, free, onFocus, onClose, children,
}: {
  anchor?: string;
  title: string;
  box: Box;
  minWidth: number;
  minHeight: number;
  keepRatio?: boolean;
  z: number;
  desk: RefObject<HTMLDivElement | null>;
  free: boolean;
  onFocus: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  const [current, setCurrent] = useState(() => fit(box, desk.current, minHeight, keepRatio));
  const [restore, setRestore] = useState<Box | null>(null);

  useEffect(() => {
    const area = desk.current;
    if (!free || !area) return;
    const observer = new ResizeObserver(() => {
      if (area.clientWidth === 0 || area.clientHeight === 0) return;
      setCurrent((previous) => {
        const width = Math.min(previous.width, area.clientWidth);
        const height = keepRatio ? Math.round((previous.height * width) / previous.width) : Math.min(previous.height, area.clientHeight);
        const x = Math.max(0, Math.min(previous.x, area.clientWidth - width));
        const y = Math.max(0, Math.min(previous.y, area.clientHeight - height));
        if (x === previous.x && y === previous.y && width === previous.width && height === previous.height) return previous;
        return { x, y, width, height };
      });
    });
    observer.observe(area);
    return () => observer.disconnect();
  }, [desk, free, keepRatio]);

  function toggleMax() {
    if (restore) {
      setCurrent(restore);
      setRestore(null);
      return;
    }
    const area = desk.current;
    if (!area) return;
    setRestore(current);
    setCurrent({ x: 0, y: 0, width: area.clientWidth, height: area.clientHeight });
  }

  const frame = (
    <motion.section
      aria-label={title}
      initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      onPointerDownCapture={onFocus}
      onFocusCapture={onFocus}
      className="flex h-full w-full flex-col overflow-hidden rounded-md shadow-lifted ring-1 ring-black/40"
    >
      <header
        onDoubleClick={free ? toggleMax : undefined}
        className={cn(
          "window-handle flex min-h-10 shrink-0 items-center justify-between gap-2 bg-[#2e261e] pl-3 text-sm font-semibold text-[#ece5d6] select-none",
          free && "cursor-grab active:cursor-grabbing",
        )}
      >
        <span className="truncate">{title}</span>
        <span className="window-buttons flex shrink-0">
          {free && (
            <button
              type="button"
              aria-label={(restore ? "Restore " : "Maximise ") + title}
              onClick={toggleMax}
              className="grid size-10 place-items-center hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red"
            >
              {restore ? <Minimize2 aria-hidden="true" className="size-4" /> : <Maximize2 aria-hidden="true" className="size-4" />}
            </button>
          )}
          <button
            type="button"
            aria-label={"Close " + title}
            onClick={onClose}
            className="grid size-10 place-items-center hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </span>
      </header>
      <div className="min-h-0 flex-1 overflow-auto">{children}</div>
    </motion.section>
  );

  if (!free) {
    return <div id={anchor} className="relative w-full scroll-mt-4" style={{ zIndex: z, height: box.height }}>{frame}</div>;
  }

  return (
    <Rnd
      bounds=".desk-area"
      position={{ x: current.x, y: current.y }}
      size={{ width: current.width, height: current.height }}
      minWidth={minWidth}
      minHeight={minHeight}
      lockAspectRatio={keepRatio}
      dragHandleClassName="window-handle"
      cancel=".window-buttons"
      style={{ zIndex: z, top: 0, left: 0 }}
      onDragStart={onFocus}
      onResizeStart={onFocus}
      onDragStop={(_, data) => { setRestore(null); setCurrent((previous) => ({ ...previous, x: data.x, y: data.y })); }}
      onResizeStop={(_, __, element, ___, position) => {
        setRestore(null);
        setCurrent({ ...position, width: element.offsetWidth, height: element.offsetHeight });
      }}
      resizeHandleComponent={{ bottomRight: grip, bottomLeft: <span className="relative block h-full w-full -scale-x-100">{grip}</span> }}
      resizeHandleStyles={{ bottomRight: { width: 18, height: 18, right: 0, bottom: 0 }, bottomLeft: { width: 18, height: 18, left: 0, bottom: 0 } }}
    >
      {frame}
    </Rnd>
  );
}
