"use client";

import {
  ArrowRight, BatteryFull, ChevronLeft, ChevronRight, Clock, Compass, Download, FileSpreadsheet, FileText, Folder,
  Inbox, LockKeyhole, Mail, Monitor, Search, Send, Trash2, Wifi, X,
} from "lucide-react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "motion/react";
import { useState, type FormEvent, type ReactNode } from "react";

import { BagBar, type Bagging } from "@/components/desk/bag-bar";
import type { Evidence } from "@/components/evidence-viewer";
import { cn } from "@/lib/cn";
import { browserHistory, laptopFiles, laptopMail } from "@/lib/desk-data";

type App = "browser" | "mail" | "files";

const dock: { id: App; label: string; Icon: typeof Compass; tile: string }[] = [
  { id: "files", label: "Finder", Icon: Folder, tile: "bg-[linear-gradient(#5ac8fa,#1e7ae6)]" },
  { id: "browser", label: "Safari", Icon: Compass, tile: "bg-[linear-gradient(#fdfdfd,#d8dde5)] text-[#1e7ae6]" },
  { id: "mail", label: "Mail", Icon: Mail, tile: "bg-[linear-gradient(#6cc4ff,#1873e8)]" },
];

const wallpaper = "bg-[radial-gradient(ellipse_80%_60%_at_20%_110%,#f08a4b_0%,transparent_60%),radial-gradient(ellipse_70%_70%_at_90%_10%,#7d4fd8_0%,transparent_60%),linear-gradient(160deg,#1b2a6b,#3b2a8a_45%,#b04a7a)]";

function Lights({ onClose }: { onClose?: () => void }) {
  return (
    <span className="flex items-center gap-1.5">
      <button type="button" aria-label="Close window" onClick={onClose} className="grid size-3 place-items-center rounded-full bg-[#ff5f57] ring-1 ring-black/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1e7ae6]" />
      <span aria-hidden="true" className="size-3 rounded-full bg-[#febc2e] ring-1 ring-black/10" />
      <span aria-hidden="true" className="size-3 rounded-full bg-[#28c840] ring-1 ring-black/10" />
    </span>
  );
}

function MacWindow({ title, toolbar, onClose, children }: { title: string; toolbar?: ReactNode; onClose: () => void; children: ReactNode }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.section
      aria-label={title}
      initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="absolute inset-x-[3%] top-8 bottom-16 flex flex-col overflow-hidden rounded-[10px] bg-white text-[#1d1d1f] shadow-[0_20px_50px_rgb(0_0_0/0.45)] ring-1 ring-black/20"
    >
      <div className="flex min-h-10 shrink-0 items-center gap-3 border-b border-black/10 bg-[#ececec] px-3">
        <Lights onClose={onClose} />
        {toolbar ?? <span className="flex-1 text-center text-xs font-semibold text-[#4d4d4d]">{title}</span>}
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </motion.section>
  );
}

export function WebPage({ evidence }: { evidence: Evidence }) {
  const query = evidence.content.match(/Search:\s*"?([^"\n]+)"?/)?.[1];
  const result = evidence.content.match(/Result:\s*(.+)/)?.[1];
  if (!query && !result) return <p className="whitespace-pre-wrap p-5 text-sm">{evidence.content}</p>;
  return (
    <div className="min-h-full bg-[#f4f6f9] text-[#1d2433]">
      <div className="flex items-center gap-2 bg-[#14365f] px-5 py-3 text-white">
        <span className="grid size-7 place-items-center rounded-sm bg-white/15 text-xs font-bold">CR</span>
        <span className="text-sm font-semibold">Company Registry · e-Search</span>
      </div>
      <div className="mx-auto max-w-lg space-y-4 p-5">
        <div className="flex items-center gap-2 rounded-md border border-[#c8d1de] bg-white px-3 py-2 text-sm">
          <Search aria-hidden="true" className="size-4 text-[#7a879a]" />
          <span className="flex-1">{query}</span>
          <span className="rounded bg-[#14365f] px-2 py-0.5 text-xs font-semibold text-white">Search</span>
        </div>
        <div className="rounded-md border border-[#f0c7c3] bg-[#fdf0ef] p-4">
          <p className="text-xs font-semibold tracking-wide text-[#a33a2f] uppercase">0 results</p>
          <p className="mt-1 text-base font-semibold">{result}</p>
          <p className="mt-2 text-xs text-[#5b6577]">Check the spelling, or search by registration number.</p>
        </div>
      </div>
    </div>
  );
}

