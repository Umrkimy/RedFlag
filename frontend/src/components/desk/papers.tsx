"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";

import { BagBar, type Bagging } from "@/components/desk/bag-bar";
import { PaperDoc, hasPaperDoc } from "@/components/desk/paper-docs";
import type { Evidence } from "@/components/evidence-viewer";
import { cn } from "@/lib/cn";

type Paper = { id: string; title: string; body: string; evidence?: Evidence };

const spots = [
  { x: "3%", y: "5%", r: -2 },
  { x: "36%", y: "4%", r: 1.5 },
  { x: "69%", y: "6%", r: -1.5 },
  { x: "5%", y: "53%", r: 1 },
  { x: "38%", y: "52%", r: -1 },
  { x: "70%", y: "54%", r: 2 },
];

const widths: Record<string, string> = {
  dc_sticky: "w-[20cqw]",
  dc_student_id: "w-[30cqw] rounded-[0.6em]",
  ev_offer_letter: "w-[28cqw]",
  dc_notes: "w-[27cqw]",
  dc_timetable: "w-[29cqw]",
};

export function Papers({ papers: items, read, onRead, bagged, misbagged, onBag }: Bagging & { papers: Evidence[]; read: string[]; onRead: (item: Evidence) => void }) {
  const area = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [openId, setOpenId] = useState<string | null>(null);
  const [top, setTop] = useState<string | null>(null);
  const papers: Paper[] = items.map((item) => ({ id: item.id, title: item.title, body: item.content, evidence: item }));
  const open = papers.find(({ id }) => id === openId);

  function readPaper(paper: Paper) {
    setOpenId(paper.id);
    if (paper.evidence) onRead(paper.evidence);
  }

  return (
    <div ref={area} className="@container relative h-full min-h-[18rem] overflow-hidden bg-[#3b2a1d] bg-[repeating-linear-gradient(90deg,rgb(255_255_255/0.025)_0_2px,transparent_2px_14px)]">
      <p className="sr-only">Drag the papers around. Select one to read it.</p>
      {papers.map((paper, index) => {
        const spot = spots[index % spots.length];
        return (
          <motion.button
            key={paper.id}
            type="button"
            drag
            dragConstraints={area}
            dragMomentum={false}
            onDragStart={() => setTop(paper.id)}
            onTap={() => readPaper(paper)}
            onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); readPaper(paper); } }}
            whileDrag={reduceMotion ? undefined : { scale: 1.04, rotate: 0 }}
            initial={false}
            style={{ left: spot.x, top: spot.y, rotate: spot.r, zIndex: top === paper.id ? 20 : index + 1 }}
            aria-label={paper.title + (read.includes(paper.id) ? "" : ", not read")}
            className={cn(
              "absolute cursor-grab text-left text-[clamp(0.5rem,1.1cqw,0.8rem)] leading-snug shadow-lifted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red active:cursor-grabbing",
              widths[paper.id] ?? "w-[28cqw]",
              !hasPaperDoc(paper.id) && "bg-[#f4eee0] p-[clamp(0.6rem,1.6cqw,1.2rem)] text-[#1f1c16]",
            )}
          >
            <span aria-hidden="true" className="pointer-events-none block max-h-[22cqw] overflow-hidden">
              {hasPaperDoc(paper.id) ? <PaperDoc id={paper.id} body={paper.body} /> : <><span className="mb-1 block font-semibold">{paper.title}</span><span className="line-clamp-4 whitespace-pre-line opacity-85">{paper.body}</span></>}
            </span>
            {!read.includes(paper.id) && <span aria-hidden="true" className="absolute -top-1.5 -right-1.5 size-3 rounded-full bg-red ring-2 ring-[#3b2a1d]" />}
          </motion.button>
        );
      })}
      <AnimatePresence>
        {open && (
          <motion.div
            key={open.id}
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 grid place-items-center bg-black/55 p-4"
            onClick={() => setOpenId(null)}
          >
            <motion.article
              initial={reduceMotion ? false : { scale: 0.92, rotate: -2 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              onClick={(event) => event.stopPropagation()}
              className="paper relative max-h-full w-full max-w-md overflow-y-auto bg-paper p-4 text-base shadow-lifted sm:text-lg"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold">{open.title}</h3>
                <button type="button" aria-label="Put the paper down" onClick={() => setOpenId(null)} className="grid size-10 shrink-0 place-items-center rounded-sm hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-red">
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>
              <div className="shadow-card"><PaperDoc id={open.id} body={open.body} /></div>
              {open.evidence && <div className="-mx-4 -mb-4 mt-5"><BagBar item={open.evidence} bagged={bagged} misbagged={misbagged} onBag={onBag} /></div>}
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
