/**
 * Revenue-Maximizing Affiliate Route Optimizer (ARCHITECTURE.md §5.6).
 * Pure functions: given a price and candidate routes, compute Net Expected Payout per Order (IDR),
 * rank healthy routes, choose primary + fallback, and flag cap traps.
 */
import type { AffiliateRoute, Network, RouteHealth } from "@/domains/catalog/types";

/** Platform caps (IDR per order) — Indonesia 2026 affiliate economics. */
export const CAPS = {
  shopeeBase: 10_000,
  shopeePartnerBase: 50_000,
  tokopedia: 20_000,
} as const;

/** Above this price, a capped route is considered a likely cap trap. */
export const CAP_TRAP_PRICE_IDR = 200_000;
/** A cap trap is flagged when the capped route loses more than this share of the best uncapped yield. */
export const CAP_TRAP_LOSS_RATIO = 0.4;

export interface RouteQuote {
  route: AffiliateRoute;
  payoutIdr: number;
  /** Effective yield = payout / price. */
  yieldRate: number;
  capped: boolean;
  /** Human-readable formula for the admin optimizer table. */
  formula: string;
}

export interface CapTrap {
  network: Network;
  payoutIdr: number;
  bestNetwork: Network;
  bestPayoutIdr: number;
  lossIdr: number;
  message: string;
}

export interface OptimizerResult {
  quotes: RouteQuote[];
  primary: RouteQuote | null;
  fallback: RouteQuote | null;
  capTraps: CapTrap[];
}

const pct = (r: number) => `${Math.round(r * 1000) / 10}%`;
export const formatIdr = (n: number) => `Rp${Math.round(n).toLocaleString("id-ID")}`;

export function quoteRoute(priceIdr: number, route: AffiliateRoute): RouteQuote {
  const price = Math.max(0, priceIdr);
  let payout: number;
  let capped = false;
  let formula: string;

  switch (route.network) {
    case "shopee_xtra": {
      const cap = route.capIdr ?? CAPS.shopeeBase;
      const base = Math.min(price * route.rate, cap);
      capped = price * route.rate > cap;
      const xtra = price * (route.xtraRate ?? 0);
      payout = xtra + base;
      formula = `XTRA ${pct(route.xtraRate ?? 0)} + base ${pct(route.rate)} (maks ${formatIdr(cap)})`;
      break;
    }
    case "shopee_standard":
    case "tokopedia": {
      const cap = route.capIdr ?? (route.network === "tokopedia" ? CAPS.tokopedia : CAPS.shopeeBase);
      capped = price * route.rate > cap;
      payout = Math.min(price * route.rate, cap);
      formula = `${pct(route.rate)} (maks ${formatIdr(cap)})`;
      break;
    }
    case "pitch_boy":
      payout = price * route.rate;
      formula = `Margin owned ${pct(route.rate)}`;
      break;
    default:
      payout = price * route.rate;
      formula = `${pct(route.rate)} tanpa batas`;
  }

  const rounded = Math.round(payout);
  return { route, payoutIdr: rounded, yieldRate: price > 0 ? rounded / price : 0, capped, formula };
}

const isUsable = (health: RouteHealth) => health === "healthy";

/**
 * Rank routes by payout. `healthOverrides` comes from the link-health monitor (keyed by network)
 * so /go fails over immediately when a route is dead, out of stock, or lost its XTRA tag.
 */
export function optimizeRoutes(
  priceIdr: number,
  routes: readonly AffiliateRoute[],
  healthOverrides: Partial<Record<Network, RouteHealth>> = {},
): OptimizerResult {
  const effective = routes.map((r) => ({ ...r, health: healthOverrides[r.network] ?? r.health }));
  const quotes = effective
    .map((r) => quoteRoute(priceIdr, r))
    .sort((a, b) => b.payoutIdr - a.payoutIdr || priority(a.route.network) - priority(b.route.network));

  const usable = quotes.filter((qt) => isUsable(qt.route.health));
  const primary = usable[0] ?? null;
  const fallback = usable[1] ?? null;

  const capTraps: CapTrap[] = [];
  const bestUncapped = usable.find((qt) => !qt.capped) ?? null;
  if (priceIdr > CAP_TRAP_PRICE_IDR && bestUncapped) {
    for (const qt of quotes) {
      if (!qt.capped || qt === bestUncapped) continue;
      const loss = bestUncapped.payoutIdr - qt.payoutIdr;
      if (bestUncapped.payoutIdr > 0 && loss / bestUncapped.payoutIdr > CAP_TRAP_LOSS_RATIO) {
        capTraps.push({
          network: qt.route.network,
          payoutIdr: qt.payoutIdr,
          bestNetwork: bestUncapped.route.network,
          bestPayoutIdr: bestUncapped.payoutIdr,
          lossIdr: loss,
          message: `${qt.route.label} dibatasi ${formatIdr(qt.payoutIdr)} per order (${pct(qt.yieldRate)}). Lewat ${bestUncapped.route.label} dapat ${formatIdr(bestUncapped.payoutIdr)} (+${formatIdr(loss)}).`,
        });
      }
    }
  }

  return { quotes, primary, fallback, capTraps };
}

/** Tie-break order from ARCHITECTURE.md §4 when payouts are equal. */
const PRIORITY: Network[] = ["pitch_boy", "direct_brand", "tiktok_shop", "shopee_xtra", "involve_asia", "tokopedia", "shopee_standard"];
function priority(n: Network) {
  return PRIORITY.indexOf(n);
}
