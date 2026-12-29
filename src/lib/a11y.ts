import { getTelegram } from "./telegram";

// Режим доступності: без засічок, високий контраст, великі цілі, без анімацій.
const KEY = "a11y";

export function getA11y(): boolean {
  try {
    const v = localStorage.getItem(KEY);
    if (v !== null) return v === "1";
  } catch { /* сховище недоступне */ }
  // людина вже просила в системі більший контраст
  return window.matchMedia?.("(prefers-contrast: more)").matches ?? false;
}

export type A11yTheme = "light" | "dark";

export function getTheme(): A11yTheme {
  try {
    const v = localStorage.getItem("a11y_theme");
    if (v === "light" || v === "dark") return v;
  } catch { /* сховище недоступне */ }
  // як у самому Telegram
  return getTelegram()?.colorScheme === "dark" ? "dark" : "light";
}

export function setTheme(t: A11yTheme) {
  try { localStorage.setItem("a11y_theme", t); } catch { /* сховище недоступне */ }
  applyA11y();
}

export function applyA11y(on: boolean = getA11y()) {
  document.documentElement.classList.toggle("a11y", on);
  const dark = getTheme() === "dark";
  document.documentElement.classList.toggle("a11y-dark", on && dark);
  const bg = dark ? "#17151c" : "#e6dfd1";
  try {
    const tg = getTelegram();
    tg?.setHeaderColor?.(on ? bg : "#4b2f94");
    tg?.setBackgroundColor?.(on ? bg : "#5a3ba3");
  } catch { /* старі версії Telegram */ }
}

export function setA11y(on: boolean) {
  try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* сховище недоступне */ }
  applyA11y(on);
}
