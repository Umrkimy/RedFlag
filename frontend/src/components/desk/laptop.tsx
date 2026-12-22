"use client";

import { ArrowLeft, Folder, Globe, LockKeyhole, Mail } from "lucide-react";
import { motion, useAnimationControls, useReducedMotion } from "motion/react";
import { useState, type FormEvent } from "react";

import { EvidenceContent, type Evidence } from "@/components/evidence-viewer";
import { browserHistory, laptopFiles, laptopMail } from "@/lib/desk-data";

type App = "browser" | "mail" | "files";
const apps: { id: App; label: string; Icon: typeof Globe }[] = [
  { id: "browser", label: "Browser", Icon: Globe },
  { id: "mail", label: "Mail", Icon: Mail },
  { id: "files", label: "Files", Icon: Folder },
];

export function Laptop({
  unlocked, evidence, read, onUnlock, onRead,
}: {
  unlocked: boolean;
  evidence: Evidence[];
  read: string[];
  onUnlock: (code: string) => Promise<boolean>;
  onRead: (item: Evidence) => void;
}) {
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [app, setApp] = useState<App>("browser");
  const [openId, setOpenId] = useState<string | null>(null);
  const [mailIndex, setMailIndex] = useState<number | null>(null);
  const shake = useAnimationControls();
  const reduceMotion = useReducedMotion();
  const found = evidence.filter((item) => item.spot === app);
  const opened = found.find(({ id }) => id === openId);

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

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="flex min-h-0 flex-1 flex-col rounded-t-xl bg-[#1b1d21] p-3 pb-2 ring-1 ring-[#3a3d44]">
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-sm bg-[#e9e7e1] text-[#1a1a1a]">
          {!unlocked ? (
            <div className="grid h-full place-items-center bg-[radial-gradient(circle_at_50%_30%,#4d6c84,#1d2a36_70%)] p-4 text-white">
              <motion.form animate={shake} onSubmit={submit} className="flex w-56 flex-col items-center gap-3">
                <span className="grid size-16 place-items-center rounded-full bg-white/15 font-serif text-2xl">A</span>
                <p className="font-semibold">Aina</p>
                <label htmlFor="laptop-pin" className="sr-only">Password</label>
                <div className="flex w-full items-center gap-2 rounded-full bg-white/15 px-3 ring-1 ring-white/25 focus-within:ring-2 focus-within:ring-white">
                  <LockKeyhole aria-hidden="true" className="size-4 shrink-0 opacity-80" />
                  <input
                    id="laptop-pin"
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={8}
                    value={code}
                    onChange={(event) => { setCode(event.target.value); setWrong(false); }}
                    placeholder="Password"
                    className="min-h-10 w-full bg-transparent text-sm text-white placeholder:text-white/60 focus:outline-none"
                  />
                </div>
                <button type="submit" disabled={!code || checking} className="min-h-10 rounded-full bg-white/90 px-5 text-sm font-semibold text-[#1d2a36] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                  {checking ? "Checking…" : "Unlock"}
                </button>
                <p role="status" className="min-h-5 text-sm text-[#ffd2cc]">{wrong ? "Incorrect password." : ""}</p>
                <p className="text-xs text-white/70">Hint: something only Aina would know.</p>
              </motion.form>
            </div>
          ) : (
            <div className="flex h-full">
              <nav aria-label="Laptop apps" className="flex w-16 shrink-0 flex-col items-center gap-1 bg-[#d8d5cd] py-3">
                {apps.map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={app === id}
                    onClick={() => { setApp(id); setOpenId(null); setMailIndex(null); }}
                    className="flex w-14 flex-col items-center gap-0.5 rounded-md py-1.5 text-[11px] font-medium aria-pressed:bg-white/80 hover:bg-white/50 focus-visible:outline-2 focus-visible:outline-red"
                  >
                    <Icon aria-hidden="true" className="size-5" />
                    {label}
                  </button>
                ))}
              </nav>
              <div className="paper min-w-0 flex-1 overflow-y-auto bg-paper p-4">
                {(opened || mailIndex !== null) && (
                  <button type="button" onClick={() => { setOpenId(null); setMailIndex(null); }} className="mb-3 flex min-h-9 items-center gap-1 text-sm font-medium text-blue focus-visible:outline-2 focus-visible:outline-red">
                    <ArrowLeft aria-hidden="true" className="size-4" /> Back
                  </button>
                )}
                {opened ? <EvidenceContent evidence={opened} /> : mailIndex !== null ? (
                  <article>
                    <h3 className="font-semibold">{laptopMail[mailIndex].subject}</h3>
                    <p className="text-sm text-muted">From {laptopMail[mailIndex].from}</p>
                    <p className="mt-3">{laptopMail[mailIndex].body}</p>
                  </article>
                ) : app === "browser" ? (
                  <>
                    <h3 className="mb-2 text-sm font-semibold text-muted">History</h3>
                    <ul className="divide-y divide-line rounded-sm border border-line bg-white/60">
                      {found.map((item) => (
                        <li key={item.id}>
                          <button type="button" onClick={() => { setOpenId(item.id); onRead(item); }} className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red">
                            <Globe aria-hidden="true" className="size-4 shrink-0 text-muted" />
                            <span className="min-w-0 flex-1 truncate font-medium">{item.title}</span>
                            {!read.includes(item.id) && <span className="size-2 rounded-full bg-red"><span className="sr-only">Not read</span></span>}
                          </button>
                        </li>
                      ))}
                      {browserHistory.map((row) => (
                        <li key={row.url} className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted">
                          <Globe aria-hidden="true" className="size-4 shrink-0" />
                          <span className="min-w-0 flex-1 truncate">{row.title}</span>
                          <span className="hidden font-mono text-xs sm:inline">{row.url}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : app === "mail" ? (
                  <ul className="divide-y divide-line rounded-sm border border-line bg-white/60">
                    {laptopMail.map((mail, index) => (
                      <li key={mail.subject}>
                        <button type="button" onClick={() => setMailIndex(index)} className="w-full px-3 py-2.5 text-left hover:bg-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red">
                          <span className="block text-sm font-semibold">{mail.from}</span>
                          <span className="block truncate text-sm text-muted">{mail.subject}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {laptopFiles.map((file) => (
                      <li key={file.name} className="flex flex-col items-center gap-1 rounded-sm p-2 text-center text-xs">
                        <Folder aria-hidden="true" className="size-8 text-[#8a7a55]" />
                        <span className="w-full truncate font-medium">{file.name}</span>
                        <span className="text-muted">{file.size}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="h-3.5 shrink-0 rounded-b-xl bg-gradient-to-b from-[#3a3d44] to-[#24262b]" />
    </div>
  );
}
