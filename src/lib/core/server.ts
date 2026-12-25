import { headers } from "next/headers";
import { notFound } from "next/navigation";

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;

/** Calls our own API from the server, passing on the visitor's cookies so the API knows who is signed in. */
const request = async (path: string, options: RequestInit = {}) => {
  if (!baseUrl) throw new Error("NEXT_PUBLIC_BASE_URL is not set");

  const cookie = (await headers()).get("cookie") ?? "";

  return fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", cookie },
    cache: "no-store",
  });
};

/** Returns the API's answer even when it is an error, so the caller can show its message. */
export const serverMutation = async <T = unknown>(
  path: string,
  data?: unknown,
  method: string = "POST",
): Promise<T> => {
  const res = await request(path, {
    method,
    body: data === undefined ? undefined : JSON.stringify(data),
  });

  return res.json() as Promise<T>;
};

/** For pages. Something that does not exist shows the 404 page. */
export const serverFetch = async <T>(path: string): Promise<T> => {
  const res = await request(path);
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`GET ${path} failed with status ${res.status}`);

  return res.json() as Promise<T>;
};
