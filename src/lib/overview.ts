export const ACTIVITY_DAYS = 90;
/** The longest period the dashboard shows. */
const MAX_DAYS = 366;
const DAY = 86_400_000;

/** How many times stock came in and went out on one day. Days without changes are left out. */
export type ActivityDay = { date: string; in: number; out: number };

export type Overview = {
  /** Active products, or those kept in the chosen warehouse. */
  products: number;
  /** Of those, added between `from` and `to`. */
  newProducts: number;
  /** The first and last day of the period, as "2026-12-26". */
  from: string;
  to: string;
  /** The chosen warehouse, or "" for all of them. */
  warehouse: string;
  warehouses: { id: string; name: string }[];
  activity: ActivityDay[];
};

export const shiftDay = (date: string, days: number) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);

const isDay = (value: string | null): value is string => /^20\d{2}-\d{2}-\d{2}$/.test(value ?? "") && !Number.isNaN(Date.parse(value!)) && shiftDay(value!, 0) === value;

/** The period asked for: the last 90 days unless given, never past today and never longer than a year. */
export function periodOf(from: string | null, to: string | null, today: string) {
  const end = isDay(to) && to <= today ? to : today;
  const start = isDay(from) && from <= end ? from : shiftDay(end, 1 - ACTIVITY_DAYS);
  const earliest = shiftDay(end, 1 - MAX_DAYS);
  return { from: start < earliest ? earliest : start, to: end };
}

/** Every day of the period, with zeros where nothing changed. */
export function fillDays({ from, to, activity }: Pick<Overview, "from" | "to" | "activity">): ActivityDay[] {
  const known = new Map(activity.map((day) => [day.date, day]));
  return Array.from({ length: (Date.parse(to) - Date.parse(from)) / DAY + 1 }, (_, i) => {
    const date = shiftDay(from, i);
    return known.get(date) ?? { date, in: 0, out: 0 };
  });
}
