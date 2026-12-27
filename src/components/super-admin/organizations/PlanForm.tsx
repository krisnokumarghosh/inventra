"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { CreditCard } from "lucide-react";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import type { Plan } from "@/generated/prisma/enums";
import { setOrganizationPlan } from "@/lib/actions/super-admin";
import { PLAN_NAMES, PLANS } from "@/lib/billing";
import { compactButtonClass } from "@/lib/styles";
import { TRIAL_DAYS } from "@/lib/super-admin/organizations";

const SELECT = "h-9 rounded-lg border border-line bg-paper px-2 text-sm";

/** Changes the plan, or starts a free trial, behind a confirmation. */
export default function PlanForm({ id, name, plan, onTrial }: { id: string; name: string; plan: Plan; onTrial: boolean }) {
  const [to, setTo] = useState<Plan>(plan);
  const [days, setDays] = useState(0);
  const [open, setOpen] = useState(false);
  const canTrial = plan === "STARTER" || onTrial;
  const trial = canTrial && to !== "STARTER" ? days : 0;

  return (
    <div className="mt-3 flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1 font-bold">
        Plan
        <select value={to} onChange={(event) => setTo(event.target.value as Plan)} className={SELECT}>
          {PLANS.map((item) => (
            <option key={item} value={item}>
              {PLAN_NAMES[item]}
            </option>
          ))}
        </select>
      </label>
      {canTrial && to !== "STARTER" && (
        <label className="flex flex-col gap-1 font-bold">
          Kind
          <select value={days} onChange={(event) => setDays(Number(event.target.value))} className={SELECT}>
            <option value={0}>Without an end date</option>
            {TRIAL_DAYS.map((item) => (
              <option key={item} value={item}>
                {item}-day free trial
              </option>
            ))}
          </select>
        </label>
      )}
      <Button isDisabled={to === plan && !onTrial && !trial} onPress={() => setOpen(true)} className={compactButtonClass.outline}>
        <CreditCard aria-hidden="true" className="size-4" /> Apply
      </Button>
      <StatusDialog
        isOpen={open}
        onClose={() => setOpen(false)}
        icon={CreditCard}
        label="Change"
        name={`plan of ${name}`}
        text={
          trial
            ? `It gets ${PLAN_NAMES[to]} free for ${trial} days, then returns to Starter.`
            : `It moves to ${PLAN_NAMES[to]} now, with no charge or refund. Nothing is deleted; anything over the new limits stays, but no more can be added.`
        }
        done="The plan was changed."
        onConfirm={() => setOrganizationPlan(id, to, trial || undefined)}
      />
    </div>
  );
}
