import { createClient } from "npm:@supabase/supabase-js@2";
import { derivePassword, InitDataError, verifyInitData } from "../_shared/initdata.ts";

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const url = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  if (!botToken) return json({ error: "server_not_configured" }, 500);

  let initData = "";
  try {
    ({ initData } = await req.json());
  } catch {
    return json({ error: "bad_request" }, 400);
  }

  let verified;
  try {
    verified = await verifyInitData(initData, botToken);
  } catch (e) {
    if (e instanceof InitDataError) return json({ error: e.message }, 401);
    return json({ error: "internal" }, 500);
  }

  const tg = verified.user;
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  const password = await derivePassword(serviceKey, tg.id);
  const email = `tg_${tg.id}@telegram.invalid`;

  const { data: existing } = await admin
    .from("identities")
    .select("user_id")
    .eq("provider", "telegram")
    .eq("provider_user_id", String(tg.id))
    .maybeSingle();

  let isNew = false;
  if (!existing) {
    const { data: created, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error || !created.user) return json({ error: "create_failed" }, 500);
    const uid = created.user.id;
    const name = [tg.first_name, tg.last_name].filter(Boolean).join(" ");
    const lang = tg.language_code === "en" ? "en" : "uk";
    const p = await admin.from("profiles").insert({ id: uid, display_name: name, language: lang });
    const i = await admin
      .from("identities")
      .insert({ user_id: uid, provider: "telegram", provider_user_id: String(tg.id) });
    if (p.error || i.error) {
      await admin.auth.admin.deleteUser(uid);
      return json({ error: "create_failed" }, 500);
    }
    isNew = true;
  }

  const client = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data: s, error: signErr } = await client.auth.signInWithPassword({ email, password });
  if (signErr || !s.session) return json({ error: "sign_in_failed" }, 500);

  return json({
    is_new: isNew,
    start_param: verified.startParam ?? null,
    session: {
      access_token: s.session.access_token,
      refresh_token: s.session.refresh_token,
      expires_at: s.session.expires_at,
    },
  });
});
