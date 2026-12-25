import type { ReactNode } from "react";

type FieldProps = {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
};

/** Id of the hint and error text, for the control's aria-describedby. */
export const messageId = (name: string) => `${name}-message`;

/** Label above, help text under it, error below the control. */
export default function Field({ name, label, hint, error, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={name} className="block font-bold">
        {label}
      </label>
      {hint && <p className="mt-1 text-base text-muted">{hint}</p>}
      <div className="relative mt-2">{children}</div>
      <p id={messageId(name)} className="text-base text-danger not-empty:mt-2">
        {error}
      </p>
    </div>
  );
}
