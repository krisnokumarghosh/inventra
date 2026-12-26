const demo = () => process.env.DEMO_RESET_LINK === "true" && process.env.NODE_ENV !== "production";
const links = ((globalThis as { resetLinks?: Map<string, string> }).resetLinks ??= new Map<string, string>());

/** No email is sent. In demo mode the link is kept for the form to open. */
export async function sendResetEmail(to: string, url: string): Promise<void> {
  if (demo()) links.set(to.toLowerCase(), url);
}

/** Hands out a link once. */
export function takeResetLink(email: string) {
  const key = email.trim().toLowerCase();
  const url = demo() ? links.get(key) : undefined;
  links.delete(key);
  return url ?? null;
}