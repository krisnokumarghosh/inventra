import Image from "next/image";
import type { ReactNode } from "react";

type AuthLayoutProps = {
  image: string;
  imageAlt: string;
  headline: string;
  title: string;
  description: string;
  children: ReactNode;
};

/** Photo and ink panel on the left, form on the right, divided by a hairline. */
export default function AuthLayout({ image, imageAlt, headline, title, description, children }: AuthLayoutProps) {
  return (
    <main className="grid min-h-svh content-start bg-paper pt-16.5 lg:grid-cols-2 lg:content-stretch">
      <section className="flex flex-col border-ink max-lg:border-b lg:border-r">
        <div className="relative h-48 md:h-72 lg:h-auto lg:flex-1">
          <Image src={image} alt={imageAlt} fill preload sizes="(min-width: 62rem) 50vw, 100vw" className="object-cover" />
        </div>
        <p className="type-h3 bg-ink px-6 py-8 font-normal text-white max-md:hidden">{headline}</p>
      </section>

      <section className="flex flex-col justify-center px-6 py-16 max-md:px-4 max-md:py-10">
        <div className="mx-auto w-full max-w-136">
          <h1 className="type-h2 font-normal text-ink">{title}</h1>
          <p className="mt-4 text-base text-ink">{description}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
