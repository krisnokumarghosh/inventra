import Link from "next/link";
import { Download, Package } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import ProductActions from "@/components/dashboard/products/ProductActions";
import ProductImage from "@/components/dashboard/products/ProductImage";
import ProductToolbar from "@/components/dashboard/products/ProductToolbar";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { PRODUCT_FILTER, canEditProducts, canSeeCost, categoryOptions, formatMoney, unitOf, type Category, type ProductList } from "@/lib/product";
import type { DisplaySettings } from "@/lib/settings";
import { compactButtonClass } from "@/lib/styles";

const STATUSES = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All products" },
];

type ProductsPageProps = { role: MemberRole; searchParams: SearchParams };

export default async function ProductsPage({ role, searchParams }: ProductsPageProps) {
  const { organization } = await requireRole(role);
  const filter = readFilter(PRODUCT_FILTER, searchParams);
  const [{ products, total, page, pages }, categories, { defaultUnit }] = await Promise.all([
    serverFetch<ProductList>(`/api/products${listQuery(filter)}`),
    serverFetch<Category[]>("/api/categories"),
    serverFetch<DisplaySettings>("/api/settings/display"),
  ]);

  const { currency } = organization;
  const canEdit = canEditProducts(role);
  const showCost = canSeeCost(role);
  const base = dashboardPath(role, "products");
  const isFiltered = Boolean(filter.q || filter.category || filter.status);

  return (
    <>
      <DashboardPageHeader title="Products" description="Everything you sell.">
        <div className="flex flex-wrap justify-end gap-2">
          {/* Downloads what the search and filters show, from all pages. */}
          <a href={`/api/products/export${listQuery({ ...filter, page: "" })}`} download className={`${compactButtonClass.outline} inline-flex items-center gap-2`}>
            <Download aria-hidden="true" className="size-4" /> Export CSV
          </a>
          {canEdit && <ProductToolbar categories={categories} currency={currency} defaultUnit={defaultUnit} />}
        </div>
      </DashboardPageHeader>

      <section aria-label="Product list" className="mt-6 flex flex-1 flex-col">
        <ListFilters
          filter={filter}
          label="Search products"
          placeholder="Search name, SKU or barcode"
          selects={[
            { name: "category", label: "Category", options: [{ value: "all", label: "All categories" }, ...categoryOptions(categories)] },
            { name: "status", label: "Status", options: STATUSES },
          ]}
        />

        {products.length === 0 ? (
          <EmptyList
            icon={Package}
            title={isFiltered ? "No products match" : "No products yet"}
            text={isFiltered ? "Try another word, or clear the filters." : canEdit ? "Use “Add product” to add the first thing you sell." : "Products appear here once your team adds them."}
          >
            {isFiltered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Product" column="name" filter={filter} base={base} />
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Category
                </th>
                {showCost && (
                  <th scope="col" className={`${CELL} text-right font-semibold max-md:hidden`}>
                    Cost
                  </th>
                )}
                <SortHeader label="Price" column="price" filter={filter} base={base} className="text-right max-md:pr-0" />
                {canEdit && (
                  <th scope="col" className={`${CELL} max-md:hidden`}>
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.map((product) => (
                <tr key={product.id} className="transition-colors duration-300 hover:bg-green-50/60">
                  <td className={CELL}>
                    <div className="flex items-center gap-3">
                      <ProductImage src={product.image} sizes="4rem" className="size-11 rounded-lg" />
                      <div className="min-w-0">
                        <Link href={`${base}/${product.id}`} className="font-bold wrap-anywhere hover:text-green hover:underline">
                          {product.name}
                        </Link>
                        <p className="wrap-anywhere text-muted">{product.sku}</p>
                        {product.status === "ARCHIVED" && <span className="mt-0.5 inline-block rounded-full bg-mist px-2 py-0.5 text-sm font-bold">Archived</span>}
                      </div>
                    </div>
                  </td>
                  <td className={`${CELL} max-md:hidden`}>
                    {product.category?.name ?? <span className="text-muted">None</span>}
                  </td>
                  {showCost && <td className={`${CELL} text-right whitespace-nowrap text-muted tabular-nums max-md:hidden`}>{formatMoney(product.costPrice ?? 0, currency)}</td>}
                  <td className={`${CELL} text-right whitespace-nowrap tabular-nums max-md:pr-0`}>
                    <span className="font-bold">{formatMoney(product.sellingPrice, currency)}</span>
                    <span className="text-muted"> / {unitOf(product.unit).note}</span>
                  </td>
                  {canEdit && (
                    <td className={`${CELL} w-px max-md:hidden`}>
                      <ProductActions product={product} categories={categories} currency={currency} />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="product" filter={filter} base={base} />
      </section>
    </>
  );
}
