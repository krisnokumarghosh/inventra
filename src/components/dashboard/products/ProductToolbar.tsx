"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Plus, Tags } from "lucide-react";
import CategoriesModal from "@/components/dashboard/products/CategoriesModal";
import ProductFormModal from "@/components/dashboard/products/ProductFormModal";
import type { Category } from "@/lib/product";
import { compactButtonClass } from "@/lib/styles";
import { useAddForm } from "@/lib/use-add-form";

/** The page's buttons. Only shown to roles that may change products. */
export default function ProductToolbar({ categories, currency }: { categories: Category[]; currency: string }) {
  const [adding, setAdding] = useAddForm();
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  return (
    <div className="flex gap-2">
      <Button onPress={() => setCategoriesOpen(true)} className={compactButtonClass.outline}>
        <Tags aria-hidden="true" className="size-4" /> Categories
      </Button>
      <Button onPress={() => setAdding(true)} className={compactButtonClass.main}>
        <Plus aria-hidden="true" className="size-4" /> Add product
      </Button>
      <CategoriesModal isOpen={categoriesOpen} onClose={() => setCategoriesOpen(false)} categories={categories} />
      <ProductFormModal isOpen={adding} onClose={() => setAdding(false)} categories={categories} currency={currency} />
    </div>
  );
}
