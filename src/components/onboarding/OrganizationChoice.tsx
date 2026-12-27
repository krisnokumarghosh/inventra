"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import JoinOrganization from "@/components/onboarding/JoinOrganization";
import { PillContent, pillClass } from "@/components/ui/Pill";
import type { MyJoinRequest } from "@/lib/member";

const OPTIONS = [
  {
    key: "create",
    title: "Create organization",
    description: "For business owners setting up Inventra for the first time.",
    points: ["Tell us about your business", "Set your currency and time zone", "Pick your brand color"],
    tone: "bg-yellow text-on-accent",
    pill: "dark",
  },
  {
    key: "join",
    title: "Join organization",
    description: "For team members whose business already uses Inventra.",
    points: ["Ask your admin for the organization ID", "Choose your role and send a request", "Start once an admin approves it"],
    tone: "bg-sand text-ink border border-line/60",
    pill: "white",
  },
] as const;

/** The two ways into a workspace. Joining waits for an admin to approve. */
export default function OrganizationChoice({ request }: { request: MyJoinRequest }) {
  const [joinChosen, setJoinChosen] = useState(Boolean(request));
  const router = useRouter();

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        {OPTIONS.map((option) => (
          <article key={option.key} className={`flex flex-col rounded-2xl p-8 max-md:p-5 ${option.tone}`}>
            <h2 className="type-h3">{option.title}</h2>
            <p className="mt-3 max-w-md">{option.description}</p>
            <ol className="mt-10 mb-8 flex flex-col gap-3">
              {option.points.map((point, i) => (
                <li key={point} className="flex gap-4 border-t border-current/20 pt-3 font-bold">
                  <span aria-hidden="true">0{i + 1}</span>
                  {point}
                </li>
              ))}
            </ol>
            <button
              type="button"
              onClick={() => (option.key === "create" ? router.push("/onboarding/create") : setJoinChosen(true))}
              className={`${pillClass(option.pill)} mt-auto`}
            >
              <PillContent tone={option.pill}>{option.title}</PillContent>
            </button>
          </article>
        ))}
      </div>

      {joinChosen && <JoinOrganization request={request} />}
    </>
  );
}
