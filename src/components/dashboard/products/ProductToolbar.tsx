"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Plus, Tags, Upload } from "lucide-react";
import CategoriesModal from "@/components/dashboard/products/CategoriesModal";
import ImportModal from "@/components/dashboard/products/ImportModal";
import ProductFormModal from "@/components/dashboard/products/ProductFormModal";
import type { Category } from "@/lib/product";
import { compactButtonClass } from "@/lib/styles";
import { useAddForm } from "@/lib/use-add-form";

/** The page's buttons. Only shown to roles that may change products. */
export default function ProductToolbar({ categories, currency, defaultUnit }: { categories: Category[]; currency: string; defaultUnit: string }) {
  const [adding, setAdding] = useAddForm();
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [importing, setImporting] = useState(false);

  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button onPress={() => setImporting(true)} className={compactButtonClass.outline}>
        <Upload aria-hidden="true" className="size-4" /> Import
      </Button>
      <Button onPress={() => setCategoriesOpen(true)} className={compactButtonClass.outline}>
        <Tags aria-hidden="true" className="size-4" /> Categories
      </Button>
      <Button onPress={() => setAdding(true)} className={compactButtonClass.main}>
        <Plus aria-hidden="true" className="size-4" /> Add product
      </Button>
      <ImportModal isOpen={importing} onClose={() => setImporting(false)} />
      <CategoriesModal isOpen={categoriesOpen} onClose={() => setCategoriesOpen(false)} categories={categories} />
      <ProductFormModal isOpen={adding} onClose={() => setAdding(false)} categories={categories} currency={currency} defaultUnit={defaultUnit} />
    </div>
  );
}
