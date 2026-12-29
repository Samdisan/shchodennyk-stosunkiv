import { useEffect, useState } from "react";
import { chapterShareState, shareChapter, unshareChapter, type ChapterShareState } from "../lib/circles";
import { useBack } from "../lib/back";

// Глави удвох: кожен пише сам, а відповіді відкриваються, коли поділились обоє.
export default function ShareChapter({ chapter, userId, note, onClose }: { chapter: string; userId: string; note: string; onClose: () => void }) {
  const [list, setList] = useState<ChapterShareState[] | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useBack(true, onClose);

  const load = () => chapterShareState(chapter, userId).then(setList).catch(() => setErr("Не вдалося завантажити. Перевір зв'язок і відкрий ще раз."));
  useEffect(() => { void load(); }, [chapter]);

  const act = async (job: () => Promise<boolean>, fail: string) => {
    if (busy) return;
    setBusy(true); setErr("");
    const ok = await job();
    if (!ok) setErr(fail);
    await load();
    setBusy(false);
  };
  const body = note.trim();

  return (
    <div className="modal" onClick={onClose}>
      <div className="sheet scroll" role="dialog" aria-modal="true" aria-label="Глава удвох" onClick={(e) => e.stopPropagation()}>
        <h1>Глава удвох</h1>
        <p>Партнер побачить усю твою нотатку, але тільки коли поділиться своєю до цієї глави.</p>
        {err && <p className="err" role="alert">{err}</p>}
        {list === null ? (!err && <p>Завантаження…</p>)
          : list.length === 0 ? <p><b>Спершу запроси партнера:</b> «Головна» → «Запросити партнера».</p>
          : list.map(({ circle, mine, others, waiting }) => (
            <div className="sharebox" key={circle.id}>
              <h3>{circle.name || "Коло"}</h3>
              {!mine && waiting > 0 && <p role="status">💌 Тут уже поділились і чекають на тебе.</p>}
              {mine && others.length === 0 && <p role="status">Ти поділився(лась). Чекаємо на відповідь партнера.</p>}
              {others.map((o) => <blockquote key={o.user_id}><b>{o.name}</b>{o.body}</blockquote>)}
              {(!mine || mine.body !== body) && (
                <button className="primary" disabled={busy || !body} onClick={() => act(() => shareChapter(circle.id, userId, chapter, body), "Не вдалося поділитись.")}>
                  {mine ? "Оновити мою нотатку" : "Поділитись"}
                </button>
              )}
              {mine && <button className="secondary" disabled={busy} onClick={() => act(() => unshareChapter(circle.id, userId, chapter), "Не вдалося забрати.")}>Забрати мою</button>}
              {!mine && !body && <p className="pfoot">Спершу напиши щось у нотатці.</p>}
            </div>
          ))}
        <button className="secondary" onClick={onClose}>Закрити</button>
      </div>
    </div>
  );
}
