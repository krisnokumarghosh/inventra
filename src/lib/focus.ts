/**
 * The first field with a problem, reading down the form. A dropdown marks its wrapper with data-invalid rather than its button.
 * `fallback` is used when the problem belongs to no field, such as "Add at least one product".
 */
export const firstInvalid = (form: HTMLElement | null, fallback?: string) =>
  form?.querySelector<HTMLElement>("[aria-invalid='true'], [data-invalid] button") ?? (fallback ? form?.querySelector<HTMLElement>(fallback) : null);
