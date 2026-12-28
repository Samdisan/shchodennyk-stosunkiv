import { supabase } from "./supabase";
import { doneKey } from "./unlock";

// Нотатки до «Книги»: один запис на ключ (глава або «flags»). Бачить лише власник (RLS).
// Записи йдуть по черзі, а читання чекає на них: інакше старіше збереження могло б перекрити новіше.
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const p = queue.then(job, job);
  queue = p.catch(() => {});
  return p;
}

/** Кидає помилку, якщо не вдалося прочитати: порожній результат не можна плутати зі збоєм. */
export async function loadNotes(): Promise<Record<string, string>> {
  await queue;
  const { data, error } = await supabase.from("book_notes").select("key, body");
  if (error) throw new Error(error.message);
  const out: Record<string, string> = {};
  for (const r of data ?? []) out[r.key as string] = r.body as string;
  return out;
}

export function saveNote(userId: string, key: string, body: string): Promise<boolean> {
  return enqueue(async () => {
    const { error } = await supabase.from("book_notes").upsert({ user_id: userId, key, body }, { onConflict: "user_id,key" });
    return !error;
  });
}

/** Глава завершена. Час ставить сервер і лише один раз. */
export function markDone(userId: string, id: string): Promise<void> {
  return enqueue(async () => {
    await supabase.from("book_notes").upsert({ user_id: userId, key: doneKey(id), body: "" }, { onConflict: "user_id,key", ignoreDuplicates: true });
  });
}
