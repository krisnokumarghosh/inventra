import Bone from "@/components/ui/Bone";

/** The green welcome panel with the two choices under it. */
export default function OnboardingLoading() {
  return (
    <main role="status" aria-label="Loading" className="min-h-svh px-10 pt-24 pb-10 max-md:px-4 max-md:pt-20">
      <div className="mb-4 rounded-3xl bg-green p-12 max-md:p-5">
        <Bone className="mt-16 h-16 w-3/5 bg-white/15 max-md:mt-8 max-md:w-full" />
        <Bone className="mt-3 h-16 w-2/5 bg-white/15 max-md:w-4/5" />
        <Bone className="mt-10 h-11.5 w-64 max-w-full bg-white/15" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Bone className="h-96 rounded-2xl" />
        <Bone className="h-96 rounded-2xl" />
      </div>
    </main>
  );
}
