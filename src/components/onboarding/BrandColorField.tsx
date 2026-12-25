import { Check, Pipette } from "lucide-react";
import { BRAND_COLORS, textOnColor } from "@/lib/organization";

type BrandColorFieldProps = {
  value: string;
  organizationName: string;
  onChange: (color: string) => void;
  error?: string;
};

const focusClass = "has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink";

/** Six ready-made colours, the browser's own picker for anything else, and a sample of the result. */
export default function BrandColorField({ value, organizationName, onChange, error }: BrandColorFieldProps) {
  const isPreset = BRAND_COLORS.some((color) => color.value === value);
  const name = organizationName.trim() || "Your organization";

  return (
    <fieldset aria-describedby="brandColor-message">
      <legend className="font-bold">Brand color</legend>
      <p className="mt-1 text-base text-muted">Your team sees this color next to your organization’s name.</p>

      <div className="mt-3 flex flex-wrap gap-3">
        {BRAND_COLORS.map((color) => (
          <label
            key={color.value}
            title={color.label}
            className={`relative grid h-12 w-15 cursor-pointer shape-pill place-items-center ${focusClass} ${textOnColor(color.value)}`}
            style={{ backgroundColor: color.value }}
          >
            <input
              type="radio"
              name="brandColor"
              value={color.value}
              checked={value === color.value}
              onChange={() => onChange(color.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            <span className="sr-only">{color.label}</span>
            {value === color.value && <Check aria-hidden="true" className="size-5" />}
          </label>
        ))}
        <label className={`relative flex h-12 cursor-pointer items-center gap-2 shape-pill border border-ink px-5 text-base font-bold transition-colors duration-300 hover:bg-green-50 ${focusClass}`}>
          <input type="color" value={value} onChange={(event) => onChange(event.target.value)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
          {isPreset ? <Pipette aria-hidden="true" className="size-4" /> : <span aria-hidden="true" className="size-5" style={{ backgroundColor: value }} />}
          Other color
        </label>
      </div>

      <div aria-hidden="true" className="mt-4 flex items-center gap-3 rounded-2xl bg-green-50 p-4">
        <span className={`grid size-11 shrink-0 place-items-center rounded-xl text-lg font-bold uppercase ${textOnColor(value)}`} style={{ backgroundColor: value }}>
          {name.charAt(0)}
        </span>
        <span className="truncate font-bold">{name}</span>
      </div>
      <p id="brandColor-message" className="text-base text-danger not-empty:mt-2">
        {error}
      </p>
    </fieldset>
  );
}
