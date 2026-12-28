// Посилання на міні-застосунок: t.me/<бот>/<коротка назва з BotFather>. Запрошення додає ?startapp=<код>
export const BOT_USERNAME = "lovediaryuabot";
export const APP_SHORT_NAME = "Diary";
export const inviteLink = (token: string) => `https://t.me/${BOT_USERNAME}/${APP_SHORT_NAME}?startapp=${token}`;
