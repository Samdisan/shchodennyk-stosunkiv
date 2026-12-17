import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { localDay, shortDay } from "../lib/dates";

const MOODS = [["😞", "важко"], ["😕", "так собі"], ["😐", "рівно"], ["🙂", "добре"], ["😊", "чудово"]];
const TAGS = ["розмова", "побут", "разом", "самотньо", "вдячність", "напруга", "дружба", "пристрасть"];

interface Row { day: string; mood: number; closeness: number }

export default function CheckIn({ userId, name }: { userId: string; name: string }) {
  const today = localDay();
  const [mood, setMood] = useState(0);
  const [closeness, setCloseness] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const { data } = await supabase.from("checkins").select("day, mood, closeness, tags, note").order("day", { ascending: false }).limit(7);
    const list = data ?? [];
    setRows(list.map((r) => ({ day: r.day, mood: r.mood, closeness: r.closeness })));
    const t = list.find((r) => r.day === today);
    if (t) { setMood(t.mood); setCloseness(t.closeness); setTags(t.tags ?? []); setNote(t.note ?? ""); setSaved(true); }
  }
  useEffect(() => { load(); }, []);

  async function save() {
    setBusy(true); setError("");
    const { error } = await supabase.from("checkins").upsert(
      { user_id: userId, day: today, mood, closeness, tags, note: note.trim() || null },
      { onConflict: "user_id,day" },
    );
    setBusy(false);
    if (error) return setError("Не вдалося зберегти. Спробуй ще раз.");
    setSaved(true); load();
  }
  const dirty = () => setSaved(false);
  const toggle = (t: string) => { setTags((c) => (c.includes(t) ? c.filter((x) => x !== t) : [...c, t])); dirty(); };

  const first = name.split(" ")[0];
  return (
    <main>
      <div className="eyebrow">{new Date().toLocaleDateString("uk-UA", { weekday: "long", day: "numeric", month: "long" })}</div>
      <h1>{first ? `${first}, як ти сьогодні?` : "Як ти сьогодні?"}</h1>
      <p className="hint">Хвилина на себе. Пропущені дні нічого не псують.</p>

      <h2>Настрій</h2>
      <div className="row faces">
        {MOODS.map(([e, l], i) => (
          <button key={i} className={mood === i + 1 ? "on" : ""} onClick={() => { setMood(i + 1); dirty(); }}>{e}<small>{l}</small></button>
        ))}
      </div>

      <h2>Близькість до людини поруч</h2>
      <div className="row nums">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} className={closeness === n ? "on" : ""} onClick={() => { setCloseness(n); dirty(); }}>
            {n}<small>{n === 1 ? "далеко" : n === 5 ? "дуже" : "\u00a0"}</small>
          </button>
        ))}
      </div>

      <h2>Що було в дні</h2>
      <div className="chips">
        {TAGS.map((t) => (<button key={t} className={"chip" + (tags.includes(t) ? " on" : "")} onClick={() => toggle(t)}>{t}</button>))}
      </div>

      <h2>Нотатка</h2>
      <textarea value={note} maxLength={5000} placeholder="Необов'язково. Це бачиш лише ти." onChange={(e) => { setNote(e.target.value); dirty(); }} />

      <button className="primary" disabled={!mood || !closeness || busy} onClick={save}>{saved ? "Збережено ✓" : "Зберегти"}</button>
      {error && <p className="err">{error}</p>}

      {rows.length > 0 && (
        <>
          <h2>Останні дні</h2>
          <div className="card">
            {rows.map((r) => (
              <div className="hist" key={r.day}>
                <span>{shortDay(r.day)}</span>
                <span>{MOODS[r.mood - 1][0]} · близькість {r.closeness}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
