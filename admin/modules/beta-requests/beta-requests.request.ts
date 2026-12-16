import { readPageParam, readTextParam } from "@/lib/page-request";
import { betaFilterOptions, type BetaFilter } from "./beta-requests.types";

type SearchParams = Record<string, string | string[] | undefined>;

// Turns the address into a safe request; unknown filters fall back to the people who are waiting.
export function readBetaListRequest(params: SearchParams) {
  const filter = readTextParam(params.status);
  return {
    filter: Object.hasOwn(betaFilterOptions, filter) ? filter as BetaFilter : "waiting" as const,
    page: readPageParam(params.page),
  };
}
