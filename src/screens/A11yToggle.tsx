import { useState } from "react";
import { getA11y, setA11y } from "../lib/a11y";

export default function A11yToggle() {
  const [on, setOn] = useState(getA11y());
  return (
    <button type="button" className="a11ybtn" role="switch" aria-checked={on} onClick={() => { setA11y(!on); setOn(!on); }}>
      <span aria-hidden="true">{on ? "☑" : "☐"}</span> Режим доступності
    </button>
  );
}
