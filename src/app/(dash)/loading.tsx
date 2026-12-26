import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";
import Bone from "@/components/ui/Bone";

/** The whole dashboard, sidebar included, while we find out who is signed in. */
export default function DashboardShellLoading() {
  return (
    <div className="flex min-h-svh flex-1 bg-green-50 text-base">
      <div aria-hidden="true" className="sticky top-0 flex h-svh w-58 shrink-0 flex-col py-3 pl-2 max-lg:hidden">
        <Bone className="mt-1.5 mb-4 ml-2 h-4 w-24 bg-green-100" />
        <Bone className="mx-2 mb-3 h-8 bg-green-100" />
        <Bone className="h-9 bg-green-100" />
        <div className="mt-4 space-y-4 px-2">
          {Array.from({ length: 11 }, (_, i) => (
            <Bone key={i} className="h-5 bg-green-100" />
          ))}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col bg-paper lg:m-2 lg:rounded-xl lg:border lg:border-line lg:shadow-xs">
        <div aria-hidden="true" className="flex h-12 shrink-0 items-center justify-between border-b border-line px-5 max-lg:h-14 max-lg:px-4">
          <Bone className="h-5 w-32" />
          <Bone className="h-5 w-20 rounded-full" />
        </div>
        <main className="flex min-w-0 flex-1 flex-col p-5 max-lg:p-4">
          <DashboardSkeleton />
        </main>
      </div>
    </div>
  );
}
