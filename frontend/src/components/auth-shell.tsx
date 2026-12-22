import Link from "next/link";
import type { ReactNode } from "react";

import { CityBackdrop } from "@/components/ambient/city-backdrop";
import { Card } from "@/components/card";

export function AuthShell({ title, children, footer }: { title: string; children: ReactNode; footer: { text: string; link: string; href: string } }) {
  return (
    <main className="relative grid min-h-dvh place-items-center bg-bg px-4 py-8 text-ink">
      <CityBackdrop />
      <div className="relative z-10 flex w-full flex-col items-center gap-8">
        <div className="text-center">
          <p className="pixel chroma text-5xl text-[#ffe9e4] sm:text-7xl">REDFLAG</p>
          <p className="pixel mt-3 text-sm text-[#9fe3ff] sm:text-base">The scam detective</p>
        </div>
        <Card className="w-full max-w-sm">
          <h1 className="mb-7 text-center text-xl">{title}</h1>
          {children}
          <p className="mt-6 text-center text-sm text-muted">
            {footer.text}{" "}
            <Link href={footer.href} className="font-semibold text-lamp underline underline-offset-2 hover:text-[#ffe0a8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lamp">
              {footer.link}
            </Link>
          </p>
        </Card>
      </div>
    </main>
  );
}
