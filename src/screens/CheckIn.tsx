import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { localDay, shortDay } from "../lib/dates";

const MOODS = [["😞", "важко"], ["😕", "так собі"], ["😐", "рівно"], ["🙂", "добре"], ["😊", "чудово"]];
const TAGS = ["розмова", "побут", "разом", "самотньо", "вдячність", "напруга", "дружба", "пристрасть"];
const DONE = 4;

interface Row { day: string; mood: number; closeness: number }

export default function CheckIn({ userId, name }: { userId: string; name: string }) {
  const today = localDay();
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const [mood, setMood] = useState(0);
  const [closeness, setCloseness] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [failed, setFailed] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  async function load() {
    const { data, error } = await supabase.from("checkins").select("day, mood, closeness, tags, note").order("day", { ascending: false }).limit(7);
    if (error) { setFailed(true); return; }
    setFailed(false);
    const list = data ?? [];
    setRows(list.map((r) => ({ day: r.day, mood: r.mood, closeness: r.closeness })));
    const t = list.find((r) => r.day === today);
    if (t) { setMood(t.mood); setCloseness(t.closeness); setTags(t.tags ?? []); setNote(t.note ?? ""); setStep(DONE); }
    setReady(true);
  }
  useEffect(() => { load(); return () => window.clearTimeout(timer.current); }, []);

  async function save() {
    setBusy(true); setError("");
    const { error } = await supabase.from("checkins").upsert(
      { user_id: userId, day: today, mood, closeness, tags, note: note.trim() || null },
      { onConflict: "user_id,day" },
    );
    setBusy(false);
    if (error) return setError("Не вдалося зберегти. Спробуй ще раз.");
    await load(); setStep(DONE);
  }
  // лише з того кроку, де натиснули: інакше швидке «Далі» перескакує питання
  const advance = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setStep((s) => (s === step ? s + 1 : s)), 200); };
  const toggle = (t: string) => setTags((c) => (c.includes(t) ? c.filter((x) => x !== t) : [...c, t]));

  if (failed) return <main><p className="err" role="alert">Не вдалося завантажити записи. Перевір зв'язок.</p><button className="primary" onClick={load}>Спробувати ще раз</button></main>;
  if (!ready) return <main><p className="hint">Завантаження…</p></main>;
  const first = name.split(" ")[0];

  if (step === DONE) {
    return (
      <main>
        <div className="eyebrow">{new Date().toLocaleDateString("uk-UA", { weekday: "long", day: "numeric", month: "long" })}</div>
        <h1>Сьогодні записано ✓</h1>
        <p className="hint">Настрій {MOODS[mood - 1]?.[0]} · близькість {closeness}{tags.length ? ` · ${tags.join(", ")}` : ""}</p>
        <h2>Останні дні</h2>
        <div className="strip">
          {[...rows].reverse().map((r) => (<div key={r.day}>{MOODS[r.mood - 1][0]}<small>{shortDay(r.day)}</small></div>))}
        </div>
        <button className="secondary" style={{ marginTop: "auto" }} onClick={() => setStep(0)}>Змінити запис</button>
      </main>
    );
  }

  return (
    <main>
      <div className="eyebrow">{first ? `${first}, ` : ""}крок {step + 1} з 4</div>
      <div className="progress"><i style={{ width: `${((step + 1) / 4) * 100}%` }} /></div>

      {step === 0 && (<>
        <p className="q">Який у тебе сьогодні настрій?</p>
        <div className="row faces big">
          {MOODS.map(([e, l], i) => (
            <button key={i} className={mood === i + 1 ? "on" : ""} aria-pressed={mood === i + 1} onClick={() => { setMood(i + 1); advance(); }}>{e}<small>{l}</small></button>
          ))}
        </div>
        <p className="hint" style={{ marginTop: 14 }}>Хвилина на себе. Пропущені дні нічого не псують.</p>
      </>)}

      {step === 1 && (<>
        <p className="q">Наскільки ти зараз близько до людини поруч?</p>
        <div className="row nums">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} className={closeness === n ? "on" : ""} aria-pressed={closeness === n} onClick={() => { setCloseness(n); advance(); }}>
              <span aria-label={`Близькість ${n} з 5`}>{n}</span><small>{n === 1 ? "далеко" : n === 5 ? "дуже" : "\u00a0"}</small>
            </button>
          ))}
        </div>
      </>)}

      {step === 2 && (<>
        <p className="q">Що було в дні?</p>
        <div className="chips">
          {TAGS.map((t) => (<button key={t} className={"chip" + (tags.includes(t) ? " on" : "")} aria-pressed={tags.includes(t)} onClick={() => toggle(t)}>{t}</button>))}
        </div>
        <p className="hint" style={{ marginTop: 14 }}>Можна обрати кілька або жодного.</p>
      </>)}

      {step === 3 && (<>
        <p className="q">Хочеш щось дописати?</p>
        <textarea className="fillbox" value={note} maxLength={5000} placeholder="Необов'язково. Інші користувачі цього не бачать." onChange={(e) => setNote(e.target.value)} />
        {error && <p className="err" role="alert">{error}</p>}
      </>)}

      <div className="foot">
        {step > 0 ? <button className="secondary" onClick={() => setStep(step - 1)}>Назад</button> : <span style={{ flex: "0 0 34%" }} />}
        {step < 3
          ? <button className="primary" disabled={(step === 0 && !mood) || (step === 1 && !closeness)} onClick={() => setStep(step + 1)}>Далі</button>
          : <button className="primary" disabled={!mood || !closeness || busy} onClick={save}>Зберегти</button>}
      </div>
    </main>
  );
}
