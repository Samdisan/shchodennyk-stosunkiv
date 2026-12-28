import { useState } from "react";
import { supabase } from "../lib/supabase";
import { INTRO } from "../data/about";

export const CONSENT_VERSION = "2026-12";

export default function Consent({ userId, onDone }: { userId: string; onDone: () => void }) {
  const [adult, setAdult] = useState(false);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [minor, setMinor] = useState(false);
  const [step, setStep] = useState(0);

  async function submit() {
    setBusy(true);
    setError("");
    const now = new Date().toISOString();
    const { error } = await supabase
      .from("profiles")
      .update({ adult_confirmed_at: now, consent_at: now, consent_version: CONSENT_VERSION })
      .eq("id", userId);
    setBusy(false);
    if (error) return setError("Не вдалося зберегти. Спробуй ще раз.");
    onDone();
  }

  if (step === 0) {
    return (
      <main>
        <div className="eyebrow">Щоденник Стосунків</div>
        <h1>Привіт!</h1>
        <p className="lead">{INTRO.lead}</p>
        <div className="card soft"><p style={{ margin: 0 }}><b>Для кого.</b> {INTRO.who}</p></div>
        <div className="card soft"><p style={{ margin: 0 }}><b>Що всередині.</b> {INTRO.what}</p></div>
        <p className="hint">{INTRO.adults}</p>
        <button className="primary" style={{ marginTop: "auto" }} onClick={() => setStep(1)}>Далі</button>
      </main>
    );
  }

  return (
    <main>
      <div className="eyebrow">Щоденник Стосунків</div>
      <h1>Перш ніж почати</h1>
      <div className="card">
        <p style={{ marginTop: 0 }}>
          Тут буде чутливе: настрій, думки, інколи інтимне. Ми зберігаємо лише те, що ти сам чи сама записуєш.
          Приватне бачиш тільки ти, спільним запис стає після твоєї дії. Дані можна вивантажити або видалити повністю.
        </p>
        <p className="hint" style={{ marginBottom: 0 }}>
          Це не терапія й не діагностика. Застосунок не оцінює стосунки й не радить, лишатися разом чи ні.
        </p>
      </div>

      <label className="check">
        <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
        <span>Мені є 18 років</span>
      </label>
      <label className="check">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span>Погоджуюсь на обробку моїх даних, як описано вище</span>
      </label>
      {error && <p className="err">{error}</p>}

      <div style={{ marginTop: "auto" }}>
        <button className="primary" disabled={!adult || !agree || busy} onClick={submit}>Далі</button>
        <button className="secondary" onClick={() => setMinor(true)}>Мені ще немає 18</button>
      </div>

      {minor && (
        <div className="modal" onClick={() => setMinor(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="big">🌱</div>
            <h1>Для тебе буде окрема версія</h1>
            <p>
              Ми розробляємо версію для тих, кому ще немає 18. Ця поки лише для дорослих, бо в ній є теми, які варто
              обговорювати вже свідомо.
            </p>
            <p className="hint">Нічого про тебе ми не зберегли й не збережемо.</p>
            <button className="primary" onClick={() => setMinor(false)}>Зрозуміло</button>
          </div>
        </div>
      )}
    </main>
  );
}
