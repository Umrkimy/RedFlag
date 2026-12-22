"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { CityBackdrop } from "@/components/ambient/city-backdrop";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { ErrorText } from "@/components/error-text";
import { api } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";

const inputClassName =
  "min-h-11 w-full rounded-md border border-line bg-paper px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red disabled:bg-soft";

export default function LoginPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const form = new FormData(event.currentTarget);
    const username = String(form.get("username") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (!username || !password) {
      setError("Enter your username and password.");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const result = await api.POST("/auth/login", { body: { username, password } });
      if (result.data) {
        router.replace(result.data.consented ? "/briefing" : "/consent");
        return;
      }

      switch (result.response.status) {
        case 401:
          setError("Invalid username or password");
          break;
        case 429:
          setError(apiErrorMessage(result.error, "Too many failed attempts. Try again in 5 minutes."));
          break;
        default:
          setError(apiErrorMessage(result.error, "Couldn’t log in. Try again."));
      }
    } catch {
      setError("Couldn’t reach RedFlag. Check your connection and try again.");
    }

    setSubmitting(false);
  }

  return (
    <main className="relative grid min-h-dvh place-items-center bg-bg px-4 py-8 text-ink">
      <CityBackdrop />
      <div className="relative z-10 flex w-full flex-col items-center gap-8">
      <div className="text-center">
        <p className="pixel chroma text-5xl text-[#ffe9e4] sm:text-7xl">REDFLAG</p>
        <p className="pixel mt-3 text-sm text-[#9fe3ff] sm:text-base">The scam detective</p>
      </div>
      <Card className="w-full max-w-sm">
        <div className="mb-7 text-center">
          <Image
            src="/logo.png"
            alt="RedFlag"
            width={88}
            height={88}
            loading="eager"
            className="mx-auto mb-4 size-[5.5rem] object-contain"
          />
          <h1 className="text-2xl font-semibold tracking-tight">Log in to RedFlag</h1>
        </div>
        <form onSubmit={login} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="username" className="block text-sm font-semibold">Username</label>
            <input
              id="username"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              className={inputClassName}
              disabled={submitting}
              required
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="password" className="block text-sm font-semibold">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              className={inputClassName}
              disabled={submitting}
              required
            />
          </div>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" loading={submitting} className="w-full">
            {submitting ? "Logging in…" : "Log in"}
          </Button>
        </form>
      </Card>
      </div>
    </main>
  );
}
