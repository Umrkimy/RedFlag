import { FileText, LockKeyhole } from "lucide-react";

import { AppScreen, phoneSpots } from "@/components/desk/app-screens";
import { WebPage } from "@/components/desk/laptop";
import type { Schemas } from "@/lib/api/client";

export type Evidence = Schemas["EvidenceOut"];

export function EvidenceContent({ evidence }: { evidence: Evidence }) {
  const { kind, content } = evidence;
  if (phoneSpots.has(evidence.spot)) {
    return (
      <div className="mx-auto max-w-sm overflow-hidden rounded-[1.75rem] shadow-lifted ring-[6px] ring-[#0d0e10]">
        <AppScreen evidence={evidence} />
      </div>
    );
  }
  switch (kind) {
    case "document":
      return (
        <div className="border border-line bg-paper p-4 shadow-card">
          <div className="mb-3 flex items-center gap-2 border-b border-line pb-3 font-mono text-sm text-muted">
            <FileText aria-hidden="true" className="size-4" /> Case document
          </div>
          <p className="whitespace-pre-wrap break-words">{content}</p>
        </div>
      );
    case "web":
      return (
        <div className="overflow-hidden rounded-[10px] shadow-lifted ring-1 ring-black/20">
          <div className="flex items-center gap-3 bg-[#ececec] px-3 py-2">
            <span aria-hidden="true" className="flex gap-1.5"><span className="size-3 rounded-full bg-[#ff5f57]" /><span className="size-3 rounded-full bg-[#febc2e]" /><span className="size-3 rounded-full bg-[#28c840]" /></span>
            <span className="mx-auto flex items-center gap-1.5 rounded-md bg-[#dcdcdc] px-3 py-1 text-xs text-[#4d4d4d]">
              <LockKeyhole aria-hidden="true" className="size-3" /> e-search.registry.my
            </span>
          </div>
          <WebPage evidence={evidence} />
        </div>
      );
    default:
      return <pre className="whitespace-pre-wrap break-words rounded-md border border-line bg-soft p-4">{content}</pre>;
  }
}
