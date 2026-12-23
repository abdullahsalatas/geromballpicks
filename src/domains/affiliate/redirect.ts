/**
 * /go/[slug] destination resolution. Destinations are NEVER taken from the request — only from the
 * catalog/DB — and the final URL must sit on an allowlisted host (no open redirect, ARCHITECTURE §4/§9.3).
 */
import type { AffiliateRoute, Network } from "@/domains/catalog/types";

export const ALLOWED_REDIRECT_HOSTS: ReadonlySet<string> = new Set([
  // Marketplaces & networks
  "shopee.co.id",
  "www.tokopedia.com",
  "tokopedia.com",
  "www.tiktok.com",
  "www.zalora.co.id",
  "www.blibli.com",
  // Owned
  "pitchboy.id",
  // Direct brand stores
  "www.hydroflask.com",
  "www.garmin.co.id",
  "ortuseight.com",
  "www.decathlon.co.id",
  "kintakun.com",
  "euodia.id",
  "www.muji.com",
  "zinus.co.id",
  "www.informa.co.id",
  "www.uniqlo.com",
  "sepatucompass.com",
  "levi.co.id",
  "erigostore.co.id",
  "store.sony.co.id",
  "www.keychron.com",
  "bellroy.com",
  "www.logitech.com",
]);

export function isAllowedDestination(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  return url.protocol === "https:" && url.username === "" && url.password === "" && ALLOWED_REDIRECT_HOSTS.has(url.hostname);
}

export interface Attribution {
  clickId: string;
  ref?: string;
  src?: string;
  cat?: string;
  clip?: string;
}

/** SubID parameter names per network (affiliate templates). */
const SUBID_PARAMS: Record<Network, { s1: string; s2: string; s3: string }> = {
  shopee_xtra: { s1: "sub_id1", s2: "sub_id2", s3: "sub_id3" },
  shopee_standard: { s1: "sub_id1", s2: "sub_id2", s3: "sub_id3" },
  tokopedia: { s1: "utm_source", s2: "utm_campaign", s3: "utm_content" },
  tiktok_shop: { s1: "utm_source", s2: "utm_campaign", s3: "utm_content" },
  involve_asia: { s1: "aff_sub", s2: "aff_sub2", s3: "aff_sub3" },
  direct_brand: { s1: "utm_source", s2: "utm_campaign", s3: "utm_content" },
  pitch_boy: { s1: "utm_source", s2: "utm_campaign", s3: "utm_content" },
};

/** Build the outbound URL with SubIDs. Throws if the stored destination is not allowlisted. */
export function buildDestination(route: AffiliateRoute, attr: Attribution): URL {
  if (!isAllowedDestination(route.url)) {
    throw new Error(`Destination host not allowlisted for ${route.network}`);
  }
  const url = new URL(route.url);
  const p = SUBID_PARAMS[route.network];
  url.searchParams.set(p.s1, "geromball");
  url.searchParams.set(p.s2, [attr.ref ?? "picks", attr.src].filter(Boolean).join("-").slice(0, 64));
  url.searchParams.set(p.s3, attr.clickId);
  if (route.network === "pitch_boy" || route.network === "direct_brand") {
    url.searchParams.set("utm_medium", "affiliate");
  }
  return url;
}
