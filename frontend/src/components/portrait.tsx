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
  return (
    <div className={cn("relative overflow-hidden", !sprite && "bg-soft", className)}>
      <PixelSprite name={name} mood={mood} backdrop={!sprite} />
    </div>
  );
}
