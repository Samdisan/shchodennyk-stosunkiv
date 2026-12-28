import { useState } from "react";
import { APP_VERSION, CHANGELOG } from "../data/changelog";

function fmt(d: string): string {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(y, m - 1, day).toLocaleDateString("uk-UA", { day: "numeric", month: "long", year: "numeric" });
}

export default function About({ onBack }: { onBack: () => void }) {
  const [i, setI] = useState(0);
  const r = CHANGELOG[i];
  return (
    <main>
      <button className="back" onClick={onBack}>‹ Назад</button>
      <div className="eyebrow">Щоденник Стосунків</div>
      <h1>Версія {APP_VERSION}</h1>
      <p className="hint">Ранній доступ. Усе нове з'являється тут.</p>
      <div className="card">
        <div className="relhead">
          <b>{r.version}</b>
          {r.version === APP_VERSION && <em>поточна</em>}
          <small>{fmt(r.date)}</small>
        </div>
        <p style={{ margin: "6px 0 8px", fontWeight: 600 }}>{r.title}</p>
        <ul className="changes">{r.changes.map((c) => <li key={c}>{c}</li>)}</ul>
      </div>
      <div className="pager">
        <button disabled={i >= CHANGELOG.length - 1} onClick={() => setI(i + 1)} aria-label="Старіша версія">‹</button>
        <span>{i + 1} з {CHANGELOG.length}</span>
        <button disabled={i === 0} onClick={() => setI(i - 1)} aria-label="Новіша версія">›</button>
      </div>
    </main>
  );
}
