import { useState, type ComponentProps } from "react";
import { Button } from "@heroui/react";

type AuthFieldProps = Omit<ComponentProps<"input">, "name" | "className" | "placeholder"> & {
  name: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
};

/** See-through input for the green panel. The autofill classes keep the browser from painting it white. */
const inputClass =
  "block h-11 w-full rounded-xl border border-white/30 bg-white/10 px-4 text-base font-medium text-white transition-colors autofill:shadow-[inset_0_0_0_99rem_var(--color-green-400)] autofill:[-webkit-text-fill-color:white] hover:border-white/60 aria-invalid:border-yellow";

/** Rounded input with its label above and its hint or error below. */
export default function AuthField({ name, label, error, hint, optional, type, ...input }: AuthFieldProps) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  const message = error ?? hint;

  return (
    <div>
      <label htmlFor={name} className="block font-bold">
        {label}
        {optional && <span className="font-medium text-white/70"> (optional)</span>}
      </label>
      <div className="relative mt-1.5">
        <input
          {...input}
          id={name}
          name={name}
          type={isPassword && visible ? "text" : type}
          required={!optional}
          aria-invalid={Boolean(error)}
          aria-describedby={message ? `${name}-message` : undefined}
          className={`${inputClass} ${isPassword ? "pr-20" : ""}`}
        />
        {isPassword && (
          <Button
            type="button"
            variant="ghost"
            aria-label={visible ? "Hide password" : "Show password"}
            onPress={() => setVisible(!visible)}
            className="absolute top-1/2 right-2 h-auto min-w-0 -translate-y-1/2 cursor-pointer rounded-lg bg-transparent px-3 py-1 text-base font-bold text-white hover:bg-white/10 data-[hovered=true]:bg-white/10"
          >
            {visible ? "Hide" : "Show"}
          </Button>
        )}
      </div>
      {message && (
        <p id={`${name}-message`} className={`mt-1.5 text-sm ${error ? "font-bold text-yellow" : "text-white/70"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
