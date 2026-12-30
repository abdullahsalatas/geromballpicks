"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { evaluateTalentPick, IntakeDropSchema, parseRupiah, previewRoutes, routeForStoreUrl } from "@/domains/intake/drop";
import type { CategorySlug, TalentSlug } from "@/domains/catalog/types";
import { cn, formatRupiah } from "@/lib/utils";

export interface IntakeTalentOption {
  slug: TalentSlug;
  name: string;
  shortName: string;
}

const CATEGORIES: { slug: CategorySlug; label: string }[] = [
  { slug: "wellness", label: "Wellness" },
  { slug: "sleeping", label: "Sleeping" },
  { slug: "fashion", label: "Fashion" },
  { slug: "electronics-gadgets", label: "Electronics & Gadgets" },
];

type FieldKey = "talent" | "product" | "brand" | "category" | "price" | "episode" | "quote" | "skipIf" | "storeUrl";
type Values = Record<FieldKey, string>;
const EMPTY: Values = { talent: "", product: "", brand: "", category: "", price: "", episode: "", quote: "", skipIf: "", storeUrl: "" };

const SCHEMA_TO_FIELD: Record<string, FieldKey> = { priceIdr: "price" };

type Status = { tone: "ok" | "err"; text: string; queued?: { id: string; missing: string[]; duplicate: boolean } } | null;

