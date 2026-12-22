import { cn } from "@/lib/cn";

function rows(body: string) {
  return body.split("\n").map((line) => line.trim()).filter(Boolean);
}

function after(line: string | undefined, label: RegExp) {
  return (line ?? "").replace(label, "").trim();
}

function Barcode() {
  const bars = [2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1];
  return (
    <span aria-hidden="true" className="flex h-5 items-stretch gap-[1.5px]">
      {bars.map((width, index) => <span key={index} className="bg-[#1b2733]" style={{ width }} />)}
    </span>
  );
}

function StudentId({ body }: { body: string }) {
  const [uni, name, programme, number, birth] = rows(body);
  return (
    <div className="overflow-hidden rounded-[0.6em] bg-[#f4f7fb] text-[#1b2733] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]">
      <div className="flex items-center gap-[0.5em] bg-[#1f4e8c] px-[0.7em] py-[0.45em] text-white">
        <svg viewBox="0 0 20 22" aria-hidden="true" className="h-[1.6em] w-auto shrink-0">
          <path d="M10 1 19 4v7c0 5-4 9-9 10C5 20 1 16 1 11V4z" fill="#f2c14e" />
          <path d="M6 9h8M6 12h8M10 6v10" stroke="#1f4e8c" strokeWidth="1.6" />
        </svg>
        <span className="text-[0.72em] leading-tight font-bold tracking-wide">{uni}</span>
      </div>
      <div className="flex gap-[0.7em] p-[0.7em]">
        <div aria-hidden="true" className="grid aspect-[3/4] w-[28%] shrink-0 place-items-end overflow-hidden rounded-sm bg-[#c9d6e5]">
          <svg viewBox="0 0 30 40" className="w-full">
            <circle cx="15" cy="15" r="7" fill="#7c8ea3" />
            <path d="M3 40c0-9 5-14 12-14s12 5 12 14z" fill="#7c8ea3" />
            <path d="M7 15c0-7 4-10 8-10s8 3 8 10v7H7z" fill="#5b6b80" opacity=".55" />
          </svg>
        </div>
        <dl className="min-w-0 flex-1 space-y-[0.3em] text-[0.78em] leading-tight">
          <div><dt className="text-[0.8em] text-[#5b6b80] uppercase">Name</dt><dd className="font-bold">{name}</dd></div>
          <div><dt className="text-[0.8em] text-[#5b6b80] uppercase">Programme</dt><dd>{programme}</dd></div>
          <div className="flex gap-[1em]">
            <div><dt className="text-[0.8em] text-[#5b6b80] uppercase">Student no.</dt><dd className="font-mono">{after(number, /^student no\.?/i)}</dd></div>
            <div><dt className="text-[0.8em] text-[#5b6b80] uppercase">Date of birth</dt><dd>{after(birth, /^date of birth:?/i)}</dd></div>
          </div>
        </dl>
      </div>
      <div className="flex items-center justify-between border-t border-[#d5dde8] px-[0.7em] py-[0.35em]">
        <Barcode />
        <span className="text-[0.65em] text-[#5b6b80]">Valid until 09/2028</span>
      </div>
    </div>
  );
}

function OfferLetter({ body }: { body: string }) {
  const [company, heading, ...rest] = rows(body);
  const signAt = rest.findIndex((line) => /^yours/i.test(line));
  const text = signAt >= 0 ? rest.slice(0, signAt) : rest;
  const sign = signAt >= 0 ? rest.slice(signAt) : [];
  return (
    <div className="bg-white px-[1.2em] py-[1em] font-serif text-[#1f1c16]">
      <div className="flex items-center gap-[0.5em] border-b-2 border-[#7a2b2b] pb-[0.4em]">
        <span aria-hidden="true" className="grid size-[1.8em] place-items-center rounded-full bg-[#7a2b2b] text-[0.8em] font-bold text-white">N</span>
        <span className="text-[0.95em] font-bold tracking-[0.12em]">{company}</span>
      </div>
      <p className="mt-[0.3em] text-right text-[0.7em] text-[#6b6458]">Ref: NXM/HR/2026/0412</p>
      <p className="mt-[0.6em] text-center text-[0.85em] font-bold tracking-wide underline">{heading}</p>
      <div className="mt-[0.6em] space-y-[0.55em] text-[0.82em] leading-relaxed">
        {text.map((line, index) => <p key={index}>{line}</p>)}
      </div>
      {sign.length > 0 && (
        <div className="mt-[0.9em] text-[0.82em]">
          <p>{sign[0]}</p>
          <svg viewBox="0 0 120 30" aria-hidden="true" className="my-[0.2em] h-[1.8em] w-auto text-[#20348a]">
            <path d="M4 22c10-14 16-16 18-8s-6 10 0 6 10-14 16-6 4 8 12 2 10-10 14-2 6 6 16 0 14-6 18-2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          {sign.slice(1).map((line, index) => <p key={index} className="font-bold">{line}</p>)}
        </div>
      )}
    </div>
  );
}

