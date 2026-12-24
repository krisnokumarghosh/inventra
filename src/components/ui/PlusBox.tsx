import PlusIcon from "@/components/ui/PlusIcon";

export default function PlusBox({ className = "" }: { className?: string }) {
  return (
    <span
      className={`grid size-5 shrink-0 place-items-center transition-transform duration-500 ease-ld group-hover:rotate-90 ${className}`}
    >
      <PlusIcon className="size-2.5" />
    </span>
  );
}
