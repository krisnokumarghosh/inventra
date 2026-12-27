import { Check } from "lucide-react";

/** Numbered steps joined by a line that fills with green as each one is finished. */
export default function StepProgress({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol aria-label="Progress" className="grid grid-cols-3 gap-3">
      {steps.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={step} aria-current={active ? "step" : undefined}>
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className={`grid h-9 w-11 shrink-0 place-items-center shape-pill text-base font-bold transition-colors duration-500 ${
                  done ? "bg-green text-white" : active ? "bg-yellow text-on-accent" : "bg-mist text-muted"
                }`}
              >
                {done ? <Check strokeWidth={3} className="size-4" /> : i + 1}
              </span>
              <span aria-hidden="true" className="h-0.5 flex-1 overflow-hidden rounded-full bg-mist">
                <span className={`block h-full origin-left bg-green transition-transform duration-700 ease-ld ${done ? "scale-x-100" : "scale-x-0"}`} />
              </span>
            </div>
            <span className={`mt-2 block text-base ${active ? "font-bold" : "text-muted"}`}>
              {step}
              {done && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
