import { useEffect, useState } from "react";
import { authFunctionUrl, supabase } from "./lib/supabase";
import { getTelegram } from "./lib/telegram";
import Consent, { CONSENT_VERSION } from "./screens/Consent";
import CheckIn from "./screens/CheckIn";
import Questionnaire from "./screens/Questionnaire";
import Home, { type Tab } from "./screens/Home";
import More from "./screens/More";
import About from "./screens/About";
import Book from "./screens/Book";
import Chapter from "./screens/Chapter";
import Flags from "./screens/Flags";
import Circles from "./screens/Circles";
import Circle from "./screens/Circle";
import Data from "./screens/Data";
import Code from "./screens/Code";
import { runBack } from "./lib/back";
import { applyA11y } from "./lib/a11y";
import { acceptInvite } from "./lib/circles";
import { APP_VERSION, CHANGELOG } from "./data/changelog";

type State =
  | { kind: "loading" }
  | { kind: "outside" }
  | { kind: "deleted" }
  | { kind: "error"; message: string }
  | { kind: "consent"; userId: string; returning: boolean; name: string; invite?: string }
  | { kind: "home"; userId: string; name: string; invite?: string };

const ERRORS: Record<string, string> = {
  expired: "Сеанс застарів. Закрий застосунок і відкрий його з бота ще раз.",
  bad_signature: "Telegram не підтвердив вхід. Закрий застосунок і відкрий його з бота ще раз.",
};
const human = (m: string) => ERRORS[m] ?? (/fetch|network|load failed/i.test(m) ? "Немає зв'язку із сервером. Перевір інтернет." : `Не вдалося увійти (${m}). Спробуй ще раз трохи згодом.`);

// код запрошення: 24 шістнадцяткові символи; уже оброблений не показуємо вдруге
const INV_KEY = "invite_done";
function freshInvite(p?: string): string | undefined {
  if (!p || !/^[0-9a-f]{24}$/.test(p)) return undefined;
  try { if (localStorage.getItem(INV_KEY) === p) return undefined; } catch { /* сховище недоступне */ }
  return p;
}

export default function App() {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    (async () => {
      const tg = getTelegram();
      if (!tg) return setState({ kind: "outside" });
      tg.ready();
      tg.expand();
      try {
        tg.disableVerticalSwipes?.(); // щоб гортання тексту не згортало застосунок
        tg.setHeaderColor?.("#4b2f94");
        tg.setBackgroundColor?.("#5a3ba3");
      } catch { /* старі версії Telegram */ }
      applyA11y(); // кольори шапки під обраний режим

      const res = await fetch(authFunctionUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData: tg.initData }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) return setState({ kind: "error", message: body.error ?? `HTTP ${res.status}` });

      const { access_token, refresh_token } = body.session;
      const { data: sess, error: sessErr } = await supabase.auth.setSession({ access_token, refresh_token });
      if (sessErr || !sess.user) return setState({ kind: "error", message: sessErr?.message ?? "no_session" });
      const userId = sess.user.id;

      const { data: profile, error: pErr } = await supabase
        .from("profiles")
        .select("display_name, consent_at, adult_confirmed_at, consent_version")
        .eq("id", userId)
        .maybeSingle();
      if (pErr) return setState({ kind: "error", message: pErr.message });

      const invite = freshInvite(tg.initDataUnsafe?.start_param);
      const ok = profile?.consent_at && profile?.adult_confirmed_at && profile?.consent_version === CONSENT_VERSION;
      setState(ok ? { kind: "home", userId, name: profile?.display_name ?? "", invite } : { kind: "consent", userId, returning: !!profile?.consent_at && !!profile?.adult_confirmed_at, name: profile?.display_name ?? "", invite });
    })().catch((e) => setState({ kind: "error", message: String(e) }));
  }, []);

  switch (state.kind) {
    case "loading":
      return <div className="app"><main><p className="hint">Завантаження…</p></main></div>;
    case "outside":
      return <div className="app"><main><h1>Щоденник Стосунків</h1><p>Відкрий застосунок через бота в Telegram.</p></main></div>;
    case "error":
      return <div className="app"><main><h1>Щоденник Стосунків</h1><p className="err" role="alert">{human(state.message)}</p><button className="primary" onClick={() => location.reload()}>Спробувати ще раз</button></main></div>;
    case "deleted":
      return <div className="app"><main><h1>Готово</h1><p>Твої дані видалено. Якщо відкриєш щоденник знову, він почнеться з чистого аркуша.</p><button className="primary" onClick={() => getTelegram()?.close?.()}>Закрити</button></main></div>;
    case "consent":
      return <div className="app"><Consent userId={state.userId} returning={state.returning} onDeleted={() => setState({ kind: "deleted" })} onDone={() => {
        try { localStorage.setItem("seen_version", APP_VERSION); } catch { /* сховище недоступне */ }
        setState({ kind: "home", userId: state.userId, name: state.name, invite: state.invite });
      }} /></div>;
    case "home":
      return <Shell userId={state.userId} name={state.name} invite={state.invite} onDeleted={() => setState({ kind: "deleted" })} />;
  }
}

const TOP: Tab[] = ["home", "today", "quiz", "book", "more"];

