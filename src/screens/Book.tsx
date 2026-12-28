import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { loadNotes } from "../lib/notes";
import { CHAPTERS, BOOK_INTRO } from "../data/book";
import type { Tab } from "./Home";

function monthsSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / (30.4 * 864e5));
}

export default function Book({ onNav }: { onNav: (t: Tab) => void }) {
  const [last, setLast] = useState<string | null | undefined>(undefined);
  const [done, setDone] = useState<Record<string, boolean>>({});

  useEffect(() => {
    (async () => {
      const [r, n] = await Promise.all([
        supabase.from("questionnaire_runs").select("created_at").order("created_at", { ascending: false }).limit(1),
        loadNotes(),
      ]);
      setLast(r.data?.[0]?.created_at ?? null);
      const d: Record<string, boolean> = {};
      for (const k of Object.keys(n)) if (n[k].trim()) d[k] = true;
      setDone(d);
    })().catch(() => setLast(null));
  }, []);

  const m = last ? monthsSince(last) : null;
  const techSub = last === undefined ? "…"
    : last === null ? "Ще не було. Починай з анкети."
    : m! < 3 ? "Нещодавно. Наступний за 3–6 місяців."
    : m! < 6 ? `Минуло ${m} міс. Саме час.` : `Минуло ${m} міс. Давно пора.`;

  return (
    <main className="bookmain">
      <div className="bookhead">
        <div className="kicker">Щоденник правил</div>
        <h1 className="serif">Моїх / Наших<br />стосунків</h1>
        <p className="hint">{BOOK_INTRO}</p>
      </div>

      <div className="tiles">
        {CHAPTERS.map((c) => (
          <button key={c.id} className="paper tile9" onClick={() => onNav(`ch:${c.id}` as Tab)}>
            <span className="num">{c.num}</span>
            <span className="emo">{c.emoji}</span>
            <b className="serif">{c.title}</b>
            {done[c.id] && <i className="dotdone" title="Є нотатки" />}
          </button>
        ))}
        <button className="paper tile9 warn" onClick={() => onNav("flags")}>
          <span className="emo">🚩</span>
          <b className="serif">Червоні прапорці</b>
        </button>
      </div>

      <button className="paper techcard" onClick={() => onNav("quiz")}>
        <span className="emo">🔧</span>
        <span className="grow"><b className="serif">Техогляд стосунків</b><small>{techSub}</small></span>
        <span className="go">›</span>
      </button>
    </main>
  );
}
