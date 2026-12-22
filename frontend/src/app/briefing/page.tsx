"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { CityBackdrop } from "@/components/ambient/city-backdrop";
import { Button } from "@/components/button";
import { ErrorText } from "@/components/error-text";
import { GuardedPage } from "@/components/guarded-page";
import { Portrait } from "@/components/portrait";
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
    <div className="relative z-10 mx-auto grid min-h-[calc(100dvh-12rem)] max-w-4xl content-center">
      <CityBackdrop />
      <div className="relative z-10">
      <div className="ml-6 inline-block rounded-t-md bg-manila px-5 pt-2 pb-1 font-mono text-sm text-[#4a3d1f]">
        Case 01 · Nexora Media
      </div>
      <div className="rounded-sm rounded-tl-none bg-manila p-3 shadow-lifted sm:p-4">
        <article className="paper relative grid gap-6 bg-paper p-6 shadow-card sm:grid-cols-[minmax(0,1fr)_13rem] sm:p-10">
          <div>
            <h1 className="text-3xl tracking-tight sm:text-4xl">The Nexora job</h1>
            <div className="mt-5 max-w-[62ch] space-y-4 leading-relaxed">
              <p>
                Aina, a university student, saw an Instagram job ad from Nexora Media Sdn Bhd promising
                RM300–RM800 a day working from home. Her friend Danial shared the ad too. Aina signed up and
                paid money. Now the recruiter has stopped replying.
              </p>
              <p className="text-muted">
                Search Aina’s phone, laptop, and desk. Interview Aina, Danial, and Mira to understand what
                happened. Use your 15 investigation points to tag red flags. A wrong tag costs two points
                from your final score. Submit a case report when you’re ready.
              </p>
            </div>
            <div className="mt-7 space-y-4">
              <ErrorText>{error}</ErrorText>
              <div className="flex flex-wrap gap-3">
                {sessionId && (
                  <Button disabled={starting} onClick={() => router.push("/play/" + sessionId)}>
                    Continue investigation
                  </Button>
                )}
                <Button variant={sessionId ? "secondary" : "primary"} loading={starting} onClick={startCase}>
                  {starting ? "Opening the case…" : "Open the case"}
                </Button>
              </div>
            </div>
          </div>
          <figure className="order-first w-44 rotate-2 self-start bg-[#f1e9d6] p-2 pb-3 ring-1 ring-black/10 shadow-card sm:order-none sm:w-52">
            <Portrait name="Aina" className="aspect-[4/5]" />
            <figcaption className="mt-2 text-center text-sm text-[#3b372f]">Aina</figcaption>
          </figure>
        </article>
      </div>
      </div>
    </div>
  );
}

export default function BriefingPage() {
  return <GuardedPage>{(user) => <Briefing key={user.username} username={user.username} />}</GuardedPage>;
}
