/**
 * Link-rot / stock-out / commission checker (ARCHITECTURE §5 Loop 4, §9.3).
 * `classifyResponse` is pure; `checkRoute` performs the network call.
 */
import type { AffiliateRoute, RouteHealth } from "@/domains/catalog/types";

const OOS_MARKERS = [/stok habis/i, /sold out/i, /produk tidak tersedia/i, /barang tidak tersedia/i, /out of stock/i, /habis terjual/i];
const XTRA_DROPPED_MARKERS = [/komisi xtra tidak tersedia/i];

export interface HealthResult {
  health: RouteHealth;
  httpStatus?: number;
  detail: string;
  /** False when the check was inconclusive (bot protection, rate limit, timeout). */
  conclusive: boolean;
}

export function classifyResponse(status: number, bodySnippet: string, network: AffiliateRoute["network"]): HealthResult {
  if (status === 404 || status === 410) return { health: "dead", httpStatus: status, detail: `HTTP ${status}`, conclusive: true };
  if (status === 403 || status === 429 || status === 503) {
    return { health: "healthy", httpStatus: status, detail: `HTTP ${status} (diblokir proteksi bot, dicek ulang besok)`, conclusive: false };
  }
  if (status >= 500) return { health: "healthy", httpStatus: status, detail: `HTTP ${status} (gangguan sementara)`, conclusive: false };
  if (status >= 200 && status < 400) {
    if (OOS_MARKERS.some((r) => r.test(bodySnippet))) return { health: "oos", httpStatus: status, detail: "Penanda stok habis ditemukan", conclusive: true };
    if (network === "shopee_xtra" && XTRA_DROPPED_MARKERS.some((r) => r.test(bodySnippet))) {
      return { health: "xtra_dropped", httpStatus: status, detail: "Tag Komisi XTRA hilang", conclusive: true };
    }
    return { health: "healthy", httpStatus: status, detail: "OK", conclusive: true };
  }
  return { health: "healthy", httpStatus: status, detail: `HTTP ${status}`, conclusive: false };
}

export async function checkRoute(route: AffiliateRoute, timeoutMs = 8000): Promise<HealthResult> {
  try {
    const res = await fetch(route.url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "user-agent": "GeromballPicksLinkHealth/1.0 (+https://picks.geromball.com/about)", "accept-language": "id-ID,id;q=0.9" },
    });
    const reader = res.body?.getReader();
    let snippet = "";
    if (reader) {
      const decoder = new TextDecoder();
      while (snippet.length < 200_000) {
        const { done, value } = await reader.read();
        if (done) break;
        snippet += decoder.decode(value, { stream: true });
      }
      await reader.cancel().catch(() => undefined);
    }
    return classifyResponse(res.status, snippet, route.network);
  } catch (err) {
    const e = err as Error & { cause?: { code?: string } };
    if (e.cause?.code === "ENOTFOUND") return { health: "dead", detail: "Domain tidak ditemukan", conclusive: true };
    return { health: "healthy", detail: `Gagal dicek: ${e.name}`, conclusive: false };
  }
}
