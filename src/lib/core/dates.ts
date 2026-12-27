import { cache } from "react";
import { serverFetch } from "@/lib/core/server";
import { formatDateTime, formatDay } from "@/lib/date";
import type { DisplaySettings } from "@/lib/settings";

const dateFormatOf = cache(async () => (await serverFetch<DisplaySettings>("/api/settings/display")).dateFormat);

/** For dashboard pages: dates the way the organization writes them. */
export async function organizationDates(timeZone: string) {
  const dateFormat = await dateFormatOf();
  return {
    dateFormat,
    /** A date without a time, so no time zone may move it to another day. */
    day: (value: string) => formatDay(value, dateFormat),
    /** The day of a moment, where the organization is. */
    dayOf: (value: string) => formatDay(value, dateFormat, timeZone),
    moment: (value: string) => formatDateTime(value, dateFormat, timeZone),
  };
}
