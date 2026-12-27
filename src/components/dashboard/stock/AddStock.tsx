"use client";

import Link from "next/link";
import { Button, Modal } from "@heroui/react";
import { Plus } from "lucide-react";
import OpeningStockForm from "@/components/dashboard/stock/OpeningStockForm";
import type { StockOptions } from "@/lib/stock";
import { compactButtonClass } from "@/lib/styles";
import { useAddForm } from "@/lib/use-add-form";

type AddStockProps = { options: StockOptions; dateFormat: string; productId?: string; warehousesPath?: string };

/** The button and its window. Without a warehouse or a product there is nothing to fill in, so it says what to do first. */
export default function AddStock({ options, dateFormat, productId, warehousesPath }: AddStockProps) {
  const [open, setOpen] = useAddForm();
  const missing = options.warehouses.length === 0 ? "warehouse" : options.products.length === 0 ? "product" : null;

  return (
    <>
      <Button onPress={() => setOpen(true)} className={compactButtonClass.main}>
        <Plus aria-hidden="true" className="size-4" /> Add opening stock
      </Button>
      <Modal.Backdrop isOpen={open} onOpenChange={setOpen} isDismissable={false} className="bg-forest/65 backdrop-blur-[2px]">
        <Modal.Container placement="center" scroll="inside">
          <Modal.Dialog className="w-full max-w-md rounded-2xl! border border-line bg-surface-raised p-0 font-medium text-ink shadow-xl">
            {missing ? (
              <div className="p-6">
                <Modal.Heading className="type-large font-bold text-ink">Add a {missing} first</Modal.Heading>
                <p className="mt-2 text-sm text-muted">
                  {missing === "product"
                    ? "Stock belongs to a product, and you have no active products yet."
                    : "Stock has to be somewhere, and you have no active warehouse yet. An owner, admin or warehouse manager can add one."}
                </p>
                <div className="mt-5 flex justify-end gap-2">
                  <Button onPress={() => setOpen(false)} className={compactButtonClass.plain}>
                    Close
                  </Button>
                  {missing === "warehouse" && warehousesPath && (
                    <Link href={warehousesPath} className={`${compactButtonClass.main} inline-flex items-center`}>
                      Go to warehouses
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <OpeningStockForm dateFormat={dateFormat} options={options} productId={productId} onClose={() => setOpen(false)} />
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  );
}
