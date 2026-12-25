"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Archive, ArchiveRestore, Pencil } from "lucide-react";
import RowMenu from "@/components/dashboard/list/RowMenu";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import ProductFormModal from "@/components/dashboard/products/ProductFormModal";
import { setProductStatus } from "@/lib/actions/product";
import type { Category, Product } from "@/lib/product";
import { compactButtonClass } from "@/lib/styles";

/** Edit and archive. One small menu in the list, full buttons on the product's own page. */
export default function ProductActions({ product, categories, currency, withLabels }: { product: Product; categories: Category[]; currency: string; withLabels?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const archived = product.status === "ARCHIVED";
  const Icon = archived ? ArchiveRestore : Archive;
  const label = archived ? "Restore" : "Archive";

  return (
    <div className="flex justify-end gap-2">
      {withLabels ? (
        <>
          <Button onPress={() => setOpen("archive")} className={compactButtonClass.outline}>
            <Icon aria-hidden="true" className="size-4" /> {label}
          </Button>
          <Button onPress={() => setOpen("edit")} className={compactButtonClass.main}>
            <Pencil aria-hidden="true" className="size-4" /> Edit
          </Button>
        </>
      ) : (
        <RowMenu
          name={product.name}
          items={[
            { id: "edit", label: "Edit", icon: Pencil },
            { id: "archive", label, icon: Icon },
          ]}
          onAction={setOpen}
        />
      )}

      <ProductFormModal isOpen={open === "edit"} onClose={() => setOpen(null)} product={product} categories={categories} currency={currency} />
      <StatusDialog
        isOpen={open === "archive"}
        onClose={() => setOpen(null)}
        icon={Icon}
        label={label}
        name={product.name}
        text={archived ? "It goes back to your active products." : "It leaves your active products, but nothing is deleted. You can restore it any time."}
        done={`${product.name} was ${archived ? "restored" : "archived"}.`}
        onConfirm={() => setProductStatus(product.id, archived ? "ACTIVE" : "ARCHIVED")}
      />
    </div>
  );
}
