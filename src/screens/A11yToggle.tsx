import { useState } from "react";
import { getA11y, getTheme, setA11y, setTheme } from "../lib/a11y";

export default function A11yToggle() {
  const [on, setOn] = useState(getA11y());
  const [theme, setT] = useState(getTheme());
  return (
    <>
    <button type="button" className="a11ybtn" role="switch" aria-checked={on} onClick={() => { setA11y(!on); setOn(!on); }}>
      <span aria-hidden="true">{on ? "☑" : "☐"}</span> Режим доступності
    </button>
    {on && (
      <div className="row" role="group" aria-label="Фон у режимі доступності">
        {([["light", "Світлий"], ["dark", "Темний"]] as const).map(([v, l]) => (
          <button type="button" key={v} className={"chip" + (theme === v ? " on" : "")} aria-pressed={theme === v} onClick={() => { setTheme(v); setT(v); }}>{l}</button>
        ))}
      </div>
    )}
    </>
  );
}
