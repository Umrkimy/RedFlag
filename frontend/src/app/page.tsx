"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/button";
import { ErrorText } from "@/components/error-text";
import { PageShell } from "@/components/page-shell";
import { api } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";

export default function Home() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function checkSession() {
      try {
        const result = await api.GET("/auth/me", { signal });
        if (signal.aborted) return;

        if (result.response.status === 401) {
          router.replace("/login");
        } else if (result.data) {
          router.replace("/briefing");
        } else {
          setError(apiErrorMessage(result.error, "Couldn’t check your sign-in. Try again."));
        }
      } catch {
        if (!signal.aborted) setError("Couldn’t reach RedFlag. Try again.");
      }
    }

    void checkSession();
    return () => controller.abort();
  }, [attempt, router]);

  return (
    <PageShell>
      {error ? (
        <div className="space-y-4">
          <ErrorText>{error}</ErrorText>
          <Button
            variant="secondary"
            onClick={() => {
              setError(null);
              setAttempt((value) => value + 1);
            }}
          >
            Try again
          </Button>
        </div>
      ) : (
        <p role="status" className="text-muted">Checking your sign-in…</p>
      )}
    </PageShell>
  );
}
