"use client";

import { useState } from "react";
import { Button, Modal } from "@heroui/react";
import { Pencil } from "lucide-react";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import { addCategory, renameCategory } from "@/lib/actions/product";
import { categoryNameError, sortCategories, type Category, type SaveResult } from "@/lib/product";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";

const MAIN = "main";

/** Add and rename categories. A category can sit inside a main one, such as Drinks → Juice. */
export default function CategoriesModal({ isOpen, onClose, categories }: { isOpen: boolean; onClose: () => void; categories: Category[] }) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && onClose()} className="bg-forest/65 backdrop-blur-[2px]">
      <Modal.Container placement="center" scroll="inside">
        <Modal.Dialog className="w-full max-w-md rounded-2xl! border border-line bg-surface-raised p-0 font-medium text-ink shadow-xl">
          <CategoryManager categories={categories} onClose={onClose} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

function CategoryManager({ categories, onClose }: { categories: Category[]; onClose: () => void }) {
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState(MAIN);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const mainCategories = categories.filter((category) => !category.parentId);

  async function handleAdd(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const problem = categoryNameError(name);
    if (problem) return setError(problem);

    setPending(true);
    const result = await addCategory(name, parentId === MAIN ? "" : parentId).catch(unreachable);
    setPending(false);
    if (!result.success) return setError(result.message);
    successToast(`${name.trim()} was added.`);
    setName("");
  }

  return (
    <>
      <div className="px-6 pt-5 pb-1 max-md:px-4">
        <Modal.Heading className="type-large font-bold text-ink">Categories</Modal.Heading>
      </div>

      <div className="min-h-0 flex-1 scrollbar-thin overflow-y-auto px-6 py-5 max-md:px-4">
        <form noValidate onSubmit={handleAdd} className="space-y-4">
          <Field compact name="categoryName" label="New category" error={error}>
            <input
              id="categoryName"
              type="text"
              value={name}
              maxLength={60}
              placeholder="e.g. Drinks"
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={messageId("categoryName")}
              className={compactControlClass}
            />
          </Field>
          {mainCategories.length > 0 && (
            <Field compact name="parentId" label="Put it inside">
              <Dropdown
                compact
                name="parentId"
                label="Put it inside"
                value={parentId}
                options={[{ value: MAIN, label: "Nothing, it is a main category" }, ...mainCategories.map(({ id, name }) => ({ value: id, label: name }))]}
                onChange={setParentId}
              />
            </Field>
          )}
          <Button type="submit" isPending={pending} className={`${compactButtonClass.main} w-full`}>
            {pending ? "Adding…" : "Add category"}
          </Button>
        </form>

        <h3 className="mt-6 text-sm font-bold">Your categories</h3>
        {categories.length === 0 ? (
          <p className="mt-1 text-sm text-muted">None yet. Add your first one above.</p>
        ) : (
          <ul className="mt-1 divide-y divide-line">
            {sortCategories(categories).map((category) => (
              <li key={category.id} className={`py-1 text-sm ${category.parentId ? "pl-5" : "font-bold"}`}>
                {editing === category.id ? (
                  <RenameForm category={category} onDone={() => setEditing(null)} />
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 wrap-break-word">{category.name}</span>
                    <span className="shrink-0 font-medium text-muted">
                      {category.productCount}
                      <span className="sr-only"> {category.productCount === 1 ? "product" : "products"}</span>
                    </span>
                    <Button isIconOnly variant="ghost" aria-label={`Rename ${category.name}`} onPress={() => setEditing(category.id)} className="size-8 min-w-0 cursor-pointer rounded-lg text-ink">
                      <Pencil className="size-4" />
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex justify-end border-t border-line px-6 py-4 max-md:px-4">
        <Button onPress={onClose} className={compactButtonClass.plain}>
          Close
        </Button>
      </div>
    </>
  );
}

function RenameForm({ category, onDone }: { category: Category; onDone: () => void }) {
  const [name, setName] = useState(category.name);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (name.trim() === category.name) return onDone();
    const problem = categoryNameError(name);
    if (problem) return setError(problem);

    setPending(true);
    const result = await renameCategory(category.id, name).catch(unreachable);
    setPending(false);
    if (!result.success) return setError(result.message);
    successToast(`Renamed to ${name.trim()}.`);
    onDone();
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <div className="flex items-center gap-1.5">
        <input
          autoFocus
          type="text"
          value={name}
          maxLength={60}
          aria-label={`New name for ${category.name}`}
          aria-invalid={Boolean(error)}
          aria-describedby={messageId("rename")}
          onChange={(event) => {
            setName(event.target.value);
            setError("");
          }}
          className={compactControlClass}
        />
        <Button type="submit" isPending={pending} className={compactButtonClass.main}>
          Save
        </Button>
        <Button type="button" isDisabled={pending} onPress={onDone} className={compactButtonClass.plain}>
          Cancel
        </Button>
      </div>
      <p id={messageId("rename")} className="font-medium text-danger not-empty:mt-1.5">
        {error}
      </p>
    </form>
  );
}

const unreachable = (): SaveResult => ({ success: false, message: "Could not reach the server. Check your connection and try again." });
