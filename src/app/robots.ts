import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/layout";

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/go/", "/api/", "/admin/"] }],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
