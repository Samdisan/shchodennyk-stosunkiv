// Тонка обгортка над Telegram WebApp. Поза Telegram повертає null.
interface TgWebApp {
  initData: string;
  ready(): void;
  expand(): void;
  themeParams: Record<string, string>;
  initDataUnsafe?: { start_param?: string };
  openTelegramLink?(url: string): void;
  BackButton?: { show(): void; hide(): void; onClick(cb: () => void): void; offClick(cb: () => void): void };
}

export function getTelegram(): TgWebApp | null {
  const tg = (window as unknown as { Telegram?: { WebApp?: TgWebApp } }).Telegram?.WebApp;
  return tg && tg.initData ? tg : null;
}
