import { Button, Spinner } from "@heroui/react";
import PlusIcon from "@/components/ui/PlusIcon";
import { blockButtonClass } from "@/lib/styles";

export default function SubmitButton({ pending, label, pendingLabel }: { pending: boolean; label: string; pendingLabel: string }) {
  return (
    <Button type="submit" isPending={pending} className={`${blockButtonClass} bg-crimson`}>
      {pending ? pendingLabel : label}
      {pending ? <Spinner size="sm" color="current" /> : <PlusIcon className="size-5 transition-transform duration-500 ease-ld group-hover:rotate-90" />}
    </Button>
  );
}
