import { useEffect, useRef, useState } from "react";
import { CHAPTERS } from "../data/book";
import { loadNote, loadNotes, saveNote } from "../lib/notes";
import { doneKey, lockFor } from "../lib/unlock";

export function PageBody({ p }: { p: { title: string; lead?: string; items?: string[]; mark?: string; foot?: string } }) {
  return (
    <>
      <h2 className="ptitle serif">{p.title}</h2>
      {p.lead && <p className="plead">{p.lead}</p>}
      {p.items && (
        <ul className={`plist ${p.mark ?? "dot"}`}>
          {p.items.map((t, i) => <li key={i}>{t}</li>)}
        </ul>
      )}
      {p.foot && <p className="pfoot">{p.foot}</p>}
    </>
  );
}

export default function Chapter({ id, userId, onBack }: { id: string; userId: string; onBack: () => void }) {
  const ch = CHAPTERS.find((c) => c.id === id);
  const [i, setI] = useState(0);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "fail">("idle");
  const loaded = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const [lock, setLock] = useState<string | null | undefined>(undefined); // undefined — ще перевіряємо

  useEffect(() => {
    loaded.current = false;
    setI(0);
    setLock(undefined);
    (async () => {
      const all = await loadNotes();
      const idx = CHAPTERS.findIndex((c) => c.id === id);
      const lk = lockFor(idx, all);
      if (!lk.open) { setLock(lk.reason ?? "Глава поки закрита."); return; }
      setLock(null);
      setNote(all[id] ?? "");
      loaded.current = true;
    })();
  }, [id]);

  // дійшов до нотаток = глава завершена; час фіксуємо один раз
  const reachedEnd = ch ? i === ch.pages.length : false;
  useEffect(() => {
    if (!reachedEnd || lock !== null) return;
    (async () => {
      if (!(await loadNote(doneKey(id)))) await saveNote(userId, doneKey(id), new Date().toISOString());
    })();
  }, [reachedEnd, lock, id, userId]);

  if (!ch) return <main><p>Такої глави немає.</p></main>;

  if (lock === undefined) return <main className="bookmain chap"><p className="hint">Завантаження…</p></main>;
  if (lock) return (
    <main className="bookmain chap">
      <div className="chaphead"><button className="backlink" onClick={onBack}>‹ Книга</button><span className="kicker">Глава {ch.num}</span></div>
      <div className="paper page"><h2 className="ptitle serif">🔒 Ще закрито</h2><p className="plead">{lock}</p><p className="pfoot">Так ти встигаєш прожити прочитане, а не проскролити його.</p></div>
    </main>
  );
  const total = ch.pages.length + 1; // остання сторінка — нотатки
  const isNotes = i === ch.pages.length;

  const edit = (v: string) => {
    setNote(v);
    if (!loaded.current) return;
    setState("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => setState((await saveNote(userId, id, v)) ? "saved" : "fail"), 700);
  };

  let sx = 0;
  return (
    <main
      className="bookmain chap"
      onTouchStart={(e) => { sx = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - sx;
        if (Math.abs(dx) < 60) return;
        if (dx < 0) setI((v) => Math.min(total - 1, v + 1)); else setI((v) => Math.max(0, v - 1));
      }}
    >
      <div className="chaphead">
        <button className="backlink" onClick={onBack}>‹ Книга</button>
        <span className="kicker">Глава {ch.num} · {ch.emoji} {ch.title}</span>
      </div>

      <div className="paper page" key={i}>
        {isNotes ? (
          <>
            <h2 className="ptitle serif">Місце для нотаток</h2>
            <p className="plead">Пиши для себе. Бачиш тільки ти.</p>
            <textarea className="paperarea" aria-label="Нотатки до глави" value={note} onChange={(e) => edit(e.target.value)} placeholder="Що відгукнулось? Що хочеться сказати партнеру?" />
            <div className="savestate" role="status" aria-live="polite">{state === "saving" ? "Зберігаю…" : state === "saved" ? "Збережено ✓" : state === "fail" ? "Не вдалося зберегти" : ""}</div>
          </>
        ) : (
          <PageBody p={ch.pages[i]} />
        )}
      </div>

      <p className="sr" role="status">Сторінка {i + 1} з {total}</p>
      <div className="dots" aria-hidden="true">{Array.from({ length: total }, (_, k) => <i key={k} className={k === i ? "on" : ""} onClick={() => setI(k)} />)}</div>
      <div className="navrow">
        <button className="ghostbtn" disabled={i === 0} onClick={() => setI(i - 1)}>Назад</button>
        {isNotes
          ? <button className="lightbtn" onClick={onBack}>До глав</button>
          : <button className="lightbtn" onClick={() => setI(i + 1)}>Далі</button>}
      </div>
    </main>
  );
}
