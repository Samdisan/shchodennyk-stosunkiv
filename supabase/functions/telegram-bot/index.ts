import { createClient } from "npm:@supabase/supabase-js@2";

const APP_URL = "https://shchodennyk-stosunkiv-app.pages.dev";
const HOOK_URL = "https://gdpgiwafbdrxsukbgrxp.supabase.co/functions/v1/telegram-bot";
const TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "";
const API = `https://api.telegram.org/bot${TOKEN}`;
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

// Тексти ті самі по змісту, що й слайди привітання в застосунку (src/screens/Intro.tsx).
const LEAD = "Тихе місце для записів про стосунки. Записуй, як ти почуваєшся, і з часом бачи, що в них насправді відбувається.";
const WHO = "💑 У парі  ·  📍 На відстані  ·  🎖️ З військовим  ·  🌍 З іноземцем  ·  👥 Більш ніж удвох  ·  🌱 Сам із собою";
const WHAT = "🌙 Щоденні записи  ·  🧭 Анкета  ·  📖 Книга  ·  👥 Кола";
const ADULTS = "🔒 Приватне. Тільки для 18+.";
const NAMES: Record<string, string> = { mood: "зміна настрою", quiz: "анкета раніше", chapter: "глава без очікування", book: "уся книга" };
const KINDS: Record<string, string> = { "книга": "book", "анкета": "quiz", "настрій": "mood" };
const KIND_UA: Record<string, string> = { book: "книга", quiz: "анкета", mood: "настрій (5 змін)" };
const CODE_LINK = "https://t.me/lovediaryuabot/Diary?startapp=c_";

