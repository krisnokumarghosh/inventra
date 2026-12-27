"use client";

import { useState } from "react";
import { Button, Modal } from "@heroui/react";
import { CELL } from "@/components/dashboard/list/ListPieces";
import { importProducts } from "@/lib/actions/product";
import { CSV_COLUMNS, IMPORT_MAX_BYTES, IMPORT_MAX_ROWS, REQUIRED_COLUMNS, type ImportResult, type ImportRow } from "@/lib/product-csv";
import { compactButtonClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";

const TEMPLATE = `data:text/csv;charset=utf-8,${encodeURIComponent(`${CSV_COLUMNS.join(",")}\r\n`)}`;

/** Import new products from a CSV file: choose, check, then add. */
export default function ImportModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && onClose()} isDismissable={false} className="bg-ink/60">
      <Modal.Container placement="center" scroll="inside">
        <Modal.Dialog className="w-full max-w-xl rounded-2xl! bg-paper p-0 font-medium text-ink">
          <ImportForm onClose={onClose} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

function ImportForm({ onClose }: { onClose: () => void }) {
  const [csv, setCsv] = useState("");
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<"check" | "add" | null>(null);
  const bad = rows.filter((row) => row.errors.length > 0);
  const ready = rows.length > 0 && bad.length === 0;

  async function run(text: string, commit: boolean) {
    setPending(commit ? "add" : "check");
    setError("");
    const result = await importProducts(text, commit).catch((): ImportResult => ({ success: false, message: "Could not reach the server. Check your connection and try again." }));
    setPending(null);
    if (!result.success) {
      setRows(result.rows ?? []);
      return setError(result.message);
    }
    if (!commit) return setRows(result.rows);
    successToast(`${result.created} ${result.created === 1 ? "product was" : "products were"} added.`);
    onClose();
  }

  async function choose(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Cleared, so choosing the same file again after fixing it checks it again.
    event.target.value = "";
    if (!file) return;
    setRows([]);
    if (file.size > IMPORT_MAX_BYTES) return setError(`The file is too big. Use up to ${IMPORT_MAX_BYTES / 1000} KB.`);
    const text = await file.text();
    setCsv(text);
    await run(text, false);
  }

  return (
    <>
      <div className="px-6 pt-5 pb-1 max-md:px-4">
        <Modal.Heading className="type-large font-bold text-ink">Import products</Modal.Heading>
        <p className="mt-1 text-sm text-muted">
          Adds new products only, and never changes existing ones. Up to {IMPORT_MAX_ROWS} rows. Needed columns: {REQUIRED_COLUMNS.join(", ")}. Categories must exist already.
        </p>
      </div>

      <div className="min-h-0 flex-1 scrollbar-thin space-y-4 overflow-y-auto px-6 py-4 text-sm max-md:px-4">
        <label className="block font-bold">
          CSV file
          <input type="file" accept=".csv,text/csv" disabled={pending !== null} onChange={choose} className="mt-1.5 block w-full cursor-pointer rounded-lg border border-line p-2 font-medium" />
        </label>
        <a href={TEMPLATE} download="products-template.csv" className="inline-block font-bold text-green underline">
          Download an empty template
        </a>

        <p role="status" className="not-empty:font-bold">
          {pending === "check" ? "Checking the file…" : rows.length > 0 ? (ready ? `All ${rows.length} rows are ready. Nothing is saved yet.` : `${bad.length} of ${rows.length} rows have problems. Nothing is saved.`) : ""}
        </p>
        <p role="alert" className="text-danger not-empty:rounded-lg not-empty:bg-danger-100 not-empty:px-3 not-empty:py-2">
          {error}
        </p>

        {rows.length > 0 && (
          <table className="w-full text-left">
            <thead className="border-b border-line text-muted">
              <tr>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Line
                </th>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Product
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {/* Only the problem rows when there are some. */}
              {(ready ? rows : bad).map((row) => (
                <tr key={row.line} className="align-top">
                  <td className={`${CELL} tabular-nums`}>{row.line}</td>
                  <td className={`${CELL} wrap-anywhere`}>
                    <p className="font-bold">{row.name || "No name"}</p>
                    {row.sku && <p className="text-muted">{row.sku}</p>}
                    {row.errors.map((problem) => (
                      <p key={problem} className="text-danger">
                        {problem}
                      </p>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex justify-end gap-2 border-t border-line px-6 py-4 max-md:px-4">
        <Button isDisabled={pending !== null} onPress={onClose} className={compactButtonClass.plain}>
          Cancel
        </Button>
        <Button isDisabled={!ready} isPending={pending === "add"} onPress={() => run(csv, true)} className={compactButtonClass.main}>
          {pending === "add" ? "Adding…" : ready ? `Add ${rows.length} ${rows.length === 1 ? "product" : "products"}` : "Add products"}
        </Button>
      </div>
    </>
  );
}
