"use client";

import { Camera, ChevronLeft, Image as ImageIcon, Landmark, MessageCircle, MessageSquare, Send } from "lucide-react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "motion/react";
import { useState } from "react";

import { AppScreen, cameraRoll, PhotoThumb } from "@/components/desk/app-screens";
import { BagBar, type Bagging } from "@/components/desk/bag-bar";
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
  const line = item.content.replace(/^\[[^\]]+\]\s*/, "").split("\n").map((part) => part.trim()).find((part) => part && !part.endsWith(":") && !/^@[\w.]+(\s*\(\w+\))?$/.test(part)) ?? "";
  return line.length > 60 ? line.slice(0, 58) + "…" : line;
}

function SpotLock({ spot, onUnlock }: { spot: Spot; onUnlock: (code: string) => Promise<boolean> }) {
  const [code, setCode] = useState("");
  const [wrong, setWrong] = useState(false);
  const [checking, setChecking] = useState(false);
  const shake = useAnimationControls();
  const reduceMotion = useReducedMotion();
  const bank = spot === "bank";

  async function submit(value: string) {
    if (!value || checking) return;
    setChecking(true);
    const ok = await onUnlock(value);
    setChecking(false);
    if (!ok) {
      setWrong(true);
      setCode("");
      if (!reduceMotion) void shake.start({ x: [0, -10, 10, -7, 7, 0], transition: { duration: 0.4 } });
    }
  }

  if (bank) {
    return (
      <div className="flex h-full flex-col items-center bg-[linear-gradient(#1f4e8c,#14365f)] px-5 pt-8 text-white">
        <Landmark aria-hidden="true" className="size-10" />
        <p className="mt-2 font-semibold">Bank Seri</p>
        <p className="text-sm text-white/80">Enter your 6-digit PIN</p>
        <motion.div animate={shake} className="my-5 flex gap-2.5" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <span key={index} className={cn("size-3 rounded-full border border-white", index < code.length && "bg-white")} />
          ))}
        </motion.div>
        <p role="status" className="min-h-5 text-xs text-[#ffd2cc]">{wrong ? "Wrong PIN." : ""}</p>
        <div className="mt-2 grid w-full max-w-[14rem] grid-cols-3 gap-2" role="group" aria-label="PIN keypad">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((key) => key === "" ? <span key="blank" /> : (
            <button
              key={key}
              type="button"
              disabled={checking}
              aria-label={key === "⌫" ? "Delete" : key}
              onClick={() => {
                setWrong(false);
                if (key === "⌫") { setCode((value) => value.slice(0, -1)); return; }
                const next = (code + key).slice(0, 6);
                setCode(next);
                if (next.length === 6) void submit(next);
              }}
              className="grid aspect-square place-items-center rounded-full bg-white/15 text-lg font-medium hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white"
            >
              {key}
            </button>
          ))}
        </div>
        <p className="mt-4 text-center text-xs text-white/75">Forgot PIN? Hint: the last 6 digits of my student number.</p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col items-center bg-white px-6 pt-10 text-center text-[#111]">
      <span className="grid size-16 place-items-center rounded-full bg-[#3a95d5] text-white"><Send aria-hidden="true" className="size-8" /></span>
      <p className="mt-3 font-semibold">Nexora Official Group</p>
      <p className="text-sm text-[#707579]">Private group. Enter the invite code to join.</p>
      <motion.form animate={shake} onSubmit={(event) => { event.preventDefault(); void submit(code.trim().toUpperCase()); }} className="mt-5 w-full space-y-2">
        <label htmlFor="invite-code" className="sr-only">Invite code</label>
        <input
          id="invite-code"
          autoComplete="off"
          maxLength={20}
          value={code}
          onChange={(event) => { setCode(event.target.value); setWrong(false); }}
          placeholder="Invite code"
          className="min-h-11 w-full rounded-lg border border-[#dadce0] px-3 text-center font-mono tracking-widest uppercase focus-visible:outline-2 focus-visible:outline-[#3a95d5]"
        />
        <button type="submit" disabled={!code.trim() || checking} className="min-h-11 w-full rounded-lg bg-[#3a95d5] font-semibold text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3a95d5]">
          {checking ? "Joining…" : "Join group"}
        </button>
        <p role="status" className="min-h-5 text-xs text-[#d93025]">{wrong ? "That invite code doesn’t work." : ""}</p>
      </motion.form>
    </div>
  );
}

export function Phone({
  spotItems, locked, opened, read, loadingSpot, onOpenApp, onUnlock, onRead, bagged, misbagged, onBag,
}: Bagging & {
  spotItems: Record<string, Evidence[]>;
  locked: Spot[];
  opened: Spot[];
  read: string[];
  loadingSpot: Spot | null;
  onOpenApp: (spot: Spot) => void;
  onUnlock: (spot: Spot, code: string) => Promise<boolean>;
  onRead: (item: Evidence) => void;
}) {
  const [app, setApp] = useState<Spot | null>(null);
  const [itemId, setItemId] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();
  const current = phoneApps.find(({ spot }) => spot === app);
  const items = app ? spotItems[app] ?? [] : [];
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
              <div className={cn("relative min-h-0 flex-1 overflow-y-auto", !item && !locked.includes(current.spot) && "paper p-3")}>
                {loadingSpot === current.spot && <p role="status" className="p-3 text-center text-sm text-[#666]">Opening {current.label}…</p>}
                {locked.includes(current.spot) && !item ? (
                  <SpotLock spot={current.spot} onUnlock={(code) => onUnlock(current.spot, code)} />
                ) : item ? (
                  <>
                    <AppScreen evidence={item} />
                    <BagBar item={item} bagged={bagged} misbagged={misbagged} onBag={onBag} />
                  </>
                ) : (
                  <>
                    {loadingSpot !== current.spot && items.length === 0 && (
                      <p className="p-4 text-center text-sm text-[#666]">Nothing here.</p>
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
