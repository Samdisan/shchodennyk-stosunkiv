import { CHAPTERS } from "../data/book";

// Наступна глава відкривається не раніше ніж через 24 години після завершення попередньої.
// «Завершено» = дійшов до сторінки нотаток; час зберігається в book_notes під ключем done:<id>.
export const WAIT_MS = 24 * 3600 * 1000;
export const doneKey = (id: string) => `done:${id}`;

export const openKey = (id: string) => `open:${id}`; // відкрито за зірки, ставить лише сервер

export interface Lock { open: boolean; reason?: string; payable?: boolean }

function left(ms: number): string {
  const m = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(m / 60);
  return h > 0 ? `${h} год ${m % 60} хв` : `${m} хв`;
}

export function lockFor(index: number, notes: Record<string, string>, now = Date.now()): Lock {
  if (index === 0 || notes[openKey("all")] || notes[openKey(CHAPTERS[index].id)]) return { open: true };
  const prev = CHAPTERS[index - 1];
  const ts = Date.parse(notes[doneKey(prev.id)] ?? "");
  if (Number.isNaN(ts)) return { open: false, reason: `Спершу заверши главу ${prev.num}: дійди до її нотаток.` };
  const wait = ts + WAIT_MS - now;
  if (wait > 0) return { open: false, reason: `Глава ${CHAPTERS[index].num} відкриється через ${left(wait)}. Дай попередній відлежатись.`, payable: true };
  return { open: true };
}
