"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import type { QueueItemView } from "@/domains/taste-gate/service";
import { AdminNav } from "./admin-nav";
import { cn, formatDateId, formatRupiah } from "@/lib/utils";

const VERDICT = {
  siap: { label: "Siap direview", cls: "bg-verified-soft text-verified" },
  tahan: { label: "Tahan", cls: "bg-captrap-soft text-captrap" },
  karantina: { label: "Karantina", cls: "bg-quarantine-soft text-quarantine" },
} as const;

const ACTION_LABEL = { approve: "Disetujui", displace: "Disetujui, menggantikan", reject: "Ditolak", edit: "Diedit" } as const;
const CATEGORY = { wellness: "Wellness", sleeping: "Sleeping", fashion: "Fashion", "electronics-gadgets": "Electronics & Gadgets" } as const;
const SOURCE = {
  treg_weekly: "Treg mingguan",
  yt_comment_demand: "Komentar YouTube",
  producer_manual: "Producer",
  telegram_intake: "Telegram shoot-day",
  admin_intake: "Form intake",
} as const satisfies Record<QueueItemView["sourceChannel"], string>;
const PLATFORM: Record<string, string> = { x: "X", reddit: "Reddit", tiktok: "TikTok", threads: "Threads", youtube: "YouTube", kaskus: "Kaskus" };

function Check({ pass }: { pass: boolean }) {
  return (
    <span
      aria-hidden
      className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold", pass ? "bg-verified-soft text-verified" : "bg-quarantine-soft text-quarantine")}
    >
      <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {pass ? <path d="M2.5 6.5 5 9l4.5-6" /> : <path d="M3 3l6 6M9 3l-6 6" />}
      </svg>
    </span>
  );
}

/** Photo, or a quiet initial plate for intake/radar items that have no allowlisted photo yet. */
function Thumb({ item, size }: { item: Pick<QueueItemView, "image" | "name">; size: 44 | 72 }) {
  const cls = size === 44 ? "size-11 rounded-[10px]" : "size-[72px] rounded-[14px]";
  if (!item.image) {
    return (
      <span aria-hidden className={cn("photo flex shrink-0 items-center justify-center font-bold text-ink-3", cls, size === 44 ? "text-[15px]" : "text-[22px]")}>
        {item.name.trim().charAt(0).toUpperCase()}
      </span>
    );
  }
  return <Image src={item.image} alt="" width={size} height={size} sizes={`${size}px`} className={cn("photo shrink-0", cls)} />;
}

function MixMeter({ item }: { item: QueueItemView }) {
  const m = item.mix;
  const afterTalent = m.talent + (item.origin === "talent" ? 1 : 0);
  const afterTotal = m.total + 1;
  const afterShare = afterTalent / afterTotal;
  const inBand = afterShare >= 0.6 - 1e-9 && afterShare <= 0.7 + 1e-9;
  return (
    <section aria-labelledby={`mix-${item.id}`} className="card rounded-[18px] p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 id={`mix-${item.id}`} className="text-[14px] font-bold">
          Mix kategori {CATEGORY[item.category]}
        </h3>
        <span className={cn("mono text-[13px] font-bold", m.atCap ? "text-captrap" : "text-ink-2")}>{m.total}/12</span>
      </div>
      <div
        className="relative mt-3 h-3 overflow-hidden rounded-full bg-well"
        role="img"
        aria-label={`Talent ${Math.round(m.talentShare * 100)} persen, Netizen ${Math.round(m.netizenShare * 100)} persen`}
      >
        <div className="h-full bg-accent" style={{ width: `${m.talentShare * 100}%` }} />
        <span aria-hidden className="absolute inset-y-0 border-l-2 border-dashed border-ink" style={{ left: "60%" }} />
        <span aria-hidden className="absolute inset-y-0 border-l-2 border-dashed border-ink" style={{ left: "70%" }} />
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
        <div>
          <dt className="text-ink-2">Talent</dt>
          <dd className="mono font-bold">
            {m.talent} ({Math.round(m.talentShare * 100)}%)
          </dd>
        </div>
        <div>
          <dt className="text-ink-2">Netizen</dt>
          <dd className="mono font-bold">
            {m.netizen} ({Math.round(m.netizenShare * 100)}%)
          </dd>
        </div>
      </dl>
      <p className={cn("mt-3 text-[12.5px]", inBand ? "text-ink-2" : "text-captrap")}>
        Kalau disetujui tanpa displace: {Math.round(afterShare * 100)}% / {Math.round((1 - afterShare) * 100)}%. Target 60–70 / 30–40.
      </p>
    </section>
  );
}

