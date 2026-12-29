import { useEffect, useState } from "react";
import { AREAS } from "../data/questionnaire";
import { inviteLink } from "../config";
import { getTelegram } from "../lib/telegram";
import { createInvite, leave, members as loadMembers, shareMyMap, shares as loadShares, unshare, type Circle as C, type Member, type Share } from "../lib/circles";
import { supabase } from "../lib/supabase";
import { useBack } from "../lib/back";
import CircleMood from "./CircleMood";

const GAP = 1.5; // від такої різниці тема йде в «поговорити»

export default function Circle({ id, userId, onBack }: { id: string; userId: string; onBack: () => void }) {
  const [circle, setCircle] = useState<C | null>(null);
  const [mem, setMem] = useState<Member[]>([]);
  const [sh, setSh] = useState<Share[]>([]);
  const [invite, setInvite] = useState<{ token: string } | null>(null);
  const [note, setNote] = useState("");
  const [gone, setGone] = useState("");
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [view, setView] = useState<"main" | "compare" | "mood">("main");

  const reload = async () => {
    const [c, m, s] = await Promise.all([
      supabase.from("circles").select("id, name, circumstances, created_at").eq("id", id).maybeSingle(),
      loadMembers(id), loadShares(id),
    ]);
    if (c.error) return setGone("Не вдалося завантажити коло. Перевір зв'язок і зайди ще раз.");
    if (!c.data) return setGone("Цього кола вже нема або ти з нього вийшов(ла).");
    setCircle(c.data as C); setMem(m); setSh(s);
  };
  useBack(view !== "main", () => setView("main"));
  useEffect(() => { reload(); }, [id]);

  if (!circle) return <main><button className="back" onClick={onBack}>‹ Назад</button>{gone ? <p className="err" role="alert">{gone}</p> : <p className="hint">Завантаження…</p>}</main>;

  const mine = sh.find((x) => x.user_id === userId);
  const nameOf = (uid: string) => (mem.find((m) => m.user_id === uid)?.display_name || "Учасник").split(" ")[0];

  const doInvite = async () => {
    if (busy) return;
    setNote(""); setBusy(true);
    const r = await createInvite(id);
    setBusy(false);
    if (r.error) return setNote(r.error);
    setInvite({ token: r.token! });
  };
  const send = () => {
    if (!invite) return;
    const url = inviteLink(invite.token);
    const text = "Запрошую в наше коло в «Щоденнику Стосунків». Посилання діє 72 години й спрацює один раз.";
    const tg = getTelegram();
    const share = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
    if (tg?.openTelegramLink) tg.openTelegramLink(share); else window.open(share, "_blank");
  };
  const copy = async () => {
    if (!invite) return;
    try { await navigator.clipboard.writeText(inviteLink(invite.token)); setNote("Посилання скопійовано."); } catch { setNote(`Код: ${invite.token}`); }
  };
  const doShare = async () => { const e = await shareMyMap(id, userId); setNote(e ?? "Готово: коло бачить твою карту."); reload(); };
  const doUnshare = async () => { setNote((await unshare(id, userId)) ? "Карту забрано з кола." : "Не вдалося забрати карту. Спробуй ще раз."); reload(); };
  const doLeave = async () => { if (!sure) return setSure(true); if (await leave(id)) onBack(); else setNote("Не вдалося вийти. Спробуй ще раз."); };

  if (view === "mood") return <CircleMood circle={id} userId={userId} nameOf={nameOf} onBack={() => setView("main")} />;
  if (view === "compare") return <Compare mem={mem} sh={sh} me={userId} nameOf={nameOf} onBack={() => setView("main")} />;

  return (
    <main>
      <button className="back" onClick={onBack}>‹ Кола</button>
      <div className="eyebrow">Коло · {mem.length} з 8</div>
      <h1>{circle.name || "Коло"}</h1>

      <div className="chips" aria-label="Учасники">
        {mem.map((m) => <span key={m.user_id} className="chip on" style={{ pointerEvents: "none" }}>{m.display_name.split(" ")[0] || "Учасник"}{m.user_id === userId ? " (ти)" : ""}</span>)}
      </div>

      <div className="card">
        <b>Запросити</b>
        {invite ? (
          <>
            <p className="hint sub2" style={{ margin: "4px 0 8px" }}>Посилання одноразове й діє 72 години.</p>
            <div className="row"><button className="chip on" onClick={send}>Надіслати в Telegram</button><button className="chip" onClick={copy}>Копіювати</button></div>
          </>
        ) : mem.length >= 8 ? <p className="hint" style={{ margin: "4px 0 0" }}>У колі вже 8 людей.</p>
          : <><p className="hint sub2" style={{ margin: "4px 0 8px" }}>Створю посилання, яке відкриє це коло в застосунку.</p><button className="chip on" onClick={doInvite}>Створити запрошення</button></>}
      </div>

      <div className="card">
        <b>Моя карта в колі</b>
        <p className="hint" style={{ margin: "4px 0 8px" }}>
          {mine ? `Ти поділився(лась) картою від ${new Date(mine.shared_at).toLocaleDateString("uk-UA", { day: "numeric", month: "long" })}.` : "Коло побачить лише оцінки за темами, а не твої відповіді. Забрати можна будь-коли."}
        </p>
        <div className="row">
          <button className="chip on" onClick={doShare}>{mine ? "Оновити з останньої анкети" : "Поділитись картою"}</button>
          {mine && <button className="chip" onClick={doUnshare}>Забрати</button>}
        </div>
      </div>

      <b className="cmphead">Порівняти</b>
      <div className="row cmprow">
        <button className="primary" disabled={sh.length < 2} onClick={() => setView("compare")}>🧭 Анкети</button>
        <button className="primary" onClick={() => setView("mood")}>🌙 Настрій</button>
      </div>
      {sh.length < 2 && <p className="hint" role="status">{mem.length < 2 ? "Спершу запроси когось у коло."
        : `Для анкет чекаємо карту: ${mem.filter((m) => !sh.some((x) => x.user_id === m.user_id)).map((m) => (m.user_id === userId ? "твою" : nameOf(m.user_id))).join(", ")}.`}</p>}
      {note && <p className="hint" role="status">{note}</p>}

      <button className="verlink" onClick={doLeave}>{sure ? "Точно вийти? Твоя карта зникне з кола" : "Вийти з кола"}</button>
    </main>
  );
}