const subjectColours = ["#f5c6c6", "#c9e4f5", "#d6efc7", "#f7e2b5", "#e1d1f2"];

function Timetable({ body }: { body: string }) {
  const classes = rows(body).map((line) => line.match(/^(\w{3})\s+(\d{1,2}:\d{2})\s+(.+)$/)).filter((match) => match !== null);
  return (
    <div className="bg-white p-[0.8em] text-[#1f1c16]">
      <p className="text-[0.8em] font-bold">Timetable · Semester 1 2026/2027</p>
      <table className="mt-[0.5em] w-full border-collapse text-[0.75em]">
        <thead>
          <tr className="bg-[#2f3b4c] text-left text-white">
            <th scope="col" className="px-[0.5em] py-[0.3em] font-semibold">Day</th>
            <th scope="col" className="px-[0.5em] py-[0.3em] font-semibold">Time</th>
            <th scope="col" className="px-[0.5em] py-[0.3em] font-semibold">Subject</th>
          </tr>
        </thead>
        <tbody>
          {classes.map(([, day, time, subject], index) => (
            <tr key={index} className="border-b border-[#e3ded2]">
              <td className="px-[0.5em] py-[0.35em] font-semibold">{day}</td>
              <td className="px-[0.5em] py-[0.35em] font-mono">{time}</td>
              <td className="px-[0.5em] py-[0.35em]">
                <span className="rounded-sm px-[0.4em] py-[0.1em]" style={{ background: subjectColours[index % subjectColours.length] }}>{subject}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LectureNotes({ body }: { body: string }) {
  return (
    <div className="bg-[#f6f3ea] bg-[repeating-linear-gradient(transparent_0_1.5em,#b9c7d8_1.5em_calc(1.5em+1px))] py-[0.4em] pr-[0.8em] pl-[2.2em] font-serif text-[#22305a] italic shadow-[inset_1.6em_0_0_-1.52em_#d98d8d]">
      <p className="text-right text-[0.75em] leading-[2em]">12/3 · Software Eng.</p>
      {rows(body).map((line, index) => (
        <p key={index} className={cn("leading-[1.5em]", /!$/.test(line) && "text-[#a3312b] underline decoration-wavy")}>{line}</p>
      ))}
    </div>
  );
}

function StickyNote({ body }: { body: string }) {
  return (
    <div className="relative bg-note px-[0.8em] pt-[1em] pb-[0.8em] font-mono text-note-ink">
      <span aria-hidden="true" className="absolute -top-[0.5em] left-1/2 h-[1em] w-[3em] -translate-x-1/2 rotate-[-3deg] bg-white/50" />
      {rows(body).map((line, index) => <p key={index} className="text-[1.05em] leading-snug">{line}</p>)}
    </div>
  );
}

const docs: Record<string, (props: { body: string }) => React.ReactNode> = {
  dc_student_id: StudentId,
  ev_offer_letter: OfferLetter,
  dc_timetable: Timetable,
  dc_notes: LectureNotes,
  dc_sticky: StickyNote,
};

export function hasPaperDoc(id: string) {
  return id in docs;
}

export function PaperDoc({ id, body }: { id: string; body: string }) {
  const Doc = docs[id];
  return Doc ? <Doc body={body} /> : <p className="whitespace-pre-line">{body}</p>;
}
