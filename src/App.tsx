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
import { acceptInvite } from "./lib/circles";
import { APP_VERSION, CHANGELOG } from "./data/changelog";

type State =
  | { kind: "loading" }
  | { kind: "outside" }
  | { kind: "error"; message: string }
  | { kind: "consent"; userId: string; invite?: string }
  | { kind: "home"; userId: string; name: string; invite?: string };

export default function App() {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    (async () => {
      const tg = getTelegram();
      if (!tg) return setState({ kind: "outside" });
      tg.ready();
      tg.expand();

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

      const invite = tg.initDataUnsafe?.start_param;
      const ok = profile?.consent_at && profile?.adult_confirmed_at && profile?.consent_version === CONSENT_VERSION;
      setState(ok ? { kind: "home", userId, name: profile?.display_name ?? "", invite } : { kind: "consent", userId, invite });
    })().catch((e) => setState({ kind: "error", message: String(e) }));
  }, []);

  switch (state.kind) {
    case "loading":
      return <div className="app"><main><p className="hint">Завантаження…</p></main></div>;
    case "outside":
      return <div className="app"><main><h1>Щоденник Стосунків</h1><p>Відкрий застосунок через бота в Telegram.</p></main></div>;
    case "error":
      return <div className="app"><main><h1>Щоденник Стосунків</h1><p className="err">Не вдалося увійти: {state.message}</p></main></div>;
    case "consent":
      return <div className="app"><Consent userId={state.userId} onDone={() => setState({ kind: "home", userId: state.userId, name: "", invite: state.invite })} /></div>;
    case "home":
      return <Shell userId={state.userId} name={state.name} invite={state.invite} />;
  }
}

const TOP: Tab[] = ["home", "today", "quiz", "book", "more"];

function Shell({ userId, name, invite }: { userId: string; name: string; invite?: string }) {
  const [inv, setInv] = useState(invite ?? "");
  const [invErr, setInvErr] = useState("");
  const [stack, setStack] = useState<Tab[]>(["home"]);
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
    bb.onClick(back);
    return () => bb.offClick(back);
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

  const acceptNow = async () => {
    const r = await acceptInvite(inv);
    if (r.error) return setInvErr(r.error);
    setInv(""); setStack(["home", "circles", `cc:${r.id}` as Tab]);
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
            <p>Це спільний простір для вас обох (чи кількох людей). Нічого не стане видимим, поки ти сам не вирішиш поділитись картою.</p>
            {invErr && <p className="err" role="alert">{invErr}</p>}
            <button className="primary" onClick={acceptNow}>Приєднатись</button>
            <button className="secondary" onClick={() => { setInv(""); setInvErr(""); }}>Не зараз</button>
          </div>
        </div>
      )}
      {whatsNew && !inv && (
        <div className="modal" onClick={closeWhatsNew}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Що нового" onClick={(e) => e.stopPropagation()}>
            <div className="big">✨</div>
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
