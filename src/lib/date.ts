/** The date formats an organization can choose in its settings. The label is an example. */
export const DATE_FORMATS = [
  { value: "medium", label: "Dec 31, 2026" },
  { value: "dmy", label: "31/12/2026" },
  { value: "mdy", label: "12/31/2026" },
  { value: "ymd", label: "2026-12-31" },
];

const STYLES: Record<string, [string, Intl.DateTimeFormatOptions]> = {
  medium: ["en", { dateStyle: "medium" }],
  dmy: ["en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }],
  mdy: ["en-US", { day: "2-digit", month: "2-digit", year: "numeric" }],
  ymd: ["en-CA", { day: "2-digit", month: "2-digit", year: "numeric" }],
};

/** A day in the organization's format. Leave the time zone out for dates without a time, so they cannot move to another day. */
export function formatDay(value: string, format: string, timeZone = "UTC") {
  const [locale, options] = STYLES[format] ?? STYLES.medium;
  return new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(new Date(value));
}

/** A moment: the day in the organization's format, then the time where the organization is. */
export const formatDateTime = (value: string, format: string, timeZone: string) =>
  `${formatDay(value, format, timeZone)}, ${new Intl.DateTimeFormat("en", { timeStyle: "short", timeZone }).format(new Date(value))}`;