export function Laptop({
  unlocked, pages, read, onUnlock, onSearch, onRead, bagged, misbagged, onBag,
}: Bagging & {
  unlocked: boolean;
  pages: Evidence[];
  read: string[];
  onUnlock: (code: string) => Promise<boolean>;
  onSearch: (query: string) => Promise<Evidence[] | null>;
  onRead: (item: Evidence) => void;
}) {
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [app, setApp] = useState<App | null>("browser");
  const [pageId, setPageId] = useState<string | null>(null);
  const [mailIndex, setMailIndex] = useState(0);
  const [fileName, setFileName] = useState<string | null>(null);
  const shake = useAnimationControls();
  const reduceMotion = useReducedMotion();
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [missed, setMissed] = useState<string | null>(null);
  const page = pages.find(({ id }) => id === pageId);
  const file = laptopFiles.find(({ name }) => name === fileName);
  const appName = app ? dock.find(({ id }) => id === app)?.label : "Finder";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!code || checking) return;
    setChecking(true);
    const ok = await onUnlock(code);
    setChecking(false);
    if (!ok) {
      setWrong(true);
      setCode("");
      if (!reduceMotion) void shake.start({ x: [0, -10, 10, -7, 7, 0], transition: { duration: 0.4 } });
    }
  }

  function openPage(item: Evidence) {
    setPageId(item.id);
    onRead(item);
  }

  async function runSearch(event: FormEvent) {
    event.preventDefault();
    const text = query.trim();
    if (!text || searching) return;
    setSearching(true);
    setMissed(null);
    const found = await onSearch(text);
    setSearching(false);
    if (found?.length) openPage(found[0]);
    else if (found) setMissed(text);
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="relative flex min-h-0 flex-1 flex-col rounded-t-[14px] bg-[#0c0c0d] p-[10px] pt-[14px] ring-1 ring-[#2c2c2e]">
        <span aria-hidden="true" className="absolute top-0 left-1/2 h-[10px] w-20 -translate-x-1/2 rounded-b-md bg-[#0c0c0d]" />
        <div className={cn("relative min-h-0 flex-1 overflow-hidden rounded-[4px] font-sans text-[#1d1d1f]", wallpaper)}>
          {!unlocked ? (
            <div className="grid h-full place-items-center bg-black/25 p-4 text-white backdrop-blur-md">
              <div className="absolute top-[10%] text-center">
                <p className="text-sm font-medium text-white/85">Tuesday 11 March</p>
                <p className="text-6xl font-semibold tracking-tight tabular">9:41</p>
              </div>
              <motion.form animate={shake} onSubmit={submit} className="mt-24 flex w-52 flex-col items-center gap-2.5">
                <span className="grid size-16 place-items-center rounded-full bg-[linear-gradient(#c9b8f0,#7b62c9)] text-2xl font-semibold shadow-lg">A</span>
                <p className="text-sm font-semibold">Aina</p>
                <label htmlFor="laptop-pin" className="sr-only">Password</label>
                <div className="flex w-full items-center gap-1 rounded-full bg-white/20 pr-1 pl-3 ring-1 ring-white/30 backdrop-blur focus-within:ring-2 focus-within:ring-white/80">
                  <input
                    id="laptop-pin"
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={8}
                    value={code}
                    onChange={(event) => { setCode(event.target.value); setWrong(false); }}
                    placeholder="Enter Password"
                    className="min-h-8 w-full bg-transparent text-sm text-white placeholder:text-white/70 focus:outline-none"
                  />
                  <button type="submit" aria-label="Unlock" disabled={!code || checking} className="grid size-6 shrink-0 place-items-center rounded-full bg-white/30 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-white">
                    {checking ? <LockKeyhole aria-hidden="true" className="size-3" /> : <ArrowRight aria-hidden="true" className="size-3.5" />}
                  </button>
                </div>
                <p role="status" className="min-h-5 text-xs text-[#ffd2cc]">{wrong ? "Incorrect password." : ""}</p>
                <p className="text-xs text-white/75">Hint: something only Aina would know.</p>
              </motion.form>
            </div>
          ) : (
            <>
              <div className="relative z-10 flex h-6 items-center gap-4 bg-white/30 px-3 text-[12px] text-[#111] backdrop-blur-md">
                <span className="font-bold">{appName}</span>
                <span className="hidden gap-4 sm:flex"><span>File</span><span>Edit</span><span>View</span><span>Window</span><span>Help</span></span>
                <span className="ml-auto flex items-center gap-3">
                  <Wifi aria-hidden="true" className="size-3.5" />
                  <BatteryFull aria-hidden="true" className="size-4" />
                  <span className="tabular">Tue 9:41</span>
                </span>
              </div>
              <AnimatePresence mode="wait">
                {app === "browser" && (
                  <MacWindow
                    key="browser"
                    title="Safari"
                    onClose={() => setApp(null)}
                    toolbar={(
                      <div className="flex flex-1 items-center gap-2">
                        <button type="button" aria-label="Back" disabled={!page} onClick={() => setPageId(null)} className="grid size-7 place-items-center rounded text-[#4d4d4d] hover:bg-black/5 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-[#1e7ae6]">
                          <ChevronLeft aria-hidden="true" className="size-4" />
                        </button>
                        <ChevronRight aria-hidden="true" className="size-4 text-[#b5b5b5]" />
                        <span className="mx-auto flex h-7 w-full max-w-sm items-center justify-center gap-1.5 rounded-md bg-[#dcdcdc] px-3 text-xs text-[#4d4d4d]">
                          <LockKeyhole aria-hidden="true" className="size-3" />
                          <span className="truncate">{page ? "e-search.registry.my" : "Start Page"}</span>
                        </span>
                      </div>
                    )}
                  >
                    <div className="h-full overflow-y-auto">
                      {page ? (
                        <div className="relative min-h-full">
                          <WebPage evidence={page} />
                          <BagBar item={page} bagged={bagged} misbagged={misbagged} onBag={onBag} />
                        </div>
                      ) : (
                        <div className="min-h-full bg-[#f6f6f8] p-5">
                          <form onSubmit={runSearch} className="mx-auto mb-6 max-w-md">
                            <label htmlFor="registry-search" className="mb-1.5 flex items-center gap-2 text-sm font-bold text-[#14365f]">
                              <span className="grid size-6 place-items-center rounded-sm bg-[#14365f] text-[10px] text-white">CR</span> Company Registry e-Search
                            </label>
                            <div className="flex gap-2">
                              <input
                                id="registry-search"
                                autoComplete="off"
                                maxLength={80}
                                value={query}
                                onChange={(event) => { setQuery(event.target.value); setMissed(null); }}
                                placeholder="Type a company name"
                                className="min-h-10 min-w-0 flex-1 rounded-md border border-[#c8d1de] bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-[#1e7ae6]"
                              />
                              <button type="submit" disabled={!query.trim() || searching} className="min-h-10 rounded-md bg-[#14365f] px-4 text-sm font-semibold text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e7ae6]">
                                {searching ? "Searching…" : "Search"}
                              </button>
                            </div>
                            <p role="status" className="mt-1.5 min-h-5 text-xs text-[#5b6577]">
                              {missed ? `No record to show for “${missed}”. Try the exact company name from the case.` : "Check whether a company is really registered."}
                            </p>
                          </form>
                          <h3 className="mb-3 text-base font-bold">Recently visited</h3>
                          <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">
                            {pages.map((item) => (
                              <li key={item.id}>
                                <button type="button" onClick={() => openPage(item)} className="relative flex w-full flex-col items-center gap-2 rounded-lg p-2 text-center text-xs hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-[#1e7ae6]">
                                  <span className="grid aspect-[4/3] w-full place-items-center rounded-md bg-[#14365f] text-sm font-bold text-white shadow-sm">CR</span>
                                  <span className="line-clamp-2 font-medium">{item.title}</span>
                                  {!read.includes(item.id) && <span className="absolute top-1 right-1 size-2.5 rounded-full bg-[#ff3b30]"><span className="sr-only">Not read</span></span>}
                                </button>
                              </li>
                            ))}
                            {browserHistory.map((row) => (
                              <li key={row.url} className="flex flex-col items-center gap-2 p-2 text-center text-xs text-[#6e6e73]">
                                <span className="grid aspect-[4/3] w-full place-items-center rounded-md bg-white font-mono text-[11px] shadow-sm ring-1 ring-black/5">{row.url}</span>
                                <span className="line-clamp-2">{row.title}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </MacWindow>
                )}
                {app === "mail" && (
                  <MacWindow key="mail" title="Inbox — Mail" onClose={() => setApp(null)}>
                    <div className="grid h-full grid-cols-[7.5rem_minmax(0,14rem)_minmax(0,1fr)] text-xs">
                      <nav aria-label="Mailboxes" className="space-y-0.5 bg-[#e8e6ea]/90 p-2 text-[#3a3a3c]">
                        <p className="flex items-center gap-1.5 rounded bg-black/10 px-2 py-1 font-medium"><Inbox aria-hidden="true" className="size-3.5 text-[#1e7ae6]" /> Inbox <span className="ml-auto">{laptopMail.length}</span></p>
                        <p className="flex items-center gap-1.5 px-2 py-1"><Send aria-hidden="true" className="size-3.5 text-[#1e7ae6]" /> Sent</p>
                        <p className="flex items-center gap-1.5 px-2 py-1"><Trash2 aria-hidden="true" className="size-3.5 text-[#1e7ae6]" /> Trash</p>
                      </nav>
                      <ul className="divide-y divide-black/5 overflow-y-auto border-r border-black/10">
                        {laptopMail.map((mail, index) => (
                          <li key={mail.subject}>
                            <button
                              type="button"
                              aria-pressed={mailIndex === index}
                              onClick={() => setMailIndex(index)}
                              className="w-full px-3 py-2 text-left aria-pressed:bg-[#1e7ae6] aria-pressed:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1e7ae6]"
                            >
                              <span className="flex justify-between gap-2"><span className="truncate font-semibold">{mail.from}</span><span className="shrink-0 opacity-70">{mail.time}</span></span>
                              <span className="block truncate">{mail.subject}</span>
                              <span className="block truncate opacity-70">{mail.body}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                      <article className="overflow-y-auto p-4">
                        <p className="text-sm font-semibold">{laptopMail[mailIndex].from}</p>
                        <p className="text-[#6e6e73]">To: Aina · {laptopMail[mailIndex].time}</p>
                        <h3 className="mt-3 border-t border-black/10 pt-3 text-base font-semibold">{laptopMail[mailIndex].subject}</h3>
                        <p className="mt-2 text-sm leading-relaxed">{laptopMail[mailIndex].body}</p>
                      </article>
                    </div>
                  </MacWindow>
                )}
                {app === "files" && (
                  <MacWindow
                    key="files"
                    title="Documents"
                    onClose={() => setApp(null)}
                    toolbar={<span className="flex flex-1 items-center gap-2 text-xs font-semibold text-[#4d4d4d]"><ChevronLeft aria-hidden="true" className="size-4 text-[#b5b5b5]" /> Documents</span>}
                  >
                    <div className="relative grid h-full grid-cols-[8rem_minmax(0,1fr)] text-xs">
                      <nav aria-label="Finder sidebar" className="space-y-0.5 bg-[#e8e6ea]/90 p-2 text-[#3a3a3c]">
                        <p className="px-2 pb-1 text-[10px] font-semibold text-[#8e8e93]">Favourites</p>
                        <p className="flex items-center gap-1.5 px-2 py-1"><Clock aria-hidden="true" className="size-3.5 text-[#1e7ae6]" /> Recents</p>
                        <p className="flex items-center gap-1.5 px-2 py-1"><Monitor aria-hidden="true" className="size-3.5 text-[#1e7ae6]" /> Desktop</p>
                        <p className="flex items-center gap-1.5 rounded bg-black/10 px-2 py-1 font-medium"><FileText aria-hidden="true" className="size-3.5 text-[#1e7ae6]" /> Documents</p>
                        <p className="flex items-center gap-1.5 px-2 py-1"><Download aria-hidden="true" className="size-3.5 text-[#1e7ae6]" /> Downloads</p>
                      </nav>
                      <ul className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] content-start gap-2 overflow-y-auto p-3">
                        {laptopFiles.map((entry) => {
                          const sheet = entry.name.endsWith(".xlsx");
                          const Icon = sheet ? FileSpreadsheet : FileText;
                          const colour = sheet ? "text-[#1d7a45]" : entry.name.endsWith(".pdf") ? "text-[#d6342c]" : "text-[#2b6bd6]";
                          return (
                            <li key={entry.name}>
                              <button type="button" onClick={() => setFileName(entry.name)} className="flex w-full flex-col items-center gap-1 rounded-md p-2 text-center hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-[#1e7ae6]">
                                <Icon aria-hidden="true" strokeWidth={1.3} className={cn("size-11", colour)} />
                                <span className="line-clamp-2 w-full break-all font-medium">{entry.name}</span>
                                <span className="text-[#8e8e93]">{entry.size}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                      <AnimatePresence>
                        {file && (
                          <motion.div
                            initial={reduceMotion ? false : { opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="absolute inset-4 flex flex-col overflow-hidden rounded-lg bg-white shadow-[0_12px_40px_rgb(0_0_0/0.35)] ring-1 ring-black/15"
                          >
                            <div className="flex items-center gap-2 border-b border-black/10 bg-[#f2f2f2] px-3 py-1.5">
                              <button type="button" aria-label="Close preview" onClick={() => setFileName(null)} className="grid size-6 place-items-center rounded hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-[#1e7ae6]">
                                <X aria-hidden="true" className="size-3.5" />
                              </button>
                              <span className="truncate font-semibold">{file.name}</span>
                            </div>
                            <p className="flex-1 overflow-y-auto p-5 text-sm leading-relaxed whitespace-pre-line">{file.preview}</p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </MacWindow>
                )}
              </AnimatePresence>
              <nav aria-label="Dock" className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 items-end gap-2 rounded-2xl bg-white/25 px-2.5 pt-2 pb-1.5 ring-1 ring-white/30 backdrop-blur-xl">
                {dock.map(({ id, label, Icon, tile }) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={label}
                    aria-pressed={app === id}
                    title={label}
                    onClick={() => setApp(id)}
                    className="group flex flex-col items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <span className={cn("grid size-10 place-items-center rounded-[10px] text-white shadow-md transition-transform duration-200 ease-out group-hover:-translate-y-1.5 group-hover:scale-110", tile)}>
                      <Icon aria-hidden="true" className="size-6" />
                    </span>
                    <span className={cn("size-1 rounded-full", app === id ? "bg-white/90" : "bg-transparent")} />
                  </button>
                ))}
              </nav>
            </>
          )}
        </div>
      </div>
      <div aria-hidden="true" className="relative h-4 shrink-0 rounded-b-[10px] bg-[linear-gradient(#e3e4e6,#b9bbbf_55%,#8f9196)] shadow-[0_6px_14px_rgb(0_0_0/0.45)]">
        <span className="absolute top-0 left-1/2 h-1.5 w-24 -translate-x-1/2 rounded-b-md bg-[#a5a7ab]" />
      </div>
    </div>
  );
}
