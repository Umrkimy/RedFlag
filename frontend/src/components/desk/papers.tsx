"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";

import { BagBar, type Bagging } from "@/components/desk/bag-bar";
import type { Evidence } from "@/components/evidence-viewer";
import { cn } from "@/lib/cn";

type Paper = { id: string; title: string; body: string; evidence?: Evidence };

const spots = [
  { x: "5%", y: "7%", r: -5 },
  { x: "39%", y: "5%", r: 3 },
  { x: "72%", y: "9%", r: -3 },
  { x: "9%", y: "52%", r: 2 },
  { x: "46%", y: "47%", r: -2 },
];

const looks: Record<string, string> = {
  dc_sticky: "bg-note text-note-ink font-mono w-[19cqw] min-w-32 max-w-56 shadow-[2px_6px_14px_rgb(0_0_0/0.45)]",
  dc_student_id: "bg-[#dfe8f1] text-[#1b2733] w-[30cqw] min-w-48 max-w-96 rounded-md border-t-[10px] border-[#1f4e8c]",
  dc_notes: "bg-[#f3f0e6] text-[#1f1c16] w-[26cqw] min-w-44 max-w-80 bg-[repeating-linear-gradient(transparent_0_1.35em,#b9c7d8_1.35em_calc(1.35em+1px))] pl-[1.4rem] shadow-[inset_1.1rem_0_0_-1.04rem_#d98d8d]",
  dc_timetable: "bg-[#f7f5ef] text-[#1f1c16] w-[27cqw] min-w-44 max-w-80 font-mono",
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
            className={cn(
              "absolute cursor-grab p-[clamp(0.6rem,1.6cqw,1.2rem)] text-left text-[clamp(0.72rem,1.45cqw,1rem)] leading-snug shadow-lifted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red active:cursor-grabbing",
              looks[paper.id] ?? "w-[30cqw] min-w-48 max-w-96 bg-[#f4eee0] text-[#1f1c16]",
            )}
          >
            <span className="mb-1 flex items-center gap-1.5 font-semibold">
              {paper.title}
              {!read.includes(paper.id) && <span className="size-2 rounded-full bg-red"><span className="sr-only">Not read</span></span>}
            </span>
            <span className="line-clamp-5 whitespace-pre-line opacity-85">{paper.body}</span>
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
              className={cn("paper relative max-h-full w-full max-w-md overflow-y-auto p-6 text-base shadow-lifted", looks[open.id] ? looks[open.id] + " !w-full text-sm" : "bg-paper")}
            >
              <button type="button" aria-label="Put the paper down" onClick={() => setOpenId(null)} className="absolute top-1 right-1 grid size-10 place-items-center rounded-sm hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-red">
                <X aria-hidden="true" className="size-4" />
              </button>
              <h3 className="mb-2 pr-8 font-semibold">{open.title}</h3>
              <p className="whitespace-pre-line">{open.body}</p>
              {open.evidence && <div className="-mx-6 -mb-6 mt-5"><BagBar item={open.evidence} bagged={bagged} misbagged={misbagged} onBag={onBag} /></div>}
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
