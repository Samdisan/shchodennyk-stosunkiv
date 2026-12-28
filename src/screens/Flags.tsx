import { useEffect, useRef, useState } from "react";
import { FLAGS } from "../data/book";
import { loadNote, saveNote } from "../lib/notes";

const PER = 5;

export default function Flags({ userId, onBack }: { userId: string; onBack: () => void }) {
  const [on, setOn] = useState<number[]>([]);
  const [p, setP] = useState(0);
  const loaded = useRef(false);

  useEffect(() => {
    loadNote("flags").then((t) => {
      try { const a = JSON.parse(t || "[]"); if (Array.isArray(a)) setOn(a.filter((x) => typeof x === "number")); } catch { /* порожньо */ }
      loaded.current = true;
    });
  }, []);

  const toggle = (k: number) => {
    const next = on.includes(k) ? on.filter((x) => x !== k) : [...on, k];
    setOn(next);
    if (loaded.current) void saveNote(userId, "flags", JSON.stringify(next));
  };

  const result = p === 2;
  const n = on.length;
  const verdict = n === 0 ? "Жодного. Чудово, але чесно перевіряй себе раз на кілька місяців."
    : n <= 2 ? "Є що обговорити. Почни з розмови за правилами з другої глави."
    : "Тут варто придивитись уважніше. Це не діагноз, але привід поговорити з психологом.";

  return (
    <main className="bookmain chap">
      <div className="chaphead">
        <button className="backlink" onClick={onBack}>‹ Книга</button>
        <span className="kicker">🚩 Червоні прапорці</span>
      </div>

      <div className="paper page">
        {result ? (
          <>
            <h2 className="ptitle serif">Підсумок</h2>
            <div className="flagcount"><b>{n}</b><span>з {FLAGS.length}</span></div>
            <p className="plead">{verdict}</p>
            <p className="pfoot">Прапорці бачиш тільки ти. Їх можна змінити будь-коли.</p>
          </>
        ) : (
          <>
            <h2 className="ptitle serif">Позначай, що впізнаєш</h2>
            <div className="flaglist">
              {FLAGS.slice(p * PER, p * PER + PER).map((t, j) => {
                const k = p * PER + j;
                return (
                  <button key={k} className={`flagrow ${on.includes(k) ? "on" : ""}`} aria-pressed={on.includes(k)} onClick={() => toggle(k)}>
                    <span className="flagbox" aria-hidden="true">{on.includes(k) ? "🚩" : ""}</span>
                    <span>{t}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      <div className="dots" aria-hidden="true">{[0, 1, 2].map((k) => <i key={k} className={k === p ? "on" : ""} onClick={() => setP(k)} />)}</div>
      <div className="navrow">
        <button className="ghostbtn" disabled={p === 0} onClick={() => setP(p - 1)}>Назад</button>
        {result ? <button className="lightbtn" onClick={onBack}>До книги</button> : <button className="lightbtn" onClick={() => setP(p + 1)}>Далі</button>}
      </div>
    </main>
  );
}
