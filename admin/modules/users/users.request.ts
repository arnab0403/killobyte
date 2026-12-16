import { readPageParam, readTextParam } from "@/lib/page-request";
import { userSortOptions, type UserListRequest, type UserSort } from "./users.types";

type SearchParams = Record<string, string | string[] | undefined>;

// Turns the address into a safe request; unknown sort names fall back to the biggest savers.
export function readUserListRequest(params: SearchParams): UserListRequest {
  const sort = readTextParam(params.sort);
  return {
    search: readTextParam(params.search),
    sort: Object.hasOwn(userSortOptions, sort) ? sort as UserSort : "saved",
    page: readPageParam(params.page),
  };
}
