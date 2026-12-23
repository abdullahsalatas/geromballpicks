/** Test-only factories (imported by *.test.ts; never by app code). */
import type { StagingCandidate } from "@/domains/taste-gate/staging";
import type { QueueDecision } from "@/lib/store/types";

export function makeCandidate(over: Partial<StagingCandidate> = {}): StagingCandidate {
  const at = "2026-12-01T08:00:00.000Z";
  return {
    id: "kandidat-uji",
    name: "Botol Uji Coba 1L",
    brand: "UjiBrand",
    category: "wellness",
    priceIdr: 189_000,
    image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=600&q=80",
    origin: "talent",
    talent: "ole-alatas",
    status: "ready_for_review",
    sourceChannel: "admin_intake",
    summary: "Dipake tiap latihan pagi.",
    suggestedVouch: "Gue bawa ke lapangan tiap pagi, dinginnya awet.",
    skipIf: "kamu jarang olahraga di luar.",
    storeCheck: { officialStore: "UjiBrand Official", priceToValue: "", reputation: "" },
    routes: [{ network: "shopee_standard", label: "Shopee", url: "https://shopee.co.id/search?keyword=uji", rate: 0.03, capIdr: 10_000, health: "healthy" }],
    mentions: [
      {
        id: "m1",
        kind: "praise",
        platform: "x",
        handle: "warga1",
        text: "Botolnya awet dingin seharian.",
        url: "https://x.com/warga1/status/1",
        postedAt: "2026-10-01T00:00:00.000Z",
        account: { ageDays: 900, followers: 300, following: 200, bio: "", topicDiversity: 0.7 },
      },
    ],
    scrapedAt: at,
    ...over,
  } as StagingCandidate;
}

export function makeDecision(over: Partial<QueueDecision> & Pick<QueueDecision, "id" | "candidateId" | "action">): QueueDecision {
  return { editor: "editor@example.com", at: "2026-12-20T10:00:00.000Z", ...over };
}
