import type { MemberRole, ProductStatus, ProductUnit } from "@/generated/prisma/enums";
import { numberTypingError } from "@/lib/validation";

export const PRODUCT_EDITORS: MemberRole[] = ["OWNER", "ADMIN", "INVENTORY_MANAGER"];
/** The cost price gives away the profit margin, so sales and warehouse managers do not get it. */
const COST_HIDDEN_FROM: MemberRole[] = ["SALES_MANAGER", "WAREHOUSE_MANAGER"];

export const canEditProducts = (role: MemberRole) => PRODUCT_EDITORS.includes(role);
export const canSeeCost = (role: MemberRole) => !COST_HIDDEN_FROM.includes(role);

export const PRODUCT_UNITS: { value: ProductUnit; label: string; note: string }[] = [
  { value: "PIECE", label: "Piece", note: "pc" },
  { value: "PAIR", label: "Pair", note: "pair" },
  { value: "PACK", label: "Pack", note: "pack" },
  { value: "BOX", label: "Box", note: "box" },
  { value: "KILOGRAM", label: "Kilogram", note: "kg" },
  { value: "GRAM", label: "Gram", note: "g" },
  { value: "LITRE", label: "Litre", note: "L" },
  { value: "MILLILITRE", label: "Millilitre", note: "ml" },
  { value: "METRE", label: "Metre", note: "m" },
];

export const isWholeUnit = (unit: string) => ["PIECE", "PAIR", "PACK", "BOX"].includes(unit);

export const unitOf = (value: ProductUnit) => PRODUCT_UNITS.find((unit) => unit.value === value) ?? PRODUCT_UNITS[0];

/** Free photos from lummi.ai, kept in public/images/products. */
export const PRODUCT_PHOTOS = [
  { name: "coffee-beans", label: "Coffee beans" },
  { name: "honey-jar", label: "Honey jar" },
  { name: "fruit-juice", label: "Fruit juice" },
  { name: "chocolate-bar", label: "Chocolate bar" },
  { name: "mineral-water", label: "Mineral water" },
  { name: "soap-bar", label: "Soap bar" },
  { name: "candle", label: "Candle" },
  { name: "white-mug", label: "White mug" },
  { name: "steel-bottle", label: "Steel bottle" },
  { name: "headphones", label: "Headphones" },
  { name: "backpack", label: "Backpack" },
  { name: "sneakers", label: "Sneakers" },
  { name: "t-shirt", label: "T-shirt" },
  { name: "notebook", label: "Notebook" },
].map(({ name, label }) => ({ src: `/images/products/${name}.avif`, label }));

/** The image to store: one of our photos, a Lummi link cut down to a sensible size, or null when it is neither. */
export function productImage(value: string) {
  const image = value.trim();
  if (PRODUCT_PHOTOS.some((photo) => photo.src === image)) return image;
  const asset = image.match(/^https:\/\/assets\.lummi\.ai\/assets\/(\w+)(?:\?\S*)?$/)?.[1];
  return asset ? `https://assets.lummi.ai/assets/${asset}?auto=format&w=800` : null;
}

export type Category = { id: string; name: string; parentId: string | null; productCount: number };

/** Prices and stock levels are text, so no decimals are lost on the way. */
export type Product = {
  id: string;
  name: string;
  sku: string;
  barcode: string | null;
  description: string | null;
  image: string | null;
  unit: ProductUnit;
  /** Null when the member's role may not see it. */
  costPrice: string | null;
  sellingPrice: string;
  minStock: string;
  maxStock: string | null;
  tracksExpiry: boolean;
  tracksSerial: boolean;
  /** Both set only on a variant, such as one size of a shirt. */
  variantLabel: string | null;
  parent: { id: string; name: string } | null;
  status: ProductStatus;
  category: { id: string; name: string; parent: { name: string } | null } | null;
  createdAt: string;
  updatedAt: string;
};

export type ProductList = { products: Product[]; total: number; page: number; pages: number };

export type ProductHistory = { id: string; summary: string; createdAt: string; user: { name: string } }[];

export type ProductInput = {
  name: string;
  sku: string;
  barcode: string;
  description: string;
  image: string;
  categoryId: string;
  unit: string;
  costPrice: string;
  sellingPrice: string;
  minStock: string;
  maxStock: string;
  tracksExpiry: boolean;
  tracksSerial: boolean;
  /** Empty unless the product is a variant. The parent is chosen when it is added and never changes. */
  parentId: string;
  variantLabel: string;
};

export type ProductErrors = Partial<Record<keyof ProductInput, string>>;

