export type SearchParams = Record<string, string | string[] | undefined>;

/** What a list shows, taken from the address. An empty value means the default. */
export const readFilter = <K extends string>(keys: readonly K[], params: SearchParams) =>
  Object.fromEntries(keys.map((key) => [key, [params[key]].flat()[0] ?? ""])) as Record<K, string>;

/** The filter as the end of an address, such as "?q=honey&page=2". */
export function listQuery(filter: Record<string, string>) {
  const query = new URLSearchParams(Object.entries(filter).filter(([, value]) => value)).toString();
  return query && `?${query}`;
}

export const PAGE_SIZE = 10;
export const PAGE_SIZES = [PAGE_SIZE, 25, 50];
export const PAGE_SIZE_COOKIE = "pageSize";

/** The page asked for, kept between the first and the last one. */
export function pageOf(requested: string | null, total: number, size = PAGE_SIZE) {
  const take = PAGE_SIZES.includes(size) ? size : PAGE_SIZE;
  const pages = Math.max(1, Math.ceil(total / take));
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(requested)) || 1));
  return { page, pages, skip: (page - 1) * take, take };
}
