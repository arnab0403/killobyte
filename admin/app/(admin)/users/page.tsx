import type { Metadata } from "next";
import { PageHeading } from "@/components/page-heading";
import { Pagination } from "@/components/pagination";
import { UserFilters } from "@/components/user-filters";
import { UserTable } from "@/components/user-table";
import { readUserListRequest } from "@/modules/users/users.request";
import { listUserUsage } from "@/modules/users/users.service";

export const metadata: Metadata = { title: "Users" };

// Shows which users are compressing images, how much, and from which IP address.
export default async function UsersPage({ searchParams }: PageProps<"/users">) {
  const request = readUserListRequest(await searchParams);
  const { users, total } = await listUserUsage(request);
  const { search, sort, page } = request;
  return (
    <>
      <PageHeading title="Users" description="Everything each signed-in user has compressed from Google Drive and from their devices." />
      <UserFilters search={search} sort={sort} />
      <UserTable users={users} />
      <Pagination pathname="/users" page={page} total={total} query={{ sort, ...(search ? { search } : {}) }} />
    </>
  );
}
