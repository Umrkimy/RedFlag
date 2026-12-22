"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";

import type { Evidence } from "@/components/evidence-viewer";
import { deskPapers } from "@/lib/desk-data";
import { cn } from "@/lib/cn";

type Paper = { id: string; title: string; body: string; evidence?: Evidence };

const spots = [
  { x: "4%", y: "6%", r: -6 },
  { x: "44%", y: "4%", r: 4 },
  { x: "10%", y: "48%", r: 3 },
  { x: "52%", y: "46%", r: -4 },
  { x: "30%", y: "24%", r: -1 },
];

const looks: Record<string, string> = {
  sticky: "bg-note text-note-ink font-mono w-36",
  student_id: "bg-[#dfe8f1] text-[#1b2733] w-52 rounded-md",
};

export function Papers({ evidence, read, onRead }: { evidence: Evidence[]; read: string[]; onRead: (item: Evidence) => void }) {
  const area = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [openId, setOpenId] = useState<string | null>(null);
  const [top, setTop] = useState<string | null>(null);
  const papers: Paper[] = [
    ...evidence.filter(({ spot }) => spot === "papers").map((item) => ({ id: item.id, title: item.title, body: item.content, evidence: item })),
    ...deskPapers,
  ];
  const open = papers.find(({ id }) => id === openId);

  function readPaper(paper: Paper) {
    setOpenId(paper.id);
    if (paper.evidence) onRead(paper.evidence);
  }

  return (
    <div ref={area} className="relative h-[26rem] overflow-hidden bg-[#3b2a1d] 2xl:h-[38rem] bg-[repeating-linear-gradient(90deg,rgb(255_255_255/0.025)_0_2px,transparent_2px_14px)]">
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
              "absolute cursor-grab p-3 text-left text-xs leading-snug shadow-lifted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red active:cursor-grabbing",
              looks[paper.id] ?? "w-48 bg-[#f7f2e7] text-[#1f1c16]",
            )}
          >
            <span className="mb-1 flex items-center gap-1.5 font-semibold">
              {paper.title}
              {paper.evidence && !read.includes(paper.id) && <span className="size-2 rounded-full bg-red"><span className="sr-only">Not read</span></span>}
            </span>
            <span className="line-clamp-4 whitespace-pre-line opacity-80">{paper.body}</span>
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
              className={cn("paper relative max-h-full w-full max-w-sm overflow-y-auto p-5 shadow-lifted", looks[open.id] ? looks[open.id] + " !w-full text-sm" : "bg-paper")}
            >
              <button type="button" aria-label="Put the paper down" onClick={() => setOpenId(null)} className="absolute top-1 right-1 grid size-10 place-items-center rounded-sm hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-red">
                <X aria-hidden="true" className="size-4" />
              </button>
              <h3 className="mb-2 pr-8 font-semibold">{open.title}</h3>
              <p className="whitespace-pre-line">{open.body}</p>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
