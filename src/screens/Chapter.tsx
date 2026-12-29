import { useEffect, useRef, useState } from "react";
import { CHAPTERS } from "../data/book";
import { loadNotes, markDone, saveNote } from "../lib/notes";
import { lockFor } from "../lib/unlock";
import ShareChapter from "./ShareChapter";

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
  const pending = useRef<string | null>(null); // текст, який ще не відправлено
  const timer = useRef<number | undefined>(undefined);
  const start = useRef<[number, number] | null>(null);
  const [lock, setLock] = useState<string | null | undefined>(undefined); // undefined — ще перевіряємо
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    let alive = true;
    setI(0); setLock(undefined); setFailed(false);
    loadNotes().then((all) => {
      if (!alive) return;
      const lk = lockFor(CHAPTERS.findIndex((c) => c.id === id), all);
      if (!lk.open) return setLock(lk.reason ?? "Глава поки закрита.");
      setNote(all[id] ?? "");
      setLock(null);
    }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [id, attempt]);

  const flush = async () => {
    window.clearTimeout(timer.current);
    if (pending.current === null) return;
    const v = pending.current;
    pending.current = null;
    const ok = await saveNote(userId, id, v);
    if (!ok && pending.current === null) pending.current = v; // лишаємо, щоб спробувати ще раз
    setState(pending.current === null ? "saved" : ok ? "saving" : "fail");
  };
  // не губимо останні слова, якщо вийти з глави чи згорнути застосунок
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") void flush(); };
    document.addEventListener("visibilitychange", onHide);
    return () => { document.removeEventListener("visibilitychange", onHide); void flush(); };
  }, [id]);

  // дійшов до нотаток = глава завершена
  const reachedEnd = ch ? i === ch.pages.length : false;
  useEffect(() => { if (reachedEnd && lock === null) void markDone(userId, id); }, [reachedEnd, lock, id, userId]);

  if (!ch) return <main><p>Такої глави немає.</p></main>;

  if (failed) return (
    <main className="bookmain chap">
      <div className="chaphead"><button className="backlink" onClick={onBack}>‹ Книга</button></div>
      <p className="err" role="alert">Не вдалося завантажити главу. Перевір зв'язок.</p>
      <button className="primary" onClick={() => setAttempt((n) => n + 1)}>Спробувати ще раз</button>
    </main>
  );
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
    pending.current = v;
    setState("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), 700);
  };

  return (
    <main
      className="bookmain chap"
      onTouchStart={(e) => {
        const inText = (e.target as HTMLElement).closest("textarea, .modal");
        start.current = inText ? null : [e.touches[0].clientX, e.touches[0].clientY];
      }}
      onTouchEnd={(e) => {
        if (!start.current) return;
        const dx = e.changedTouches[0].clientX - start.current[0];
        const dy = e.changedTouches[0].clientY - start.current[1];
        start.current = null;
        if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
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
            <p className="plead">Пиши для себе. Ніхто не бачить, поки сам не поділишся.</p>
            <textarea className="paperarea" aria-label="Нотатки до глави" value={note} maxLength={20000} onChange={(e) => edit(e.target.value)} placeholder="Що відгукнулось? Що хочеться сказати партнеру?" />
            <div className="savestate" role="status" aria-live="polite">{state === "saving" ? "Зберігаю…" : state === "saved" ? "Збережено ✓" : state === "fail" ? "Не збережено. Допиши щось або перевір зв'язок." : ""}</div>
            <button className="sharebtn" onClick={() => { void flush(); setSharing(true); }}>💞 Глава удвох</button>
          </>
        ) : (
          <PageBody p={ch.pages[i]} />
        )}
      </div>

      {sharing && <ShareChapter chapter={id} userId={userId} note={note} onClose={() => setSharing(false)} />}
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