function Shell({ userId, name, invite, onDeleted }: { userId: string; name: string; invite?: string; onDeleted: () => void }) {
  const [inv, setInv] = useState(invite ?? "");
  const [invBusy, setInvBusy] = useState(false);
  const [invErr, setInvErr] = useState("");
  const [promo] = useState(() => {
    // t.me/…?startapp=c_КОД: одразу відкриваємо екран коду, але лише один раз
    const p = getTelegram()?.initDataUnsafe?.start_param ?? "";
    if (!/^c_[A-HJ-NP-Z2-9]{8}$/.test(p)) return "";
    try { if (localStorage.getItem("promo_done") === p) return ""; localStorage.setItem("promo_done", p); } catch { /* сховище недоступне */ }
    return `${p.slice(2, 6)}-${p.slice(6)}`;
  });
  const [stack, setStack] = useState<Tab[]>(promo ? ["home", "code"] : ["home"]);
  const [whatsNew, setWhatsNew] = useState(false);
  const tab = stack[stack.length - 1];
  const root = TOP.includes(tab) ? tab : stack.filter((t) => TOP.includes(t)).pop() ?? "home";

  const push = (t: Tab) => { setStack((s) => (s[s.length - 1] === t ? s : [...s, t])) };
  const back = () => { setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)) };
  const switchTab = (t: Tab) => { setStack([t]) };

  // Кнопка «Назад» у Telegram: видно, коли ми глибше за вкладку
  useEffect(() => {
    const bb = getTelegram()?.BackButton;
    if (!bb) return;
    if (stack.length > 1) bb.show(); else bb.hide();
    const onBack = () => { if (!runBack()) back(); };
    bb.onClick(onBack);
    return () => bb.offClick(onBack);
  }, [stack.length]);

  // «Що нового» після оновлення версії
  useEffect(() => {
    try {
      if (localStorage.getItem("seen_version") !== APP_VERSION) setWhatsNew(true);
    } catch { /* сховище може бути недоступним */ }
  }, []);
  const closeWhatsNew = () => {
    setWhatsNew(false);
    try { localStorage.setItem("seen_version", APP_VERSION); } catch { /* ігноруємо */ }
  };

  const forgetInvite = () => {
    try { localStorage.setItem(INV_KEY, inv); } catch { /* сховище недоступне */ }
    setInv(""); setInvErr("");
  };
  const acceptNow = async () => {
    if (invBusy) return;
    setInvBusy(true);
    const r = await acceptInvite(inv);
    setInvBusy(false);
    if (r.error) return setInvErr(r.error);
    forgetInvite(); setStack(["home", "circles", `cc:${r.id}` as Tab]);
  };
  const latest = CHANGELOG[0];
  return (
    <div className="app">
      {tab === "home" ? <Home name={name} onNav={push} />
        : tab === "today" ? <CheckIn userId={userId} name={name} />
        : tab === "quiz" ? <Questionnaire userId={userId} />
        : tab === "book" ? <Book onNav={push} />
        : tab === "circles" ? <Circles onNav={push} onBack={back} />
        : tab.startsWith("cc:") ? <Circle id={tab.slice(3)} userId={userId} onBack={back} />
        : tab === "flags" ? <Flags userId={userId} onBack={back} />
        : tab.startsWith("ch:") ? <Chapter id={tab.slice(3)} userId={userId} onBack={back} />
        : tab === "code" ? <Code initial={promo} onNav={push} onBack={back} />
        : tab === "data" ? <Data userId={userId} onBack={back} onDeleted={onDeleted} />
        : tab === "about" ? <About onBack={back} />
        : <More onNav={push} />}
      <nav className="tabs" aria-label="Головне меню">
        {([["home", "🏠", "Головна"], ["today", "🌙", "Сьогодні"], ["quiz", "🧭", "Анкета"], ["book", "📖", "Книга"], ["more", "☰", "Ще"]] as const).map(([t, ico, label]) => (
          <button key={t} className={root === t ? "on" : ""} aria-current={root === t ? "page" : undefined} onClick={() => switchTab(t)}><span aria-hidden="true">{ico}</span>{label}</button>
        ))}
      </nav>
      {inv && (
        <div className="modal">
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Запрошення в коло">
            <div className="big" aria-hidden="true">💌</div>
            <h1>Тебе запросили в коло</h1>
            <p>Це спільний простір для вас двох або кількох. Нічого не стане видимим, поки ти сам не вирішиш поділитись картою.</p>
            {invErr && <p className="err" role="alert">{invErr}</p>}
            <button className="primary" disabled={invBusy} onClick={acceptNow}>Приєднатись</button>
            <button className="secondary" onClick={() => { if (invErr) forgetInvite(); else setInv(""); }}>{invErr ? "Закрити" : "Не зараз"}</button>
          </div>
        </div>
      )}
      {whatsNew && !inv && (
        <div className="modal" onClick={closeWhatsNew}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Що нового" onClick={(e) => e.stopPropagation()}>
            <div className="big" aria-hidden="true">✨</div>
            <h1>Оновлення {latest.version}</h1>
            <ul className="changes">{latest.changes.map((c) => <li key={c}>{c}</li>)}</ul>
            <button className="primary" onClick={closeWhatsNew}>Зрозуміло</button>
            <button className="secondary" onClick={() => { closeWhatsNew(); push("about"); }}>Уся історія змін</button>
          </div>
        </div>
      )}
    </div>
  );
}
