export const ACTIVITY_DAYS = 90;
export const NEW_PRODUCT_DAYS = 30;

/** How many times stock came in and went out on one day. Days without changes are left out. */
export type ActivityDay = { date: string; in: number; out: number };

export type Overview = {
  products: number;
  /** Of those, added in the last 30 days. */
  newProducts: number;
  /** The last day of the chart, as "2026-12-26". */
  today: string;
  activity: ActivityDay[];
};

/** Every day up to and including today, with zeros where nothing changed. */
export function fillDays({ today, activity }: Pick<Overview, "today" | "activity">, days: number): ActivityDay[] {
  const known = new Map(activity.map((day) => [day.date, day]));
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.parse(today) - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return known.get(date) ?? { date, in: 0, out: 0 };
  });
}
