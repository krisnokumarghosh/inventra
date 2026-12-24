import { Link } from "@heroui/react";
import RevealText from "@/components/home/RevealText";
import PlusIcon from "@/components/ui/PlusIcon";
import { actionClass } from "@/lib/styles";

export default function CallToAction() {
  return (
    <section id="demo" className="grid grid-cols-12 items-end gap-x-4 gap-y-12 bg-ink px-6 py-40 text-white max-md:px-4 max-md:py-20">
      <RevealText
        as="h2"
        text="Let’s put your inventory to work."
        className="type-display col-span-7 m-0 font-normal max-md:col-span-12"
      />
      <Link
        href="/register"
        className={`${actionClass} col-span-3 col-start-10 w-full justify-between bg-pumpkin px-6 py-8 text-white transition-colors duration-300 hover:bg-pumpkin-600 hover:text-white max-md:col-span-12 max-md:col-start-1`}
      >
        Get started
        <PlusIcon />
      </Link>
    </section>
  );
}
