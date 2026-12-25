import { Skeleton } from "@heroui/react";

/** One grey shape of a loading screen. Set its size with `className`. */
export default function Bone({ className }: { className: string }) {
  return <Skeleton className={`shrink-0 rounded-lg bg-mist ${className}`} />;
}
