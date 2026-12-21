import { useRouter } from "next/navigation";

import { apiErrorMessage } from "@/lib/api-error";

export function useCaseRoutes(sessionId: string) {
  const router = useRouter();
  const casePath = "/play/" + sessionId;

  function redirectFor(response: Response, error: unknown): boolean {
    if (response.status === 401) {
      router.replace("/login");
      return true;
    }
    if (response.status === 409 && apiErrorMessage(error, "") === "Case already submitted") {
      router.replace(casePath + "/result");
      return true;
    }
    return false;
  }

  return { casePath, redirectFor };
}
