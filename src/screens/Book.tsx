import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { loadNotes } from "../lib/notes";
import { CHAPTERS, BOOK_INTRO } from "../data/book";
import { lockFor } from "../lib/unlock";
import { PRICES } from "../lib/pay";
import Pay from "./Pay";
import type { Tab } from "./Home";

function monthsSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / (30.4 * 864e5));
}

export default function Book({ onNav }: { onNav: (t: Tab) => void }) {
  const [last, setLast] = useState<string | null | undefined>(undefined);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState<Record<string, string> | null>(null);
  const [msg, setMsg] = useState("");
  const [pay, setPay] = useState<{ id: string; why: string } | null>(null);
  const [whole, setWhole] = useState(false);
  const unlockAll = async () => {
    setWhole(false);
    const { error } = await supabase.rpc("unlock_book");
    if (error) return setMsg("Не вдалося відкрити «Книгу». Покупка збереглась, спробуй ще раз.");
    try { setNotes(await loadNotes()); } catch { /* замки оновляться при наступному вході */ }
    setMsg("Готово: усі глави відкриті. Читай не поспішаючи.");
  };

  const unlock = async (id: string) => {
    setPay(null);
    const { error } = await supabase.rpc("unlock_chapter", { p_id: id });
    if (error) return setMsg("Не вдалося відкрити главу. Покупка збереглась, натисни на главу ще раз.");
    onNav(`ch:${id}` as Tab);
  };

  useEffect(() => {
    (async () => {
      const [r, n] = await Promise.all([
        supabase.from("questionnaire_runs").select("created_at").order("created_at", { ascending: false }).limit(1),
        loadNotes(),
      ]);
      setLast(r.data?.[0]?.created_at ?? null);
      setNotes(n);
      const d: Record<string, boolean> = {};
      for (const k of Object.keys(n)) if (!k.includes(":") && k !== "flags" && n[k].trim()) d[k] = true;
      setDone(d);
    })().catch(() => { setLast(null); setMsg("Не вдалося завантажити. Перевір зв'язок і відкрий «Книгу» ще раз."); });
  }, []);

  const m = last ? monthsSince(last) : null;
  const techSub = last === undefined ? "…"
    : last === null ? "Ще не було. Починай з анкети."
    : m! < 3 ? "Нещодавно. Наступний за 3–6 місяців."
    : m! < 6 ? `Минуло ${m} міс. Саме час.` : `Минуло ${m} міс. Давно пора.`;

  return (
    <main className="bookmain">
      <div className={"bookhead" + (msg ? " hasmsg" : "")}>
        <div className="kicker">Щоденник правил</div>
        <h1 className="serif">Моїх / Наших<br />стосунків</h1>
        <p className="hint" role="status" aria-live="polite">{msg || BOOK_INTRO}</p>
      </div>

      <div className="tiles">
        {CHAPTERS.map((c, idx) => {
          const lk = notes ? lockFor(idx, notes) : { open: true, reason: "" };
          return (
            <button
              key={c.id}
              className={`paper tile9 ${lk.open ? "" : "locked"}`}
              aria-disabled={!lk.open}
              onClick={() => (!notes ? undefined : lk.open ? onNav(`ch:${c.id}` as Tab) : lk.payable ? setPay({ id: c.id, why: lk.reason ?? "" }) : setMsg(lk.reason ?? ""))}
            >
              <span className="num" aria-hidden="true">{c.num}</span>
              <span className="emo" aria-hidden="true">{lk.open ? c.emoji : "🔒"}</span>
              <b className="serif">{c.title}</b>
              {!lk.open && <span className="sr">Закрита. {lk.reason}</span>}
              {done[c.id] && <i className="dotdone" aria-label="Є нотатки" />}
            </button>
          );
        })}
        <button className="paper tile9 warn" onClick={() => onNav("flags")}>
          <span className="emo" aria-hidden="true">🚩</span>
          <b className="serif">Червоні прапорці</b>
        </button>
        {notes && CHAPTERS.some((_, k) => !lockFor(k, notes).open) && (
          <button className="paper tile9 whole" onClick={() => setWhole(true)}>
            <span className="emo" aria-hidden="true">🗝️</span>
            <b className="serif">Уся книга одразу · {PRICES.book} ⭐</b>
          </button>
        )}
      </div>

      <button className="paper techcard" onClick={() => onNav("quiz")}>
        <span className="emo" aria-hidden="true">🔧</span>
        <span className="grow"><b className="serif">Техогляд стосунків</b><small>{techSub}</small></span>
        <span className="go" aria-hidden="true">›</span>
      </button>
      {whole && <Pay product="book" why="Усі дев'ять глав без очікування. Темп обираєш ти, але ми б радили не ковтати все за вечір." onPaid={unlockAll} onClose={() => setWhole(false)} />}
      {pay && <Pay product="chapter" why={pay.why} onPaid={() => unlock(pay.id)} onClose={() => setPay(null)} />}
    </main>
  );
}
