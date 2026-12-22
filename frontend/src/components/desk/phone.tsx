"use client";

import { Camera, ChevronLeft, Image as ImageIcon, Landmark, MessageCircle, MessageSquare, Send } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";

import { AppScreen, cameraRoll, PhotoThumb } from "@/components/desk/app-screens";
import type { Evidence } from "@/components/evidence-viewer";
import { bankHistory, phoneApps, type Spot } from "@/lib/desk-data";
import { cn } from "@/lib/cn";

const icons: Partial<Record<Spot, typeof Camera>> = {
  whatsapp: MessageCircle,
  instagram: Camera,
  telegram: Send,
  messages: MessageSquare,
  gallery: ImageIcon,
  bank: Landmark,
};

function preview(item: Evidence) {
  const line = item.content.replace(/^\[[^\]]+\]\s*/, "").split("\n").map((part) => part.trim()).find((part) => part && !part.endsWith(":")) ?? "";
  return line.length > 60 ? line.slice(0, 58) + "…" : line;
}

export function Phone({
  evidence, opened, read, loadingSpot, onOpenApp, onRead,
}: {
  evidence: Evidence[];
  opened: Spot[];
  read: string[];
  loadingSpot: Spot | null;
  onOpenApp: (spot: Spot) => void;
  onRead: (item: Evidence) => void;
}) {
  const [app, setApp] = useState<Spot | null>(null);
  const [itemId, setItemId] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();
  const current = phoneApps.find(({ spot }) => spot === app);
  const items = evidence.filter((item) => item.spot === app);
  const item = items.find(({ id }) => id === itemId);

  function openApp(spot: Spot) {
    setApp(spot);
    setItemId(null);
    onOpenApp(spot);
  }

  function openItem(next: Evidence) {
    setItemId(next.id);
    onRead(next);
  }

  const screen = !current ? "home" : item ? "item" : "app";

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-[24rem] flex-col rounded-[2.6rem] bg-[#0d0e10] p-2.5 shadow-lifted ring-1 ring-[#3a3d44]">
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[2.1rem] bg-[#f2f2f4] text-[#111]">
        <div className="absolute inset-x-0 top-0 z-20 flex h-11 items-center justify-between px-7 text-xs font-semibold">
          <span className={cn(screen === "home" && "text-white")}>9:41</span>
          <span className="absolute top-2.5 left-1/2 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
          <span className={cn("font-mono", screen === "home" && "text-white")}>5G</span>
        </div>
        <AnimatePresence initial={false} mode="popLayout">
          {screen === "home" && (
            <motion.div
              key="home"
              initial={reduceMotion ? false : { opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.04 }}
              transition={{ duration: 0.22 }}
              className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#6a5b8c,#2b2540_55%,#16131f)] px-5 pt-16"
            >
              <p className="text-center text-5xl font-light text-white/95 tabular">9:41</p>
              <p className="mb-8 text-center text-sm text-white/75">Wednesday, 11 March</p>
              <ul className="grid grid-cols-3 gap-x-4 gap-y-5">
                {phoneApps.map(({ spot, label, color }) => {
                  const Icon = icons[spot] ?? MessageCircle;
                  const unseen = !opened.includes(spot);
                  return (
                    <li key={spot}>
                      <button
                        type="button"
                        onClick={() => openApp(spot)}
                        aria-label={unseen ? label + ", not opened" : label}
                        className="group flex w-full flex-col items-center gap-1.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      >
                        <span className="relative grid size-14 place-items-center rounded-[1.1rem] shadow-md transition-transform duration-200 ease-out group-hover:scale-105 group-active:scale-95" style={{ background: color }}>
                          <Icon aria-hidden="true" className="size-7 text-white" strokeWidth={1.8} />
                          {unseen && <span aria-hidden="true" className="absolute -top-1 -right-1 size-3.5 rounded-full bg-[#ff3b30] ring-2 ring-[#2b2540]" />}
                        </span>
                        <span className="text-xs font-medium text-white">{label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          )}
          {screen !== "home" && current && (
            <motion.div
              key={screen + (itemId ?? "") + current.spot}
              initial={reduceMotion ? false : { x: 40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { x: -30, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 flex flex-col bg-[#f2f2f4] pt-11"
            >
              <div className="flex min-h-11 items-center gap-1 border-b border-black/10 bg-white/90 px-2">
                <button
                  type="button"
                  onClick={() => (item ? setItemId(null) : setApp(null))}
                  className="flex min-h-11 items-center gap-0.5 rounded px-1 text-sm font-medium focus-visible:outline-2 focus-visible:outline-red"
                  style={{ color: current.color }}
                >
                  <ChevronLeft aria-hidden="true" className="size-5" />
                  {item ? current.label : "Home"}
                </button>
                <span className="ml-auto truncate pr-2 text-sm font-semibold">{item ? item.title : current.label}</span>
              </div>
              <div className={cn("min-h-0 flex-1 overflow-y-auto", !item && "paper p-3")}>
                {loadingSpot === current.spot && <p role="status" className="p-3 text-center text-sm text-[#666]">Opening {current.label}…</p>}
                {item ? <AppScreen evidence={item} /> : (
                  <>
                    {loadingSpot !== current.spot && items.length === 0 && (
                      <p className="p-4 text-center text-sm text-[#666]">Nothing about the job here.</p>
                    )}
                    <ul className={cn(current.spot === "gallery" ? "-m-3 grid grid-cols-3 gap-0.5 bg-white" : "divide-y divide-black/10 overflow-hidden rounded-xl bg-white")}>
                      {current.spot === "gallery" && cameraRoll.map((look, index) => <li key={index} aria-hidden="true" className={cn("aspect-square", look)} />)}
                      {items.map((entry) => (
                        <li key={entry.id}>
                          <button
                            type="button"
                            onClick={() => openItem(entry)}
                            className={cn(
                              "flex w-full text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red",
                              current.spot === "gallery"
                                ? "relative aspect-square flex-col justify-end overflow-hidden bg-[#1c1c1e] p-1 text-xs font-medium text-white"
                                : "min-h-14 items-center gap-3 px-3 py-2.5 hover:bg-black/[0.03]",
                            )}
                          >
                            {current.spot === "gallery" && <PhotoThumb content={entry.content} />}
                            {current.spot !== "gallery" && (
                              <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-white" style={{ background: current.color }}>
                                {entry.title[0]}
                              </span>
                            )}
                            <span className={cn("min-w-0 flex-1", current.spot === "gallery" && "relative flex-none self-end")}>
                              <span className={cn("flex items-center gap-1.5 font-semibold", current.spot === "gallery" ? "text-xs" : "text-sm")}>
                                <span className={cn("truncate", current.spot === "gallery" && "sr-only")}>{entry.title}</span>
                                {!read.includes(entry.id) && <span className="size-2 shrink-0 rounded-full" style={{ background: current.color }}><span className="sr-only">Unread</span></span>}
                              </span>
                              {current.spot !== "gallery" && <span className="block truncate text-xs text-[#666]">{preview(entry)}</span>}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    {current.spot === "bank" && (
                      <ul className="mt-3 divide-y divide-black/10 overflow-hidden rounded-xl bg-white text-sm">
                        {bankHistory.map((row) => (
                          <li key={row.label} className="flex items-center justify-between gap-2 px-3 py-2.5">
                            <span><span className="block font-medium">{row.label}</span><span className="text-xs text-[#666]">{row.date}</span></span>
                            <span className="font-mono text-xs tabular">{row.amount}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <span aria-hidden="true" className="absolute bottom-1.5 left-1/2 z-20 h-1 w-28 -translate-x-1/2 rounded-full bg-black/40" />
      </div>
    </div>
  );
}
