"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import { searchCatalog } from "@/domains/catalog/search";
import type { SearchEntry } from "@/domains/catalog/view";
import { track } from "@/lib/client/telemetry";
import { cn, formatRupiah } from "@/lib/utils";
import { ProductPhoto } from "@/components/product/product-photo";

type ReqStatus = "idle" | "sending" | "sent" | "error";

function RequestForm({ query }: { query: string }) {
  const [status, setStatus] = useState<ReqStatus>("idle");
  const [contact, setContact] = useState("");
  const contactId = useId();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: query.trim().slice(0, 120), contact: contact.trim() || undefined }),
      });
      setStatus(res.ok ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <p role="status" className="text-[14px] text-ink-2">
        Siap, “{query}” masuk daftar cek tim kami. Kalau lolos kurasi, bakal muncul di sini.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div>
        <p className="text-[15px] font-bold">Belum ada? Request buat kita cek</p>
        <p className="mt-1 text-[13px] text-ink-2">Kami cek dulu ke talent dan warganet sebelum masuk daftar.</p>
      </div>
      <label htmlFor={contactId} className="text-[13px] font-semibold text-ink-2">
        Email atau @IG buat dikabarin (opsional)
      </label>
      <input id={contactId} value={contact} onChange={(e) => setContact(e.target.value)} maxLength={120} className="field" placeholder="nama@email.com" autoComplete="email" />
      <button type="submit" disabled={status === "sending" || query.trim().length < 2} className="btn btn-buy grid min-h-11 self-start px-6 text-[14px]">
        <span className={cn("[grid-area:1/1]", status === "sending" && "invisible")}>Request “{query.trim().slice(0, 24)}”</span>
        <span aria-hidden className={cn("[grid-area:1/1]", status !== "sending" && "invisible")}>
          Mengirim…
        </span>
      </button>
      {status === "error" && (
        <p role="alert" className="text-[13px] text-quarantine">
          Gagal mengirim. Coba lagi sebentar ya.
        </p>
      )}
    </form>
  );
}

/** Cmd/Ctrl+K fuzzy search modal (bottom sheet on mobile). No motion on keystrokes. */
export function SearchDialog({ index, open, onClose }: { index: SearchEntry[]; open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const hits = useMemo(() => searchCatalog(index, deferred, 8), [index, deferred]);
  const listId = useId();
  const zero = deferred.trim().length >= 2 && hits.length === 0;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      inputRef.current?.focus();
    } else if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (zero) track({ type: "search", category: `zero:${deferred.trim().toLowerCase().slice(0, 40)}` });
  }, [zero, deferred]);

  return (
    <dialog
      ref={ref}
      aria-label="Cari produk"
      className="overlay modal"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[76vh] flex-col overflow-hidden rounded-[24px] border border-specular bg-card shadow-float max-md:h-full max-md:max-h-none max-md:rounded-b-none">
        <div className="flex items-center gap-3 border-b border-specular px-4 py-3">
          <svg aria-hidden viewBox="0 0 20 20" className="size-5 shrink-0 text-ink-2" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="9" cy="9" r="6" />
            <path d="m14 14 4 4" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari produk, merek, atau talent…"
            aria-label="Cari produk"
            aria-controls={listId}
            autoComplete="off"
            enterKeyHint="search"
            className="min-h-11 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-3 focus-visible:shadow-none"
          />
          <button type="button" onClick={onClose} className="min-h-11 cursor-pointer rounded-full px-3 text-[13px] font-semibold text-ink-2">
            Tutup
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain p-3">
          {deferred.trim().length < 2 && (
            <div className="p-2">
              <p className="mb-2 text-[13px] font-semibold text-ink-2">Coba cari</p>
              <div className="flex flex-wrap gap-2">
                {["botol minum", "bantal", "headphone", "sepatu lokal", "kaos adem", "jam tangan"].map((s) => (
                  <button key={s} type="button" onClick={() => setQuery(s)} className="pill min-h-9 cursor-pointer px-3.5 text-[13px] text-ink">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          <ul id={listId} aria-live="polite" className="flex flex-col">
            {hits.map(({ entry }) => (
              <li key={entry.slug}>
                <Link
                  href={`/p/${entry.slug}`}
                  onClick={onClose}
                  className="flex min-h-14 items-center gap-3 rounded-[14px] p-2 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-well"
                >
                  <ProductPhoto src={entry.image} alt="" size={44} radius={10} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold">{entry.name}</span>
                    <span className="block truncate text-[12.5px] text-ink-2">
                      {entry.categoryName}, {entry.origin}
                    </span>
                  </span>
                  <span className="mono shrink-0 text-[13px] font-bold">{formatRupiah(entry.priceIdr)}</span>
                </Link>
              </li>
            ))}
          </ul>
          {zero && (
            <div className="p-2">
              <p className="mb-4 text-[14px] text-ink-2">Belum ketemu “{deferred.trim()}” di daftar kami.</p>
              <RequestForm key={deferred} query={deferred} />
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
