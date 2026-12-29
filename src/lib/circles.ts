import { supabase } from "./supabase";
import { AREAS, areaScore, type Answers } from "../data/questionnaire";

export interface Circle { id: string; name: string; circumstances: { distance?: boolean; military?: boolean; foreigner?: boolean }; created_at: string }
export interface Member { user_id: string; display_name: string; role: string; joined_at: string }
export interface Share { user_id: string; scores: Record<string, number>; run_day: string; shared_at: string }

const ERR: Record<string, string> = {
  invite_invalid: "Запрошення недійсне, прострочене або вже використане. Попроси нове.",
  circle_full: "У колі вже 8 людей, більше не вміщається.",
  circle_closed: "Це коло вже закрите.",
  circle_limit_reached: "Ти вже створив(ла) 5 кіл. Вийди з якогось, щоб створити нове.",
  too_many_invites: "Забагато активних запрошень. Скористайся вже надісланим або зачекай, поки старі прострочаться.",
  not_a_member: "Ти не в цьому колі.",
  not_authenticated: "Потрібно увійти заново: закрий і відкрий застосунок.",
};
export function friendly(msg: string): string {
  for (const k of Object.keys(ERR)) if (msg.includes(k)) return ERR[k];
  return "Не вийшло. Спробуй ще раз.";
}

export async function listCircles(): Promise<Circle[]> {
  const { data, error } = await supabase.from("circles").select("id, name, circumstances, created_at").is("closed_at", null).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Circle[];
}

export async function createCircle(name: string, c: Circle["circumstances"]): Promise<{ id?: string; error?: string }> {
  const { data, error } = await supabase.rpc("create_circle", { p_name: name, p_circumstances: { distance: !!c.distance, military: !!c.military, foreigner: !!c.foreigner } });
  return error ? { error: friendly(error.message) } : { id: data as string };
}

export async function createInvite(circle: string): Promise<{ token?: string; error?: string }> {
  const { data, error } = await supabase.rpc("create_invite", { p_circle: circle });
  return error ? { error: friendly(error.message) } : { token: data as string };
}

export async function acceptInvite(token: string): Promise<{ id?: string; error?: string }> {
  const { data, error } = await supabase.rpc("accept_invite", { p_token: token.trim() });
  return error ? { error: friendly(error.message) } : { id: data as string };
}

export async function members(circle: string): Promise<Member[]> {
  const { data } = await supabase.rpc("circle_members", { p_circle: circle });
  return (data ?? []) as Member[];
}

export async function shares(circle: string): Promise<Share[]> {
  const { data } = await supabase.from("circle_shares").select("user_id, scores, run_day, shared_at").eq("circle_id", circle);
  return (data ?? []) as Share[];
}

// У коло йде лише підсумок за темами (1–5), а не відповіді.
export async function shareMyMap(circle: string, userId: string): Promise<string | null> {
  const { data, error: rErr } = await supabase.from("questionnaire_runs").select("answers, run_day").order("created_at", { ascending: false }).limit(1);
  if (rErr) return "Не вдалося прочитати анкету. Спробуй ще раз.";
  const run = data?.[0];
  if (!run) return "Спершу пройди анкету.";
  const scores: Record<string, number> = {};
  for (const a of AREAS) { const s = areaScore(a, run.answers as Answers); if (s !== null) scores[a.id] = Math.round(s * 10) / 10; }
  const { error } = await supabase.from("circle_shares").upsert({ circle_id: circle, user_id: userId, scores, run_day: run.run_day, shared_at: new Date().toISOString() }, { onConflict: "circle_id,user_id" });
  return error ? "Не вдалося поділитись." : null;
}

export async function unshare(circle: string, userId: string): Promise<boolean> {
  const { error } = await supabase.from("circle_shares").delete().eq("circle_id", circle).eq("user_id", userId);
  return !error;
}

export async function leave(circle: string): Promise<boolean> {
  const { error } = await supabase.rpc("leave_circle", { p_circle: circle });
  return !error;
}

export interface ChapterShare { user_id: string; body: string; shared_at: string }
export interface ChapterShareState { circle: Circle; mine: ChapterShare | null; others: (ChapterShare & { name: string })[]; waiting: number }

// Нотатка до глави в колі. Чужу сервер віддає лише тому, хто поділився своєю до тієї ж глави.
export async function chapterShareState(chapter: string, userId: string): Promise<ChapterShareState[]> {
  const circles = await listCircles();
  return Promise.all(circles.map(async (circle) => {
    const [s, w, m] = await Promise.all([
      supabase.from("chapter_shares").select("user_id, body, shared_at").eq("circle_id", circle.id).eq("chapter_id", chapter),
      supabase.rpc("chapter_share_waiting", { p_circle: circle.id, p_chapter: chapter }),
      members(circle.id),
    ]);
    if (s.error || w.error) throw new Error((s.error ?? w.error)!.message);
    const rows = (s.data ?? []) as ChapterShare[];
    return {
      circle,
      mine: rows.find((r) => r.user_id === userId) ?? null,
      others: rows.filter((r) => r.user_id !== userId).map((r) => ({ ...r, name: (m.find((x) => x.user_id === r.user_id)?.display_name || "Учасник").split(" ")[0] })),
      waiting: w.data as number,
    };
  }));
}

export async function shareChapter(circle: string, userId: string, chapter: string, body: string): Promise<boolean> {
  const { error } = await supabase.from("chapter_shares").upsert({ circle_id: circle, user_id: userId, chapter_id: chapter, body, shared_at: new Date().toISOString() }, { onConflict: "circle_id,user_id,chapter_id" });
  return !error;
}

export async function unshareChapter(circle: string, userId: string, chapter: string): Promise<boolean> {
  const { error } = await supabase.from("chapter_shares").delete().eq("circle_id", circle).eq("user_id", userId).eq("chapter_id", chapter);
  return !error;
}

export interface CircleMoods { sharing: boolean; others: number; rows: { user_id: string; day: string; mood: number }[] }

// Чужий настрій сервер віддає лише тому, хто ділиться своїм, і тільки середнє за день.
export async function circleMoods(circle: string): Promise<CircleMoods> {
  const { data, error } = await supabase.rpc("circle_moods", { p_circle: circle });
  if (error) throw new Error(error.message);
  return data as CircleMoods;
}

export async function setMoodSharing(circle: string, userId: string, on: boolean): Promise<boolean> {
  const { error } = on
    ? await supabase.from("circle_mood_shares").upsert({ circle_id: circle, user_id: userId }, { onConflict: "circle_id,user_id", ignoreDuplicates: true })
    : await supabase.from("circle_mood_shares").delete().eq("circle_id", circle).eq("user_id", userId);
  return !error;
}
