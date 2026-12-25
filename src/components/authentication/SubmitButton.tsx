import { Button } from "@heroui/react";
import { PillContent, pillClass } from "@/components/ui/Pill";

export default function SubmitButton({
  pending,
  label,
  pendingLabel,
  className = "w-full",
}: {
  pending: boolean;
  label: string;
  pendingLabel: string;
  className?: string;
}) {
  return (
    <Button type="submit" isPending={pending} className={`${pillClass("yellow")} ${className}`}>
      <PillContent tone="yellow" pending={pending}>
        {pending ? pendingLabel : label}
      </PillContent>
    </Button>
  );
}
