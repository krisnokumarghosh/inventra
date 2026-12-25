import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";
import Bone from "@/components/ui/Bone";

/** The whole dashboard, sidebar included, while we find out who is signed in. */
export default function DashboardShellLoading() {
  return (
    <div className="flex min-h-svh flex-1 gap-4 p-4 text-base max-lg:flex-col max-lg:gap-1 max-lg:pt-0">
      <div aria-hidden="true" className="sticky top-4 flex h-[calc(100svh-2rem)] w-56 shrink-0 flex-col rounded-2xl bg-green p-3 max-lg:hidden">
        <Bone className="mt-1 mb-4 ml-2 h-4 w-24 bg-white/15" />
        <Bone className="h-13 rounded-xl bg-white/15" />
        <div className="mt-5 space-y-3.5 px-1">
          {Array.from({ length: 11 }, (_, i) => (
            <Bone key={i} className="h-5 bg-white/15" />
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="flex items-center justify-between py-3 lg:hidden">
        <Bone className="h-5 w-32" />
        <Bone className="h-11 w-28 rounded-full" />
      </div>
      <main className="flex min-w-0 flex-1 flex-col px-6 py-4 max-lg:px-0">
        <DashboardSkeleton />
      </main>
    </div>
  );
}
