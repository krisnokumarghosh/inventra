"use client";

import { Button, Modal } from "@heroui/react";
import { SlidersHorizontal } from "lucide-react";
import AdjustmentForm from "@/components/dashboard/adjustments/AdjustmentForm";
import type { StockPlace } from "@/lib/adjustment";
import { compactButtonClass } from "@/lib/styles";
import { useAddForm } from "@/lib/use-add-form";

/** `main` makes it the yellow button, for the page where it is the most important one. */
type AdjustStockProps = { places: StockPlace[]; productId?: string; main?: boolean };

/** The button and its window. Without any stock there is nothing to adjust, so it says what to do first. */
export default function AdjustStock({ places, productId, main }: AdjustStockProps) {
  const [open, setOpen] = useAddForm();

  return (
    <>
      <Button onPress={() => setOpen(true)} className={main ? compactButtonClass.main : compactButtonClass.outline}>
        <SlidersHorizontal aria-hidden="true" className="size-4" /> Adjust stock
      </Button>
      <Modal.Backdrop isOpen={open} onOpenChange={setOpen} isDismissable={false} className="bg-forest/65 backdrop-blur-[2px]">
        <Modal.Container placement="center" scroll="inside">
          <Modal.Dialog className="w-full max-w-md rounded-2xl! border border-line bg-surface-raised p-0 font-medium text-ink shadow-xl">
            {places.length > 0 ? (
              <AdjustmentForm places={places} productId={productId} onClose={() => setOpen(false)} />
            ) : (
              <div className="p-6">
                <Modal.Heading className="type-large font-bold text-ink">No stock to adjust yet</Modal.Heading>
                <p className="mt-2 text-sm text-muted">Open Stock and use “Add opening stock” first. After that you can correct it here.</p>
                <div className="mt-5 flex justify-end">
                  <Button onPress={() => setOpen(false)} className={compactButtonClass.plain}>
                    Close
                  </Button>
                </div>
              </div>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  );
}
