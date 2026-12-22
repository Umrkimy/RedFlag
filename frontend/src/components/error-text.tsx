import type { ReactNode } from "react";

export function ErrorText({ children, id }: { children: ReactNode; id?: string }) {
  if (!children) return null;

  return (
    <p id={id} role="alert" className="border-2 border-red/70 bg-[#3a1614] px-3 py-2 text-sm text-[#ffc2ba]">
      {children}
    </p>
  );
}
