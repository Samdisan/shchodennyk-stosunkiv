import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { localDay } from "../lib/dates";
import { APP_VERSION } from "../data/changelog";

export type Tab = "home" | "today" | "quiz" | "more" | "about";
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

const SOON = [
  ["👥", "Кола", "Ви разом"],
  ["💞", "Спогади й дати", "Що важливо"],
  ["🗣️", "Розмови", "Складне та конфлікти"],
  ["🎯", "Квести", "Маленькі завдання"],
  ["🎁", "Подарунки", "Ідеї"],
  ["🍷", "Побачення", "Куди піти"],
  ["📖", "Книга образ", "Без звинувачень"],
];

export default function Home({ name, onNav }: { name: string; onNav: (t: Tab) => void }) {
  const [d, setD] = useState<Data | null>(null);

  useEffect(() => {
    (async () => {
      const [c, r, dr] = await Promise.all([
        supabase.from("checkins").select("day, mood").order("day", { ascending: false }).limit(30),
        supabase.from("questionnaire_runs").select("created_at").order("created_at", { ascending: false }).limit(1),
        supabase.from("questionnaire_drafts").select("idx").maybeSingle(),
      ]);
      const rows = c.data ?? [];
      const today = rows.find((x) => x.day === localDay());
      const week = rows.slice(0, 7).map((x) => x.mood as number);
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
      <p className="hint">Тут усе про вас у одному місці.</p>

      {!d ? <p className="hint">Завантаження…</p> : (
        <>
          <div className="stats">
            <div className="stat"><b>{streak(d.days)}</b><small>днів поспіль</small></div>
            <div className="stat"><b>{weekCount}</b><small>записів за тиждень</small></div>
            <div className="stat"><b>{d.avgMood ? MOODS[Math.round(d.avgMood) - 1] : "—"}</b><small>настрій тижня</small></div>
          </div>

          <button className="card action" onClick={() => onNav("today")}>
            <span className="ico">🌙</span>
            <span className="grow">
              <b>{d.todayMood ? "Сьогодні записано" : "Сьогодні ще не записано"}</b>
              <small>{d.todayMood ? `Настрій ${MOODS[d.todayMood - 1]}. Можна дописати.` : "Хвилина на чек-ін."}</small>
            </span>
            <span className="go">›</span>
          </button>

          <button className="card action" onClick={() => onNav("quiz")}>
            <span className="ico">🧭</span>
            <span className="grow">
              <b>Анкета</b>
              <small>
                {d.draftIdx !== null && d.draftIdx > 0 ? `На паузі: ${d.draftIdx} з ${TOTAL_Q}. Продовжити.`
                  : d.lastRun ? `Остання: ${new Date(d.lastRun).toLocaleDateString("uk-UA", { day: "numeric", month: "long" })}`
                  : "Ще не проходив(ла). Три хвилини."}
              </small>
            </span>
            <span className="go">›</span>
          </button>

          <h2>Скоро</h2>
          <div className="grid">
            {SOON.map(([i, t, s]) => (
              <div className="tile soon" key={t}><span>{i}</span><b>{t}</b><small>{s}</small><em>скоро</em></div>
            ))}
          </div>
        </>
      )}
    <button className="verlink" onClick={() => onNav("about")}>Версія {APP_VERSION} · що нового</button>
    </main>
  );
}
