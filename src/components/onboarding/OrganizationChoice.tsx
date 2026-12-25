"use client";

import { useState } from "react";
import PlusIcon from "@/components/ui/PlusIcon";
import { blockButtonClass } from "@/lib/styles";

const OPTIONS = [
  {
    key: "create",
    title: "Create organization",
    description: "For business owners setting up Inventra for the first time.",
    points: ["Set up your business profile", "Add your warehouses", "Invite your team and assign roles"],
    tone: "bg-crimson",
  },
  {
    key: "join",
    title: "Join organization",
    description: "For team members whose business already uses Inventra.",
    points: ["Ask your admin for an invitation", "Accept it with this account", "Start with the role you are given"],
    tone: "bg-ink data-[hovered=true]:bg-teal hover:bg-teal",
  },
] as const;

/** The two ways into a workspace. Neither flow is built yet, so choosing one says so. */
export default function OrganizationChoice() {
  const [chosen, setChosen] = useState<(typeof OPTIONS)[number]["key"]>();
  const selected = OPTIONS.find((option) => option.key === chosen);

  return (
    <>
      <div className="grid md:grid-cols-2">
        {OPTIONS.map((option) => (
          <article key={option.key} className="flex flex-col border-ink px-6 pt-12 pb-6 max-md:border-b max-md:px-4 max-md:pt-8 md:not-first:border-l">
            <h2 className="type-h2 font-normal text-ink">{option.title}</h2>
            <p className="mt-4 max-w-md text-base text-ink">{option.description}</p>
            <ol className="mt-10 mb-8">
              {option.points.map((point, i) => (
                <li key={point} className="flex gap-6 border-b border-ink py-3 text-[1.125rem] text-ink">
                  <span aria-hidden="true" className="text-muted">0{i + 1}</span>
                  {point}
                </li>
              ))}
            </ol>
            <button
              type="button"
              onClick={() => setChosen(option.key)}
              className={`${blockButtonClass} mt-auto cursor-pointer ${option.tone}`}
            >
              {option.title}
              <PlusIcon className="size-5 transition-transform duration-500 ease-ld group-hover:rotate-90" />
            </button>
          </article>
        ))}
      </div>

      <p role="status" className="border-ink px-6 text-base text-ink not-empty:border-t not-empty:py-5 max-md:px-4">
        {selected && `${selected.title} isn’t available yet. It’s the next thing to be built.`}
      </p>
    </>
  );
}
