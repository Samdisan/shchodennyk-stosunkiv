import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { AREAS, SCALE, areaScore, type Answers } from "../data/questionnaire";

interface Run { created_at: string; answers: Answers }
const ITEMS = AREAS.flatMap((a) => a.items.map((i) => ({ ...i, area: a })));

export default function Questionnaire({ userId }: { userId: string }) {
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [draft, setDraft] = useState<{ idx: number; answers: Answers } | null>(null);
  const [mode, setMode] = useState<"intro" | "run" | "result">("intro");
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const { data } = await supabase.from("questionnaire_runs").select("created_at, answers").order("created_at", { ascending: false }).limit(2);
    setRuns((data as Run[]) ?? []);
    const { data: d } = await supabase.from("questionnaire_drafts").select("idx, answers").maybeSingle();
    setDraft(d ? { idx: d.idx, answers: d.answers as Answers } : null);
  }
  function saveDraft(i: number, a: Answers) {
    supabase.from("questionnaire_drafts").upsert({ user_id: userId, idx: i, answers: a }, { onConflict: "user_id" }).then(() => {});
  }
  useEffect(() => { load(); }, []);

  async function finish(a: Answers) {
    setBusy(true); setError("");
    const { error } = await supabase.from("questionnaire_runs").insert({ user_id: userId, answers: a });
    setBusy(false);
    if (!error || error.code === "23505") await supabase.from("questionnaire_drafts").delete().eq("user_id", userId);
    if (error && error.code !== "23505") return setError("Не вдалося зберегти. Спробуй ще раз.");
    if (error) setError("Сьогодні ти вже проходив(ла) анкету, нова спроба буде завтра. Показую, що вийшло зараз.");
    await load();
    setMode("result");
  }

  function answer(v: number | null) {
    const item = ITEMS[idx];
    const next = { ...answers };
    if (v === null) delete next[item.id]; else next[item.id] = v;
    setAnswers(next);
    if (idx + 1 < ITEMS.length) { setIdx(idx + 1); saveDraft(idx + 1, next); } else finish(next);
  }

  if (runs === null) return <main><p className="hint">Завантаження…</p></main>;

  if (mode === "run") {
    const item = ITEMS[idx];
    return (
      <main>
        <div className="eyebrow">{item.area.icon} {item.area.title}</div>
        <div className="progress"><i style={{ width: `${(idx / ITEMS.length) * 100}%` }} /></div>
        <p className="q">{item.text}</p>
        {SCALE.map((s, i) => (
          <button key={s} className={"opt" + (answers[item.id] === i + 1 ? " on" : "")} disabled={busy} onClick={() => answer(i + 1)}>{s}</button>
        ))}
        <div className="minirow">
          <button disabled={idx === 0} onClick={() => { setIdx(idx - 1); saveDraft(idx - 1, answers); }}>‹ Назад</button>
          <button disabled={!item.skippable} onClick={() => answer(null)}>Пропустити</button>
          <button onClick={async () => { saveDraft(idx, answers); await load(); setMode("intro"); }}>На паузу</button>
        </div>
        {error && <p className="err">{error}</p>}
      </main>
    );
  }

  if (mode === "result") return <Result runs={runs} error={error} onBack={() => setMode("intro")} />;

  const last = runs[0];
  return (
    <main>
      <div className="eyebrow">Анкета</div>
      <h1>Карта вашого зараз</h1>
      <p className="hint">24 твердження про вісім сторін стосунків, близько трьох хвилин. Це не тест і не оцінка: нема правильних відповідей. Питання про близькість можна пропускати. Можна поставити на паузу й повернутись.</p>
      {draft && (
        <div className="card">
          <p style={{ margin: 0 }}>На паузі: {draft.idx} з {ITEMS.length}</p>
          <div className="progress" style={{ margin: "8px 0 0" }}><i style={{ width: `${(draft.idx / ITEMS.length) * 100}%` }} /></div>
        </div>
      )}
      <div style={{ marginTop: "auto" }}>
        {draft && (
          <button className="primary" onClick={() => { setAnswers(draft.answers); setIdx(Math.min(draft.idx, ITEMS.length - 1)); setError(""); setMode("run"); }}>
            Продовжити
          </button>
        )}
        <button className={draft ? "secondary" : "primary"} onClick={() => { setAnswers({}); setIdx(0); setError(""); saveDraft(0, {}); setMode("run"); }}>
          {draft ? "Почати заново" : last ? "Пройти ще раз" : "Почати"}
        </button>
        {last && <button className="secondary" onClick={() => setMode("result")}>Останній результат</button>}
      </div>
    </main>
  );
}

function Result({ runs, error, onBack }: { runs: Run[]; error: string; onBack: () => void }) {
  const cur = runs[0]; const prev = runs[1];
  if (!cur) return <main><p>Результатів ще нема.</p><button className="secondary" onClick={onBack}>Назад</button></main>;
  const scored = AREAS.map((a) => ({ a, s: areaScore(a, cur.answers), p: prev ? areaScore(a, prev.answers) : null })).filter((x) => x.s !== null) as { a: typeof AREAS[number]; s: number; p: number | null }[];
  const sorted = [...scored].sort((x, y) => x.s - y.s);
  const low = sorted.slice(0, 2); const high = sorted.slice(-2).reverse();
  return (
    <main>
      <div className="eyebrow">{new Date(cur.created_at).toLocaleDateString("uk-UA", { day: "numeric", month: "long" })}</div>
      <h1 style={{ marginBottom: 2 }}>Твоя карта</h1>
      {error && <p className="hint">{error}</p>}
      <div className="card bars">
        {scored.map(({ a, s, p }) => {
          const d = p === null ? null : Math.round((s - p) * 10) / 10;
          return (
            <div className="bar" key={a.id}>
              <div className="top">
                <span>{a.icon} {a.title}</span>
                <span>{s.toFixed(1)}{d !== null && d !== 0 && <span className={d > 0 ? "up" : "down"}> {d > 0 ? "↑" : "↓"}{Math.abs(d)}</span>}</span>
              </div>
              <div className="track"><div className="fill" style={{ width: `${((s - 1) / 4) * 100}%` }} /></div>
            </div>
          );
        })}
      </div>
      <div className="cols">
        <div className="card soft"><h3>Що тримає</h3>{high.map((x) => <p key={x.a.id} style={{ margin: "2px 0", fontSize: 14 }}>{x.a.icon} {x.a.title}</p>)}</div>
        <div className="card soft"><h3>Поговорити</h3>{low.map((x) => <p key={x.a.id} style={{ margin: "2px 0", fontSize: 14 }}>{x.a.icon} {x.a.title}</p>)}</div>
      </div>
      <p className="hint" style={{ marginTop: 8, fontSize: 12 }}>Це зріз одного дня з твого боку, а не вирок. {prev ? "Стрілки: зміна від попереднього разу." : "Пройди ще раз за кілька тижнів, і побачиш динаміку."}</p>
      <button className="secondary" style={{ marginTop: "auto" }} onClick={onBack}>Назад</button>
    </main>
  );
}
