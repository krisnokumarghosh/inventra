import { TICKER_ITEMS, TickerArt } from "@/components/home/art/TickerArt";
import PlusIcon from "@/components/ui/PlusIcon";

export default function ModuleTicker() {
  return (
    <section
      aria-label="Modules included in Inventra"
      className="group grid grid-cols-12 gap-x-4 border-y border-ink py-8 max-lg:gap-y-4 max-md:py-6"
    >
      <div className="col-span-3 flex flex-col justify-between pl-6 max-lg:col-span-12 max-lg:gap-4 max-lg:px-4">
        <PlusIcon />
        <span className="text-base font-medium uppercase">Modules included</span>
        <PlusIcon className="size-3 max-lg:hidden" />
      </div>

      <div className="col-span-9 overflow-hidden mask-l-from-85% max-lg:col-span-12">
        <ul className="m-0 flex w-max animate-marquee list-none p-0 group-hover:[animation-play-state:paused]">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
            <li
              key={`${item.key}-${i}`}
              aria-hidden={i >= TICKER_ITEMS.length}
              className="flex flex-none items-center gap-4 pr-40 max-md:pr-16"
            >
              <div className="size-32 max-md:size-20 [&_svg]:block [&_svg]:size-full">
                <TickerArt kind={item.key} />
              </div>
              <div>
                <p className="m-0 mb-2 text-[1.125rem] leading-tight font-medium tracking-[-0.028em]">{item.name}</p>
                <p className="m-0 text-base font-medium text-muted uppercase">{item.meta}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
