import { useState } from "react";
import { deleteAccount, exportAll } from "../lib/account";

export default function Data({ userId, onBack, onDeleted }: { userId: string; onBack: () => void; onDeleted: () => void }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setBusy(true); setMsg("");
    try { setText(await exportAll(userId)); } catch { setMsg("Не вдалося зібрати дані. Перевір зв'язок."); }
    setBusy(false);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setMsg("Скопійовано. Встав, наприклад, у «Збережене»."); }
    catch { setMsg("Виділи текст і скопіюй вручну."); }
  };
  const remove = async () => {
    if (!sure) return setSure(true);
    setBusy(true);
    if (await deleteAccount()) return onDeleted();
    setBusy(false); setMsg("Не вдалося видалити. Спробуй ще раз.");
  };

  return (
    <main>
      <button className="back" onClick={onBack}>‹ Назад</button>
      <h1>Мої дані</h1>
      {!text && <p style={{ margin: "0 0 8px", fontSize: 14 }}>Інші користувачі твоїх записів не бачать. Ми їх не читаємо, хоча технічно доступ до бази маємо. У коло йде лише те, чим ти сам поділишся: оцінки за темами, нотатки до глав і денний настрій.</p>}
      {text ? (
        <>
          <textarea className="fillbox" readOnly value={text} aria-label="Копія моїх даних" />
          <button className="primary" onClick={copy}>Скопіювати</button>
        </>
      ) : (
        <div className="card">
          <b>Копія</b>
          <p className="hint" style={{ margin: "4px 0 8px" }}>Чек-іни, анкети, нотатки й те, чим ти ділишся з колами, одним текстом.</p>
          <button className="chip on" disabled={busy} onClick={load}>Зібрати копію</button>
        </div>
      )}
      <div className="card">
        <b>Видалити все</b>
        <p className="hint" style={{ margin: "4px 0 8px" }}>{sure ? "Точно? Записи, нотатки, карти й поділене в колах зникнуть назавжди, повернути їх не вийде. Невикористані покупки теж: спершу /refund у боті." : "Обліковий запис і всі записи. З кіл ти вийдеш."}</p>
        <div className="row">
          <button className="chip danger" disabled={busy} onClick={remove}>{sure ? "Так, видалити назавжди" : "Видалити мої дані"}</button>
          {sure && <button className="chip" onClick={() => setSure(false)}>Ні</button>}
        </div>
      </div>
      {msg && <p className="hint" role="status">{msg}</p>}
    </main>
  );
}
