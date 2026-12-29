import { localDay, plural, shortDay } from "../lib/dates";

const FACES = ["😞", "😕", "😐", "🙂", "😊"];
const DAYS = 30;

/** Перший день 30-денного вікна (сьогодні включно). */
export function monthStart(): string {
  const d = new Date();
  d.setDate(d.getDate() - (DAYS - 1));
  return localDay(d);
}

// Настрій за 30 днів: висота стовпчика = середній настрій дня, порожній день = крапка.
export default function MoodMonth({ rows, title = "Настрій за 30 днів" }: { rows: { day: string; mood: number }[]; title?: string }) {
  const days = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (DAYS - 1 - i));
    const key = localDay(d);
    const vals = rows.filter((r) => r.day === key).map((r) => r.mood);
    return { key, avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null };
  });
  const filled = days.flatMap((d) => (d.avg === null ? [] : [d.avg]));
  const avg = filled.length ? filled.reduce((a, b) => a + b, 0) / filled.length : 0;
  const face = filled.length ? FACES[Math.round(avg) - 1] : "—";
  const summary = `${filled.length} ${plural(filled.length, "день", "дні", "днів")} із записом з ${DAYS}, у середньому ${face}`;

  return (
    <div className="card month">
      <b>{title}</b>
      <div className="monthbars" role="img" aria-label={`${title}: ${summary}`}>
        {days.map((d) => <i key={d.key} className={d.avg === null ? "none" : ""} style={d.avg === null ? undefined : { height: `${(d.avg / 5) * 100}%` }} />)}
      </div>
      <div className="monthaxis"><span>{shortDay(days[0].key)}</span><span>сьогодні</span></div>
      <small>{summary}</small>
    </div>
  );
}
