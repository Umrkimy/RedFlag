import { Suspense, type ReactNode } from "react";

export default function CaseLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p role="status" className="mx-auto max-w-7xl px-4 py-8 text-muted">Opening the case…</p>}>
      {children}
    </Suspense>
  );
}
