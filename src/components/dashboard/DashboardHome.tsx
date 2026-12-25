import Link from "next/link";
import { ArrowRight } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ProductImage from "@/components/dashboard/products/ProductImage";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole, requireUser } from "@/lib/core/session";
import { ROLE_LABELS, dashboardPath } from "@/lib/dashboard-menu";
import { CURRENCIES } from "@/lib/organization";
import { formatMoney, type Category, type ProductList } from "@/lib/product";

const PLAN_LABELS = { STARTER: "Starter (free)", GROWTH: "Growth", SCALE: "Scale" };

/** Home page of one role. Anyone with a different role is turned away. */
export default async function DashboardHome({ role }: { role: MemberRole }) {
  const [{ organization }, user] = await Promise.all([requireRole(role), requireUser()]);
  const [active, archived, categories] = await Promise.all([
    serverFetch<ProductList>("/api/products"),
    serverFetch<ProductList>("/api/products?status=archived"),
    serverFetch<Category[]>("/api/categories"),
  ]);
  const products = dashboardPath(role, "products");
  const currency = CURRENCIES.find(({ value }) => value === organization.currency);

  const numbers = [
    { label: "Active products", value: active.total, href: products },
    { label: "Archived products", value: archived.total, href: `${products}?status=archived` },
    { label: "Categories", value: categories.length, href: products },
  ];
  const facts = [
    { label: "Your role", value: ROLE_LABELS[role] },
    { label: "Plan", value: PLAN_LABELS[organization.plan] },
    { label: "Currency", value: currency ? `${currency.label} (${currency.note})` : organization.currency },
    { label: "Time zone", value: organization.timezone.replaceAll("_", " ") },
  ];

  return (
    <>
      <DashboardPageHeader title={`Welcome, ${user.name}`} description={`Here is ${organization.name} at a glance.`} />

      <ul className="mt-6 grid grid-cols-3 gap-4 max-sm:gap-2">
        {numbers.map(({ label, value, href }) => (
          <li key={label}>
            <Link href={href} className="block h-full rounded-2xl bg-green-50 p-5 transition-colors duration-300 hover:bg-green-100 max-sm:p-3">
              <span className="type-h3 block tabular-nums">{value}</span>
              <span className="mt-1 block text-sm text-muted">{label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-9 grid grid-cols-[1fr_20rem] items-start gap-12 max-lg:grid-cols-1 max-lg:gap-9">
        <section>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold">Newest products</h2>
            <Link href={products} className="inline-flex items-center gap-1 text-sm font-bold text-green hover:underline">
              See all <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          {active.products.length === 0 ? (
            <p className="mt-3 border-t border-line py-4 text-sm text-muted">No products yet. They show up here once your team adds them.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line border-t border-line text-sm">
              {active.products.slice(0, 5).map((product) => (
                <li key={product.id} className="flex items-center gap-3 py-2.5">
                  <ProductImage src={product.image} sizes="4rem" className="size-10 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <Link href={`${products}/${product.id}`} className="font-bold wrap-anywhere hover:text-green hover:underline">
                      {product.name}
                    </Link>
                    <p className="text-muted">{product.category?.name ?? "No category"}</p>
                  </div>
                  <span className="font-bold whitespace-nowrap tabular-nums">{formatMoney(product.sellingPrice, organization.currency)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="font-bold">Your workspace</h2>
          <dl className="mt-3 divide-y divide-line border-t border-line text-sm">
            {facts.map(({ label, value }) => (
              <div key={label} className="flex justify-between gap-4 py-3">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right font-bold wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
