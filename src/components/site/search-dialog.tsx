"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import { searchCatalog } from "@/domains/catalog/search";
import type { SearchEntry } from "@/domains/catalog/view";
import { track } from "@/lib/client/telemetry";
import { cn, formatRupiah } from "@/lib/utils";
import { ProductPhoto } from "@/components/product/product-photo";
import { CloseButton } from "@/components/ui/close-button";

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
      <p role="status" className="text-md text-ink-2">
        Siap, “{query}” masuk daftar cek tim kami. Kalau lolos kurasi, bakal muncul di sini.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div>
        <p className="text-base font-bold">Belum ada? Request buat kita cek</p>
        <p className="mt-1 text-sm text-ink-2">Kami cek dulu ke talent dan warganet sebelum masuk daftar.</p>
      </div>
      <label htmlFor={contactId} className="text-sm font-semibold text-ink-2">
        Email atau @IG buat dikabarin (opsional)
      </label>
      <input id={contactId} value={contact} onChange={(e) => setContact(e.target.value)} maxLength={120} className="field" placeholder="nama@email.com" autoComplete="email" />
      <button type="submit" disabled={status === "sending" || query.trim().length < 2} className="btn btn-buy btn-lg grid self-start">
        <span className={cn("[grid-area:1/1]", status === "sending" && "invisible")}>Request “{query.trim().slice(0, 24)}”</span>
        <span aria-hidden className={cn("[grid-area:1/1]", status !== "sending" && "invisible")}>
          Mengirim…
        </span>
      </button>
      {status === "error" && (
        <p role="alert" className="text-sm text-quarantine">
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
      <div className="flex max-h-[76vh] flex-col overflow-hidden rounded-xl border border-specular bg-card shadow-float max-md:h-full max-md:max-h-none max-md:rounded-b-none">
        {/* Focus cue lives on the row (MPB-12): the bottom hairline turns --accent-link while the field is focused. */}
        <div className="flex items-center gap-3 border-b border-specular py-2 pr-2 pl-4 transition-colors duration-[var(--dur-hover)] focus-within:border-b-(color:--accent-link)">
          <Search aria-hidden className="size-5 shrink-0 text-ink-2" strokeWidth={2} />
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
            className="min-h-11 min-w-0 flex-1 bg-transparent text-input text-ink caret-accent-link outline-none placeholder:text-ink-3 focus-visible:shadow-none"
          />
          <CloseButton onClick={onClose} label="Tutup pencarian" />
        </div>
        <div className="overflow-y-auto overscroll-contain p-3">
          {deferred.trim().length < 2 && (
            <div className="p-2">
              <p className="mb-2 text-sm font-semibold text-ink-2">Coba cari</p>
              <div className="flex flex-wrap gap-2">
                {["botol minum", "bantal", "headphone", "sepatu lokal", "kaos adem", "jam tangan"].map((s) => (
                  <button key={s} type="button" onClick={() => setQuery(s)} className="chip">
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
                  className="flex min-h-14 items-center gap-3 rounded-sm p-2 transition-colors duration-[var(--dur-hover)] ease-out focus-visible:bg-hover active:bg-hover [@media(hover:hover)_and_(pointer:fine)]:hover:bg-hover"
                >
                  <ProductPhoto src={entry.image} alt="" size={44} radius="xs" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-md font-semibold">{entry.name}</span>
                    <span className="block truncate text-xs text-ink-2">
                      {entry.categoryName}, {entry.origin}
                    </span>
                  </span>
                  <span className="mono shrink-0 text-sm font-bold">{formatRupiah(entry.priceIdr)}</span>
                </Link>
              </li>
            ))}
          </ul>
          {zero && (
            <div className="p-2">
              <p className="mb-4 text-md text-ink-2">Belum ketemu “{deferred.trim()}” di daftar kami.</p>
              <RequestForm key={deferred} query={deferred} />
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
