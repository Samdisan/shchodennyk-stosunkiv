import { supabase } from "./supabase";

// Нотатки до «Книги»: один запис на ключ (глава або «flags»). Бачить лише власник (RLS).
export async function loadNote(key: string): Promise<string> {
  const { data } = await supabase.from("book_notes").select("body").eq("key", key).maybeSingle();
  return (data?.body as string | undefined) ?? "";
}

export async function loadNotes(): Promise<Record<string, string>> {
  const { data } = await supabase.from("book_notes").select("key, body");
  const out: Record<string, string> = {};
  for (const r of data ?? []) out[r.key as string] = r.body as string;
  return out;
}

export async function saveNote(userId: string, key: string, body: string): Promise<boolean> {
  const { error } = await supabase
    .from("book_notes")
    .upsert({ user_id: userId, key, body, updated_at: new Date().toISOString() }, { onConflict: "user_id,key" });
  return !error;
}
