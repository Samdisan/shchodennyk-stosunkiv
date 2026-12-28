import { useEffect, useRef } from "react";

// Екрани з внутрішніми кроками перехоплюють системну кнопку «Назад» Telegram.
const stack: { current: () => void }[] = [];

export function runBack(): boolean {
  const top = stack[stack.length - 1];
  if (!top) return false;
  top.current();
  return true;
}

export function useBack(active: boolean, fn: () => void) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!active) return;
    stack.push(ref);
    return () => { stack.splice(stack.indexOf(ref), 1); };
  }, [active]);
}
