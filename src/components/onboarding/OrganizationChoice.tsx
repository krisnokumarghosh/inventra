"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PillContent, pillClass } from "@/components/ui/Pill";

const OPTIONS = [
  {
    key: "create",
    title: "Create organization",
    description: "For business owners setting up Inventra for the first time.",
    points: ["Tell us about your business", "Set your currency and time zone", "Pick your brand color"],
    tone: "bg-yellow",
    pill: "dark",
  },
  {
    key: "join",
    title: "Join organization",
    description: "For team members whose business already uses Inventra.",
    points: ["Ask your admin for an invitation", "Accept it with this account", "Start with the role you are given"],
    tone: "bg-sand",
    pill: "white",
  },
] as const;

/** The two ways into a workspace. Joining is not built yet, so choosing it says so. */
export default function OrganizationChoice() {
  const [joinChosen, setJoinChosen] = useState(false);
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
                <li key={point} className="flex gap-4 border-t border-ink/20 pt-3 font-bold">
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

      <p role="status" className="rounded-2xl bg-green-50 px-8 not-empty:mt-4 not-empty:py-5 max-md:px-5">
        {joinChosen && "Join organization isn’t available yet. It’s the next thing to be built."}
      </p>
    </>
  );
}
