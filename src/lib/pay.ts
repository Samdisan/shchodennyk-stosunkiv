import { supabase } from "./supabase";
import { getTelegram } from "./telegram";

// Ціни лише для показу: справжню суму рахунку ставить сервер (функція stars-invoice).
export const PRICES = { mood: 5, quiz: 25, chapter: 15, book: 100 } as const;
export type Product = keyof typeof PRICES;

/** Чи є оплачена, але ще не використана покупка. */
export async function hasCredit(p: Product): Promise<boolean> {
  const { data, error } = await supabase.from("purchases").select("id").eq("product", p).eq("status", "paid").limit(1);
  if (error) throw new Error(error.message);
  return !!data?.length;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Повертає null після зарахованої оплати, "" якщо людина передумала, або текст помилки. */
export async function buy(p: Product): Promise<string | null> {
  const tg = getTelegram();
  if (!tg?.openInvoice) return "Онови Telegram: ця версія не вміє платити зірками.";
  const { data, error } = await supabase.functions.invoke("stars-invoice", { body: { product: p } });
  if (error && (error as { context?: Response }).context?.status === 409) return null; // уже відкрито раніше
  if (error || !data?.link) return "Не вдалося створити рахунок. Спробуй ще раз.";
  const status = await new Promise<string>((res) => tg.openInvoice!(data.link as string, res));
  if (status === "cancelled") return "";
  if (status === "failed") return "Оплата не пройшла. Зірки не списано.";
  // про оплату нам каже бот, це може зайняти кілька секунд
  for (let k = 0; k < 12; k++) {
    const q = await supabase.from("purchases").select("status").eq("id", data.id as string).maybeSingle();
    if (q.data && q.data.status !== "pending") return null;
    await sleep(1000);
  }
  return "Оплата ще обробляється. Зайди сюди за хвилину: покупка нікуди не дінеться.";
}