function Compare({ mem, sh, me, nameOf, onBack }: { mem: Member[]; sh: Share[]; me: string; nameOf: (u: string) => string; onBack: () => void }) {
  const rows = AREAS.map((a) => {
    const vals = sh.map((s) => ({ uid: s.user_id, v: s.scores[a.id] })).filter((x) => typeof x.v === "number");
    const nums = vals.map((x) => x.v);
    const spread = nums.length > 1 ? Math.max(...nums) - Math.min(...nums) : 0;
    return { a, vals, spread, avg: nums.length ? nums.reduce((x, y) => x + y, 0) / nums.length : 0 };
  }).filter((r) => r.vals.length);
  const talk = [...rows].sort((x, y) => y.spread - x.spread).filter((r) => r.spread >= GAP).slice(0, 2);
  const common = rows.filter((r) => r.vals.length > 1 && r.spread < GAP).sort((x, y) => y.avg - x.avg).slice(0, 2);
  const pair = sh.length === 2;
  const ordered = [...sh].sort((x, y) => Number(y.user_id === me) - Number(x.user_id === me));

  return (
    <main>
      <button className="back" onClick={onBack}>‹ Коло</button>
      <h1>Порівняння</h1>
      <div className="card">
      {pair && <p className="legendrow">{ordered.map((s, i) => <span key={s.user_id}><i className={"legend " + (i ? "b" : "a")} /> {i ? "нижня" : "верхня"}: {nameOf(s.user_id)}</span>)}</p>}
      <div className="bars">
        {rows.map(({ a, vals, spread, avg }) => (
          <div className="bar" key={a.id}>
            <div className="top"><span>{a.icon} {a.title}</span><span>{pair ? "" : avg.toFixed(1)}</span></div>
            {pair
              ? ordered.map((s, i) => (
                <div key={s.user_id} className="pairline" role="img" aria-label={`${nameOf(s.user_id)}: ${s.scores[a.id] ?? "без відповіді"}${s.scores[a.id] ? " з 5" : ""}`}>
                  <div className="track thin"><div className={"fill " + (i ? "b" : "a")} style={{ width: `${(((s.scores[a.id] ?? 1) - 1) / 4) * 100}%` }} /></div>
                  <small>{s.scores[a.id]?.toFixed(1) ?? "—"}</small>
                </div>))
              : <div className="track"><div className="fill" style={{ width: `${((avg - 1) / 4) * 100}%` }} /></div>}
            {spread >= GAP && <span className="sr">Розбіжність {spread.toFixed(1)}</span>}
            {pair ? null : <small className="hint">від {Math.min(...vals.map((x) => x.v)).toFixed(1)} до {Math.max(...vals.map((x) => x.v)).toFixed(1)}</small>}
          </div>
        ))}
      </div>
      </div>
      <div className="cols">
        <div className="card soft"><h3>Схоже</h3>{common.length ? common.map((r) => <p key={r.a.id} style={{ margin: "2px 0", fontSize: 14 }}>{r.a.icon} {r.a.title}</p>) : <p className="hint" style={{ margin: 0 }}>—</p>}</div>
        <div className="card soft"><h3>Поговорити</h3>{talk.length ? talk.map((r) => <p key={r.a.id} style={{ margin: "2px 0", fontSize: 14 }}>{r.a.icon} {r.a.title}</p>) : <p className="hint" style={{ margin: 0 }}>Великих розбіжностей нема</p>}</div>
      </div>
      <p className="hint sub2" style={{ marginTop: 6 }}>Різні оцінки не означають «хтось не правий». Це привід почути одне одного. Склад: {mem.length}.</p>
    </main>
  );
}
