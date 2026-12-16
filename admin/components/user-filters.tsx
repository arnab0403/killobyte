import Form from "next/form";
import { userSortOptions, type UserListRequest } from "@/modules/users/users.types";

// Searches and sorts accounts through the address, so a filtered list can be bookmarked.
export function UserFilters({ search, sort }: Pick<UserListRequest, "search" | "sort">) {
  return (
    // The key refreshes the fields when the address changes, such as with the Back button.
    <Form key={`${search}|${sort}`} action="/users" className="flex flex-wrap items-end gap-3">
      <label className="flex min-w-64 flex-col gap-1 text-sm font-semibold">
        Search
        <input type="search" name="search" defaultValue={search} placeholder="Name, email or IP address" className="ui-input font-normal" />
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Sort by
        <select name="sort" defaultValue={sort} className="ui-input font-normal">
          {Object.entries(userSortOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <button type="submit" className="ui-action-primary">Apply</button>
    </Form>
  );
}
