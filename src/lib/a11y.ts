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

export function applyA11y(on: boolean = getA11y()) {
  document.documentElement.classList.toggle("a11y", on);
  try {
    const tg = getTelegram();
    tg?.setHeaderColor?.(on ? "#ffffff" : "#4b2f94");
    tg?.setBackgroundColor?.(on ? "#ffffff" : "#5a3ba3");
  } catch { /* старі версії Telegram */ }
}

export function setA11y(on: boolean) {
  try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* сховище недоступне */ }
  applyA11y(on);
}
