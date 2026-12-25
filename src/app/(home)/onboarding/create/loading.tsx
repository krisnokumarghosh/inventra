import Bone from "@/components/ui/Bone";

/** The three steps with the first one's fields under them. */
export default function CreateOrganizationLoading() {
  return (
    <main role="status" aria-label="Loading" className="min-h-svh pt-24 max-md:pt-20">
      <div className="mx-auto w-full max-w-160 px-4 py-10 max-md:py-6">
        <div className="grid grid-cols-3 gap-3">
          {[1, 2, 3].map((step) => (
            <Bone key={step} className="h-17" />
          ))}
        </div>
        <Bone className="mt-12 h-16 w-4/5 max-md:mt-8" />
        <Bone className="mt-3 h-6 w-3/5" />
        <Bone className="mt-10 h-13 rounded-xl" />
        <div className="mt-8 grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((choice) => (
            <Bone key={choice} className="h-22 rounded-2xl" />
          ))}
        </div>
        <Bone className="mt-10 h-13 rounded-full" />
      </div>
    </main>
  );
}
