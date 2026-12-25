import { Skeleton } from "@heroui/react";

/** Shown inside the dashboard layout while a page loads. The sidebar stays in place. */
export default function DashboardLoading() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-1 flex-col">
      <Skeleton className="h-6 w-48 rounded-lg bg-green-100" />
      <Skeleton className="mt-2 h-4 w-64 max-w-full rounded-lg bg-green-100" />
      <Skeleton className="mt-5 min-h-64 flex-1 rounded-xl bg-green-100" />
    </div>
  );
}
