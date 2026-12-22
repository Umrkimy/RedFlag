"use client";

import { Check, PackagePlus, X } from "lucide-react";
import { useState } from "react";

import type { Evidence } from "@/components/evidence-viewer";

export type Bagging = {
  bagged: string[];
  misbagged: string[];
  onBag: (item: Evidence) => Promise<void>;
};

export function BagBar({ item, bagged, misbagged, onBag }: Bagging & { item: Evidence }) {
  const [busy, setBusy] = useState(false);

  return (
    <div className="sticky bottom-0 z-10 border-t-2 border-black/40 bg-[#17120e]/95 p-2.5 text-[#f3ead8] backdrop-blur-sm">
      {bagged.includes(item.id) ? (
        <p role="status" className="flex min-h-10 items-center justify-center gap-2 text-sm font-semibold text-[#8fe0a8]">
          <Check aria-hidden="true" className="size-4" /> In your evidence tray
        </p>
      ) : misbagged.includes(item.id) ? (
        <p role="status" className="flex min-h-10 items-center justify-center gap-2 text-sm font-semibold text-[#ffb4ab]">
          <X aria-hidden="true" className="size-4" /> Not evidence. Nothing suspicious here.
        </p>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await onBag(item);
            setBusy(false);
          }}
          className="pixel-btn flex min-h-11 w-full items-center justify-center gap-2 bg-manila px-4 text-sm text-[#3b2f17] disabled:opacity-60"
        >
          <PackagePlus aria-hidden="true" className="size-4" /> {busy ? "Bagging…" : "Bag as evidence"}
        </button>
      )}
    </div>
  );
}
