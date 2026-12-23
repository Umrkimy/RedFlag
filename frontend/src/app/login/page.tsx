"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState, type FormEvent } from "react";

import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/button";
import { ErrorText } from "@/components/error-text";
import { api } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";

const inputClassName = "pixel-input";

export default function LoginPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // next.js keeps hidden pages alive, so reset the button when leaving
  useLayoutEffect(() => () => setSubmitting(false), []);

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
    <AuthShell title="Log in" footer={{ text: "New here?", link: "Create an account", href: "/register" }}>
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
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="password" className="block text-sm font-semibold">Password</label>
              <Link href="/forgot" className="text-xs text-lamp underline underline-offset-2 hover:text-[#ffe0a8] focus-visible:outline-2 focus-visible:outline-lamp">Forgot password?</Link>
            </div>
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
    </AuthShell>
  );
}
