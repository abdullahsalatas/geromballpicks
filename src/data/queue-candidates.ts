/**
 * Sample staging candidates for /admin/queue (Treg radar output — never auto-published).
 * Mentions are representative seed data for the taste-gate UI; their URLs open the platform
 * search for the phrase until real Treg permalinks are imported.
 */
import type { SourcePlatform } from "@/domains/catalog/types";
import { DEFAULT_REGRET_QUERIES, type ScrapedAccount, type ScrapedMention } from "@/domains/ingestion/authenticity";
import type { StagingCandidate } from "@/domains/taste-gate/staging";

export type { StagingCandidate } from "@/domains/taste-gate/staging";

type SeedCandidate = Omit<StagingCandidate, "origin" | "status" | "counterScrape" | "ingest">;

const img = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=600&q=80`;
const enc = encodeURIComponent;
const searchUrl: Record<SourcePlatform, (q: string) => string> = {
  x: (q) => `https://x.com/search?q=${enc(q)}&f=live`,
  reddit: (q) => `https://www.reddit.com/r/indonesia/search/?q=${enc(q)}`,
  tiktok: (q) => `https://www.tiktok.com/search?q=${enc(q)}`,
  threads: (q) => `https://www.threads.net/search?q=${enc(q)}`,
  youtube: (q) => `https://www.youtube.com/results?search_query=${enc(q)}`,
  kaskus: (q) => `https://www.kaskus.co.id/search?q=${enc(q)}`,
};

const organic = (ageDays: number, followers = 420, following = 380, topicDiversity = 0.8, bio = "Kerja, bola, kopi."): ScrapedAccount => ({
  ageDays,
  followers,
  following,
  bio,
  topicDiversity,
});
const farm = (ageDays: number): ScrapedAccount => ({
  ageDays,
  followers: 85,
  following: 2400,
  bio: "racun shopee | open endorse | link di bio",
  topicDiversity: 0.05,
});

let seq = 0;
const m = (
  kind: ScrapedMention["kind"],
  platform: SourcePlatform,
  handle: string,
  text: string,
  postedAt: string,
  account: ScrapedAccount,
): ScrapedMention => ({
  id: `m${++seq}`,
  kind,
  platform,
  handle,
  text,
  url: searchUrl[platform](text.split(" ").slice(0, 6).join(" ")),
  postedAt,
  account,
});

