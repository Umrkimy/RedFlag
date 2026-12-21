"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function ProgressRedirect({ to }: { to: string }) {
  const router = useRouter();
  useEffect(() => { router.replace(to); }, [router, to]);
  return <p role="status" className="text-muted">Opening the next step…</p>;
}
