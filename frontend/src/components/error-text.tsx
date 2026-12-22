import type { ReactNode } from "react";

export function ErrorText({ children, id }: { children: ReactNode; id?: string }) {
  if (!children) return null;

  return (
    <p id={id} role="alert" className="rounded-md bg-red-soft px-3 py-2 text-sm text-red-ink">
      {children}
    </p>
  );
}
