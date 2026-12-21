"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/cn";

export function ApiStatus() {
  const [ok, setOk] = useState<boolean | null>(null);

  useEffect(() => {
    api
      .GET("/health")
      .then(({ response }) => setOk(response.ok))
      .catch(() => setOk(false));
  }, []);

  return (
    <span
      className={cn(
        "rounded-full px-3 py-1 font-mono text-xs",
        ok === null && "bg-soft text-muted",
        ok === true && "bg-green-soft text-green",
        ok === false && "bg-red-soft text-red",
      )}
    >
      api: {ok === null ? "checking" : ok ? "ok" : "down"}
    </span>
  );
}