async function sha256hex(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function tg(method: string, body: unknown) {
  try {
    const r = await fetch(`${API}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = await r.json();
    return { ok: !!j.ok, description: j.description ?? null };
  } catch (_e) {
    return { ok: false, description: "network_error" };
  }
}

const openKeyboard = {
  inline_keyboard: [[{ text: "📖 Відкрити щоденник", web_app: { url: APP_URL } }]],
};

const WELCOME = `💞 «Щоденник Стосунків»\n\n${LEAD}\n\nДля кого:\n${WHO}\n\nЩо всередині:\n${WHAT}\n\n${ADULTS}`;
const HELP = `${LEAD}\n\n/start — відкрити щоденник\n/paysupport — питання щодо оплати\n/refund — повернути зірки за невикористане\n/terms — умови покупок\n/help — ця підказка`;
const TERMS = "Умови покупок\n\nБезкоштовно: щодня новий запис настрою і три його зміни (виправити або додати ще один), анкета раз на два тижні, наступна глава через добу після попередньої.\n\nЗа зірки, разово й без підписки: ще одна зміна настрою за день (5 ⭐), анкета раніше (25 ⭐), глава без очікування (15 ⭐), уся «Книга» одразу (100 ⭐). Глава й «Книга» відкриваються відразу після оплати, тож вважаються використаними. Доступ отримує лише той, хто платить.\n\nЄ код доступу? Введи його в застосунку: «Ще» → «Є код?». Код одноразовий, на гроші чи зірки не міняється.\n\nПоки покупку не використано, зірки повертає команда /refund. Якщо вже використано й щось пішло не так, напиши /paysupport.\n\nЯкщо видалити свої дані в застосунку, невикористані покупки зникнуть, тож спершу поверни зірки.";
const PAYSUPPORT = "Невикористані покупки повертає команда /refund, одразу й без питань.\n\nІнша проблема з оплатою? Напиши одним повідомленням /paysupport і далі, що сталося. Я передам це команді разом із твоїм Telegram ID.";
// Опис бота (≤ 512 символів) і короткий опис (≤ 120).
const DESCRIPTION = `Тихе місце для записів про стосунки.\n\n${WHO}\n\n${WHAT}\n\n${ADULTS}`;
const SHORT = "Тихий щоденник про стосунки для однієї людини або кола. 18+";

async function userOf(tgId: number): Promise<string | null> {
  const { data } = await db.from("identities").select("user_id").eq("provider", "telegram").eq("provider_user_id", String(tgId)).maybeSingle();
  return data?.user_id ?? null;
}

const UUID = /^[0-9a-f-]{36}$/;

// Telegram чекає відповідь не довше 10 секунд
async function preCheckout(q: any) {
  let ok = false;
  if (q.currency === "XTR" && UUID.test(q.invoice_payload ?? "")) {
    const [uid, p] = await Promise.all([
      userOf(q.from.id),
      db.from("purchases").select("user_id, stars, status").eq("id", q.invoice_payload).maybeSingle(),
    ]);
    ok = !!uid && p.data?.user_id === uid && p.data.stars === q.total_amount && p.data.status === "pending";
  }
  await tg("answerPreCheckoutQuery", ok
    ? { pre_checkout_query_id: q.id, ok: true }
    : { pre_checkout_query_id: q.id, ok: false, error_message: "Рахунок застарів. Відкрий щоденник і спробуй ще раз." });
}

/** true, якщо платіж зараховано або повернено; false — нехай Telegram надішле оновлення ще раз. */
async function paid(msg: any): Promise<boolean> {
  const s = msg.successful_payment;
  const charge = s.telegram_payment_charge_id;
  const seen = await db.from("purchases").select("id").eq("charge_id", charge).maybeSingle();
  if (seen.error) return false;
  if (seen.data) return true;
  if (UUID.test(s.invoice_payload ?? "")) {
    const { data, error } = await db.from("purchases")
      .update({ status: "paid", charge_id: charge, paid_at: new Date().toISOString() })
      .eq("id", s.invoice_payload).eq("status", "pending").select("id");
    if (error) return false;
    if (data?.length) return true;
  }
  // рахунка вже нема (наприклад, акаунт видалено): зірки назад
  const r = await tg("refundStarPayment", { user_id: msg.from.id, telegram_payment_charge_id: charge });
  if (r.ok) await tg("sendMessage", { chat_id: msg.chat.id, text: "Не вдалося зарахувати покупку, тож зірки повернуто." });
  return r.ok || /ALREADY_REFUNDED/.test(r.description ?? "");
}

async function refundRow(row: { id: string; charge_id: string; status: string }, tgId: number): Promise<boolean> {
  const { data } = await db.from("purchases").update({ status: "refunded" }).eq("id", row.id).eq("status", row.status).select("id");
  if (!data?.length) return false;
  const r = await tg("refundStarPayment", { user_id: tgId, telegram_payment_charge_id: row.charge_id });
  if (r.ok || /ALREADY_REFUNDED/.test(r.description ?? "")) return true;
  await db.from("purchases").update({ status: row.status }).eq("id", row.id);
  return false;
}

async function selfRefund(tgId: number): Promise<string> {
  const uid = await userOf(tgId);
  const { data } = uid
    ? await db.from("purchases").select("id, charge_id, status, stars").eq("user_id", uid).eq("status", "paid").eq("source", "stars")
    : { data: [] };
  if (!data?.length) return "Невикористаних покупок нема. Якщо щось не так із використаною, напиши /paysupport і далі, що сталося.";
  let sum = 0;
  for (const p of data) if (await refundRow(p, tgId)) sum += p.stars;
  return sum ? `Повернуто ${sum} ⭐.` : "Не вдалося повернути зірки. Напиши /paysupport і далі, що сталося.";
}

async function admins(): Promise<string[]> {
  const { data } = await db.from("bot_admins").select("tg_id");
  return (data ?? []).map((a) => a.tg_id as string);
}

async function support(from: any, text: string): Promise<string> {
  const uid = await userOf(from.id);
  const { data } = uid
    ? await db.from("purchases").select("id, product, stars, status, created_at").eq("user_id", uid).eq("source", "stars").neq("status", "pending").order("created_at", { ascending: false }).limit(5)
    : { data: [] };
  const list = (data ?? []).map((p) => `${NAMES[p.product]}, ${p.stars} ⭐, ${p.status}, ${String(p.created_at).slice(0, 10)}\n/refund ${p.id}`).join("\n\n") || "покупок нема";
  let sent = false;
  for (const a of await admins()) {
    const r = await tg("sendMessage", { chat_id: a, text: `💳 Звернення щодо оплати\nTelegram ID: ${from.id}${from.username ? ` (@${from.username})` : ""}\n\n${text.slice(0, 2000)}\n\nОстанні покупки:\n${list}` });
    sent ||= r.ok;
  }
  return sent ? "Передав команді. Відповідь прийде сюди або особистим повідомленням." : "Не вдалося передати. Спробуй ще раз трохи згодом.";
}

async function adminRefund(id: string): Promise<string> {
  const { data: p } = await db.from("purchases").select("id, user_id, charge_id, status, stars, product, used_for").eq("id", id).maybeSingle();
  if (!p || !p.charge_id || !["paid", "used"].includes(p.status)) return "Такої оплаченої покупки нема або її вже повернуто.";
  const { data: i } = await db.from("identities").select("provider_user_id").eq("provider", "telegram").eq("user_id", p.user_id).maybeSingle();
  if (!i) return "Не знайшов покупця.";
  const ok = await refundRow(p, Number(i.provider_user_id));
  // повернули зірки за вже відкрите: доступ закривається
  if (ok && p.status === "used" && ["book", "chapter"].includes(p.product)) {
    await db.from("book_notes").delete().eq("user_id", p.user_id).eq("key", `open:${p.used_for}`);
  }
  if (ok) await tg("sendMessage", { chat_id: i.provider_user_id, text: `Тобі повернуто ${p.stars} ⭐.` });
  return ok ? `Повернуто ${p.stars} ⭐.` : "Telegram не прийняв повернення.";
}

// --- коди доступу, лише для адміністратора
const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 знаки без схожих 0/O та 1/I
const newCode = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => ABC[b % 32]).join("");
const pretty = (c: string) => `${c.slice(0, 4)}-${c.slice(4)}`;

async function makeCodes(arg: string): Promise<string> {
  const [kind = "", num = "1", ...rest] = arg.split(/\s+/).filter(Boolean);
  const product = KINDS[kind.toLowerCase()];
  const n = Number(num);
  if (!product || !Number.isInteger(n) || n < 1 || n > 30) {
    return "Напиши так: /code книга 10 тестові пари\n\nВиди: книга, анкета, настрій (5 змін). За раз до 30 кодів. Мітка в кінці необов'язкова.\n\n/codes — скільки використано\n/cancel КОД — скасувати";
  }
  const label = rest.join(" ").slice(0, 60);
  const codes = Array.from({ length: n }, newCode);
  const { error } = await db.from("access_codes").insert(codes.map((code) => ({ code, product, label })));
  if (error) return "Не вдалося створити коди. Спробуй ще раз.";
  return `Коди: ${KIND_UA[product]}${label ? `, «${label}»` : ""}. Кожен спрацює один раз.\n\n${codes.map((c) => `${pretty(c)}\n${CODE_LINK}${c}`).join("\n\n")}`;
}

async function listCodes(): Promise<string> {
  const { data, error } = await db.from("access_codes").select("product, label, used_at, revoked_at").limit(1000);
  if (error) return "Не вдалося прочитати коди.";
  if (!data?.length) return "Кодів ще нема. Створити: /code книга 10";
  const g: Record<string, number[]> = {};
  for (const c of data) {
    const t = (g[`${KIND_UA[c.product]}${c.label ? `, «${c.label}»` : ""}`] ??= [0, 0, 0]);
    t[c.used_at ? 0 : c.revoked_at ? 2 : 1]++;
  }
  return Object.entries(g).map(([k, t]) => `${k}: використано ${t[0]}, вільних ${t[1]}${t[2] ? `, скасовано ${t[2]}` : ""}`).join("\n").slice(0, 4000);
}

async function cancelCode(arg: string): Promise<string> {
  const code = arg.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const { data } = await db.from("access_codes").update({ revoked_at: new Date().toISOString() }).eq("code", code).is("used_at", null).is("revoked_at", null).select("code");
  return data?.length ? `Код ${pretty(code)} скасовано.` : "Такого вільного коду нема: його вже використано, скасовано або в ньому помилка.";
}

Deno.serve(async (req) => {
  if (!TOKEN) return new Response("not_configured", { status: 500 });
  const secret = await sha256hex(TOKEN + ":webhook");
  const url = new URL(req.url);

  // Одноразове налаштування: вебхук, кнопка меню, команди, опис. Ідемпотентне, значення зафіксовані.
  if (req.method === "GET" && url.searchParams.get("setup") === "1") {
    const results = {
      payments: true,
      description_length: DESCRIPTION.length,
      webhook: await tg("setWebhook", {
        url: HOOK_URL,
        secret_token: secret,
        allowed_updates: ["message", "pre_checkout_query"],
      }),
      menu_button: await tg("setChatMenuButton", {
        menu_button: { type: "web_app", text: "Щоденник", web_app: { url: APP_URL } },
      }),
      commands: await tg("setMyCommands", {
        commands: [
          { command: "start", description: "Відкрити щоденник" },
          { command: "paysupport", description: "Питання щодо оплати" },
          { command: "refund", description: "Повернути зірки за невикористане" },
          { command: "terms", description: "Умови покупок" },
          { command: "help", description: "Підказка" },
        ],
      }),
      description: await tg("setMyDescription", { description: DESCRIPTION }),
      short_description: await tg("setMyShortDescription", { short_description: SHORT }),
    };
    return new Response(JSON.stringify(results, null, 2), {
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  if (req.method !== "POST") return new Response("ok");
  if (req.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return new Response("forbidden", { status: 403 });
  }

  let update: any;
  try {
    update = await req.json();
  } catch (_e) {
    return new Response("bad_request", { status: 400 });
  }

  if (update?.pre_checkout_query) {
    await preCheckout(update.pre_checkout_query);
    return new Response("ok");
  }

  const msg = update?.message;
  if (msg?.successful_payment) {
    return (await paid(msg)) ? new Response("ok") : new Response("retry", { status: 500 });
  }
  if (msg?.refunded_payment) return new Response("ok");
  if (msg?.chat?.id && msg.chat.type === "private") {
    const raw = String(msg.text ?? "").trim();
    const m = raw.match(/^\/([a-z_]+)(?:@\w+)?\s*([\s\S]*)$/i);
    const cmd = m?.[1].toLowerCase() ?? "";
    const arg = m?.[2].trim() ?? "";
    let text = WELCOME;
    let open = true;
    if (cmd === "help") text = HELP;
    else if (cmd === "terms") text = TERMS;
    else if (cmd === "paysupport") { text = arg ? await support(msg.from, arg) : PAYSUPPORT; open = false; }
    else if (cmd === "refund") {
      open = false;
      text = UUID.test(arg) && (await admins()).includes(String(msg.from.id)) ? await adminRefund(arg) : await selfRefund(msg.from.id);
    }
    else if (["code", "codes", "cancel"].includes(cmd) && (await admins()).includes(String(msg.from.id))) {
      open = false;
      text = cmd === "code" ? await makeCodes(arg) : cmd === "codes" ? await listCodes() : await cancelCode(arg);
    }
    await tg("sendMessage", { chat_id: msg.chat.id, text, link_preview_options: { is_disabled: true }, ...(open ? { reply_markup: openKeyboard } : {}) });
  }
  return new Response("ok");
});
