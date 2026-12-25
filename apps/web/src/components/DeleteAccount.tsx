"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useT } from "./LangProvider";

/** "Eliminar mi cuenta": pide la contraseña y borra la cuenta en la API. */
export function DeleteAccount() {
  const t = useT();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!window.confirm(t.deleteAccount.confirm)) return;
    setBusy(true);
    setError(null);
    try {
      // Las cuentas creadas con Discord no tienen contraseña: alcanza con la sesión.
      await api("/api/auth/delete-user", {
        method: "POST",
        body: password ? { password } : {},
      });
      window.location.assign("/");
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 400
          ? t.deleteAccount.wrongPassword
          : t.deleteAccount.failed,
      );
      setBusy(false);
    }
  }

  return (
    <details className="card p-5 text-sm">
      <summary className="label cursor-pointer text-red">{t.deleteAccount.title}</summary>
      <form className="mt-4 space-y-3" onSubmit={onSubmit}>
        <p className="text-ink/70">{t.deleteAccount.explain}</p>
        <label className="block space-y-1">
          <span className="text-ink/70">{t.deleteAccount.passwordLabel}</span>
          <input
            className="w-full rounded border border-ink/20 bg-white px-3 py-2"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && (
          <p className="text-red" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-red text-xs" type="submit" disabled={busy}>
          {busy ? t.deleteAccount.deleting : t.deleteAccount.title}
        </button>
      </form>
    </details>
  );
}
