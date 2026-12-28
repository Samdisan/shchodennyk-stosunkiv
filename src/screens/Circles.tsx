import { useEffect, useState } from "react";
import { acceptInvite, createCircle, listCircles, type Circle } from "../lib/circles";
import { useBack } from "../lib/back";
import type { Tab } from "./Home";

const KINDS: [keyof Circle["circumstances"], string][] = [["distance", "📍 На відстані"], ["military", "🎖️ З військовим"], ["foreigner", "🌍 З іноземцем"]];

export default function Circles({ onNav, onBack }: { onNav: (t: Tab) => void; onBack: () => void }) {
  const [list, setList] = useState<Circle[] | null>(null);
  const [mode, setMode] = useState<"list" | "create" | "join">("list");
  const [name, setName] = useState("");
  const [kinds, setKinds] = useState<Circle["circumstances"]>({});
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { listCircles().then(setList).catch(() => setErr("Не вдалося завантажити кола. Перевір зв'язок і зайди ще раз.")); }, []);
  const toList = () => { setMode("list"); setErr(""); };
  useBack(mode !== "list", toList);

  const create = async () => {
    setBusy(true); setErr("");
    const r = await createCircle(name.trim() || "Наше коло", kinds);
    setBusy(false);
    if (r.error) return setErr(r.error);
    onNav(`cc:${r.id}` as Tab);
  };
  const join = async () => {
    setBusy(true); setErr("");
    const r = await acceptInvite(code);
    setBusy(false);
    if (r.error) return setErr(r.error);
    onNav(`cc:${r.id}` as Tab);
  };

  if (mode === "create") return (
    <main>
      <button className="back" onClick={toList}>‹ Назад</button>
      <h1>Нове коло</h1>
      <p className="hint">Коло це ви двоє або більше (до 8). Спільним стає лише те, чим ти сам вирішиш поділитись.</p>
      <input className="field" aria-label="Назва кола" placeholder="Назва, наприклад «Ми вдвох»" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
      <h2>Що про вас</h2>
      <div className="chips">
        {KINDS.map(([k, l]) => <button key={k} className={"chip" + (kinds[k] ? " on" : "")} aria-pressed={!!kinds[k]} onClick={() => setKinds({ ...kinds, [k]: !kinds[k] })}>{l}</button>)}
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="foot"><button className="primary" disabled={busy} onClick={create}>Створити</button></div>
    </main>
  );

  if (mode === "join") return (
    <main>
      <button className="back" onClick={toList}>‹ Назад</button>
      <h1>Приєднатись</h1>
      <p className="hint">Встав код із запрошення. Зазвичай достатньо відкрити посилання, і все станеться саме.</p>
      <input className="field" aria-label="Код запрошення" placeholder="Код запрошення" value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="off" autoCorrect="off" />
      {err && <p className="err" role="alert">{err}</p>}
      <div className="foot"><button className="primary" disabled={busy || code.trim().length < 8} onClick={join}>Приєднатись</button></div>
    </main>
  );

  return (
    <main>
      <button className="back" onClick={onBack}>‹ Назад</button>
      <div className="eyebrow">Разом</div>
      <h1>Кола</h1>
      {err ? <p className="err" role="alert">{err}</p> : list === null ? <p className="hint">Завантаження…</p> : list.length === 0 ? (
        <div className="card soft"><p style={{ margin: 0 }}>Ти ще в жодному колі. Створи своє й запроси партнера (чи партнерів) або приєднайся за запрошенням.</p></div>
      ) : list.map((c) => (
        <button key={c.id} className="card action" onClick={() => onNav(`cc:${c.id}` as Tab)}>
          <span className="ico" aria-hidden="true">👥</span>
          <span className="grow"><b>{c.name || "Коло"}</b><small>{KINDS.filter(([k]) => c.circumstances?.[k]).map(([, l]) => l.slice(3)).join(" · ") || "Без позначок"}</small></span>
          <span className="go" aria-hidden="true">›</span>
        </button>
      ))}
      <div className="foot">
        <button className="primary" onClick={() => { setErr(""); setMode("create"); }}>Створити коло</button>
        <button className="secondary" onClick={() => { setErr(""); setMode("join"); }}>За кодом</button>
      </div>
    </main>
  );
}
