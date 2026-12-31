const DAY_MS = 86_400_000;

/** Calendar dates travel as YYYY-MM-DD and are held as UTC midnight, matching DATE columns. */
export const toDate = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
export const toISO = (date: Date) => date.toISOString().slice(0, 10);
export const addDays = (iso: string, days: number) => toISO(new Date(toDate(iso).getTime() + days * DAY_MS));
export const daysBetween = (from: string, to: string) => (toDate(to).getTime() - toDate(from).getTime()) / DAY_MS;

export function eachDay(from: string, to: string) {
  return Array.from({ length: daysBetween(from, to) + 1 }, (_, i) => addDays(from, i));
}

export function monthRange(month: string) {
  const [year, index] = month.split("-").map(Number) as [number, number];
  return { from: `${month}-01`, to: toISO(new Date(Date.UTC(year, index, 0))) };
}

/** Monday of the week containing the date. */
export function weekStart(iso: string) {
  return addDays(iso, -((toDate(iso).getUTCDay() + 6) % 7));
}
