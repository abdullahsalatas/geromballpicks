"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";

type Mode = "supabase" | "password";
type Method = "password" | "magic";
type Status = "idle" | "sending" | "error" | "sent";

const ERROR_FROM_QUERY: Record<string, string> = {
  akses: "Akun ini tidak punya akses editor.",
  link: "Link masuk tidak valid atau sudah kedaluwarsa. Minta link baru.",
};

/**
 * Editor login. Supabase mode: email + password, or a one-time email link. Password mode (local
 * dev, no Supabase): the ADMIN_TOKEN. Every request goes to /api/admin/session (same origin), so
 * the browser never talks to Supabase directly and session cookies stay httpOnly.
 */
export function AdminLoginForm({ mode, next, initialError }: { mode: Mode; next: string; initialError?: string }) {
  const router = useRouter();
  const [method, setMethod] = useState<Method>("password");
  const [email, setEmail] = useState("");
  const [secret, setSecret] = useState("");
  const [status, setStatus] = useState<Status>(initialError && ERROR_FROM_QUERY[initialError] ? "error" : "idle");
  const [message, setMessage] = useState(initialError ? (ERROR_FROM_QUERY[initialError] ?? "") : "");
  // Only a failed submit marks the fields invalid; a callback error (?error=) is about the account, not the input.
  const [fieldError, setFieldError] = useState(false);
  const id = useId();
  const usesEmail = mode === "supabase";
  const usesSecret = mode === "password" || method === "password";

  function pick(m: Method) {
    setMethod(m);
    setStatus("idle");
    setMessage("");
    setFieldError(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    setFieldError(false);
    const body = mode === "password" ? { token: secret } : method === "magic" ? { email, magic: true, next } : { email, password: secret };
    const res = await fetch("/api/admin/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { message?: string; error?: string } | null;
    if (res?.ok && method === "magic" && usesEmail) {
      setStatus("sent");
      setMessage(data?.message ?? "Cek inbox kamu.");
      return;
    }
    if (res?.ok) {
      setSecret("");
      router.replace(next);
      router.refresh();
      return;
    }
    setStatus("error");
    setFieldError(Boolean(res) && res?.status !== 429);
    setMessage(
      !res
        ? "Koneksi gagal. Coba lagi."
        : res.status === 429
          ? "Terlalu banyak percobaan. Tunggu 15 menit."
          : (data?.error ?? (mode === "password" ? "Token salah atau sudah tidak berlaku." : "Email atau password salah.")),
    );
  }

  const canSubmit = status !== "sending" && (!usesEmail || email.trim().length > 3) && (!usesSecret || secret.length > 0);
  const label = usesEmail && method === "magic" ? "Kirim link masuk" : "Masuk";

  return (
    <form onSubmit={submit} noValidate className="card mx-auto mt-10 flex w-full max-w-md flex-col gap-4 rounded-[24px] p-6">
      <div>
        <h1 className="text-[22px] font-bold tracking-[-0.02em]">Taste Gate Editor</h1>
        <p className="mt-1 text-[14px] text-ink-2">
          {usesEmail ? "Masuk pakai akun editor GEROMBALL Picks." : "Masuk pakai token editor buat review antrean kandidat."}
        </p>
      </div>

      {usesEmail && (
        <div role="group" aria-label="Cara masuk" className="grid grid-cols-2 rounded-full border border-specular bg-well p-1">
          {(["password", "magic"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={method === m}
              onClick={() => pick(m)}
              className={cn(
                "min-h-10 rounded-full text-[13.5px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                method === m ? "bg-accent text-accent-ink" : "text-ink-2 [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink",
              )}
            >
              {m === "password" ? "Password" : "Link email"}
            </button>
          ))}
        </div>
      )}

      {usesEmail && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-email`} className="text-[13px] font-semibold text-ink-2">
            Email
          </label>
          <input
            id={`${id}-email`}
            type="email"
            inputMode="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            aria-invalid={status === "error" && fieldError}
            aria-describedby={status === "error" || status === "sent" ? `${id}-msg` : undefined}
            className="field"
          />
        </div>
      )}

      {usesSecret && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-secret`} className="text-[13px] font-semibold text-ink-2">
            {usesEmail ? "Password" : "Token editor"}
          </label>
          <input
            id={`${id}-secret`}
            type="password"
            autoComplete="current-password"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            required
            aria-invalid={status === "error" && fieldError}
            aria-describedby={status === "error" ? `${id}-msg` : undefined}
            className="field"
          />
        </div>
      )}

      {(status === "error" || status === "sent") && message && (
        <p id={`${id}-msg`} role={status === "error" ? "alert" : "status"} className={cn("text-[13px]", status === "error" ? "text-quarantine" : "text-verified")}>
          {message}
        </p>
      )}

      <button type="submit" disabled={!canSubmit} className="btn btn-buy grid min-h-11 text-[14px]">
        <span className={cn("[grid-area:1/1]", status === "sending" && "invisible")}>{label}</span>
        <span aria-hidden className={cn("[grid-area:1/1]", status !== "sending" && "invisible")}>
          Mengecek…
        </span>
      </button>
    </form>
  );
}
