import { useRef, useState } from "react";
import { INTRO } from "../data/about";
import A11yToggle from "./A11yToggle";

const WHO = [
  ["💑", "У парі"], ["📍", "На відстані"], ["🎖️", "З військовим"],
  ["🌍", "З іноземцем"], ["👥", "Більш ніж удвох"], ["🌱", "Сам із собою"],
];
const WHAT = [
  ["🌙", "Щоденні записи", "настрій і близькість"],
  ["🧭", "Анкета", "довіра, розмови, побут"],
  ["📖", "Книга", "дев'ять глав про стосунки"],
  ["👥", "Кола", "ведіть разом із близькими"],
];

function Hero() {
  return (
    <svg className="hero" viewBox="0 0 240 150" role="img" aria-label="Два кола, що перетинаються, і серце посередині">
      <defs>
        <linearGradient id="hg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#b4467a" /><stop offset="1" stopColor="#e0795f" />
        </linearGradient>
      </defs>
      <circle className="blob b1" cx="96" cy="76" r="50" fill="url(#hg)" opacity=".9" />
      <circle className="blob b2" cx="146" cy="76" r="50" fill="#e0795f" opacity=".5" />
      <path className="beat" d="M121 94 C98 78 105 58 121 67 C137 58 144 78 121 94Z" fill="#fff" />
      <text className="rise r1" x="108" y="62" fontSize="13" fill="#b4467a">♥</text>
      <text className="rise r2" x="130" y="58" fontSize="10" fill="#e0795f">♥</text>
      <text className="rise r3" x="120" y="64" fontSize="8" fill="#b4467a">♥</text>
      <circle className="dot d1" cx="30" cy="36" r="5" fill="#b4467a" opacity=".5" />
      <circle className="dot d2" cx="212" cy="46" r="4" fill="#e0795f" opacity=".7" />
      <circle className="dot d3" cx="200" cy="124" r="6" fill="#b4467a" opacity=".35" />
      <circle className="dot d4" cx="40" cy="118" r="4" fill="#e0795f" opacity=".6" />
    </svg>
  );
}

export default function Intro({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const x0 = useRef<number | null>(null);
  const last = 2;
  const next = () => (i < last ? setI(i + 1) : onDone());
  const prev = () => setI(Math.max(0, i - 1));

  return (
    <main
      onTouchStart={(e) => { x0.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (x0.current === null) return;
        const dx = e.changedTouches[0].clientX - x0.current;
        x0.current = null;
        if (dx < -50) next(); else if (dx > 50) prev();
      }}
    >
      <div className="eyebrow">Щоденник Стосунків</div>

      <div className="slide" key={i}>
        {i === 0 && (<>
          <Hero />
          <h1 className="center">Тихе місце для записів про стосунки</h1>
          <p className="center sub">{INTRO.short}</p>
        </>)}

        {i === 1 && (<>
          <h1 className="center">Для кого</h1>
          <div className="whogrid">
            {WHO.map(([e, t], k) => (
              <div className="whochip" style={{ animationDelay: `${k * 70}ms` }} key={t}><span>{e}</span>{t}</div>
            ))}
          </div>
          <p className="center sub">І для тих, хто просто хоче розібратися в собі.</p>
        </>)}

        {i === 2 && (<>
          <h1 className="center">Що всередині</h1>
          <div className="whatlist">
            {WHAT.map(([e, t, s], k) => (
              <div className="whatrow" style={{ animationDelay: `${k * 90}ms` }} key={t}>
                <span className="ico" aria-hidden="true">{e}</span>
                <span><b>{t}</b><small>{s}</small></span>
              </div>
            ))}
          </div>
          <p className="center"><span className="badge">🔒 Приватне. Тільки для 18+</span></p>
        </>)}
      </div>

      <div className="dots" aria-hidden="true">
        {[0, 1, 2].map((k) => <i key={k} className={k === i ? "on" : ""} onClick={() => setI(k)} />)}
      </div>
      <button className="primary" style={{ marginTop: 10 }} onClick={next}>{i < last ? "Далі" : "Почати"}</button>
      {i === 0 && <A11yToggle />}
    </main>
  );
}
