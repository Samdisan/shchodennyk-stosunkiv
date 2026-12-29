import { useEffect, useState } from "react";
import { circleMoods, setMoodSharing, type CircleMoods } from "../lib/circles";
import MoodMonth from "./MoodMonth";

// Порівняння настрою: бачиш чужий графік, лише коли ділишся своїм.
export default function CircleMood({ circle, userId, nameOf, onBack }: { circle: string; userId: string; nameOf: (u: string) => string; onBack: () => void }) {
  const [d, setD] = useState<CircleMoods | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => circleMoods(circle).then(setD).catch(() => setErr("Не вдалося завантажити. Перевір зв'язок і зайди ще раз."));
  useEffect(() => { void load(); }, [circle]);

  const toggle = async (on: boolean) => {
    if (busy) return;
    setBusy(true); setErr("");
    if (!(await setMoodSharing(circle, userId, on))) setErr("Не вдалося змінити. Спробуй ще раз.");
    await load();
    setBusy(false);
  };
  const others = d ? [...new Set(d.rows.map((r) => r.user_id))].filter((u) => u !== userId) : [];
  const of = (u: string) => d!.rows.filter((r) => r.user_id === u);

  return (
    <main>
      <button className="back" onClick={onBack}>‹ Коло</button>
      <h1>Настрій у колі</h1>
      {err && <p className="err" role="alert">{err}</p>}
      {!d ? (!err && <p className="hint">Завантаження…</p>) : !d.sharing ? (
        <>
          <p>Увімкни, і ви бачитимете настрій одне одного за 30 днів. Тільки настрій: без нотаток, тегів і близькості.</p>
          {d.others > 0 && <p role="status">💌 У колі вже діляться і чекають на тебе.</p>}
          <button className="primary" disabled={busy} onClick={() => toggle(true)}>Ділитись настроєм</button>
        </>
      ) : (
        <>
          <MoodMonth title="Ти" rows={of(userId)} />
          {others.map((u) => <MoodMonth key={u} title={nameOf(u)} rows={of(u)} />)}
          {d.others === 0 && <p role="status">Чекаємо, коли партнер теж увімкне.</p>}
          {d.others > others.length && <p className="hint">Хтось іще ділиться, але за 30 днів записів у нього нема.</p>}
          <button className="secondary" disabled={busy} onClick={() => toggle(false)}>Перестати ділитись</button>
        </>
      )}
    </main>
  );
}
