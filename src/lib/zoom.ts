// Масштаб інтерфейсу для тих, кому дрібно: зберігаємо вибір на пристрої.
export const ZOOMS = [["1", "Звичайний"], ["1.15", "Більший"], ["1.3", "Великий"]] as const;
const KEY = "ui_zoom";

export function getZoom(): string {
  try { return localStorage.getItem(KEY) ?? "1"; } catch { return "1"; }
}

export function setZoom(z: string) {
  try { localStorage.setItem(KEY, z); } catch { /* сховище недоступне */ }
  applyZoom(z);
}

export function applyZoom(z: string = getZoom()) {
  document.documentElement.style.setProperty("--z", z);
  document.documentElement.classList.toggle("bigtext", z === "1.3");
}
