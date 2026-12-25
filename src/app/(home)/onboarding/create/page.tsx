import type { Metadata } from "next";
import { redirect } from "next/navigation";
import CreateOrganizationForm from "@/components/onboarding/CreateOrganizationForm";
import { serverFetch } from "@/lib/core/server";
import { requireUser, type Membership } from "@/lib/core/session";

export const metadata: Metadata = {
  title: "Create your organization — Inventra",
  description: "Set up your business on Inventra.",
};

/** The zone's current offset, such as "GMT+6". */
function timezoneOffset(timeZone: string) {
  const offset = new Intl.DateTimeFormat("en", { timeZone, timeZoneName: "shortOffset" })
    .formatToParts()
    .find((part) => part.type === "timeZoneName")?.value;
  return offset ?? "";
}

export default async function CreateOrganizationPage() {
  const user = await requireUser();
  if (await serverFetch<Membership | null>("/api/organizations")) redirect("/dashboard");

  // Listed on the server so the browser's own list cannot differ from it.
  const timezones = [...new Set(["Asia/Dhaka", "UTC", ...Intl.supportedValuesOf("timeZone")])].map((value) => ({
    value,
    label: value.replaceAll("_", " "),
    note: timezoneOffset(value),
  }));

  return (
    <main className="min-h-svh pt-24 max-md:pt-20">
      <CreateOrganizationForm defaultEmail={user.email} timezones={timezones} />
    </main>
  );
}
