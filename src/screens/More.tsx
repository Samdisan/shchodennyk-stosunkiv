import { APP_VERSION } from "../data/changelog";
import type { Tab } from "./Home";

export default function More({ onNav }: { onNav: (t: Tab) => void }) {
  return (
    <main>
      <div className="eyebrow">Меню</div>
      <h1>Ще</h1>
      <button className="card action" onClick={() => onNav("about")}>
        <span className="ico">✨</span>
        <span className="grow"><b>Що нового</b><small>Версія {APP_VERSION} та історія змін</small></span>
        <span className="go">›</span>
      </button>
      <button className="card action" onClick={() => onNav("home")}>
        <span className="ico">🏠</span>
        <span className="grow"><b>Усі розділи</b><small>Що вже є і що буде далі</small></span>
        <span className="go">›</span>
      </button>
      <h2>Про дані</h2>
      <div className="card soft">
        <p style={{ margin: 0 }}>Записи бачиш лише ти. Спільним запис стає тільки після твоєї дії. Видалення даних у вигляді кнопки додамо в одному з наступних релізів.</p>
      </div>
    </main>
  );
}
