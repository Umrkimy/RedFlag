import { BadgeCheck, Bookmark, CheckCheck, Heart, Link2, MessageCircle, Pin, Send, ShieldCheck } from "lucide-react";

import type { Evidence } from "@/components/evidence-viewer";
import { cn } from "@/lib/cn";

type Line = { who: string | null; text: string };

function lines(content: string): Line[] {
  return content.split("\n").filter((line) => line.trim()).map((line) => {
    const match = line.match(/^([^:]{1,45}):\s*(.+)$/);
    return match ? { who: match[1].trim(), text: match[2].trim() } : { who: null, text: line.trim() };
  });
}

function shortName(who: string) {
  return who.match(/\(([^)]+)\)/)?.[1] ?? who;
}

function Avatar({ name, color, className }: { name: string; color: string; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("grid shrink-0 place-items-center rounded-full font-semibold text-white", className ?? "size-9 text-sm")} style={{ background: color }}>
      {name.replace(/[^A-Za-z]/g, "")[0]?.toUpperCase() ?? "?"}
    </span>
  );
}

function WhatsApp({ content }: { content: string }) {
  const group = content.match(/^\[([^\]]+)\]/)?.[1];
  const all = lines(content.replace(/^\[[^\]]+\]\s*/, ""));
  const people = [...new Set(all.map(({ who }) => who).filter((who): who is string => !!who && who.toLowerCase() !== "aina"))];
  const contact = group ?? shortName(people[0] ?? "Unknown");
  return (
    <div className="flex h-full min-h-[24rem] flex-col bg-[#efeae2] font-sans text-[#111b21]">
      <div className="flex items-center gap-2.5 bg-[#f0f2f5] px-3 py-2 shadow-sm">
        <Avatar name={contact} color="#8696a0" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{contact}</span>
          <span className="block truncate text-xs text-[#667781]">{group ? [...people, "You"].join(", ") : "last seen 5 days ago"}</span>
        </span>
      </div>
      <div className="flex-1 space-y-1.5 bg-[radial-gradient(rgb(0_0_0/0.045)_1px,transparent_1.5px)] bg-[length:14px_14px] p-3">
        <p className="mx-auto mb-2 w-fit rounded-md bg-white/90 px-2.5 py-1 text-[11px] font-medium text-[#54656f] uppercase shadow-sm">Tuesday</p>
        {all.map((line, index) => {
          const minutes = 9 * 60 + 15 + index * 3;
          const stamp = `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
          if (!line.who) {
            return <p key={index} className="mx-auto my-2 w-fit max-w-[90%] rounded-md bg-[#fff5c4] px-2.5 py-1 text-center text-xs text-[#54656f] shadow-sm">{line.text.replace(/^\(|\)$/g, "")}</p>;
          }
          const mine = line.who.toLowerCase() === "aina";
          return (
            <div key={index} className={cn("relative w-fit max-w-[85%] rounded-lg px-2.5 pt-1.5 pb-1 text-sm shadow-[0_1px_0.5px_rgb(11_20_26/0.13)]", mine ? "ml-auto rounded-tr-none bg-[#d9fdd3]" : "rounded-tl-none bg-white")}>
              {group && !mine && <span className="block text-xs font-semibold text-[#1fa855]">{line.who}</span>}
              {line.text}
              <span className="float-right mt-1.5 -mb-0.5 ml-2 inline-flex items-center gap-0.5 text-[10px] text-[#667781]">
                {stamp}
                {mine && <CheckCheck aria-label="Read" className="size-3.5 text-[#53bdeb]" />}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Telegram({ content }: { content: string }) {
  const group = content.match(/^\[([^\]]+)\]/)?.[1] ?? "Group";
  const [head, ...restLines] = content.replace(/^\[[^\]]+\]\s*/, "").split("\n").filter((line) => line.trim());
  const pinned = /^pinned by/i.test(head ?? "");
  const headMatch = (head ?? "").match(/^(?:Pinned by\s+)?([^:]{1,40}):\s*(.*)$/i);
  const sender = headMatch?.[1].trim() ?? "Admin";
  const body: Line[] = [
    ...(headMatch?.[2] ? [{ who: null, text: headMatch[2] }] : headMatch ? [] : [{ who: null, text: head ?? "" }]),
    ...lines(restLines.join("\n")),
  ];
  return (
    <div className="flex h-full min-h-[24rem] flex-col bg-[#cfe3c4] text-[#000]">
      <div className="flex items-center gap-2.5 bg-white px-3 py-2 shadow-sm">
        <Avatar name={group} color="#3a95d5" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{group}</span>
          <span className="block text-xs text-[#8a8a8a]">{group === "Saved Messages" ? "Only you can see this" : "2,481 members, 112 online"}</span>
        </span>
      </div>
      {pinned && (
        <div className="flex items-center gap-2 border-b border-black/5 bg-white/95 px-3 py-1.5 text-xs">
          <Pin aria-hidden="true" className="size-3.5 text-[#3a95d5]" />
          <span className="truncate"><span className="font-semibold text-[#3a95d5]">Pinned message</span> · {body[0]?.text}</span>
        </div>
      )}
      <div className="flex-1 bg-[radial-gradient(rgb(255_255_255/0.35)_1.5px,transparent_2px)] bg-[length:22px_22px] p-3">
        <div className="flex items-end gap-2">
          <Avatar name={sender} color="#e17076" className="size-8 text-xs" />
          <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-sm shadow-sm">
            <p className="mb-0.5 text-xs font-semibold text-[#e17076]">{sender}</p>
            <div className="space-y-1">
              {body.map((line, index) => (
                <p key={index} className={cn(line.who && "font-mono text-[13px]")}>{line.who ? `${line.who}: ${line.text}` : line.text}</p>
              ))}
            </div>
            <p className="mt-1 text-right text-[10px] text-[#8a8a8a]">21:04</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Instagram({ evidence }: { evidence: Evidence }) {
  const story = /story/i.test(evidence.title);
  if (story) {
    const quote = evidence.content.match(/"([^"]+)"/)?.[1] ?? evidence.content;
    const link = quote.match(/([a-z0-9-]+\.[a-z]+\/\S+)/i)?.[1];
    const handle = evidence.content.match(/@[\w.]+/)?.[0] ?? "@friend";
    return (
      <div className="relative flex h-full min-h-[26rem] flex-col bg-[linear-gradient(160deg,#3b1d5e,#b2344f_55%,#f0a04b)] p-3 text-white">
        <div className="flex gap-1">
          <span className="h-0.5 flex-1 rounded bg-white" />
          <span className="h-0.5 flex-1 rounded bg-white/40" />
        </div>
        <div className="mt-2.5 flex items-center gap-2 text-sm font-semibold">
          <Avatar name={handle} color="#262626" className="size-7 text-xs ring-2 ring-white/70" />
          {handle.slice(1)} <span className="font-normal text-white/70">3h</span>
        </div>
        <div className="my-auto space-y-4 text-center">
          <p className="mx-auto w-fit max-w-[90%] rotate-[-2deg] rounded-lg bg-white px-3 py-2 text-[15px] font-semibold text-[#111]">{quote.replace(link ?? "", "").replace(/:\s*$/, "")}</p>
          {link && (
            <p className="mx-auto flex w-fit items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-sm font-semibold text-[#3b82f6]">
              <Link2 aria-hidden="true" className="size-4" /> {link}
            </p>
          )}
        </div>
        <p className="mt-auto rounded-full border border-white/60 px-4 py-2 text-sm text-white/80">Send message</p>
      </div>
    );
  }
  const all = evidence.content.split("\n").filter((line) => line.trim());
  const account = all[0]?.match(/^@([\w.]+)(?:\s*\((\w+)\))?$/);
  const [headline, ...rest] = account ? all.slice(1) : all;
  const handle = account?.[1] ?? "instagram.user";
  const verified = account?.[2]?.toLowerCase() === "verified";
  const sponsored = account?.[2]?.toLowerCase() === "sponsored";
  return (
    <div className="h-full min-h-[24rem] bg-white text-[#262626]">
      <div className="flex items-center gap-2 px-3 py-2.5 text-sm font-semibold">
        <Avatar name={handle} color="linear-gradient(45deg,#f09433,#dc2743,#bc1888)" className="size-8 text-xs" />
        <span className="flex items-center gap-1">{handle} {verified && <BadgeCheck aria-label="Verified" className="size-3.5 text-[#0095f6]" />}</span>
        {sponsored && <span className="ml-auto text-xs font-normal text-[#737373]">Sponsored</span>}
      </div>
      <div className="grid aspect-square place-items-center bg-[linear-gradient(135deg,#ffd84d,#ff7a59)] p-6 text-center">
        <p className="font-serif text-2xl leading-tight font-semibold text-[#1d1300]">{headline}</p>
      </div>
      <div className="flex items-center gap-3.5 px-3 pt-2.5">
        <Heart aria-hidden="true" className="size-6" /><MessageCircle aria-hidden="true" className="size-6" /><Send aria-hidden="true" className="size-6" />
        <Bookmark aria-hidden="true" className="ml-auto size-6" />
      </div>
      <p className="px-3 pt-1.5 text-sm font-semibold">4,218 likes</p>
      <p className="px-3 pt-1 pb-3 text-sm"><span className="font-semibold">{handle}</span> {rest.join(" ")}</p>
    </div>
  );
}

function Messages({ content }: { content: string }) {
  const [sender, ...rest] = content.split(":");
  const text = rest.join(":").trim() || content;
  return (
    <div className="h-full min-h-[22rem] bg-white text-black">
      <div className="flex flex-col items-center gap-1 border-b border-black/10 bg-[#f6f6f6] py-3">
        <Avatar name={sender} color="linear-gradient(#a5abb8,#858994)" className="size-12 text-lg" />
        <span className="text-xs">{sender} &rsaquo;</span>
      </div>
      <p className="pt-4 text-center text-[11px] text-[#8e8e93]">Text Message · Today 9:31 AM</p>
      <div className="p-3">
        {text.split(/(?<=\.)\s+(?=Bank)/).map((part, index) => (
          <p key={index} className="mb-1 w-fit max-w-[80%] rounded-[1.1rem] rounded-bl-md bg-[#e9e9eb] px-3 py-2 text-[15px] leading-snug">{part}</p>
        ))}
      </div>
    </div>
  );
}

function fields(content: string) {
  return content.split(/\n|\.\s+(?=[A-Z][a-z]+:)/).map((part) => part.trim()).filter(Boolean).map((part) => {
    const match = part.match(/^([A-Za-z ]{2,20}):\s*(.+)$/);
    return match ? { label: match[1], value: match[2].replace(/\.$/, "") } : { label: null, value: part.replace(/\.$/, "") };
  });
}

function Receipt({ content, compact }: { content: string; compact?: boolean }) {
  const rows = fields(content.replace(/^[\s\S]*?(Transfer successful)/, "$1"));
  const amount = rows.find(({ label }) => label === "Amount")?.value;
  return (
    <div className={cn("bg-white text-[#14213d]", compact ? "p-3" : "min-h-full")}>
      {!compact && (
        <div className="flex items-center gap-2 bg-[#1f4e8c] px-4 py-3 text-sm font-semibold text-white">
          <ShieldCheck aria-hidden="true" className="size-4" /> Bank Seri
        </div>
      )}
      <div className={cn("text-center", compact ? "pt-1" : "px-4 pt-6")}>
        <span className="mx-auto grid size-11 place-items-center rounded-full bg-[#e3f4ea] text-[#1c8a4a]">
          <CheckCheck aria-hidden="true" className="size-6" />
        </span>
        <p className="mt-2 text-sm font-semibold">Transfer successful</p>
        {amount && <p className="mt-1 font-mono text-3xl font-semibold tabular">{amount}</p>}
      </div>
      <dl className={cn("mt-4 divide-y divide-dashed divide-[#c9d3e3] border-y border-dashed border-[#c9d3e3] text-sm", compact ? "mx-0" : "mx-4")}>
        {rows.filter(({ label, value }) => label !== "Amount" && !/^Transfer successful/.test(value)).map((row, index) => (
          <div key={index} className="flex justify-between gap-3 py-2">
            <dt className="text-[#5b6b85]">{row.label ?? "Note"}</dt>
            <dd className="text-right font-medium">{row.value}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-3 py-2">
          <dt className="text-[#5b6b85]">Reference no.</dt>
          <dd className="font-mono text-xs tabular">BSR2603{String(content.length).padStart(4, "0")}</dd>
        </div>
      </dl>
    </div>
  );
}

function Photo({ content }: { content: string }) {
  const note = content.match(/^([\s\S]*?):\s*Transfer/)?.[1];
  return (
    <div className="flex h-full min-h-[24rem] flex-col bg-black text-white">
      <p className="px-3 py-2 text-center text-xs text-white/70">Photos</p>
      <div className="grid flex-1 place-items-center p-4">
        <div className="w-full max-w-[15rem] -rotate-2 overflow-hidden rounded-sm shadow-[0_8px_24px_rgb(0_0_0/0.6)] brightness-95 contrast-[1.05]">
          <Receipt content={content} compact />
        </div>
      </div>
      {note && <p className="px-4 pb-4 text-xs text-white/70">{note}</p>}
    </div>
  );
}

export function AppScreen({ evidence }: { evidence: Evidence }) {
  switch (evidence.spot) {
    case "whatsapp": return <WhatsApp content={evidence.content} />;
    case "telegram": return <Telegram content={evidence.content} />;
    case "instagram": return <Instagram evidence={evidence} />;
    case "messages": return <Messages content={evidence.content} />;
    case "bank": return <Receipt content={evidence.content} />;
    case "gallery": return <Photo content={evidence.content} />;
    default: return null;
  }
}

export function PhotoThumb({ content }: { content: string }) {
  const amount = content.match(/RM[\d,.]+/)?.[0];
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center bg-[#2a2a2e]">
      <span className="block w-[68%] -rotate-3 rounded-[2px] bg-white px-1.5 py-2 text-center text-[#14213d] shadow-[0_4px_10px_rgb(0_0_0/0.5)]">
        <span className="mx-auto mb-1 block size-3 rounded-full bg-[#1c8a4a]" />
        <span className="block text-[7px] leading-tight">Transfer successful</span>
        {amount && <span className="block font-mono text-[9px] font-semibold">{amount}</span>}
        <span className="mt-1 block h-px bg-[#c9d3e3]" />
        <span className="mt-0.5 block h-px w-2/3 bg-[#c9d3e3]" />
      </span>
    </span>
  );
}

export const cameraRoll = [
  "bg-[linear-gradient(160deg,#f6b26b,#e0607e_60%,#5b3a7a)]",
  "bg-[radial-gradient(circle_at_40%_45%,#f3d9a4_0_22%,#b5652b_23%_34%,#e9e4da_35%)]",
  "bg-[linear-gradient(#7fb3e6,#cfe6f7_55%,#5e8f4e_56%,#3f6e35)]",
  "bg-[linear-gradient(135deg,#3b3f46,#8a8f99)]",
  "bg-[radial-gradient(circle_at_50%_60%,#ffcf6e_0_18%,#d7462f_19%_30%,#f1ece2_31%)]",
  "bg-[linear-gradient(#20324a,#4c6a8f_60%,#c9a46a)]",
  "bg-[linear-gradient(120deg,#d4e7d0,#8fbf88)]",
  "bg-[linear-gradient(200deg,#ece2d0,#c2a77d)]",
];

export const phoneSpots = new Set(["whatsapp", "telegram", "instagram", "messages", "bank", "gallery"]);
