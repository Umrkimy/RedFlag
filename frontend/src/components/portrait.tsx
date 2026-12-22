"use client";

import Image from "next/image";
import { useState } from "react";

import { PixelSprite } from "@/components/pixel-sprite";
import { cn } from "@/lib/cn";

export type Mood = "calm" | "nervous" | "caught";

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
      {failed === src ? <PixelSprite name={name} mood={mood} backdrop={!sprite} /> : (
        <Image
          key={src}
          src={src}
          alt=""
          fill
          sizes={sprite ? "(min-width: 1024px) 40vw, 80vw" : "(min-width: 1024px) 220px, 40vw"}
          className={cn(sprite ? "object-contain object-bottom" : "object-cover object-top", "[image-rendering:pixelated]")}
          onError={() => setFailed(src)}
        />
      )}
    </div>
  );
}