function ChipGroup<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  error,
}: {
  legend: string;
  name: string;
  options: { value: T; label: string }[];
  value: string;
  onChange: (v: T) => void;
  error?: string;
}) {
  const errId = useId();
  return (
    <fieldset aria-describedby={error ? errId : undefined} aria-invalid={error ? true : undefined}>
      <legend className="text-[13px] font-semibold text-ink-2">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "relative flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-[14px] font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--accent-link)]",
              value === o.value ? "border-transparent bg-accent-bright text-accent-ink" : "border-specular bg-well text-ink [@media(hover:hover)_and_(pointer:fine)]:hover:border-strong",
            )}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
      {error && (
        <p id={errId} className="mt-1.5 text-[12.5px] text-quarantine">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function TextField({
  label,
  hint,
  error,
  value,
  onChange,
  inputRef,
  multiline,
  ...rest
}: {
  label: string;
  hint?: React.ReactNode;
  error?: string;
  value: string;
  onChange: (v: string) => void;
  inputRef?: React.Ref<HTMLInputElement>;
  multiline?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold text-ink-2">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={2}
          maxLength={rest.maxLength}
          placeholder={rest.placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="field resize-y text-[15px] leading-snug"
        />
      ) : (
        <input
          id={id}
          ref={inputRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="field text-[15px]"
          {...rest}
        />
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-[12.5px] text-ink-3">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="text-[12.5px] text-quarantine">
          {error}
        </p>
      )}
    </div>
  );
}

/** 20-second Talent Pick drop for mobile browsers (no Telegram needed). Lands in /admin/queue, never published. */
export function IntakeForm({ talents }: { talents: IntakeTalentOption[] }) {
  const [v, setV] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const productRef = useRef<HTMLInputElement>(null);
  const set = (k: FieldKey) => (val: string) => {
    setV((prev) => ({ ...prev, [k]: val }));
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: undefined }));
    // A stale "check your fields" banner must not outlive the edit that fixes it.
    if (status?.tone === "err") setStatus(null);
  };

  const priceIdr = v.price.trim() ? parseRupiah(v.price) : null;
  const storeRoute = v.storeUrl.trim() ? routeForStoreUrl(v.storeUrl.trim()) : null;
  // Cheap pure calls: recomputed per keystroke, no memo needed.
  const preview = {
    checks: evaluateTalentPick({
      talent: (v.talent || undefined) as TalentSlug | undefined,
      suggestedVouch: v.quote,
      episode: v.episode,
      skipIf: v.skipIf,
      routes: storeRoute ? [storeRoute] : [],
    }),
    opt: priceIdr ? previewRoutes({ priceIdr, storeUrl: storeRoute ? v.storeUrl.trim() : undefined }) : null,
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    setStatus(null);
    const payload = {
      talent: v.talent,
      product: v.product,
      brand: v.brand,
      category: v.category,
      priceIdr: priceIdr ?? NaN,
      episode: v.episode,
      quote: v.quote,
      skipIf: v.skipIf,
      storeUrl: v.storeUrl.trim(),
    };
    const parsed = IntakeDropSchema.safeParse(payload);
    if (!parsed.success) {
      const next: Partial<Record<FieldKey, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        const field = (SCHEMA_TO_FIELD[key] ?? key) as FieldKey;
        if (next[field]) continue;
        next[field] =
          field === "talent"
            ? "Pilih talent dulu"
            : field === "category"
              ? "Pilih kategori"
              : field === "price"
                ? v.price.trim()
                  ? "Harga tidak terbaca, contoh: 749rb atau 749.000"
                  : "Harga belum diisi"
                : field === "storeUrl"
                  ? "Link harus diawali https://"
                  : issue.message;
      }
      setErrors(next);
      setStatus({ tone: "err", text: "Masih ada isian yang perlu dicek." });
      return;
    }
    setPending(true);
    const res = await fetch("/api/admin/intake", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(parsed.data) }).catch(() => null);
    setPending(false);
    const data = (await res?.json().catch(() => null)) as { ok?: boolean; error?: string; id?: string; missing?: string[]; duplicate?: boolean } | null;
    if (res?.ok && data?.ok && data.id) {
      setStatus({
        tone: "ok",
        text: data.duplicate ? `${parsed.data.product} sudah ada di antrean, tidak dicatat dua kali.` : `${parsed.data.product} masuk antrean review.`,
        queued: { id: data.id, missing: data.missing ?? [], duplicate: Boolean(data.duplicate) },
      });
      // Shoot day: keep talent + episode for the next item, clear the rest.
      setV((prev) => ({ ...EMPTY, talent: prev.talent, episode: prev.episode }));
      setErrors({});
      productRef.current?.focus();
      return;
    }
    setStatus({
      tone: "err",
      text: res?.status === 401 ? "Sesi editor habis. Muat ulang halaman lalu login lagi." : (data?.error ?? "Gagal terkirim. Cek koneksi lalu coba lagi."),
    });
  }

  const priceHint = !v.price.trim() ? "Boleh ditulis 749rb, 1,2jt, atau 749.000" : priceIdr ? <span className="mono font-medium text-ink-2">{formatRupiah(priceIdr)}</span> : undefined;
  const urlHint = !v.storeUrl.trim() ? "Opsional. Shopee, Tokopedia, TikTok Shop, Zalora, Blibli, atau toko resmi brand." : storeRoute ? `Terbaca sebagai rute ${storeRoute.label}` : undefined;
  const urlError = errors.storeUrl ?? (v.storeUrl.trim() && !storeRoute ? "Host belum ada di allowlist /go, link tidak akan dipakai" : undefined);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <form onSubmit={submit} noValidate className="card flex flex-col gap-5 rounded-xl p-5 md:p-6">
        <ChipGroup legend="Talent" name="talent" value={v.talent} onChange={set("talent")} error={errors.talent} options={talents.map((t) => ({ value: t.slug, label: t.shortName }))} />
        <div className="grid gap-4 md:grid-cols-[1fr_220px]">
          <TextField
            label="Nama produk"
            value={v.product}
            onChange={set("product")}
            error={errors.product}
            inputRef={productRef}
            maxLength={120}
            placeholder="Hydro Flask 32oz Wide Mouth"
            autoComplete="off"
          />
          <TextField label="Brand (opsional)" value={v.brand} onChange={set("brand")} error={errors.brand} maxLength={80} placeholder="Hydro Flask" autoComplete="off" />
        </div>
        <ChipGroup legend="Kategori" name="category" value={v.category} onChange={set("category")} error={errors.category} options={CATEGORIES.map((c) => ({ value: c.slug, label: c.label }))} />
        <div className="grid gap-4 md:grid-cols-[220px_1fr]">
          <TextField label="Harga" value={v.price} onChange={set("price")} error={errors.price} hint={priceHint} inputMode="text" placeholder="749rb" autoComplete="off" />
          <TextField
            label="Episode atau clip (opsional)"
            value={v.episode}
            onChange={set("episode")}
            error={errors.episode}
            maxLength={120}
            placeholder="Pojok Debat #412, menit 12:34"
            autoComplete="off"
          />
        </div>
        <TextField
          label="Quote talent, 1 kalimat"
          multiline
          value={v.quote}
          onChange={set("quote")}
          error={errors.quote}
          hint={<span className="mono font-medium">{v.quote.length}/200</span>}
          maxLength={200}
          placeholder="Dipake tiap latihan, es batunya masih ada sampai sore."
        />
        <div className="grid gap-4 md:grid-cols-2">
          <TextField
            label="Skip kalau (opsional)"
            value={v.skipIf}
            onChange={set("skipIf")}
            error={errors.skipIf}
            maxLength={200}
            placeholder="kamu cari botol yang ringan buat lari"
            autoComplete="off"
          />
          <TextField
            label="Link toko (opsional)"
            value={v.storeUrl}
            onChange={set("storeUrl")}
            error={urlError}
            hint={urlError ? undefined : urlHint}
            type="url"
            inputMode="url"
            maxLength={2048}
            placeholder="https://shopee.co.id/..."
            autoComplete="off"
          />
        </div>

        <div className="flex flex-col gap-3 border-t border-specular pt-4 sm:flex-row sm:items-center">
          <button type="submit" disabled={pending} className="btn btn-buy btn-lg grid min-h-12 w-full text-[15px] sm:w-auto sm:px-8">
            <span className={cn("[grid-area:1/1]", pending && "invisible")}>Kirim ke antrean</span>
            <span aria-hidden className={cn("[grid-area:1/1]", !pending && "invisible")}>
              Mengirim…
            </span>
          </button>
          <p className="text-[12.5px] text-ink-3">Belum tayang sampai editor approve.</p>
        </div>
        <div aria-live="polite" className="empty:hidden">
          {status && (
            <div
              role={status.tone === "err" ? "alert" : "status"}
              className={cn("rounded-sm px-4 py-3 text-[13.5px]", status.tone === "ok" ? "bg-verified-soft text-ink" : "bg-quarantine-soft text-ink")}
            >
              <p className={cn("font-semibold", status.tone === "ok" ? "text-verified" : "text-quarantine")}>{status.text}</p>
              {status.queued && !status.queued.duplicate && status.queued.missing.length > 0 && (
                <p className="mt-1 text-ink-2">Belum lengkap: {status.queued.missing.join(", ")}. Bisa dilengkapi saat review.</p>
              )}
              {status.queued && (
                <Link href="/admin/queue" className="link mt-1 inline-flex min-h-11 items-center">
                  Lihat di antrean →
                </Link>
              )}
            </div>
          )}
        </div>
      </form>

      <aside aria-label="Pratinjau" className="flex flex-col gap-4 lg:sticky lg:top-24">
        <section aria-labelledby="intake-checks" className="card rounded-md p-4">
          <h2 id="intake-checks" className="text-[14px] font-bold">
            Kesiapan review
          </h2>
          <ul className="mt-3 flex flex-col gap-2">
            {preview.checks.gates.map((g) => (
              <li key={g.key} className="flex items-start gap-2.5 rounded-sm bg-well p-3">
                <span aria-hidden className={cn("mt-px flex size-5 shrink-0 items-center justify-center rounded-full", g.pass ? "bg-verified-soft text-verified" : "bg-captrap-soft text-captrap")}>
                  <svg viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    {g.pass ? <path d="M2.5 6.5 5 9l4.5-6" /> : <path d="M6 3v3.5M6 9h.01" />}
                  </svg>
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold">
                    {g.label}
                    <span className="sr-only">{g.pass ? ", lengkap" : ", belum lengkap"}</span>
                  </span>
                  <span className="block truncate text-[12.5px] text-ink-2">{g.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="intake-opt" className="card rounded-md p-4">
          <h2 id="intake-opt" className="text-[14px] font-bold">
            Affiliate Route Optimizer
          </h2>
          {!preview.opt ? (
            <p className="mt-2 text-[13px] text-ink-2">Isi harga untuk melihat estimasi komisi per order.</p>
          ) : !preview.opt.primary ? (
            <p className="mt-2 text-[13px] text-ink-2">Belum ada link toko. Producer bisa tambah rute afiliasi saat review.</p>
          ) : (
            <dl className="mt-3 flex flex-col gap-2 text-[13px]">
              {preview.opt.quotes.map((q) => (
                <div key={q.route.network} className="flex items-baseline justify-between gap-3 rounded-sm bg-well p-3">
                  <dt className="min-w-0">
                    <span className="block font-semibold">{q.route.label}</span>
                    <span className="block text-[12px] text-ink-2">{q.formula}</span>
                  </dt>
                  <dd className="mono shrink-0 font-bold">{formatRupiah(q.payoutIdr)}</dd>
                </div>
              ))}
              {preview.opt.capTraps.map((t) => (
                <p key={t.network} className="rounded-sm bg-captrap-soft px-3 py-2 text-[12.5px] text-captrap">
                  Cap trap: {t.message}
                </p>
              ))}
            </dl>
          )}
        </section>
      </aside>
    </div>
  );
}
