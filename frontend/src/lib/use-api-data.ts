"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { apiErrorMessage } from "@/lib/api-error";

type ApiResponse<T> = {
  data?: T;
  error?: unknown;
  response: Response;
};

type LoadState<T> =
  | { loading: true; data?: undefined; error?: undefined; status?: undefined }
  | { loading: false; data: T; error?: undefined; status: number }
  | { loading: false; data?: undefined; error: string; status?: number };

export function useApiData<T>(
  load: (signal: AbortSignal) => Promise<ApiResponse<T>>,
  fallback: string,
) {
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState<T>>({ loading: true });

  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      try {
        const result = await load(controller.signal);
        if (controller.signal.aborted) return;
        if (result.response.status === 401) {
          router.replace("/login");
        } else if (result.data !== undefined) {
          setState({ loading: false, data: result.data, status: result.response.status });
        } else {
          setState({
            loading: false,
            error: apiErrorMessage(result.error, fallback),
            status: result.response.status,
          });
        }
      } catch {
        if (!controller.signal.aborted) setState({ loading: false, error: fallback });
      }
    }
    void refresh();
    return () => controller.abort();
  }, [attempt, fallback, load, router]);

  function retry() {
    setState({ loading: true });
    setAttempt((value) => value + 1);
  }

  return { ...state, retry };
}
