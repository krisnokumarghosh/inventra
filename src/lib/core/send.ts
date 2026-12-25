import { refresh } from "next/cache";
import { serverMutation } from "@/lib/core/server";

type Result = { success: true } | { success: false; message: string };

/** For server actions. Sends the change to our API and, when it worked, shows the new data on the page. */
export async function send<T extends Result>(path: string, data: unknown, method?: string) {
  try {
    const result = await serverMutation<T | { success: false; message: string }>(path, data, method);
    if (result.success) refresh();
    return result;
  } catch (error) {
    console.error(`${method ?? "POST"} ${path} failed`, error);
    return { success: false as const, message: "We could not save this. Please try again." };
  }
}
