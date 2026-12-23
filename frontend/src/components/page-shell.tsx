"use client";

import { LogOut, Trophy } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { CityBackdrop } from "@/components/ambient/city-backdrop";
import { Button } from "@/components/button";
import { PixelLogo } from "@/components/pixel-logo";
import { ErrorText } from "@/components/error-text";
import { api } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/cn";

export function PageShell({ username, wide, children }: { username?: string; wide?: boolean; children: ReactNode }) {
  const reduceMotion = useReducedMotion();
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function logout() {
    setLoggingOut(true);
    setError(null);

    try {
      const result = await api.POST("/auth/logout");
      if (result.response.ok || result.response.status === 401) {
        // full reload so nothing from this user stays on screen for the next login
        window.location.replace("/login");
        return;
      }

      setError(apiErrorMessage(result.error, "Couldn’t log out. Try again."));
    } catch {
      setError("Couldn’t reach RedFlag. Try logging out again.");
    }

    setLoggingOut(false);
  }

  return (
    <div className="min-h-dvh bg-bg text-ink">
      {!wide && <CityBackdrop />}
      <header className="relative z-20 border-b border-line/70 bg-bg/80 backdrop-blur-sm">
        <div className={cn("mx-auto flex min-h-16 items-center justify-between gap-4 px-4 sm:px-6", wide ? "max-w-[160rem]" : "max-w-7xl")}>
          <div className="flex shrink-0 items-center gap-2">
            <PixelLogo className="size-8 [image-rendering:pixelated]" />
            <span className="pixel text-lg text-[#ffe9e4]">RedFlag</span>
          </div>
          {username !== undefined && (
            <div className="flex min-w-0 items-center gap-1 sm:gap-3">
              <Link
                href="/leaderboard"
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-sm px-2 text-sm text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-red sm:px-3"
              >
                <Trophy aria-hidden="true" className="size-4" />
                <span className="hidden sm:inline">Leaderboard</span>
                <span className="sr-only sm:hidden">Leaderboard</span>
              </Link>
              <span className="truncate text-sm text-muted" title={username}>
                {username}
              </span>
              <Button
                variant="ghost"
                loading={loggingOut}
                onClick={logout}
                className="shrink-0 px-2 sm:px-4"
              >
                {!loggingOut && <LogOut aria-hidden="true" className="size-4" />}
                Log out
              </Button>
            </div>
          )}
        </div>
      </header>
      <motion.main
        initial={reduceMotion ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className={wide ? "mx-auto max-w-[160rem] px-4 py-6 sm:px-6" : "relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12"}
      >
        {error && (
          <div className="mb-4">
            <ErrorText>{error}</ErrorText>
          </div>
        )}
        {children}
      </motion.main>
    </div>
  );
}
