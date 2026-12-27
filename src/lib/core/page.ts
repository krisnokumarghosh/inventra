import { cookies } from "next/headers";
import { PAGE_SIZE_COOKIE, pageOf as pageOfSize } from "@/lib/list";

/** The page asked for, in the number of rows this visitor chose. pageOf in lib/list only accepts the sizes it offers. */
export async function pageOf(requested: string | null, total: number) {
  return pageOfSize(requested, total, Number((await cookies()).get(PAGE_SIZE_COOKIE)?.value));
}
