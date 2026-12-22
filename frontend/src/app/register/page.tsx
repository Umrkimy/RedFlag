"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/button";
import { ErrorText } from "@/components/error-text";
import { api } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";

const USERNAME = /^[A-Za-z0-9_]{3,30}$/;
const EMAIL = /^[^@\s]{1,64}@[^@\s]+\.[^@\s]{2,}$/;

export default function RegisterPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const form = new FormData(event.currentTarget);
    const username = String(form.get("username") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    if (!USERNAME.test(username)) {
      setError("Use 3 to 30 letters, numbers or underscores for your username.");
      return;
    }
    if (!EMAIL.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Your password needs at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords don’t match.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const result = await api.POST("/auth/register", { body: { username, email, password } });
      if (result.data) {
        router.replace("/consent");
        return;
      }
      if (result.response.status === 409) setError(apiErrorMessage(result.error, "That username or email is already used.") + ".");
      else if (result.response.status === 403) setError("Sign-up is closed right now.");
      else setError(apiErrorMessage(result.error, "Couldn’t create your account. Try again."));
    } catch {
      setError("Couldn’t reach RedFlag. Check your connection and try again.");
    }
    setSubmitting(false);
  }

  return (
    <AuthShell title="Create an account" footer={{ text: "Already have an account?", link: "Log in", href: "/login" }}>
      <form onSubmit={register} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label htmlFor="username" className="block text-sm font-semibold">Username</label>
          <input id="username" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={30} aria-describedby="username-help" className="pixel-input" disabled={submitting} required />
          <p id="username-help" className="text-xs text-muted">3 to 30 letters, numbers or underscores. Other players never see your email.</p>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-semibold">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" maxLength={254} aria-describedby="email-help" className="pixel-input" disabled={submitting} required />
          <p id="email-help" className="text-xs text-muted">Only used to log in safely and reset your password. One account per email.</p>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-sm font-semibold">Password</label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} aria-describedby="password-help" className="pixel-input" disabled={submitting} required />
          <p id="password-help" className="text-xs text-muted">At least 8 characters.</p>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="confirm" className="block text-sm font-semibold">Confirm password</label>
          <input id="confirm" name="confirm" type="password" autoComplete="new-password" className="pixel-input" disabled={submitting} required />
        </div>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" loading={submitting} className="w-full">
          {submitting ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </AuthShell>
  );
}
