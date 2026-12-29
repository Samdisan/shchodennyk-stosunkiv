import { supabase } from "./supabase";

/** Усе, що ми зберігаємо про людину, одним текстом. */
export async function exportAll(userId: string): Promise<string> {
  const q = async (table: string, cols: string, own = "user_id") => {
    const { data, error } = await supabase.from(table).select(cols).eq(own, userId);
    if (error) throw new Error(error.message);
    return data;
  };
  const [profile, checkins, questionnaire, draft, notes, shared, sharedNotes, moodSharing, purchases] = await Promise.all([
    q("profiles", "display_name, language, timezone, adult_confirmed_at, consent_at, created_at", "id"),
    q("checkins", "day, seq, mood, closeness, tags, note"),
    q("questionnaire_runs", "run_day, answers"),
    q("questionnaire_drafts", "idx, answers"),
    q("book_notes", "key, body, updated_at"),
    q("circle_shares", "circle_id, scores, run_day, shared_at"),
    q("chapter_shares", "circle_id, chapter_id, body, shared_at"),
    q("circle_mood_shares", "circle_id, enabled_at"),
    q("purchases", "product, stars, source, status, created_at, used_at"),
  ]);
  return JSON.stringify({ exported_at: new Date().toISOString(), profile, checkins, questionnaire, draft, notes, shared, sharedNotes, moodSharing, purchases }, null, 2);
}

export async function deleteAccount(): Promise<boolean> {
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return false;
  await supabase.auth.signOut({ scope: "local" }).catch(() => {});
  try { localStorage.clear(); } catch { /* сховище недоступне */ }
  return true;
}
