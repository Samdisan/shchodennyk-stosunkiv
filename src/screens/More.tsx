import { APP_VERSION } from "../data/changelog";
import { useState } from "react";
import type { Tab } from "./Home";
import A11yToggle from "./A11yToggle";
import { ZOOMS, getZoom, setZoom } from "../lib/zoom";

export default function More({ onNav }: { onNav: (t: Tab) => void }) {
  const [z, setZ] = useState(getZoom());
  return (
    <main>
      <div className="eyebrow">Меню</div>
      <h1>Ще</h1>
      <button className="card action" onClick={() => onNav("about")}>
        <span className="ico" aria-hidden="true">✨</span>
        <span className="grow"><b>Що нового</b><small>Версія {APP_VERSION} та історія змін</small></span>
        <span className="go" aria-hidden="true">›</span>
      </button>
      <button className="card action" onClick={() => onNav("data")}>
        <span className="ico" aria-hidden="true">📦</span>
        <span className="grow"><b>Мої дані</b><small>Хто бачить, копія, видалення</small></span>
        <span className="go" aria-hidden="true">›</span>
      </button>
      <button className="card action" onClick={() => onNav("code")}>
        <span className="ico" aria-hidden="true">🎟️</span>
        <span className="grow"><b>Є код?</b><small>Відкрити те, що тобі подарували</small></span>
        <span className="go" aria-hidden="true">›</span>
      </button>
      <h2>Зручність</h2>
      <A11yToggle />
      <p className="hint sub2">Шрифт без засічок, чіткий контраст, більші кнопки, без анімацій.</p>
      <h2>Розмір тексту</h2>
      <div className="row zoomrow" role="group" aria-label="Розмір тексту">
        {ZOOMS.map(([v, l]) => (
          <button key={v} className={"chip" + (z === v ? " on" : "")} aria-pressed={z === v} onClick={() => { setZ(v); setZoom(v); }}>{l}</button>
        ))}
      </div>
    </main>
  );
}
