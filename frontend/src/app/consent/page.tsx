"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { ErrorText } from "@/components/error-text";
import { PageShell } from "@/components/page-shell";
import { api } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";
import { useGuard } from "@/lib/use-guard";

export default function ConsentPage() {
  const router = useRouter();
  const { user, loading, error: guardError, retry } = useGuard({ needPreTest: false });
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitConsent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!agreed || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const result = await api.POST("/auth/consent");
      if (result.response.status === 401) {
        router.replace("/login");
        return;
      }
      if (result.data) {
        router.replace("/pre-test");
        return;
      }

      setError(apiErrorMessage(result.error, "Couldn’t save your consent. Try again."));
    } catch {
      setError("Couldn’t reach RedFlag. Check your connection and try again.");
    }

    setSubmitting(false);
  }

  return (
    <PageShell username={user?.username}>
      <Card className="mx-auto max-w-lg">
        <h1 className="text-2xl font-semibold tracking-tight">Study consent</h1>
        {loading && <p role="status" className="mt-4 text-muted">Checking your sign-in…</p>}
        {guardError && (
          <div className="mt-4 space-y-4">
            <ErrorText>{guardError}</ErrorText>
            <Button variant="secondary" onClick={retry}>Try again</Button>
          </div>
        )}
        {user && (
          <>
            <div className="mt-4 space-y-3 leading-relaxed text-muted">
              <p>
                RedFlag is part of a UniKL final-year project about how people recognise scams.
                It records your username, your answers, and what you do in the game, to measure what players learn.
              </p>
              <p>
                If you signed up yourself, we also keep your email, only so you can log in safely and reset
                your password. It is never shown to anyone or used in the study results. You can stop at any time.
              </p>
            </div>
            <form onSubmit={submitConsent} className="mt-6 space-y-4">
              <label className="pixel-choice flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(event) => setAgreed(event.target.checked)}
                  disabled={submitting}
                  required
                  className="size-4 accent-[#f5c77a] focus-visible:outline-none"
                />
                I agree
              </label>
              <ErrorText>{error}</ErrorText>
              <Button type="submit" disabled={!agreed} loading={submitting} className="w-full sm:w-auto">
                {submitting ? "Saving consent…" : "Continue to pre-test"}
              </Button>
            </form>
          </>
        )}
      </Card>
    </PageShell>
  );
}
