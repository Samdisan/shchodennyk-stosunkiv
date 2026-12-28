import { APP_VERSION } from "../data/changelog";
import { useState } from "react";
import type { Tab } from "./Home";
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
        <span className="grow"><b>Мої дані</b><small>Вивантажити копію або видалити все</small></span>
        <span className="go" aria-hidden="true">›</span>
      </button>
      <h2>Розмір тексту</h2>
      <div className="row zoomrow" role="group" aria-label="Розмір тексту">
        {ZOOMS.map(([v, l]) => (
          <button key={v} className={"chip" + (z === v ? " on" : "")} aria-pressed={z === v} onClick={() => { setZ(v); setZoom(v); }}>{l}</button>
        ))}
      </div>
      <h2>Про дані</h2>
      <div className="card soft">
        <p style={{ margin: 0, fontSize: 14 }}>Інші користувачі твоїх записів не бачать. Ми їх не читаємо, хоча технічно доступ до бази маємо. У коло йдуть лише оцінки за темами, якими ти поділишся.</p>
      </div>
    </main>
  );
}
