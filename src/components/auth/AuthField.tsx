import { useState, type ComponentProps } from "react";
import { Button } from "@heroui/react";

type AuthFieldProps = Omit<ComponentProps<"input">, "name" | "className" | "placeholder"> & {
  name: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
};

/** Underlined input whose label sits on the line until there is text, then moves above it. */
export default function AuthField({ name, label, error, hint, optional, type, ...input }: AuthFieldProps) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  const message = error ?? hint;

  return (
    <div>
      <div className={`flex items-end border-b transition-shadow focus-within:shadow-[0_1px_0_0_currentColor] ${error ? "border-crimson text-crimson" : "border-ink text-ink"}`}>
        <div className="relative min-w-0 flex-1">
          <input
            {...input}
            id={name}
            name={name}
            type={isPassword && visible ? "text" : type}
            placeholder=" "
            required={!optional}
            aria-invalid={Boolean(error)}
            aria-describedby={message ? `${name}-message` : undefined}
            className="peer block w-full rounded-none bg-transparent pt-6 pb-2.5 text-[1.125rem] text-ink outline-none focus-visible:outline-none"
          />
          <label
            htmlFor={name}
            className="pointer-events-none absolute top-0.5 left-0 text-sm text-muted transition-all duration-300 ease-ld peer-placeholder-shown:top-5 peer-placeholder-shown:text-[1.125rem] peer-placeholder-shown:text-ink peer-focus:top-0.5 peer-focus:text-sm peer-focus:text-muted motion-reduce:transition-none"
          >
            {label}
            {optional && " (optional)"}
          </label>
        </div>
        {isPassword && (
          <Button type="button" variant="ghost" aria-label={visible ? "Hide password" : "Show password"} onPress={() => setVisible(!visible)} className="mb-1 h-auto min-w-0 rounded-none bg-transparent px-0 py-1 text-sm font-medium text-ink uppercase">
            {visible ? "Hide" : "Show"}
          </Button>
        )}
      </div>
      {message && (
        <p id={`${name}-message`} className={`mt-2 text-sm ${error ? "text-crimson" : "text-muted"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
