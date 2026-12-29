import { useState } from "react";
import { PRICES, buy, hasCredit, type Product } from "../lib/pay";
import { useBack } from "../lib/back";

const TITLES: Record<Product, string> = { mood: "Ще одна зміна сьогодні", quiz: "Анкета раніше", chapter: "Глава без очікування", book: "Уся «Книга» одразу" };

export default function Pay({ product, why, onPaid, onClose }: { product: Product; why: string; onPaid: () => void; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useBack(true, () => { if (!busy) onClose(); });

  const go = async () => {
    setBusy(true); setErr("");
    try {
      // вже оплачене, але не використане, вдруге не продаємо
      const e = (await hasCredit(product)) ? null : await buy(product);
      if (e === null) return onPaid();
      setErr(e);
    } catch { setErr("Немає зв'язку. Спробуй ще раз."); }
    setBusy(false);
  };

  return (
    <div className="modal" onClick={() => { if (!busy) onClose(); }}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={TITLES[product]} onClick={(e) => e.stopPropagation()}>
        <div className="big" aria-hidden="true">⭐</div>
        <h1>{TITLES[product]}</h1>
        <p>{why}</p>
        <p className="hint">Разова покупка лише для тебе, без підписки. {product === "book" || product === "chapter" ? "Відкриється одразу після оплати. Якщо щось не так, напиши боту /paysupport." : "Поки не використаєш, зірки поверне команда /refund у боті."} Повні умови: /terms.</p>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="primary" disabled={busy} onClick={go}>{busy ? "Хвилинку…" : `Погоджуюсь з умовами, ${PRICES[product]} ⭐`}</button>
        <button className="secondary" disabled={busy} onClick={onClose}>Не зараз</button>
      </div>
    </div>
  );
}
