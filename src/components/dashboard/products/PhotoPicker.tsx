import { messageId } from "@/components/ui/Field";
import ProductImage from "@/components/dashboard/products/ProductImage";
import { PRODUCT_PHOTOS, productImage } from "@/lib/product";
import { compactControlClass } from "@/lib/styles";

const TILE =
  "relative size-11 cursor-pointer overflow-hidden rounded-lg border-2 border-line transition-colors duration-300 hover:border-green has-checked:border-ink has-checked:ring-2 has-checked:ring-yellow has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink";

/** Pick one of the ready photos, or paste the address of any free photo on Lummi. */
export default function PhotoPicker({ value, onChange, error }: { value: string; onChange: (image: string) => void; error?: string }) {
  const isReadyPhoto = PRODUCT_PHOTOS.some((photo) => photo.src === value);

  return (
    <fieldset aria-describedby={messageId("image")}>
      <legend className="text-sm font-bold">Photo</legend>
      <p className="mt-0.5 text-sm text-muted">
        Pick one, or paste the image address of a free photo from{" "}
        <a href="https://www.lummi.ai" target="_blank" rel="noreferrer" className="font-bold text-green underline">
          lummi.ai
        </a>
        .
      </p>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {[{ src: "", label: "No photo" }, ...PRODUCT_PHOTOS].map((photo) => (
          <label key={photo.src} title={photo.label} className={TILE}>
            <input
              type="radio"
              name="photo"
              aria-label={photo.label}
              checked={value === photo.src}
              onChange={() => onChange(photo.src)}
              className="absolute inset-0 z-1 cursor-pointer opacity-0"
            />
            <ProductImage src={photo.src || null} sizes="4rem" className="size-full" />
          </label>
        ))}
      </div>

      <div className="mt-2 flex items-center gap-2">
        <input
          id="image"
          type="url"
          value={isReadyPhoto ? "" : value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="https://assets.lummi.ai/assets/…"
          aria-label="Lummi image address"
          aria-invalid={Boolean(error)}
          aria-describedby={messageId("image")}
          className={compactControlClass}
        />
        {value && !isReadyPhoto && <ProductImage src={productImage(value)} sizes="4rem" className="size-10 rounded-lg" />}
      </div>
      <p id={messageId("image")} className="text-sm text-danger not-empty:mt-2">
        {error}
      </p>
    </fieldset>
  );
}