export type SaveProductResult = { success: true; id: string } | { success: false; message: string; errors?: ProductErrors };

export type SaveResult = { success: true } | { success: false; message: string };

export const isPrice = (value: string) => /^\d{1,10}(\.\d{1,2})?$/.test(value.trim());
const isQuantity = (value: string) => /^\d{1,9}(\.\d{1,3})?$/.test(value.trim());
export const priceTypingError = (value: string) => numberTypingError(value, 10, 2);
export const quantityTypingError = (value: string) => numberTypingError(value, 9, 3);

/** Rules shared by the form and the API. Only fields with a problem are returned. */
export function productErrors(input: ProductInput): ProductErrors {
  const errors: ProductErrors = {};
  const name = input.name.trim();

  if (input.parentId && !input.variantLabel.trim()) errors.variantLabel = "Say what makes this variant different, such as a size or colour.";
  else if (input.variantLabel.trim().length > 60) errors.variantLabel = "Use 60 characters or fewer.";
  if (input.tracksSerial && !isWholeUnit(input.unit)) errors.unit = "Serial numbers need a unit sold whole: piece, pair, pack or box.";
  if (!name) errors.name = "Enter the product’s name.";
  else if (name.length > 120) errors.name = "Name must be 120 characters or fewer.";
  if (input.sku.trim() && !/^[a-z0-9][a-z0-9._/-]{0,39}$/i.test(input.sku.trim())) errors.sku = "Use up to 40 letters, numbers and dashes, with no spaces.";
  if (input.barcode.trim() && !/^[a-z0-9-]{4,40}$/i.test(input.barcode.trim())) errors.barcode = "Use 4 to 40 letters or numbers.";
  if (input.description.trim().length > 1000) errors.description = "Description must be 1,000 characters or fewer.";
  if (input.image.trim() && !productImage(input.image)) errors.image = "Pick a photo, or paste an image address that starts with https://assets.lummi.ai/assets/";
  if (!PRODUCT_UNITS.some((unit) => unit.value === input.unit)) errors.unit = "Choose a unit.";
  if (!isPrice(input.costPrice)) errors.costPrice = "Enter a price, such as 120 or 99.50.";
  if (!isPrice(input.sellingPrice)) errors.sellingPrice = "Enter a price, such as 120 or 99.50.";
  if (input.minStock.trim() && !isQuantity(input.minStock)) errors.minStock = "Enter a number, 0 or more.";
  if (input.maxStock.trim()) {
    if (!isQuantity(input.maxStock)) errors.maxStock = "Enter a number, 0 or more.";
    else if (!errors.minStock && Number(input.maxStock) < Number(input.minStock || 0)) errors.maxStock = "Maximum cannot be lower than minimum.";
  }

  return errors;
}

/** A bigger pack of a product. `factor` is how many of the product's own unit are in one. */
export type ProductPack = { id: string; name: string; factor: string };

export type ProductVariant = { id: string; name: string; sku: string; variantLabel: string | null; sellingPrice: string; status: ProductStatus };

/** Rules for a pack, shared by the form and the API. */
export function packNameError(name: string) {
  if (!name.trim()) return "Name the pack, such as Carton.";
  if (name.trim().length > 30) return "Use 30 characters or fewer.";
}

export function packFactorError(factor: string, unit: ProductUnit) {
  if (!isQuantity(factor) || Number(factor) <= 1) return "Enter a number above 1.";
  if (isWholeUnit(unit) && !Number.isInteger(Number(factor))) return "Enter a whole number.";
}

/** A category name problem, or null when the name is fine. */
export function categoryNameError(name: string) {
  if (!name.trim()) return "Enter a category name.";
  return name.trim().length > 60 ? "Name must be 60 characters or fewer." : null;
}

export const formatMoney = (amount: string | number, currency: string) =>
  new Intl.NumberFormat("en", { style: "currency", currency, currencyDisplay: "narrowSymbol" }).format(Number(amount));

/** Main categories A to Z, each followed by its subcategories. */
export const sortCategories = (categories: Category[]) =>
  categories.filter((category) => !category.parentId).flatMap((main) => [main, ...categories.filter((category) => category.parentId === main.id)]);

/** For dropdowns: "Drinks", then "Drinks → Juice". */
export const categoryOptions = (categories: Category[]) =>
  sortCategories(categories).map(({ id, name, parentId }) => {
    const parent = categories.find((category) => category.id === parentId);
    return { value: id, label: parent ? `${parent.name} → ${name}` : name };
  });

export const PRODUCT_FILTER = ["q", "category", "status", "sort", "dir", "page"] as const;
