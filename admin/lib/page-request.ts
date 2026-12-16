export const pageSize = 25;
const lastSupportedPage = 10_000;

// Reads one text value from the address, ignoring repeated parameters.
export function readTextParam(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim().slice(0, 100) : "";
}

// Reads a page number from the address, falling back to the first page when it is not usable.
export function readPageParam(value: string | string[] | undefined) {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 && page <= lastSupportedPage ? page : 1;
}
