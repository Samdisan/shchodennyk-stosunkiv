import { useState } from "react";
import { supabase } from "../lib/supabase";
import type { Tab } from "./Home";

const OK: Record<string, [string, Tab, string]> = {
  book: ["Уся «Книга» відкрита.", "book", "До книги"],
  quiz: ["Маєш одну анкету поза чергою.", "quiz", "До анкети"],
  mood: ["Маєш п'ять додаткових змін настрою.", "today", "До запису"],
};
const BAD: Record<string, string> = {
  invalid: "Код не підходить: у ньому помилка, його вже використали або скасували.",
  already_have: "«Книга» в тебе вже відкрита. Код не витрачено, можеш подарувати його комусь.",
  too_many: "Забагато спроб. Повернись за годину.",
};

export default function Code({ initial, onNav, onBack }: { initial: string; onNav: (t: Tab) => void; onBack: () => void }) {
  const [code, setCode] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState("");

  const go = async () => {
    setBusy(true); setErr("");
    const { data, error } = await supabase.rpc("redeem_code", { p_code: code });
    setBusy(false);
    if (error) return setErr("Немає зв'язку. Спробуй ще раз, код не витрачено.");
    if (OK[data as string]) setDone(data as string); else setErr(BAD[data as string] ?? BAD.invalid);
  };

  return (
    <main>
      <button className="back" onClick={onBack}>‹ Назад</button>
      {done ? (
        <>
          <h1>Код спрацював 🎉</h1>
          <p role="status">{OK[done][0]}</p>
          <div className="foot"><button className="primary" onClick={() => onNav(OK[done][1])}>{OK[done][2]}</button></div>
        </>
      ) : (
        <>
          <h1>Є код?</h1>
          <p className="hint">Вісім знаків, наприклад ABCD-2345. Код одноразовий.</p>
          <input className="field" aria-label="Код доступу" placeholder="XXXX-XXXX" value={code} maxLength={12} autoCapitalize="characters" autoCorrect="off" autoComplete="off" onChange={(e) => setCode(e.target.value.toUpperCase())} />
          {err && <p className="err" role="alert">{err}</p>}
          <div className="foot"><button className="primary" disabled={busy || code.replace(/[^A-Z0-9]/g, "").length !== 8} onClick={go}>Активувати</button></div>
        </>
      )}
    </main>
  );
}
