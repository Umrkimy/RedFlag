"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Card } from "@/components/card";
import { ErrorText } from "@/components/error-text";
import { GuardedPage } from "@/components/guarded-page";
import { LoadFeedback } from "@/components/load-feedback";
import { api, type Schemas } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/cn";
import { useApiData } from "@/lib/use-api-data";

function loadBoard(signal: AbortSignal) {
  return api.GET("/leaderboard", { signal });
}

function Row({ row }: { row: Schemas["LeaderboardRow"] }) {
  return (
    <tr className={cn("border-t border-line", row.you && "bg-[#3a1614]/60")}>
      <td className="py-2.5 pr-3 font-mono tabular">{row.place}</td>
      <td className="py-2.5 pr-3 font-semibold">{row.username}{row.you && <span className="ml-2 text-xs text-muted">(you)</span>}</td>
      <td className="py-2.5 pr-3 font-mono tabular">{row.score}</td>
      <td className="hidden py-2.5 pr-3 font-mono tabular sm:table-cell">{row.mistakes}</td>
      <td className="py-2.5">{row.rank}</td>
    </tr>
  );
}

function Leaderboard() {
  const queryClient = useQueryClient();
  const board = useApiData(["leaderboard"], loadBoard, "Couldn’t load the leaderboard. Try again.");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const data = board.data;
  const youShown = data?.rows.some((row) => row.you);

  async function setVisible(visible: boolean) {
    setSaving(true);
    setError(null);
    try {
      const result = await api.PUT("/leaderboard/visibility", { body: { visible } });
      if (result.data) queryClient.setQueryData(["leaderboard"], result.data);
      else setError(apiErrorMessage(result.error, "Couldn’t save that. Try again."));
    } catch {
      setError("Couldn’t reach RedFlag. Try again.");
    }
    setSaving(false);
  }

  return (
    <section className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-3xl tracking-tight">Leaderboard</h1>
      <p className="text-muted">Case 01 · best score per player. Ties go to fewer mistakes (wrong tags and wrong bags).</p>
      <LoadFeedback {...board} message="Loading the leaderboard…" />
      {data && (
        <>
          <Card>
            {data.rows.length === 0 ? (
              <p className="text-muted">No one has closed the case yet. Be the first.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Top players for Case 01</caption>
                <thead className="text-muted">
                  <tr>
                    <th scope="col" className="pb-2 pr-3 font-normal">#</th>
                    <th scope="col" className="pb-2 pr-3 font-normal">Player</th>
                    <th scope="col" className="pb-2 pr-3 font-normal">Score</th>
                    <th scope="col" className="hidden pb-2 pr-3 font-normal sm:table-cell">Mistakes</th>
                    <th scope="col" className="pb-2 font-normal">Rank</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row) => <Row key={row.username} row={row} />)}
                  {data.you && !youShown && <Row row={data.you} />}
                </tbody>
              </table>
            )}
          </Card>
          <Card>
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={data.visible}
                disabled={saving}
                onChange={(event) => void setVisible(event.target.checked)}
                className="size-5 accent-red"
              />
              <span>Show my username on the leaderboard</span>
            </label>
            <p className="mt-1 text-sm text-muted">Only your username and score are shown. Untick to hide yourself.</p>
            <ErrorText>{error}</ErrorText>
          </Card>
        </>
      )}
    </section>
  );
}

export default function LeaderboardPage() {
  return <GuardedPage>{() => <Leaderboard />}</GuardedPage>;
}
