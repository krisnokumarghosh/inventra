import type { ReactNode } from "react";

type FieldProps = {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  /** Smaller text, for the dashboard. */
  compact?: boolean;
  children: ReactNode;
};

/** Id of the hint and error text, for the control's aria-describedby. */
export const messageId = (name: string) => `${name}-message`;

/** Label above, help text under it, error below the control. */
export default function Field({ name, label, hint, error, compact, children }: FieldProps) {
  const text = compact ? "text-sm" : "text-base";

  return (
    <div>
      <label htmlFor={name} className={`block font-bold ${compact ? "text-sm" : ""}`}>
        {label}
      </label>
      {hint && <p className={`text-muted ${text} ${compact ? "mt-0.5" : "mt-1"}`}>{hint}</p>}
      <div className={`relative ${compact ? "mt-1.5" : "mt-2"}`}>{children}</div>
      <p id={messageId(name)} className={`text-danger not-empty:mt-2 ${text}`}>
        {error}
      </p>
    </div>
  );
}
