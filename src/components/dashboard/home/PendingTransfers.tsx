
import Link from "next/link";
import { ArrowRight, ArrowLeftRight } from "lucide-react";

export default function PendingTransfers({ count, href }: { count: number; href: string }) {
  if (count === 0) return null;

  return (
    <Link href={href} className="flex items-center gap-3 rounded-xl border border-line bg-yellow-100 p-4 transition-colors duration-300 hover:border-green">
      <ArrowLeftRight aria-hidden="true" className="size-5 shrink-0" />
      <span className="flex-1 text-sm">
        <span className="block font-bold">
          {count} {count === 1 ? "transfer is" : "transfers are"} waiting for approval
        </span>
        <span className="text-muted">Stock does not move until it is approved and sent.</span>
      </span>
      <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
    </Link>
  );
}