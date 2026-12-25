"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Plus, Tags } from "lucide-react";
import CategoriesModal from "@/components/dashboard/products/CategoriesModal";
import ProductFormModal from "@/components/dashboard/products/ProductFormModal";
import type { Category } from "@/lib/product";
import { compactButtonClass } from "@/lib/styles";

/** The page's buttons. Only shown to roles that may change products. */
export default function ProductToolbar({ categories, currency }: { categories: Category[]; currency: string }) {
  const [open, setOpen] = useState<"product" | "categories" | null>(null);

  return (
    <div className="flex gap-2">
      <Button onPress={() => setOpen("categories")} className={compactButtonClass.outline}>
        <Tags aria-hidden="true" className="size-4" /> Categories
      </Button>
      <Button onPress={() => setOpen("product")} className={compactButtonClass.main}>
        <Plus aria-hidden="true" className="size-4" /> Add product
      </Button>
      <CategoriesModal isOpen={open === "categories"} onClose={() => setOpen(null)} categories={categories} />
      <ProductFormModal isOpen={open === "product"} onClose={() => setOpen(null)} categories={categories} currency={currency} />
    </div>
  );
}
