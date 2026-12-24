import HeroBars from "@/components/home/HeroBars";
import RevealText from "@/components/home/RevealText";
import Wordmark from "@/components/ui/Wordmark";

export default function Hero() {
  return (
    <section id="top" className="flex min-h-[calc(100svh-10rem)] flex-col overflow-hidden pt-16.5">
      <HeroBars side="left" className="w-[47.5%] max-md:w-full" />

      <RevealText
        as="h1"
        delay={0.6}
        text="We make inventory feel simple, accurate, and always under control."
        className="type-h1 mt-28 mb-0 max-w-220 px-6 font-normal max-md:mt-16 max-md:px-4"
      />

      <HeroBars side="right" className="mt-auto ml-auto w-[51%] pt-20 max-md:w-full" />

      <div className="px-6 pt-6 pb-6 max-md:px-4">
        <Wordmark />
      </div>
    </section>
  );
}