const seeds: SeedCandidate[] = [
  {
    id: "cand-shokz-openrun-pro-2",
    name: "Shokz OpenRun Pro 2",
    brand: "Shokz",
    category: "electronics-gadgets",
    priceIdr: 2_999_000,
    image: img("1546435770-a3e426bf472b"),
    sourceChannel: "treg_weekly",
    summary: "Headphone bone conduction yang konsisten disebut pelari & pesepeda Jakarta selama 8 bulan.",
    suggestedVouch: "Headphone lari yang tetap bikin kamu dengar klakson di jalan, nyaman dipakai 2 jam lebih.",
    storeCheck: {
      officialStore: "Shokz Official Store (Tokopedia)",
      priceToValue: "Lebih mahal dari TWS biasa, tapi satu-satunya opsi aman buat lari di jalan raya.",
      reputation: "Garansi resmi 2 tahun, banyak KW di toko non-resmi.",
    },
    routes: [
      { network: "shopee_standard", label: "Shopee", url: "https://shopee.co.id/search?keyword=shokz%20openrun%20pro%202", rate: 0.05, capIdr: 10_000, health: "healthy" },
      { network: "shopee_xtra", label: "Shopee", url: "https://shopee.co.id/search?keyword=shokz%20openrun%20pro%202", rate: 0.03, xtraRate: 0.05, capIdr: 10_000, health: "healthy" },
      { network: "tokopedia", label: "Tokopedia", url: "https://www.tokopedia.com/search?q=shokz%20openrun%20pro%202", rate: 0.05, capIdr: 20_000, health: "healthy" },
      { network: "tiktok_shop", label: "TikTok Shop", url: "https://www.tiktok.com/search?q=shokz%20openrun%20pro%202", rate: 0.08, health: "healthy" },
    ],
    mentions: [
      m("praise", "x", "@larisenin", "udah 8 bulan pake openrun pro 2 buat lari di sudirman tiap pagi. tetep denger motor dari belakang, minusnya pas angin kenceng suara agak tenggelam", "2026-04-02T06:14:00+07:00", organic(1900, 610, 540)),
      m("praise", "reddit", "u/gowesjaksel", "Pindah dari TWS ke Shokz karena ngeri gak denger mobil pas gowes. Udah 5 bulan, baterai masih 10 jam. Kurangnya bass tipis, jangan harap kayak earbuds.", "2026-06-19T21:40:00+07:00", organic(2400, 120, 90)),
      m("praise", "youtube", "@pelaribandung", "Saya pakai OpenRun Pro 2 sudah setahun untuk long run 20km, tidak sakit di telinga. Tapi hati-hati beli di toko non-resmi, banyak yang palsu.", "2026-08-11T19:02:00+07:00", organic(3100, 880, 300)),
      m("praise", "threads", "@sekarlari", "headphone paling kepake tahun ini. dibanding earbuds gue yang lama, ini gak bikin telinga pengap pas latihan di gym juga", "2026-10-05T07:55:00+07:00", organic(1400, 2300, 900)),
      m("praise", "x", "@triathlonid", "openrun pro 2 dipake 3 race tahun ini, aman kena keringat & hujan. cuma pas di KRL ya suaranya bocor dikit", "2026-11-21T20:10:00+07:00", organic(2800, 1500, 700)),
      m("regret", "x", "@kecewabelionline", "nyesel beli shokz di toko murah, ternyata KW, baterai drop dalam 2 bulan. belinya di official aja", "2026-07-08T12:30:00+07:00", organic(1200, 300, 410)),
      m("regret", "reddit", "u/audiokritis", "Overrated buat dengerin musik. Buat lari oke, tapi bass-nya kurang banget dibanding earbuds harga sama.", "2026-09-14T22:05:00+07:00", organic(2000, 90, 60)),
    ],
    scrapedAt: "2026-12-22T03:00:00+07:00",
  },
  {
    id: "cand-glowup-collagen-drink",
    name: "GlowUp Collagen Drink 10 Sachet",
    brand: "GlowUp",
    category: "wellness",
    priceIdr: 129_000,
    image: img("1622260614153-03223fb72052"),
    sourceChannel: "treg_weekly",
    summary: "Lonjakan 6 video TikTok dalam satu jam dengan caption hampir identik.",
    suggestedVouch: "—",
    storeCheck: {
      officialStore: null,
      priceToValue: "Klaim manfaat tidak didukung sumber independen.",
      reputation: "Toko baru, rating dari akun yang sama dengan pembuat video.",
    },
    routes: [
      { network: "tiktok_shop", label: "TikTok Shop", url: "https://www.tiktok.com/search?q=glowup%20collagen%20drink", rate: 0.2, health: "healthy" },
      { network: "shopee_standard", label: "Shopee", url: "https://shopee.co.id/search?keyword=glowup%20collagen%20drink", rate: 0.05, capIdr: 10_000, health: "healthy" },
    ],
    mentions: [
      m("praise", "tiktok", "@glowingtiap.hari", "Ya ampun collagen drink ini bagus banget wajib punya!! kulit auto glowing, cek keranjang kuning ya bestie", "2026-12-19T20:01:00+07:00", farm(21)),
      m("praise", "tiktok", "@racunskincare.id", "Ya ampun collagen drink ini bagus banget wajib punya!! kulit auto glowing, cek keranjang kuning yaa bestie", "2026-12-19T20:04:00+07:00", farm(14)),
      m("praise", "tiktok", "@cantikhemat99", "ya ampun collagen drink ini bagus bgt wajib punya! kulit auto glowing cek keranjang kuning ya", "2026-12-19T20:07:00+07:00", farm(33)),
      m("praise", "tiktok", "@diarybeauty.co", "Collagen drink ini bagus banget wajib punya, kulit auto glowing! Link di bio ya", "2026-12-19T20:09:00+07:00", farm(9)),
      m("praise", "tiktok", "@spillproduk", "spill link collagen drink yang bikin glowing, pake kode aku GLOW10 ya", "2026-12-19T20:31:00+07:00", farm(40)),
      m("praise", "tiktok", "@reviewjujur.bgt", "wajib beli collagen drink ini, the best! s.shopee.co.id/9xYzAbC", "2026-12-19T20:52:00+07:00", farm(18)),
      m("regret", "x", "@realistisaja", "beli collagen drink yang lagi fyp itu, rasanya kayak sirup, 2 minggu gak ada efek apa apa. zonk", "2026-12-21T09:12:00+07:00", organic(900, 210, 260)),
    ],
    scrapedAt: "2026-12-22T03:00:00+07:00",
  },
  {
    id: "cand-brodo-signore-dark-brown",
    name: "Brodo Signore Dark Brown",
    brand: "Brodo",
    category: "fashion",
    priceIdr: 749_000,
    image: img("1549298916-b41d501d3772"),
    sourceChannel: "yt_comment_demand",
    summary: "Ditanyain 41 kali di kolom komentar Pojok Debat, dan konsisten dipuji di forum sejak Mei.",
    suggestedVouch: "Boots lokal yang makin enak dipake, sol bisa diganti, aman buat kerja sampai nongkrong.",
    storeCheck: {
      officialStore: "Brodo Official (bro.do + Shopee Mall)",
      priceToValue: "Setara boots impor 2 juta-an dari sisi jahitan, sol bisa resole.",
      reputation: "Brand lokal sejak 2010, garansi jahit.",
    },
    routes: [
      { network: "direct_brand", label: "Brodo Official", url: "https://bro.do/search?q=signore", rate: 0.15, health: "healthy" },
      { network: "shopee_xtra", label: "Shopee", url: "https://shopee.co.id/search?keyword=brodo%20signore", rate: 0.03, xtraRate: 0.07, capIdr: 10_000, health: "healthy" },
      { network: "tokopedia", label: "Tokopedia", url: "https://www.tokopedia.com/search?q=brodo%20signore", rate: 0.05, capIdr: 20_000, health: "healthy" },
    ],
    mentions: [
      m("praise", "kaskus", "sepatukulit.id", "Signore udah 2 tahun buat kerja, kulitnya makin bagus patinanya. Kekurangannya seminggu pertama agak keras, butuh break-in.", "2026-05-12T10:00:00+07:00", organic(3600, 300, 120)),
      m("praise", "x", "@kantoranstyle", "brodo signore dark brown udah 1 tahun dipake naik motor ke kantor, jahitan masih rapi. sol mulai tipis tapi bisa resole", "2026-07-22T18:40:00+07:00", organic(2100, 760, 690)),
      m("praise", "reddit", "u/lokalpride", "Dibanding boots impor yang 2 jutaan, Signore gak kalah jauh. Tapi ukurannya agak besar, turun setengah nomor.", "2026-09-30T23:15:00+07:00", organic(1800, 70, 40)),
      m("praise", "youtube", "@gerombboys.id", "Sepatu yang dipake Bang Karim di Pojok Debat itu Brodo Signore? Udah beli, 4 bulan dipake kerja, enak banget.", "2026-12-01T21:20:00+07:00", organic(700, 40, 120)),
      m("regret", "x", "@kakilebar", "nyesel ambil ukuran biasa, signore agak sempit di bagian depan buat kaki lebar", "2026-08-15T13:00:00+07:00", organic(1500, 330, 300)),
    ],
    scrapedAt: "2026-12-22T03:00:00+07:00",
  },
  {
    id: "cand-kahf-face-wash",
    name: "Kahf Oil and Acne Care Face Wash",
    brand: "Kahf",
    category: "wellness",
    priceIdr: 39_000,
    image: img("1556228578-8c89e6adf883"),
    sourceChannel: "treg_weekly",
    summary: "Ramai dibahas, tapi keluhan kulit kering hampir sebanyak pujiannya.",
    suggestedVouch: "Sabun muka murah yang bikin wajah gak berminyak seharian.",
    storeCheck: {
      officialStore: "Kahf Official (Shopee Mall)",
      priceToValue: "Murah dan mudah dicari.",
      reputation: "Brand besar, tapi cocok-cocokan untuk kulit kering.",
    },
    routes: [
      { network: "shopee_xtra", label: "Shopee", url: "https://shopee.co.id/search?keyword=kahf%20face%20wash", rate: 0.03, xtraRate: 0.06, capIdr: 10_000, health: "healthy" },
      { network: "tiktok_shop", label: "TikTok Shop", url: "https://www.tiktok.com/search?q=kahf%20face%20wash", rate: 0.12, health: "healthy" },
    ],
    mentions: [
      m("praise", "x", "@cowokrapi", "kahf oil and acne udah 3 bulan, minyak di muka berkurang banget. tapi kalau kulit kering mending jangan", "2026-09-02T08:00:00+07:00", organic(1600, 520, 480)),
      m("praise", "threads", "@skincarecowok", "sabun muka paling worth di bawah 50rb buat kulit berminyak. udah 2 botol habis, jerawat di dagu berkurang", "2026-10-11T22:00:00+07:00", organic(1300, 900, 700)),
      m("praise", "tiktok", "@ojolglowing", "dipake abis narik seharian, muka gak kusam. udah sebulan pake, harganya murah", "2026-10-20T19:30:00+07:00", organic(800, 1400, 600, 0.7)),
      m("regret", "x", "@kulitkering_", "nyesel pake kahf oil and acne, kulit jadi ketarik dan perih di pipi. buat kulit kering ini zonk", "2026-09-18T11:00:00+07:00", organic(1400, 260, 300)),
      m("regret", "threads", "@reviewapaadanya", "overrated sih, bikin kering parah setelah 2 minggu, balik ke sabun lama", "2026-10-03T20:00:00+07:00", organic(1100, 400, 380)),
      m("regret", "reddit", "u/dermatologi_awam", "Banyak yang kering karena kandungan surfaktannya cukup keras. Kecewa buat yang kulit sensitif.", "2026-10-25T21:00:00+07:00", organic(2200, 60, 40)),
    ],
    scrapedAt: "2026-12-22T03:00:00+07:00",
  },
  {
    id: "cand-loop-quiet-2",
    name: "Loop Quiet 2 Earplugs",
    brand: "Loop",
    category: "sleeping",
    priceIdr: 399_000,
    image: img("1590658268037-6bf12165a8df"),
    sourceChannel: "treg_weekly",
    summary: "Mulai sering disebut buat tidur di kos berisik, tapi baru muncul 12 hari terakhir.",
    suggestedVouch: "Earplug silikon yang empuk buat tidur miring, cocok buat kos dekat jalan raya.",
    storeCheck: {
      officialStore: "Loop Official (Shopee Mall)",
      priceToValue: "Mahal untuk earplug, tapi bisa dicuci dan dipakai berbulan-bulan.",
      reputation: "Brand internasional, distributor resmi baru masuk Indonesia.",
    },
    routes: [
      { network: "shopee_xtra", label: "Shopee", url: "https://shopee.co.id/search?keyword=loop%20quiet%202", rate: 0.03, xtraRate: 0.06, capIdr: 10_000, health: "healthy" },
      { network: "tokopedia", label: "Tokopedia", url: "https://www.tokopedia.com/search?q=loop%20quiet%202", rate: 0.05, capIdr: 20_000, health: "healthy" },
    ],
    mentions: [
      m("praise", "x", "@kosdekatrel", "loop quiet 2 udah 10 malam dipake di kos samping rel, tidur jauh lebih nyenyak. agak gatel di malam pertama", "2026-12-10T23:00:00+07:00", organic(1700, 300, 280)),
      m("praise", "reddit", "u/tidurringan", "Dibanding earplug busa, Loop lebih awet dan gak sakit buat tidur miring. Tapi gak bisa redam dengkuran keras.", "2026-12-14T22:30:00+07:00", organic(2500, 50, 40)),
      m("praise", "threads", "@sleepnerd.id", "baru 2 minggu pake, kualitas tidur di kos naik. cuma harganya lumayan buat earplug", "2026-12-20T07:10:00+07:00", organic(900, 700, 500)),
    ],
    scrapedAt: "2026-12-22T03:00:00+07:00",
  },
];

/**
 * Seed radar samples are netizen candidates whose regret/zonk counter-scrape ran alongside the praise
 * scrape. `status` here is only a snapshot; /admin/queue re-evaluates the gates live.
 */
export const queueCandidates: StagingCandidate[] = seeds.map((c) => ({
  ...c,
  origin: "netizen",
  status: "on_hold",
  counterScrape: { queries: [...DEFAULT_REGRET_QUERIES], scrapedAt: c.scrapedAt },
}));
