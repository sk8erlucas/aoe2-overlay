"use client";

import { api } from "@/lib/api";
import { useT } from "./LangProvider";

export function SignOutButton() {
  const t = useT();
  return (
    <button
      className="btn btn-ghost text-xs"
      onClick={async () => {
        await api("/api/auth/sign-out", { method: "POST", body: {} }).catch(() => {});
        window.location.assign("/");
      }}
    >
      {t.nav.signOut}
    </button>
  );
}
