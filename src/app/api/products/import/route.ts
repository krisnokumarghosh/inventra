import { refuse, requireProductEditor, writeAudit } from "@/lib/core/member";
import { isDuplicate, skuAfter, toProductData } from "@/lib/core/products";
import { PRODUCT_UNITS, productErrors, type ProductInput } from "@/lib/product";
import { CSV_COLUMNS, IMPORT_MAX_BYTES, IMPORT_MAX_ROWS, REQUIRED_COLUMNS, parseCsv, type CsvColumn, type ImportRow } from "@/lib/product-csv";
import { prisma } from "@/lib/prisma";

const YES_NO: Record<string, boolean> = { "": false, no: false, false: false, "0": false, yes: true, true: true, "1": true };

/**
 * Checks a CSV file of products and, with `commit`, adds them. Only new products are made: nothing existing changes.
 * All or nothing: one bad row means no row is saved.
 */
export async function POST(request: Request) {
  const audit = { action: "product.import", entity: "product" as const };
  const member = await requireProductEditor({ ...audit, summary: "Tried to import products" });
  if (member instanceof Response) return member;

  const { organizationId } = member;
  const body: { csv?: unknown; commit?: unknown } | null = await request.json().catch(() => null);
  const csv = typeof body?.csv === "string" ? body.csv : "";
  if (Buffer.byteLength(csv) > IMPORT_MAX_BYTES) return refuse(`The file is too big. Use up to ${IMPORT_MAX_BYTES / 1000} KB.`, 400);

  const parsed = parseCsv(csv);
  if (!parsed) return refuse("A quote in the file is never closed. Save it again as CSV.", 400);
  const [header, ...data] = parsed;
  if (!header || data.length === 0) return refuse("The file has no products in it.", 400);
  if (data.length > IMPORT_MAX_ROWS) return refuse(`Import up to ${IMPORT_MAX_ROWS} products at a time.`, 400);

  const titles = header.cells.map((title) => title.toLowerCase());
  const missing = REQUIRED_COLUMNS.filter((column) => !titles.includes(column.toLowerCase()));
  if (missing.length > 0) return refuse(`The first line needs these columns: ${missing.join(", ")}.`, 400);
  const unknown = header.cells.filter((title) => title && !CSV_COLUMNS.some((column) => column.toLowerCase() === title.toLowerCase()));
  if (unknown.length > 0) return refuse(`These columns are not known: ${unknown.join(", ").slice(0, 200)}.`, 400);

  const [existing, categories, organization] = await Promise.all([
    prisma.product.findMany({ where: { organizationId }, select: { sku: true, barcode: true } }),
    prisma.category.findMany({ where: { organizationId }, select: { id: true, name: true } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId }, select: { defaultUnit: true } }),
  ]);
  const skus = new Set(existing.map(({ sku }) => sku));
  const barcodes = new Set(existing.flatMap(({ barcode }) => barcode ?? []));
  const categoryIds = new Map(categories.map(({ id, name }) => [name.toLowerCase(), id]));

  const read = data.map(({ line, cells }) => {
    const cell = (column: CsvColumn) => cells[titles.indexOf(column.toLowerCase())] ?? "";
    const errors: string[] = [];
    const flag = (column: CsvColumn) => {
      const value = YES_NO[cell(column).toLowerCase()];
      if (value === undefined) errors.push(`${column}: write Yes or No.`);
      return value ?? false;
    };
    const unit = cell("Unit").toLowerCase();
    const category = cell("Category");
    const input: ProductInput = {
      name: cell("Name"),
      sku: cell("SKU").toUpperCase(),
      barcode: cell("Barcode"),
      description: cell("Description"),
      image: "",
      categoryId: categoryIds.get(category.toLowerCase()) ?? "",
      unit: unit ? (PRODUCT_UNITS.find((option) => [option.value, option.label, option.note].some((name) => name.toLowerCase() === unit))?.value ?? "") : (organization.defaultUnit ?? "PIECE"),
      costPrice: cell("Cost price"),
      sellingPrice: cell("Selling price"),
      minStock: cell("Minimum stock"),
      maxStock: cell("Maximum stock"),
      tracksExpiry: flag("Expiry date"),
      tracksSerial: flag("Serial numbers"),
      parentId: "",
      variantLabel: "",
    };

    errors.push(...Object.entries(productErrors(input)).map(([field, problem]) => `${field.replace(/([A-Z])/g, " $1").toLowerCase()}: ${problem}`));
    if (category && !input.categoryId) errors.push(`Category “${category.slice(0, 60)}” does not exist. Add it first.`);
    if (input.sku && skus.has(input.sku)) errors.push("This SKU is already used, here or on an earlier line.");
    if (input.barcode && barcodes.has(input.barcode)) errors.push("This barcode is already used, here or on an earlier line.");
    if (input.sku) skus.add(input.sku);
    if (input.barcode) barcodes.add(input.barcode);

    return { line, input, errors };
  });

  // Automatic SKUs come last, so they cannot take one that a later line asks for.
  for (const { input, errors } of read) {
    if (input.sku || errors.length > 0) continue;
    input.sku = skuAfter(input.name, skus);
    skus.add(input.sku);
  }

  const rows: ImportRow[] = read.map(({ line, input, errors }) => ({ line, name: input.name.slice(0, 120), sku: input.sku.slice(0, 40), errors }));
  if (body?.commit !== true) return Response.json({ success: true, rows, created: 0 });

  const bad = rows.filter(({ errors }) => errors.length > 0).length;
  if (bad > 0) {
    await writeAudit(member, { ...audit, summary: `Could not import products: ${bad} of ${rows.length} rows have problems`, success: false });
    return Response.json({ success: false, message: "Fix the rows with problems, then choose the file again. Nothing was added.", rows }, { status: 400 });
  }

  try {
    await prisma.$transaction(async (db) => {
      await db.product.createMany({ data: read.map(({ input }) => ({ ...toProductData(input), sku: input.sku, organizationId })) });
      await writeAudit(member, { ...audit, summary: `Imported ${read.length} ${read.length === 1 ? "product" : "products"} from CSV` }, db);
    });
    return Response.json({ success: true, rows, created: read.length }, { status: 201 });
  } catch (error) {
    if (isDuplicate(error)) return refuse("A SKU or barcode was taken in the meantime. Check the file again. Nothing was added.", 409);
    console.error("Could not import products", error);
    return refuse("We could not import this file. Nothing was added. Please try again.", 500);
  }
}
