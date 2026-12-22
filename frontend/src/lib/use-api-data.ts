"use client";

import { useQuery, type QueryKey } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { apiErrorMessage } from "@/lib/api-error";

type ApiResponse<T> = {
  data?: T;
  error?: unknown;
  response: Response;
};

export class ApiError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

export function useApiData<T>(
  key: QueryKey,
  load: (signal: AbortSignal) => Promise<ApiResponse<T>>,
  fallback: string,
) {
  const router = useRouter();
  const query = useQuery<T, ApiError>({
    queryKey: key,
    queryFn: async ({ signal }) => {
      let result: ApiResponse<T>;
      try {
        result = await load(signal);
      } catch {
        throw new ApiError(fallback);
      }
      if (result.response.status === 401) {
        router.replace("/login");
        throw new ApiError(fallback, 401);
      }
      if (result.data === undefined) throw new ApiError(apiErrorMessage(result.error, fallback), result.response.status);
      return result.data;
    },
    retry: (count, error) => error.status === undefined && count < 2,
  });

  return {
    loading: query.isPending,
    data: query.data,
    error: query.error?.message,
    status: query.error?.status,
    retry: () => void query.refetch(),
  };
}
