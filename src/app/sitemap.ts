import type { MetadataRoute } from "next";
import { getAllProducts, getCategories, getEpisodes, getTalents } from "@/domains/catalog/repository";
import { siteUrl } from "@/lib/layout";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/talent`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.5 },
    ...getCategories().map((c) => ({ url: `${base}/c/${c.slug}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.9 })),
    ...getTalents().map((t) => ({ url: `${base}/talent/${t.slug}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...(await getAllProducts()).map((p) => ({ url: `${base}/p/${p.slug}`, lastModified: new Date(p.addedAt), changeFrequency: "weekly" as const, priority: 0.7 })),
    ...getEpisodes().map((e) => ({ url: `${base}/ep/${e.slug}`, lastModified: new Date(e.publishedAt), changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
