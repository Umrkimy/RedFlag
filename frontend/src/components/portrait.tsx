"use client";

import Image from "next/image";
import { useId, useState } from "react";

import { cn } from "@/lib/cn";

export type Mood = "calm" | "nervous" | "caught";

const tints: Record<string, string> = {
  aina: "#6d5a7b",
  danial: "#4f6b62",
  mira: "#7b5d4a",
};

function Silhouette({ name, sprite }: { name: string; sprite?: boolean }) {
  const tint = tints[name.toLowerCase()] ?? "#59606b";
  const shade = useId();
  return (
    <svg viewBox="0 0 120 150" aria-hidden="true" className="size-full">
      {!sprite && <rect width="120" height="150" fill={tint} />}
      {!sprite && <rect width="120" height="150" fill={`url(#${shade})`} />}
      <defs>
        <radialGradient id={shade} cx="50%" cy="30%" r="80%">
          <stop offset="0" stopColor="#fff" stopOpacity="0.18" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="58" r="25" fill={sprite ? tint : "#1d1b19"} opacity={sprite ? 1 : 0.82} />
      <path d="M14 150c3-34 22-52 46-52s43 18 46 52z" fill={sprite ? tint : "#1d1b19"} opacity={sprite ? 1 : 0.82} />
      <text x="60" y="66" textAnchor="middle" fontFamily="var(--font-serif)" fontSize="22" fill="#ece5d6">
        {name[0]}
      </text>
    </svg>
  );
}

export function Portrait({
  name, mood = "calm", variant = "card", className,
}: {
  name: string;
  mood?: Mood;
  variant?: "card" | "sprite";
  className?: string;
}) {
  const sprite = variant === "sprite";
  const src = `/characters/${name.toLowerCase()}-${mood}.png`;
  const [failed, setFailed] = useState<string | null>(null);

  return (
    <div className={cn("relative overflow-hidden", !sprite && "bg-soft", className)}>
      {failed === src ? <Silhouette name={name} sprite={sprite} /> : (
        <Image
          key={src}
          src={src}
          alt=""
          fill
          sizes={sprite ? "(min-width: 1024px) 40vw, 80vw" : "(min-width: 1024px) 220px, 40vw"}
          className={sprite ? "object-contain object-bottom" : "object-cover object-top"}
          onError={() => setFailed(src)}
        />
      )}
    </div>
  );
}
