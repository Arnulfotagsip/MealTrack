/** Dates eaten are plain YYYY-MM-DD strings, so a time zone can never move a meal to another day. */
const pad = (n: number) => String(n).padStart(2, "0");
const parse = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
};
export const toISO = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const todayISO = () => toISO(new Date());

export function addDays(iso: string, days: number) {
  const date = parse(iso);
  date.setDate(date.getDate() + days);
  return toISO(date);
}
export function addMonths(month: string, count: number) {
  const [y, m] = month.split("-").map(Number);
  return toISO(new Date(y, m - 1 + count, 1, 12)).slice(0, 7);
}
export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  return { from: `${month}-01`, to: toISO(new Date(y, m, 0, 12)) };
}
/** Blank cells before the 1st, for a week that starts on Monday. */
export const leadingBlanks = (month: string) => (parse(`${month}-01`).getDay() + 6) % 7;

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("en-US", options);
  return (iso: string) => formatter.format(parse(iso.length === 7 ? `${iso}-01` : iso));
};
export const formatLong = format({ weekday: "long", month: "long", day: "numeric", year: "numeric" });
export const formatMedium = format({ month: "short", day: "numeric", year: "numeric" });
export const formatShort = format({ month: "short", day: "numeric" });
export const formatWeekday = format({ weekday: "short" });
export const formatMonth = format({ month: "long", year: "numeric" });
export const formatMonthShort = format({ month: "short", year: "numeric" });

export const MONTH_NAMES = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat("en-US", { month: "long" }).format(new Date(2024, i, 1)),
);

export function relativeDay(iso: string, today: string) {
  if (iso === today) return "Today";
  if (iso === addDays(today, -1)) return "Yesterday";
  if (iso === addDays(today, 1)) return "Tomorrow";
  return formatMedium(iso);
}
