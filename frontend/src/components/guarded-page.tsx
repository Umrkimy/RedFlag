"use client";

import type { ReactNode } from "react";

import { Button } from "@/components/button";
import { ErrorText } from "@/components/error-text";
import { PageShell } from "@/components/page-shell";
import type { Schemas } from "@/lib/api/client";
import { useGuard } from "@/lib/use-guard";

type GuardedPageProps = {
  needPreTest?: boolean;
  wide?: boolean;
  children: (user: Schemas["UserOut"], status: Schemas["StatusOut"]) => ReactNode;
};

export function GuardedPage({ children, needPreTest, wide }: GuardedPageProps) {
  const { user, status, loading, error, retry } = useGuard({ needPreTest });

  return (
    <PageShell username={user?.username} wide={wide}>
      {loading && <p role="status" className="text-muted">Checking your progress…</p>}
      {error && (
        <div className="space-y-4">
          <ErrorText>{error}</ErrorText>
          <Button variant="secondary" onClick={retry}>Try again</Button>
        </div>
      )}
      {user && status && children(user, status)}
    </PageShell>
  );
}
