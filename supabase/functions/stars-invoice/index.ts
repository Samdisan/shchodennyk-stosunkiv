import { createClient } from "npm:@supabase/supabase-js@2";

// Рахунок у Telegram Stars. Ціна береться тут, а не з клієнта.
const PRODUCTS: Record<string, { stars: number; title: string; description: string }> = {
  mood: { stars: 5, title: "Ще одна зміна настрою", description: "Одна зміна понад три безкоштовні за сьогодні: виправити запис або додати ще один. Разова покупка." },
  quiz: { stars: 25, title: "Анкета раніше", description: "Одне проходження анкети, не чекаючи двох тижнів. Разова покупка." },
  chapter: { stars: 15, title: "Глава без очікування", description: "Відкриває наступну главу «Книги» одразу. Разова покупка." },
  book: { stars: 100, title: "Уся «Книга» одразу", description: "Відкриває всі дев'ять глав без очікування. Разова покупка." },
};
const TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!TOKEN) return json({ error: "server_not_configured" }, 500);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: u } = await admin.auth.getUser(jwt);
  if (!u?.user) return json({ error: "not_authenticated" }, 401);

  let product = "";
  try { ({ product } = await req.json()); } catch { return json({ error: "bad_request" }, 400); }
  if (!Object.hasOwn(PRODUCTS, product)) return json({ error: "bad_product" }, 400);
  const p = PRODUCTS[product];
  if (product === "book") {
    const { data: own } = await admin.from("book_notes").select("key").eq("user_id", u.user.id).eq("key", "open:all").maybeSingle();
    if (own) return json({ error: "already_have" }, 409);
  }

  // старі неоплачені рахунки прибираємо
  await admin.from("purchases").delete().eq("user_id", u.user.id).eq("status", "pending")
    .lt("created_at", new Date(Date.now() - 864e5).toISOString());
  const { count } = await admin.from("purchases").select("id", { count: "exact", head: true }).eq("user_id", u.user.id).eq("status", "pending");
  if ((count ?? 0) >= 30) return json({ error: "too_many" }, 429);

  const { data: row, error } = await admin.from("purchases").insert({ user_id: u.user.id, product, stars: p.stars }).select("id").single();
  if (error || !row) return json({ error: "create_failed" }, 500);

  try {
    const r = await fetch(`https://api.telegram.org/bot${TOKEN}/createInvoiceLink`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: p.title, description: p.description, payload: row.id, provider_token: "", currency: "XTR", prices: [{ label: p.title, amount: p.stars }] }),
    });
    const j = await r.json();
    if (!j.ok) return json({ error: "telegram_refused" }, 502);
    return json({ id: row.id, link: j.result });
  } catch {
    return json({ error: "network" }, 502);
  }
});
