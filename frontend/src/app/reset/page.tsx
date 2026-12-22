"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";

import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/button";
import { ErrorText } from "@/components/error-text";
import { api } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";

function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(token ? null : "This reset link is missing its code. Ask for a new link.");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !token) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (password.length < 8) {
      setError("Your password needs at least 8 characters.");
      return;
    }
    if (password !== String(form.get("confirm") ?? "")) {
      setError("The two passwords don’t match.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const result = await api.POST("/auth/reset", { body: { token, password } });
      if (result.response.ok) setDone(true);
      else setError(apiErrorMessage(result.error, "This reset link has expired or was already used") + ". Ask for a new one.");
    } catch {
      setError("Couldn’t reach RedFlag. Check your connection and try again.");
    }
    setSubmitting(false);
  }

  if (done) {
    return (
      <div className="space-y-4">
        <p role="status" className="text-base leading-relaxed">Your password is changed. You’ve been logged out everywhere, so log in again with the new one.</p>
        <Link href="/login" className="pixel-btn flex min-h-11 w-full items-center justify-center bg-red px-4 text-sm text-white">Log in</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <label htmlFor="password" className="block text-sm font-semibold">New password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} className="pixel-input" disabled={submitting || !token} required />
        <p className="text-xs text-muted">At least 8 characters.</p>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="confirm" className="block text-sm font-semibold">Confirm new password</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" className="pixel-input" disabled={submitting || !token} required />
      </div>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" loading={submitting} disabled={!token} className="w-full">{submitting ? "Saving…" : "Set new password"}</Button>
    </form>
  );
}

export default function ResetPage() {
  return (
    <AuthShell title="Set a new password" footer={{ text: "Need a new link?", link: "Reset again", href: "/forgot" }}>
      <Suspense fallback={<p role="status" className="text-muted">Loading…</p>}>
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
