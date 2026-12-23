"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Ends the editor session (Supabase cookies + password cookie) and returns to /admin/login. */
export function SignOutButton() {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");

  async function signOut() {
    if (status === "sending") return;
    setStatus("sending");
    const res = await fetch("/api/admin/session", { method: "DELETE" }).catch(() => null);
    if (!res?.ok) {
      setStatus("error");
      return;
    }
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={status === "sending"}
      aria-describedby={status === "error" ? "signout-err" : undefined}
      className="btn btn-ghost relative grid min-h-10 self-stretch text-[13px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <span className={cn("[grid-area:1/1]", status === "sending" && "invisible")}>Keluar</span>
      <span aria-hidden className={cn("[grid-area:1/1]", status !== "sending" && "invisible")}>
        Keluar…
      </span>
      {status === "error" && (
        <span id="signout-err" role="alert" className="absolute top-full right-0 mt-1 whitespace-nowrap text-[12px] font-medium text-quarantine">
          Gagal keluar. Coba lagi.
        </span>
      )}
    </button>
  );
}
