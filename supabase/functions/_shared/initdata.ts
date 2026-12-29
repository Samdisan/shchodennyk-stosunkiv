export interface TelegramUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

export interface VerifiedInitData {
  user: TelegramUser;
  authDate: number;
  startParam?: string;
}

const enc = new TextEncoder();

async function hmac(key: ArrayBuffer | Uint8Array, data: string): Promise<ArrayBuffer> {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", k, enc.encode(data));
}

function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export class InitDataError extends Error {}

export async function verifyInitData(
  initData: string,
  botToken: string,
  maxAgeSec = 86400,
  now = Math.floor(Date.now() / 1000),
): Promise<VerifiedInitData> {
  if (!initData || initData.length > 4096) throw new InitDataError("bad_init_data");
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) throw new InitDataError("no_hash");
  params.delete("hash");

  const checkString = [...params.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");

  const secret = await hmac(enc.encode("WebAppData"), botToken);
  const expected = toHex(await hmac(secret, checkString));
  if (!safeEqual(expected, hash.toLowerCase())) throw new InitDataError("bad_signature");

  const authDate = Number(params.get("auth_date"));
  if (!Number.isFinite(authDate) || authDate <= 0) throw new InitDataError("bad_auth_date");
  if (now - authDate > maxAgeSec) throw new InitDataError("expired");
  if (authDate - now > 300) throw new InitDataError("from_future");

  let user: TelegramUser;
  try {
    user = JSON.parse(params.get("user") ?? "");
  } catch {
    throw new InitDataError("no_user");
  }
  if (!user || typeof user.id !== "number") throw new InitDataError("no_user");

  return { user, authDate, startParam: params.get("start_param") ?? undefined };
}

export async function derivePassword(serviceKey: string, telegramId: number): Promise<string> {
  return toHex(await hmac(enc.encode(serviceKey), `tg-login:${telegramId}`));
}
