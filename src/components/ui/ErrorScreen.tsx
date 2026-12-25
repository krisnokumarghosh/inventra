import type { ReactNode } from "react";
import ShelfArt, { type ShelfKind } from "@/components/ui/ShelfArt";
import Wordmark from "@/components/ui/Wordmark";

type ErrorScreenProps = {
  art: ShelfKind;
  title: ReactNode;
  text: string;
  /** Buttons and links that lead out of the problem. */
  children: ReactNode;
};

/** Whole-page message on the green panel. */
export default function ErrorScreen({ art, title, text, children }: ErrorScreenProps) {
  return (
    <main className="grid min-h-svh flex-1 p-4">
      <div className="on-dark flex flex-col rounded-2xl bg-green p-10 text-white max-md:p-6">
        <Wordmark className="h-5 self-start" />
        <div className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-12 py-10 md:grid-cols-2 max-md:content-center max-md:gap-8">
          <ShelfArt kind={art} className="w-full max-w-md max-md:max-w-60 md:order-last" />
          <div>
            <h1 className="type-h3 text-balance">{title}</h1>
            <p className="mt-3 max-w-md text-base text-white/85">{text}</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">{children}</div>
          </div>
        </div>
      </div>
    </main>
  );
}

/** The same message inside the dashboard, where the sidebar stays in place. */
export function DashboardErrorScreen({ art, title, text, children }: ErrorScreenProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-line bg-white px-6 py-12 text-center">
      <ShelfArt kind={art} className="w-52 text-green" />
      <h1 className="type-h4 mt-6">{title}</h1>
      <p className="mt-2 max-w-sm text-sm text-balance text-muted">{text}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">{children}</div>
    </div>
  );
}
