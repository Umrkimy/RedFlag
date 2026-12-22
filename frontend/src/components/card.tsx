import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={cn("paper rounded-sm border border-line bg-paper p-6 shadow-card sm:p-8", className)}
    />
  );
}
