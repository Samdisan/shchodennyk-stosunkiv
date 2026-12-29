import A11yToggle from "./A11yToggle";
import { useState } from "react";
import { supabase } from "../lib/supabase";
import Intro from "./Intro";
import { deleteAccount } from "../lib/account";

export const CONSENT_VERSION = "2026-12-28";

export default function Consent({ userId, returning, onDone, onDeleted }: { userId: string; returning: boolean; onDone: () => void; onDeleted: () => void }) {
  const [adult, setAdult] = useState(returning); // 18+ уже підтверджено раніше
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [minor, setMinor] = useState(false);
  const [step, setStep] = useState(returning ? 1 : 0); // знайомим привітання вдруге не показуємо

  async function submit() {
    setBusy(true);
    setError("");
    const now = new Date().toISOString();
    const { error } = await supabase
      .from("profiles")
      .update(returning ? { consent_at: now, consent_version: CONSENT_VERSION } : { adult_confirmed_at: now, consent_at: now, consent_version: CONSENT_VERSION })
      .eq("id", userId);
    setBusy(false);
    if (error) return setError("Не вдалося зберегти. Спробуй ще раз.");
    onDone();
  }

  async function removeMe() {
    setBusy(true);
    const ok = await deleteAccount();
    setBusy(false);
    if (ok) onDeleted(); else setError("Не вдалося видалити обліковий запис. Спробуй ще раз.");
  }

  if (step === 0) return <Intro onDone={() => setStep(1)} />;

  const PROMISES = [
    ["🔒", "Інші користувачі не бачать", "Ми твоїх записів не читаємо, хоча технічно доступ до бази маємо."],
    ["🤝", "Спільним стає за твоєю дією", "Без твого «так» у коло нічого не потрапить."],
    ["📦", "Твої дані — твої", "Їх можна вивантажити або видалити повністю."],
  ];

  return (
    <main>
      <div className="shieldwrap">
        <div className="shield"><span>🛡️</span></div>
        <div>
          <div className="eyebrow" style={{ margin: 0 }}>Щоденник Стосунків</div>
          <h1 style={{ margin: 0 }}>{returning ? "Оновили умови" : "Перш ніж почати"}</h1>
        </div>
      </div>

      {returning && <A11yToggle />}
      {returning && <p style={{ margin: "0 0 8px" }}>Твої записи на місці. Ми точніше описали, хто має доступ до даних, тому просимо згоду ще раз.</p>}

      <div className="promises">
        {PROMISES.map(([e, t, d], k) => (
          <div className="promise" style={{ animationDelay: `${k * 90}ms` }} key={t}>
            <span className="ico" aria-hidden="true">{e}</span>
            <span><b>{t}</b><small>{d}</small></span>
          </div>
        ))}
      </div>
      <p className="hint note">🌿 Це не терапія й не діагностика, застосунок не радить, лишатися разом чи ні.</p>

      {!returning && <label className={"tick" + (adult ? " on" : "")}>
        <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
        <i>{adult ? "✓" : ""}</i><span>Мені є 18 років</span>
      </label>}
      <label className={"tick" + (agree ? " on" : "")}>
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <i>{agree ? "✓" : ""}</i><span>Погоджуюсь на обробку моїх даних, як описано вище</span>
      </label>
      {error && !minor && <p className="err" role="alert">{error}</p>}

      <div style={{ marginTop: "auto" }}>
        <button className="primary" disabled={!adult || !agree || busy} onClick={submit}>{returning ? "Продовжити" : "Далі"}</button>
        {!returning && <button className="secondary" onClick={() => setMinor(true)}>Мені ще немає 18</button>}
      </div>

      {minor && (
        <div className="modal" onClick={() => setMinor(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Версія для молодших" onClick={(e) => e.stopPropagation()}>
            <div className="big" aria-hidden="true">🌱</div>
            <h1>Для тебе буде окрема версія</h1>
            <p>
              Ми розробляємо версію для тих, кому ще немає 18. Ця поки лише для дорослих, бо в ній є теми, які варто
              обговорювати вже свідомо.
            </p>
            <p className="hint">При вході створився обліковий запис з ім'ям і номером Telegram ID. Натисни «Видалити», і його не буде.</p>
            {error && <p className="err" role="alert">{error}</p>}
            <button className="primary" disabled={busy} onClick={removeMe}>Видалити й вийти</button>
            <button className="secondary" onClick={() => setMinor(false)}>Повернутись</button>
          </div>
        </div>
      )}
    </main>
  );
}
