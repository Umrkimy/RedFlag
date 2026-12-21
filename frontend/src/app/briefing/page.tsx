"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { ErrorText } from "@/components/error-text";
import { GuardedPage } from "@/components/guarded-page";
import { api } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";
import { saveCase, savedCase } from "@/lib/case-progress";

function Briefing({ username }: { username: string }) {
  const router = useRouter();
  const [sessionId] = useState(() => savedCase(username));
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startCase() {
    setStarting(true);
    setError(null);
    try {
      const result = await api.POST("/sessions", { body: { case_id: "case1" } });
      if (result.data) {
        saveCase(username, result.data.id);
        router.push("/play/" + result.data.id);
        return;
      }
      if (result.response.status === 401) {
        router.replace("/login");
        return;
      }
      setError(apiErrorMessage(result.error, "Couldn’t start the investigation. Try again."));
    } catch {
      setError("Couldn’t reach RedFlag. Try again.");
    }
    setStarting(false);
  }

  return (
    <Card className="mx-auto max-w-2xl">
      <p className="mb-3 font-mono text-sm text-red">CASE 01 · JOB SCAM</p>
      <h1 className="text-3xl font-semibold tracking-tight">Case briefing</h1>
      <div className="mt-4 space-y-4 leading-relaxed text-muted">
        <p>
          Aina, a university student, saw an Instagram job ad from Nexora Media Sdn Bhd promising
          RM300–RM800 a day working from home. Her friend Danial shared the ad too. Aina signed up and
          paid money. Now the recruiter has stopped replying.
        </p>
        <p>
          Search Aina’s phone, laptop, and desk. Interview Aina, Danial, and Mira to understand what
          happened. Use your 15 investigation points to tag red flags. A wrong tag costs two points
          from your final score. Submit a case report when you’re ready.
        </p>
      </div>
      <div className="mt-6 space-y-4">
        <ErrorText>{error}</ErrorText>
        <div className="flex flex-wrap gap-3">
          {sessionId && (
            <Button disabled={starting} onClick={() => router.push("/play/" + sessionId)}>
              Continue investigation
            </Button>
          )}
          <Button variant={sessionId ? "secondary" : "primary"} loading={starting} onClick={startCase}>
            {starting ? "Starting investigation…" : "Start investigation"}
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default function BriefingPage() {
  return <GuardedPage>{(user) => <Briefing key={user.username} username={user.username} />}</GuardedPage>;
}
