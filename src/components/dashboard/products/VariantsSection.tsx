import Link from "next/link";
import AddVariantButton from "@/components/dashboard/products/AddVariantButton";
import { formatMoney, type Category, type Product, type ProductVariant } from "@/lib/product";

type VariantsProps = { product: Product; variants: ProductVariant[]; categories: Category[]; currency: string; base: string; canEdit: boolean };

/** The sizes, colours and so on of a product. Each variant is a product of its own, with its own stock. */
export default function VariantsSection({ product, variants, categories, currency, base, canEdit }: VariantsProps) {
  if (product.parent) {
    return (
      <p className="text-sm">
        <strong>{product.variantLabel}</strong> is a variant of{" "}
        <Link href={`${base}/${product.parent.id}`} className="font-bold text-green underline">
          {product.parent.name}
        </Link>
        .
      </p>
    );
  }

  return (
    <section className="text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">Variants</h2>
        {canEdit && product.status === "ACTIVE" && <AddVariantButton product={product} categories={categories} currency={currency} />}
      </div>
      {variants.length === 0 ? (
        <p className="mt-2 border-t border-line py-3 text-muted">No variants. Add one for each size or colour you sell separately.</p>
      ) : (
        <ul className="mt-2 max-h-72 scrollbar-thin divide-y divide-line overflow-y-auto border-t border-line">
          {variants.map((variant) => (
            <li key={variant.id} className="flex flex-wrap justify-between gap-x-4 py-2.5">
              <span className="min-w-0 wrap-anywhere">
                <Link href={`${base}/${variant.id}`} className="font-bold text-green underline">
                  {variant.variantLabel}
                </Link>{" "}
                <span className="text-muted">
                  {variant.sku}
                  {variant.status === "ARCHIVED" && " · Archived"}
                </span>
              </span>
              <span className="tabular-nums">{formatMoney(variant.sellingPrice, currency)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
