import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ProductActions from "@/components/dashboard/products/ProductActions";
import PacksSection from "@/components/dashboard/products/PacksSection";
import ProductImage from "@/components/dashboard/products/ProductImage";
import SerialsSection from "@/components/dashboard/products/SerialsSection";
import VariantsSection from "@/components/dashboard/products/VariantsSection";
import type { MemberRole } from "@/generated/prisma/enums";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { canEditProducts, formatMoney, unitOf, type Category, type Product, type ProductHistory, type ProductPack, type ProductVariant } from "@/lib/product";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { SERIAL_FILTER, type SerialList } from "@/lib/serial";

/** Everything about one product. */
export default async function ProductDetails({ role, id, searchParams }: { role: MemberRole; id: string; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const canEdit = canEditProducts(role);
  const [{ product, history, variants, units }, categories] = await Promise.all([
    serverFetch<{ product: Product; history: ProductHistory | null; variants: ProductVariant[]; units: ProductPack[] }>(`/api/products/${encodeURIComponent(id)}`),
    canEdit ? serverFetch<Category[]>("/api/categories") : [],
  ]);
  const serialFilter = readFilter(SERIAL_FILTER, searchParams);
  const serials = product.tracksSerial ? await serverFetch<SerialList>(`/api/products/${encodeURIComponent(id)}/serials${listQuery(serialFilter)}`) : null;

  const { currency, timezone } = organization;
  const unit = unitOf(product.unit);
  const { moment, dateFormat } = await organizationDates(timezone);
  const category = product.category && [product.category.parent?.name, product.category.name].filter(Boolean).join(" → ");

  const facts = [
    { label: "Selling price", value: `${formatMoney(product.sellingPrice, currency)} per ${unit.label.toLowerCase()}` },
    ...(product.costPrice === null
      ? []
      : [
          { label: "Cost price", value: formatMoney(product.costPrice, currency) },
          { label: "Profit on each", value: formatMoney(Number(product.sellingPrice) - Number(product.costPrice), currency) },
        ]),
    { label: "Category", value: category || "None" },
    { label: "SKU", value: product.sku },
    { label: "Barcode", value: product.barcode ?? "None" },
    { label: "Minimum stock", value: `${product.minStock} ${unit.note}` },
    { label: "Maximum stock", value: product.maxStock === null ? "No limit" : `${product.maxStock} ${unit.note}` },
    { label: "Has an expiry date", value: product.tracksExpiry ? "Yes" : "No" },
    { label: "Has serial numbers", value: product.tracksSerial ? "Yes" : "No" },
    { label: "Last changed", value: moment(product.updatedAt) },
  ];

  return (
    <>
      <Link href={dashboardPath(role, "products")} className="mb-3 inline-flex w-fit items-center gap-1 text-sm font-bold text-green hover:underline">
        <ChevronLeft aria-hidden="true" className="size-4" /> All products
      </Link>
      <DashboardPageHeader title={product.name} description={product.status === "ARCHIVED" ? "Archived. It is hidden from your active products." : "Active product"}>
        {canEdit && <ProductActions product={product} categories={categories} currency={currency} withLabels />}
      </DashboardPageHeader>

      <div className="mt-6 grid grid-cols-[18rem_1fr] items-start gap-8 max-lg:grid-cols-1">
        <ProductImage src={product.image} alt={product.name} sizes="(max-width: 62rem) 100vw, 18rem" className="aspect-square w-full rounded-2xl max-lg:max-w-72" />

        <div className="space-y-7">
          <section aria-label="Details">
            <dl className="grid grid-cols-3 gap-x-6 text-sm max-md:grid-cols-2">
              {facts.map(({ label, value }) => (
                <div key={label} className="border-t border-line py-3">
                  <dt className="text-muted">{label}</dt>
                  <dd className="font-bold wrap-anywhere">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {product.description && (
            <section className="text-sm">
              <h2 className="font-bold">Description</h2>
              <p className="mt-1 whitespace-pre-line wrap-anywhere">{product.description}</p>
            </section>
          )}

          <VariantsSection product={product} variants={variants} categories={categories} currency={currency} base={dashboardPath(role, "products")} canEdit={canEdit} />

          <PacksSection productId={product.id} unit={product.unit} packs={units} canEdit={canEdit} />

          {serials && <SerialsSection list={serials} filter={serialFilter} base={`${dashboardPath(role, "products")}/${product.id}`} timezone={timezone} dateFormat={dateFormat} />}

          {history && history.length > 0 && (
            <section className="text-sm">
              <h2 className="font-bold">Latest changes</h2>
              <ul className="mt-2 divide-y divide-line border-t border-line">
                {history.map((entry) => (
                  <li key={entry.id} className="flex flex-wrap justify-between gap-x-4 py-2.5">
                    <span>
                      {entry.summary} <span className="text-muted">by {entry.user.name}</span>
                    </span>
                    <time dateTime={entry.createdAt} className="text-muted">
                      {moment(entry.createdAt)}
                    </time>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
