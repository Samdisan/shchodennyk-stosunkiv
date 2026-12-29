import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { localDay, plural } from "../lib/dates";
import { APP_VERSION } from "../data/changelog";
import { CHAPTERS } from "../data/book";
import { loadNotes } from "../lib/notes";
import { doneKey, lockFor } from "../lib/unlock";
import { createCircle, listCircles } from "../lib/circles";

export type Tab = "home" | "today" | "quiz" | "more" | "about" | "data" | "code" | "book" | "flags" | "circles" | `ch:${string}` | `cc:${string}`;
const MOODS = ["😞", "😕", "😐", "🙂", "😊"];
const TOTAL_Q = 24;

interface Data {
  days: string[];
  todayMood: number | null;
  avgMood: number | null;
  lastRun: string | null;
  draftIdx: number | null;
}

function streak(days: string[]): number {
  const set = new Set(days);
  const d = new Date();
  if (!set.has(localDay(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(localDay(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// Головна дія дня: перша глава, яку ще не пройдено.
function chapterCard(notes: Record<string, string> | null) {
  if (!notes) return { emoji: "📖", title: "Книга", sub: "Дев'ять глав про вас.", to: "book" as Tab };
  const i = CHAPTERS.findIndex((c) => !notes[doneKey(c.id)]);
  if (i < 0) return { emoji: "📖", title: "Усі глави пройдено", sub: "Можна перечитати й дописати.", to: "book" as Tab };
  const c = CHAPTERS[i];
  const lock = lockFor(i, notes);
  return {
    emoji: lock.open ? c.emoji : "⏳",
    title: `Глава ${c.num}. ${c.title}`,
    sub: lock.open ? (notes[c.id]?.trim() ? "Продовжити з того, де спинились." : c.tag) : (lock.reason ?? "").replace(/ Дай.*$/, ""),
    to: (lock.open ? `ch:${c.id}` : "book") as Tab,
  };
}

export default function Home({ name, onNav }: { name: string; onNav: (t: Tab) => void }) {
  const [d, setD] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [notes, setNotes] = useState<Record<string, string> | null>(null);
  const [circles, setCircles] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [inviteErr, setInviteErr] = useState("");

  useEffect(() => {
    loadNotes().then(setNotes).catch(() => {});
    listCircles().then((l) => setCircles(l.length)).catch(() => {});
  }, []);

  // поки не знаємо, чи є кола, нічого не створюємо: інакше вийшло б друге
  const together = async () => {
    if (circles !== 0) return onNav("circles");
    if (busy) return;
    setBusy(true); setInviteErr("");
    const r = await createCircle("Ми вдвох", {});
    setBusy(false);
    if (r.error) return setInviteErr(r.error);
    onNav(`cc:${r.id}` as Tab);
  };
  const ch = chapterCard(notes);

  useEffect(() => {
    (async () => {
      const [c, r, dr] = await Promise.all([
        supabase.from("checkins").select("day, seq, mood").order("day", { ascending: false }).order("seq", { ascending: false }).limit(366),
        supabase.from("questionnaire_runs").select("created_at").order("created_at", { ascending: false }).limit(1),
        supabase.from("questionnaire_drafts").select("idx").maybeSingle(),
      ]);
      if (c.error || r.error || dr.error) return setFailed(true);
      const rows = c.data ?? [];
      const from = localDay(new Date(Date.now() - 6 * 864e5));
      const today = rows.find((x) => x.day === localDay());
      const week = rows.filter((x) => (x.day as string) >= from).map((x) => x.mood as number);
      setD({
        days: rows.map((x) => x.day as string),
        todayMood: today ? (today.mood as number) : null,
        avgMood: week.length ? week.reduce((a, b) => a + b, 0) / week.length : null,
        lastRun: r.data?.[0]?.created_at ?? null,
        draftIdx: dr.data ? (dr.data.idx as number) : null,
      });
    })();
  }, []);

  const first = name.split(" ")[0];
  const weekCount = d ? d.days.filter((x) => x >= localDay(new Date(Date.now() - 6 * 864e5))).length : 0;

  return (
    <main>
      <div className="eyebrow">{new Date().toLocaleDateString("uk-UA", { weekday: "long", day: "numeric", month: "long" })}</div>
      <h1>{first ? `Привіт, ${first}` : "Привіт"}</h1>

      {failed ? <p className="err" role="alert">Не вдалося завантажити записи. Перевір зв'язок і відкрий «Головну» ще раз.</p> : !d ? <p className="hint">Завантаження…</p> : (
        <>
          <div className="stats">
            <div className="stat"><b>{streak(d.days)}</b><small>{plural(streak(d.days), "день", "дні", "днів")} поспіль</small></div>
            <div className="stat"><b>{weekCount}</b><small>{plural(weekCount, "запис", "записи", "записів")} за тиждень</small></div>
            <div className="stat"><b>{d.avgMood ? MOODS[Math.round(d.avgMood) - 1] : "—"}</b><small>настрій тижня</small></div>
          </div>

          <button className="card action hero9" onClick={() => onNav(ch.to)}>
            <span className="ico" aria-hidden="true">{ch.emoji}</span>
            <span className="grow"><b>{ch.title}</b><small>{ch.sub}</small></span>
            <span className="go" aria-hidden="true">›</span>
          </button>

          <button className="card action" onClick={() => onNav("today")}>
            <span className="ico" aria-hidden="true">🌙</span>
            <span className="grow">
              <b>{d.todayMood ? "Сьогодні записано" : "Сьогодні ще не записано"}</b>
              <small>{d.todayMood ? `Настрій ${MOODS[d.todayMood - 1]}. Можна дописати.` : "Хвилина на чек-ін."}</small>
            </span>
            <span className="go" aria-hidden="true">›</span>
          </button>

          <div className="duogrid">
          <button className="card action duo" onClick={() => onNav("quiz")}>
            <span className="ico" aria-hidden="true">🧭</span>
            <span className="grow">
              <b>Анкета</b>
              <small>
                {d.draftIdx !== null && d.draftIdx > 0 ? `На паузі: ${d.draftIdx} з ${TOTAL_Q}. Продовжити.`
                  : d.lastRun ? `Остання: ${new Date(d.lastRun).toLocaleDateString("uk-UA", { day: "numeric", month: "long" })}`
                  : "Ще не проходив(ла). Три хвилини."}
              </small>
            </span>
            <span className="go" aria-hidden="true">›</span>
          </button>

          <button className="card action duo" disabled={busy} onClick={together}>
            <span className="ico" aria-hidden="true">{circles === 0 ? "💌" : "👥"}</span>
            <span className="grow">
              <b>{circles === 0 ? "Запросити партнера" : "Ви разом"}</b>
              <small>{circles === 0 ? "Створю коло на двох" : "Кола, запрошення, порівняння"}</small>
            </span>
          </button>
          </div>
          {inviteErr && <p className="err" role="alert">{inviteErr}</p>}
        </>
      )}
      <button className="verlink" onClick={() => onNav("about")}>Версія {APP_VERSION} · що нового</button>
    </main>
  );
}
