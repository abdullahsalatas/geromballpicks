import "server-only";
import { env } from "@/lib/env";
import { log } from "@/lib/log";

/** Fire a Telegram ops alert. No-op (returns false) when the bot is not configured. */
export async function sendTelegramAlert(text: string): Promise<boolean> {
  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chat } = env();
  if (!token || !chat) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: text.slice(0, 3900), disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) log("warn", "telegram.send_failed", { status: res.status });
    return res.ok;
  } catch (err) {
    log("warn", "telegram.unreachable", { error: (err as Error).message });
    return false;
  }
}
