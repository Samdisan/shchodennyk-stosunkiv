/** Локальна дата людини у форматі YYYY-MM-DD (а не UTC), щоб чек-ін «за сьогодні» не стрибав опівночі. */
export function localDay(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function shortDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("uk-UA", { weekday: "short", day: "numeric", month: "short" });
}
