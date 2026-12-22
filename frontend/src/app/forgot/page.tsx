"use client";

import { useState, type FormEvent } from "react";

import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/button";
import { ErrorText } from "@/components/error-text";
import { api } from "@/lib/api/client";

export default function ForgotPage() {
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    if (!email.includes("@")) {
      setError("Enter the email you signed up with.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const result = await api.POST("/auth/forgot", { body: { email } });
      if (result.response.ok) setSent(true);
      else setError("Couldn’t send the reset link. Check the email and try again.");
    } catch {
      setError("Couldn’t reach RedFlag. Check your connection and try again.");
    }
    setSubmitting(false);
  }

  return (
    <AuthShell title="Reset your password" footer={{ text: "Remembered it?", link: "Log in", href: "/login" }}>
      {sent ? (
        <p role="status" className="text-base leading-relaxed">
          If that email has a RedFlag account, a reset link is on its way. It works for 30 minutes. Check your spam folder too.
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <p className="text-sm text-muted">Enter the email you signed up with and we’ll send you a link to set a new password.</p>
          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-sm font-semibold">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" maxLength={254} className="pixel-input" disabled={submitting} required />
          </div>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" loading={submitting} className="w-full">{submitting ? "Sending…" : "Send reset link"}</Button>
        </form>
      )}
    </AuthShell>
  );
}
