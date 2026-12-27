import Image from "next/image";
import type { ReactNode } from "react";
import RevealText from "@/components/home/RevealText";

type AuthLayoutProps = {
  image: string;
  imageAlt: string;
  /** Words between *asterisks* are set in serif italic. */
  headline: string;
  title: string;
  description: string;
  children: ReactNode;
};

/** Green panel with the form on the left and a rounded photo on the right, below the form on small screens. */
export default function AuthLayout({ image, imageAlt, headline, title, description, children }: AuthLayoutProps) {
  return (
    <main className="px-10 pt-24 max-md:px-4 max-md:pt-20">
      <div className="on-dark grid min-h-[calc(100svh-7rem)] items-center gap-x-16 gap-y-10 rounded-3xl bg-green p-10 text-base text-white ring-1 ring-inset ring-white/10 max-md:min-h-0 max-md:p-5 max-md:pt-8 lg:grid-cols-2">
        <section className="w-full max-w-100 lg:mx-auto">
          <h1 className="type-h3">{title}</h1>
          <p className="mt-2 text-white/80">{description}</p>
          {children}
        </section>

        <section className="relative flex h-full items-end overflow-hidden rounded-2xl bg-forest p-8 max-lg:h-80 max-md:h-56 max-md:p-5">
          <Image src={image} alt={imageAlt} fill preload sizes="(min-width: 62rem) 50vw, 100vw" className="animate-settle object-cover" />
<<<<<<< HEAD
          <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-forest/90 via-forest/25 to-transparent" />
=======
          <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-night/90 via-night/20 to-transparent" />
>>>>>>> 066db9506cab37e3f38c2265815f49c32f0e95d4
          <RevealText text={headline} className="type-h3 relative max-w-sm" />
        </section>
      </div>
    </main>
  );
}