function Actions({ item }: { item: QueueItemView }) {
  const router = useRouter();
  const noteId = useId();
  const [note, setNote] = useState("");
  const [displace, setDisplace] = useState(item.suggestedDisplace ?? "");
  const [editing, setEditing] = useState(false);
  const [edits, setEdits] = useState({ name: item.name, priceIdr: item.priceIdr, vouch: item.suggestedVouch });
  const [pending, setPending] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const blocked = item.verdict === "karantina";

  async function act(action: "approve" | "reject" | "displace" | "edit") {
    if (pending) return;
    setPending(action);
    setMsg(null);
    const res = await fetch("/api/admin/queue", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        candidateId: item.id,
        action,
        note: note.trim() || undefined,
        displaceSlug: action === "displace" ? displace || undefined : undefined,
        edits: action === "edit" ? { name: edits.name, priceIdr: edits.priceIdr, vouch: edits.vouch.length >= 10 ? edits.vouch : undefined } : undefined,
      }),
    }).catch(() => null);
    setPending(null);
    const data = (await res?.json().catch(() => null)) as { ok?: boolean; error?: string; warnings?: string[] } | null;
    if (res?.ok && data?.ok) {
      setMsg({ tone: "ok", text: [`${ACTION_LABEL[action]}.`, ...(data.warnings ?? [])].join(" ") });
      setEditing(false);
      router.refresh();
    } else {
      setMsg({ tone: "err", text: data?.error ?? "Gagal menyimpan keputusan." });
    }
  }

  const btn = (action: "approve" | "reject" | "displace" | "edit", label: string, cls: string, disabled = false) => (
    <button type="button" onClick={() => act(action)} disabled={disabled || pending !== null} className={cn("btn grid min-h-11 text-[14px]", cls)}>
      <span className={cn("[grid-area:1/1]", pending === action && "invisible")}>{label}</span>
      <span aria-hidden className={cn("[grid-area:1/1]", pending !== action && "invisible")}>
        Menyimpan…
      </span>
    </button>
  );

  return (
    <section aria-label="Keputusan editor" className="card-raised sticky bottom-3 flex flex-col gap-3 rounded-[20px] p-4">
      {editing && (
        <div className="grid gap-3 md:grid-cols-[1fr_160px]">
          <label className="flex flex-col gap-1 text-[12.5px] font-semibold text-ink-2">
            Nama produk
            <input className="field text-[14px]" value={edits.name} onChange={(e) => setEdits({ ...edits, name: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] font-semibold text-ink-2">
            Harga (Rp)
            <input className="field mono text-[14px]" inputMode="numeric" value={edits.priceIdr} onChange={(e) => setEdits({ ...edits, priceIdr: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] font-semibold text-ink-2 md:col-span-2">
            Vouch 1 kalimat
            <input className="field text-[14px]" value={edits.vouch} onChange={(e) => setEdits({ ...edits, vouch: e.target.value })} maxLength={200} />
          </label>
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-[1fr_280px]">
        <div className="flex flex-col gap-1">
          <label htmlFor={noteId} className="text-[12.5px] font-semibold text-ink-2">
            Catatan editor (wajib kalau override gate)
          </label>
          <input id={noteId} className="field text-[14px]" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="Misal: sudah cek toko resmi, harga wajar" />
        </div>
        <label className="flex flex-col gap-1 text-[12.5px] font-semibold text-ink-2">
          Gantikan barang (Displace)
          <select className="field text-[14px]" value={displace} onChange={(e) => setDisplace(e.target.value)}>
            <option value="">Pilih barang</option>
            {item.displaceOptions.map((o) => (
              <option key={o.slug} value={o.slug}>
                #{o.rank} {o.name} ({o.origin === "talent" ? "Talent" : "Netizen"})
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {btn("approve", "Approve", "btn-buy px-6", blocked)}
        {editing ? (
          btn("edit", "Simpan edit", "btn-ghost")
        ) : (
          <button type="button" onClick={() => setEditing(true)} className="btn btn-ghost min-h-11 text-[14px]">
            Edit
          </button>
        )}
        {btn("displace", "Displace", "btn-ghost", blocked || !displace)}
        {btn("reject", "Reject", "btn-ghost text-quarantine")}
        {msg && (
          <p role={msg.tone === "err" ? "alert" : "status"} className={cn("ml-1 text-[13px]", msg.tone === "err" ? "text-quarantine" : "text-verified")}>
            {msg.text}
          </p>
        )}
      </div>
    </section>
  );
}

/** One-screen editorial taste-gate queue. */
export function QueueBoard({ items }: { items: QueueItemView[] }) {
  const [selected, setSelected] = useState(items[0]?.id ?? "");
  const item = items.find((i) => i.id === selected) ?? items[0];

  if (!item) {
    return (
      <div className="card mx-auto mt-10 max-w-md rounded-[24px] p-6 text-center">
        <h1 className="text-[20px] font-bold">Antrean kosong</h1>
        <p className="mt-2 text-[14px] text-ink-2">Belum ada kandidat baru dari radar minggu ini.</p>
        <a href="/admin/intake" className="link mt-3 inline-flex min-h-11 items-center">
          Catat Talent Pick →
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-[22px] font-bold tracking-[-0.02em]">Taste Gate</h1>
          <span className="mono text-[13px] text-ink-2">{items.length} kandidat</span>
        </div>
        <AdminNav current="queue" />
      </header>
      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        <aside aria-label="Antrean kandidat" className="flex flex-col gap-3">
          <ul className="flex flex-col gap-2">
            {items.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setSelected(c.id)}
                  aria-current={c.id === item.id ? "true" : undefined}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3 rounded-[16px] border p-2.5 text-left",
                    c.id === item.id ? "border-[var(--accent-tint-border)] bg-raised" : "border-specular bg-card [@media(hover:hover)_and_(pointer:fine)]:hover:border-strong",
                  )}
                >
                  <Thumb item={c} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold">{c.name}</span>
                    <span className="mt-1 flex flex-wrap gap-1.5">
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", VERDICT[c.verdict].cls)}>{VERDICT[c.verdict].label}</span>
                      <span className={cn("mono rounded-full px-2 py-0.5 text-[11px] font-bold", c.gatesPassed === 4 ? "bg-verified-soft text-verified" : "bg-well text-ink-2")}>
                        {c.gatesPassed}/4 {c.origin === "talent" ? "cek" : "gate"}
                      </span>
                      {c.origin === "talent" && <span className="rounded-full bg-well px-2 py-0.5 text-[11px] font-semibold text-ink">Talent Pick</span>}
                      {c.live && <span className="rounded-full bg-well px-2 py-0.5 text-[11px] font-semibold text-ink-2">Baru</span>}
                      {c.decision && <span className="rounded-full bg-well px-2 py-0.5 text-[11px] font-semibold text-ink-2">{ACTION_LABEL[c.decision.action]}</span>}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <div className="flex min-w-0 flex-col gap-4">
          <header className="card flex flex-col gap-4 rounded-[20px] p-4 md:flex-row md:items-center">
            <Thumb item={item} size={72} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[20px] font-bold tracking-[-0.02em]">{item.name}</h2>
                <span className={cn("rounded-full px-2.5 py-1 text-[12px] font-bold", VERDICT[item.verdict].cls)}>{VERDICT[item.verdict].label}</span>
              </div>
              <p className="mt-1 text-[13.5px] text-ink-2">{item.summary}</p>
              <p className="mt-1 text-[12.5px] text-ink-3">
                {[
                  item.brand,
                  CATEGORY[item.category],
                  item.talent ? `vouch ${item.talent.name}` : null,
                  `sumber ${SOURCE[item.sourceChannel]}`,
                  item.live ? `masuk ${formatDateId(item.receivedAt.slice(0, 10))}` : null,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>
            <span className="mono text-[18px] font-bold">{formatRupiah(item.priceIdr)}</span>
          </header>

          {item.decision && (
            <p role="status" className="rounded-[14px] bg-well px-4 py-3 text-[13px] text-ink-2">
              Keputusan terakhir: <strong className="text-ink">{ACTION_LABEL[item.decision.action]}</strong>
              {item.decision.displaceSlug ? ` ${item.decision.displaceSlug}` : ""} pada {formatDateId(item.decision.at.slice(0, 10))}
              {item.decision.note ? `. Catatan: ${item.decision.note}` : "."}
            </p>
          )}

          <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
            <section aria-labelledby={`gates-${item.id}`} className="card rounded-[18px] p-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 id={`gates-${item.id}`} className="text-[14px] font-bold">
                  {item.origin === "talent" ? "Kesiapan Talent Pick" : "4 gate anti over-dumping"}
                </h3>
                <span className={cn("mono text-[13px] font-bold", item.gatesPassed === 4 ? "text-verified" : "text-ink-2")}>{item.gatesPassed}/4 lolos</span>
              </div>
              <ul className="mt-3 grid gap-2.5 md:grid-cols-2">
                {item.gates.map((g) => (
                  <li key={g.key} className="flex items-start gap-2.5 rounded-[12px] bg-well p-3">
                    <Check pass={g.pass} />
                    <span className="min-w-0">
                      <span className="block text-[13px] font-semibold">{g.label}</span>
                      <span className="block text-[12.5px] text-ink-2">{g.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
              {item.origin === "netizen" && (
                <dl className="mt-3 grid gap-2 text-[12.5px] md:grid-cols-3">
                  <div className="rounded-[12px] bg-well p-3">
                    <dt className="text-ink-2">Toko resmi</dt>
                    <dd className="mt-0.5 font-semibold">{item.storeCheck.officialStore ?? "Belum ada"}</dd>
                  </div>
                  <div className="rounded-[12px] bg-well p-3">
                    <dt className="text-ink-2">Harga vs nilai</dt>
                    <dd className="mt-0.5">{item.storeCheck.priceToValue}</dd>
                  </div>
                  <div className="rounded-[12px] bg-well p-3">
                    <dt className="text-ink-2">Reputasi</dt>
                    <dd className="mt-0.5">{item.storeCheck.reputation}</dd>
                  </div>
                </dl>
              )}
            </section>
            <MixMeter item={item} />
          </div>

          {item.origin === "talent" ? (
            <section aria-labelledby={`vouch-${item.id}`} className="card rounded-[18px] p-4">
              <h3 id={`vouch-${item.id}`} className="text-[14px] font-bold text-verified">
                Vouch {item.talent?.name ?? "talent"}
              </h3>
              <blockquote className="mt-3 rounded-[12px] bg-well p-3 text-[14px] leading-relaxed">“{item.suggestedVouch}”</blockquote>
              <dl className="mt-3 grid gap-2 text-[12.5px] md:grid-cols-2">
                <div className="rounded-[12px] bg-well p-3">
                  <dt className="text-ink-2">Episode atau clip</dt>
                  <dd className="mt-0.5 font-semibold">{item.episode ?? "Belum ada"}</dd>
                </div>
                <div className="rounded-[12px] bg-well p-3">
                  <dt className="text-ink-2">Skip kalau</dt>
                  <dd className="mt-0.5">{item.skipIf ?? "Belum ada"}</dd>
                </div>
              </dl>
            </section>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              <section aria-labelledby={`praise-${item.id}`} className="card rounded-[18px] p-4">
                <h3 id={`praise-${item.id}`} className="text-[14px] font-bold text-verified">
                  Bukti positif ({item.praise.length})
                </h3>
                {item.praise.length === 0 ? (
                  <p className="mt-2 text-[13px] text-ink-2">Belum ada testimoni organik yang lolos saringan.</p>
                ) : (
                  <ul className="mt-3 flex flex-col gap-2">
                    {item.praise.map((p) => (
                      <li key={p.url + p.handle} className="rounded-[12px] bg-well p-3">
                        <p className="text-[13px] leading-relaxed">“{p.text}”</p>
                        <p className="mt-1.5 flex flex-wrap justify-between gap-2 text-[12px] text-ink-2">
                          <span>
                            {p.handle}, {PLATFORM[p.platform]}, {formatDateId(p.postedAt.slice(0, 10))}, substansi <span className="mono">{p.substance}</span>
                          </span>
                          <a href={p.url} target="_blank" rel="noopener noreferrer" className="link">
                            Sumber ↗
                          </a>
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section aria-labelledby={`flags-${item.id}`} className="rounded-[18px] border border-[var(--accent-quarantine-soft)] bg-[var(--accent-quarantine-soft)] p-4">
                <h3 id={`flags-${item.id}`} className="text-[14px] font-bold text-quarantine">
                  Red flag: nyesel, zonk, buzzer
                </h3>
                <p className="mt-1 text-[12.5px] text-ink-2">
                  Rasio keluhan <span className="mono font-bold text-ink">{Math.round(item.regretRatio * 100)}%</span> (batas 35%)
                </p>
                <ul className="mt-3 flex flex-col gap-2">
                  {item.regret.map((r) => (
                    <li key={r.url + r.handle} className="rounded-[12px] bg-card p-3">
                      <p className="text-[13px] leading-relaxed">“{r.text}”</p>
                      <p className="mt-1.5 flex justify-between gap-2 text-[12px] text-ink-2">
                        <span>
                          {r.handle}, {PLATFORM[r.platform]}, {formatDateId(r.postedAt.slice(0, 10))}
                        </span>
                        <a href={r.url} target="_blank" rel="noopener noreferrer" className="link">
                          Sumber ↗
                        </a>
                      </p>
                    </li>
                  ))}
                  {item.quarantined.map((q, i) => (
                    <li key={q.handle + i} className="rounded-[12px] bg-card p-3">
                      <p className="text-[13px] leading-relaxed text-ink-2 line-through decoration-[var(--accent-quarantine)]">“{q.text}”</p>
                      <p className="mt-1.5 text-[12px] text-quarantine">
                        {q.handle}, {PLATFORM[q.platform]}: {q.reasons.join(", ")}
                      </p>
                    </li>
                  ))}
                  {item.regret.length === 0 && item.quarantined.length === 0 && <li className="text-[13px] text-ink-2">Counter-scrape belum menemukan keluhan.</li>}
                </ul>
              </section>
            </div>
          )}

          <section aria-labelledby={`opt-${item.id}`} className="card overflow-x-auto rounded-[18px] p-4">
            <h3 id={`opt-${item.id}`} className="text-[14px] font-bold">
              Affiliate Route Optimizer
            </h3>
            {item.capTraps.map((t) => (
              <p key={t} role="alert" className="mt-2 rounded-[12px] bg-captrap-soft px-3 py-2 text-[13px] text-captrap">
                ⚠ Cap trap: {t}
              </p>
            ))}
            <table className="mt-3 w-full min-w-[560px] text-left text-[13px]">
              <thead className="text-[12px] text-ink-2">
                <tr>
                  <th className="py-2 font-semibold">Rute</th>
                  <th className="py-2 font-semibold">Rumus</th>
                  <th className="py-2 text-right font-semibold">Payout/order</th>
                  <th className="py-2 text-right font-semibold">Yield</th>
                  <th className="py-2 pl-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {item.routes.map((r) => (
                  <tr key={r.network} className="border-t border-specular">
                    <td className="py-2.5 font-semibold">{r.label}</td>
                    <td className="py-2.5 text-ink-2">{r.formula}</td>
                    <td className="mono py-2.5 text-right font-bold">{formatRupiah(r.payoutIdr)}</td>
                    <td className="mono py-2.5 text-right">{r.yieldPct}%</td>
                    <td className="py-2.5 pl-4">
                      <span className="flex flex-wrap gap-1.5">
                        {r.primary && <span className="rounded-full bg-verified-soft px-2 py-0.5 text-[11px] font-bold text-verified">Utama</span>}
                        {r.fallback && <span className="rounded-full bg-well px-2 py-0.5 text-[11px] font-bold text-ink-2">Cadangan</span>}
                        {r.capped && <span className="rounded-full bg-captrap-soft px-2 py-0.5 text-[11px] font-bold text-captrap">Kena cap</span>}
                        {!r.allowlisted && <span className="rounded-full bg-quarantine-soft px-2 py-0.5 text-[11px] font-bold text-quarantine">Host belum di allowlist</span>}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <Actions key={item.id} item={item} />
        </div>
      </div>
    </div>
  );
}
