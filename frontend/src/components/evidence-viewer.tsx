import { Camera, FileText, LockKeyhole, MessageSquare, ReceiptText, Smartphone } from "lucide-react";

import { Card } from "@/components/card";
import type { Schemas } from "@/lib/api/client";
import { cn } from "@/lib/cn";

export type Evidence = Schemas["EvidenceOut"];

function EvidenceContent({ evidence }: { evidence: Evidence }) {
  const { title, kind, content } = evidence;
  switch (kind) {
    case "chat":
      return (
        <div className="space-y-2 rounded-md border border-line bg-soft p-3 sm:p-4">
          {content.split("\n").filter((line) => line.trim()).map((line, index) => {
            const message = line.match(/^([^:]{1,45}):\s*(.+)$/);
            if (!message) return <p key={index} className="whitespace-pre-wrap break-words text-sm text-muted">{line}</p>;
            const isAina = message[1].trim().toLowerCase() === "aina";
            return (
              <div key={index} className={cn("w-fit max-w-[90%] break-words rounded-lg px-3 py-2 text-sm", isAina ? "ml-auto bg-wa" : "bg-paper")}>
                <p className="font-semibold">{message[1]}</p>
                <p>{message[2]}</p>
              </div>
            );
          })}
        </div>
      );
    case "sms":
      return (
        <div className="mx-auto max-w-sm rounded-2xl border border-line bg-soft p-4">
          <div className="mb-3 flex items-center gap-2 border-b border-line pb-3 text-sm font-medium text-muted">
            <Smartphone aria-hidden="true" className="size-4" /> Text message
          </div>
          <p className="whitespace-pre-wrap break-words rounded-xl bg-paper p-3 text-sm">{content}</p>
        </div>
      );
    case "post":
      return (
        <div className="rounded-md border border-line">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3 font-medium">
            <Camera aria-hidden="true" className="size-4" /> Instagram
          </div>
          <p className="whitespace-pre-wrap break-words bg-soft p-4">{content}</p>
        </div>
      );
    case "receipt":
      return (
        <div className="mx-auto max-w-sm border border-dashed border-line bg-soft p-4 font-mono text-sm">
          <div className="mb-3 flex items-center gap-2 border-b border-dashed border-line pb-3 font-medium">
            <ReceiptText aria-hidden="true" className="size-4" /> Transfer receipt
          </div>
          <p className="whitespace-pre-wrap break-words">{content}</p>
        </div>
      );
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
        <div className="overflow-hidden rounded-md border border-line">
          <div className="border-b border-line bg-soft p-2">
            <div className="flex items-center gap-2 rounded border border-line bg-paper px-3 py-1.5 text-sm text-muted">
              <LockKeyhole aria-hidden="true" className="size-4 shrink-0" />
              <span className="truncate">{title}</span>
            </div>
          </div>
          <p className="whitespace-pre-wrap break-words p-4">{content}</p>
        </div>
      );
    default:
      return <pre className="whitespace-pre-wrap break-words rounded-md border border-line bg-soft p-4">{content}</pre>;
  }
}

export function EvidenceViewer({ evidence }: { evidence?: Evidence }) {
  return (
    <Card className="h-full min-w-0 p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2">
        <MessageSquare aria-hidden="true" className="size-4 shrink-0 text-muted" />
        <h2 className="text-lg font-semibold">{evidence?.title ?? "Evidence"}</h2>
      </div>
      {evidence ? <EvidenceContent evidence={evidence} /> : (
        <p className="text-sm text-muted">Search a location and select an item to inspect it.</p>
      )}
    </Card>
  );
}
