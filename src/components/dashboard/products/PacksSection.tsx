"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Trash2 } from "lucide-react";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import { addPack, removePack } from "@/lib/actions/product";
import type { ProductUnit } from "@/generated/prisma/enums";
import { packFactorError, packNameError, quantityTypingError, unitOf, type ProductPack } from "@/lib/product";
import { formatQuantity } from "@/lib/stock";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";

/** Bigger packs of the product, which receiving can be entered in. */
export default function PacksSection({ productId, unit, packs, canEdit }: { productId: string; unit: ProductUnit; packs: ProductPack[]; canEdit: boolean }) {
  const [name, setName] = useState("");
  const [factor, setFactor] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [removing, setRemoving] = useState<ProductPack | null>(null);
  const note = unitOf(unit).note;

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const problem = packNameError(name) ?? packFactorError(factor, unit);
    if (problem) return setError(problem);

    setPending(true);
    try {
      const result = await addPack(productId, name, factor);
      if (result.success) {
        successToast(`${name.trim()} was added.`);
        setName("");
        setFactor("");
      } else setError(result.message);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <section className="text-sm">
      <h2 className="font-bold">Packs</h2>
      <p className="mt-0.5 text-muted">Stock is counted in {unitOf(unit).label.toLowerCase()}s. A pack lets a delivery be entered in cartons or boxes.</p>
      {packs.length === 0 ? (
        <p className="mt-2 border-t border-line py-3 text-muted">No packs yet.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line border-t border-line">
          {packs.map((pack) => (
            <li key={pack.id} className="flex items-center justify-between gap-3 py-1.5">
              <span className="wrap-anywhere">
                <strong>{pack.name}</strong> = {formatQuantity(pack.factor)} {note}
              </span>
              {canEdit && (
                <Button isIconOnly variant="ghost" aria-label={`Remove ${pack.name}`} onPress={() => setRemoving(pack)} className="size-8 min-w-0 cursor-pointer rounded-lg text-ink">
                  <Trash2 aria-hidden="true" className="size-4" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {canEdit && (
        <form noValidate onSubmit={handleSubmit} className="mt-2 flex flex-wrap items-end gap-2">
          <label className="block min-w-32 flex-1 text-xs text-muted">
            Pack name
            <input
              type="text"
              maxLength={30}
              value={name}
              placeholder="e.g. Carton"
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}
              className={`${compactControlClass} mt-1`}
            />
          </label>
          <label className="block w-32 text-xs text-muted">
            {note} in one
            <input
              type="text"
              inputMode="decimal"
              value={factor}
              placeholder="24"
              onChange={(event) => {
                if (!quantityTypingError(event.target.value)) setFactor(event.target.value);
                setError("");
              }}
              className={`${compactControlClass} mt-1`}
            />
          </label>
          <Button type="submit" isPending={pending} className={compactButtonClass.outline}>
            {pending ? "Adding…" : "Add pack"}
          </Button>
        </form>
      )}
      <p role="alert" className="text-danger not-empty:mt-2">
        {error}
      </p>

      <StatusDialog
        isOpen={removing !== null}
        onClose={() => setRemoving(null)}
        icon={Trash2}
        label="Remove"
        back="Keep it"
        name={removing?.name ?? ""}
        text="Deliveries already booked in do not change."
        done="The pack was removed."
        onConfirm={() => removePack(productId, removing?.id ?? "")}
      />
    </section>
  );
}
