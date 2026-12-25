import { TICKER_ITEMS, TickerArt } from "@/components/home/art/TickerArt";

export default function ModuleTicker() {
  return (
    <section aria-label="Modules included in Inventra" className="group overflow-hidden pt-14 max-md:pt-10">
      <ul className="flex w-max animate-marquee group-hover:paused">
        {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
          <li key={`${item.key}-${i}`} aria-hidden={i >= TICKER_ITEMS.length} className="flex flex-none items-center gap-4 pr-16 max-md:pr-10">
            <div className="size-16 [&_svg]:block [&_svg]:size-full">
              <TickerArt kind={item.key} />
            </div>
            <div>
              <p className="type-h4">{item.name}</p>
              <p className="text-base text-muted">{item.meta}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
