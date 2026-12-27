"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Plus } from "lucide-react";
import ProductFormModal from "@/components/dashboard/products/ProductFormModal";
import type { Category, Product } from "@/lib/product";
import { compactButtonClass } from "@/lib/styles";

export default function AddVariantButton({ product, categories, currency }: { product: Product; categories: Category[]; currency: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onPress={() => setOpen(true)} className={compactButtonClass.outline}>
        <Plus aria-hidden="true" className="size-4" /> Add variant
      </Button>
      <ProductFormModal isOpen={open} onClose={() => setOpen(false)} variantOf={product} categories={categories} currency={currency} />
    </>
  );
}
