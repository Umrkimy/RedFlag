"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { api, type Schemas } from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api-error";

type GuardState = {
  user: Schemas["UserOut"] | null;
  status: Schemas["StatusOut"] | null;
  loading: boolean;
  error: string | null;
};

const initialState: GuardState = {
  user: null,
  status: null,
  loading: true,
  error: null,
};

export function useGuard({ needPreTest = true }: { needPreTest?: boolean } = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState(initialState);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    function fail(message: string) {
      setState({ ...initialState, loading: false, error: message });
    }

    async function checkAccess() {
      try {
        const auth = await api.GET("/auth/me", { signal });
        if (signal.aborted) return;

        if (auth.response.status === 401) {
          router.replace("/login");
          return;
        }

        if (!auth.data) {
          fail(apiErrorMessage(auth.error, "Couldn’t check your sign-in. Try again."));
          return;
        }

        if (!auth.data.consented) {
          if (pathname === "/consent") {
            setState({ ...initialState, user: auth.data, loading: false });
          } else {
            router.replace("/consent");
          }
          return;
        }

        const assessment = await api.GET("/assessment/status", { signal });
        if (signal.aborted) return;

        if (assessment.response.status === 401) {
          router.replace("/login");
          return;
        }

        if (!assessment.data) {
          fail(apiErrorMessage(assessment.error, "Couldn’t check your progress. Try again."));
          return;
        }

        if (pathname === "/consent") {
          router.replace(assessment.data.pre_test ? "/briefing" : "/pre-test");
          return;
        }

        if (needPreTest && pathname !== "/pre-test" && !assessment.data.pre_test) {
          router.replace("/pre-test");
          return;
        }

        setState({ user: auth.data, status: assessment.data, loading: false, error: null });
      } catch {
        if (!signal.aborted) fail("Couldn’t reach RedFlag. Check your connection and try again.");
      }
    }

    void checkAccess();
    return () => controller.abort();
  }, [attempt, needPreTest, pathname, router]);

  function retry() {
    setState(initialState);
    setAttempt((value) => value + 1);
  }

  return { ...state, retry };
}
