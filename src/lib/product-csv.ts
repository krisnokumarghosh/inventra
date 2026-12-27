/** Products as a CSV file: the columns, and reading one back. Shared by the page and the API. */

export const CSV_COLUMNS = ["Name", "SKU", "Barcode", "Category", "Unit", "Cost price", "Selling price", "Minimum stock", "Maximum stock", "Expiry date", "Serial numbers", "Description"] as const;

export type CsvColumn = (typeof CSV_COLUMNS)[number];

export const REQUIRED_COLUMNS: CsvColumn[] = ["Name", "Cost price", "Selling price"];

export const IMPORT_MAX_ROWS = 500;
/** Small enough for one server action request. */
export const IMPORT_MAX_BYTES = 300_000;
export const EXPORT_MAX_ROWS = 5000;

/** One line of the file after checking. `line` counts the header as line 1. */
export type ImportRow = { line: number; name: string; sku: string; errors: string[] };

export type ImportResult = { success: true; rows: ImportRow[]; created: number } | { success: false; message: string; rows?: ImportRow[] };

/** RFC 4180: quoted cells may hold commas, line breaks and doubled quotes. Empty lines are kept out. Null when a quote is never closed. */
export function parseCsv(text: string): { line: number; cells: string[] }[] | null {
  const rows: { line: number; cells: string[] }[] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;
  let line = 1;
  let start = 1;
  const source = `${text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n")}\n`;

  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char === "\n") line++;
    if (quoted) {
      if (char !== '"') cell += char;
      else if (source[i + 1] === '"') cell += source[++i];
      else quoted = false;
    } else if (char === '"' && !cell) quoted = true;
    else if (char === "," || char === "\n") {
      // The export puts an apostrophe before text a spreadsheet would run as a formula. Take it off again.
      cells.push(cell.replace(/^'(?=[=+\-@\t\r])/, "").trim());
      cell = "";
      if (char === "\n") {
        if (cells.some(Boolean)) rows.push({ line: start, cells });
        cells = [];
        start = line;
      }
    } else cell += char;
  }

  return quoted ? null : rows;
}
