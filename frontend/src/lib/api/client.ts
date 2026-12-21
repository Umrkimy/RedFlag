import createClient from "openapi-fetch";
import type { components, paths } from "./schema";

export const api = createClient<paths>({
  baseUrl: "/api",
  credentials: "include",
});

export type Schemas = components["schemas"];
