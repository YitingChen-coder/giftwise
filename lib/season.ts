/** The next gift-giving holiday, so the page can dress up a little before it. Default look the rest of the year. */
export type SeasonKey = "christmas" | "valentine" | "mothers" | "fathers";
export type Season = { key: SeasonKey; name: string; days: number } | null;

const nthSunday = (year: number, month: number, n: number) => {
  const first = new Date(year, month, 1);
  return new Date(year, month, 1 + ((7 - first.getDay()) % 7) + 7 * (n - 1));
};

export function seasonFor(now = new Date(), override?: string | null): Season {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const y = today.getFullYear();
  const days = (d: Date) => Math.round((d.getTime() - today.getTime()) / 86400000);
  // [key, name, the day, how many days before it the theme starts]
  const holidays: [SeasonKey, string, Date, number][] = [
    ["valentine", "Valentine's Day", new Date(y, 1, 14), 25],
    ["mothers", "Mother's Day", nthSunday(y, 4, 2), 21],
    ["fathers", "Father's Day", nthSunday(y, 5, 3), 21],
    ["christmas", "Christmas", new Date(y, 11, 25), 55],
    ["valentine", "Valentine's Day", new Date(y + 1, 1, 14), 25],
  ];
  if (override === "none") return null;
  if (override) {
    const h = holidays.find(([k, , d]) => k === override && days(d) >= 0);
    if (h) return { key: h[0], name: h[1], days: days(h[2]) };
  }
  for (const [key, name, date, lead] of holidays) {
    const d = days(date);
    if (d >= -1 && d <= lead) return { key, name, days: Math.max(d, 0) };
  }
  return null;
}
