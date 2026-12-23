"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";

const KINDS = [
  { value: "link_rusak", label: "Link rusak" },
  { value: "harga_beda", label: "Harga beda" },
  { value: "stok_habis", label: "Stok habis" },
] as const;

type Status = "idle" | "open" | "sending" | "sent" | "error";

/** 1-tap "Link rusak / harga beda?" report → POST /api/reports. */
export function ReportButton({ slug }: { slug: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const [kind, setKind] = useState<(typeof KINDS)[number]["value"]>("link_rusak");
  const [note, setNote] = useState("");
  const noteId = useId();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ productSlug: slug, kind, note: note.trim() || undefined }),
      });
      setStatus(res.ok ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <p role="status" className="text-[13px] text-ink-2">
        Makasih, laporan kamu sudah masuk. Tim kami cek dalam 1×24 jam.
      </p>
    );
  }

  if (status === "idle") {
    return (
      <button type="button" onClick={() => setStatus("open")} className="link min-h-11 cursor-pointer text-[13px]">
        Link rusak / harga beda?
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="card flex flex-col gap-3 rounded-[16px] p-4">
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 text-[13px] font-semibold text-ink">Apa yang salah?</legend>
        {KINDS.map((k) => (
          <label
            key={k.value}
            className={cn(
              "inline-flex min-h-10 cursor-pointer items-center rounded-full border px-3.5 text-[13px] font-semibold has-[:focus-visible]:shadow-[var(--focus-ring)]",
              kind === k.value ? "border-[var(--accent-tint-border)] bg-accent-tint text-accent-link" : "border-specular bg-subtle text-ink-2",
            )}
          >
            <input type="radio" name="kind" value={k.value} checked={kind === k.value} onChange={() => setKind(k.value)} className="sr-only" />
            {k.label}
          </label>
        ))}
      </fieldset>
      <label htmlFor={noteId} className="sr-only">
        Catatan (opsional)
      </label>
      <input
        id={noteId}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={300}
        placeholder="Catatan singkat (opsional), misal harga di toko Rp 599.000"
        className="field text-[14px]"
      />
      <div className="flex items-center gap-3">
        <button type="submit" disabled={status === "sending"} className="btn btn-light grid">
          <span className={cn("[grid-area:1/1]", status === "sending" && "invisible")}>Kirim laporan</span>
          <span aria-hidden className={cn("[grid-area:1/1]", status !== "sending" && "invisible")}>
            Mengirim…
          </span>
        </button>
        <button type="button" onClick={() => setStatus("idle")} className="min-h-11 cursor-pointer text-[13px] font-semibold text-ink-2">
          Batal
        </button>
      </div>
      {status === "error" && (
        <p role="alert" className="text-[13px] text-quarantine">
          Gagal mengirim. Coba lagi sebentar ya.
        </p>
      )}
    </form>
  );
}
