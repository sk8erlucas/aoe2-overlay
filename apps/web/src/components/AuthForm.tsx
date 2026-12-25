"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { safeNext } from "@/lib/safe-next";
import { useT } from "./LangProvider";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const params = useSearchParams();
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const register = mode === "register";
  // Discord aparece solo si la API lo tiene configurado.
  const [discord, setDiscord] = useState(false);
  useEffect(() => {
    api<{ discord: boolean }>("/api/login-options")
      .then((o) => setDiscord(o.discord))
      .catch(() => setDiscord(false));
  }, []);

  const withDiscord = async () => {
    setBusy(true);
    setError(null);
    try {
      const { url } = await api<{ url: string }>("/api/auth/sign-in/social", {
        method: "POST",
        body: {
          provider: "discord",
          callbackURL: `${window.location.origin}${safeNext(params.get("next"))}`,
          errorCallbackURL: `${window.location.origin}/ingresar`,
        },
      });
      window.location.assign(url);
    } catch (err) {
      setError(errorMessage(err, t));
      setBusy(false);
    }
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (register && data.password !== data.password2) {
      setError(t.auth.mismatch);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api(register ? "/api/auth/sign-up/email" : "/api/auth/sign-in/email", {
        method: "POST",
        body: register
          ? { name: data.name, email: data.email, password: data.password }
          : { email: data.email, password: data.password },
      });
      // Navegación completa: así el header (layout en caché) muestra la sesión nueva.
      window.location.assign(safeNext(params.get("next")));
    } catch (err) {
      const msg = errorMessage(err, t);
      setError(
        /invalid email or password/i.test(msg)
          ? t.auth.wrong
          : /already exists/i.test(msg)
            ? t.auth.exists
            : msg,
      );
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card mx-auto max-w-md space-y-4 p-6">
      <h1 className="font-display text-4xl tracking-wide">
        {register ? t.auth.registerTitle : t.auth.loginTitle}
      </h1>
      {register && (
        <label className="block text-sm">
          <span className="label text-xs text-ink/60">{t.auth.name}</span>
          <input
            className="field mt-1"
            name="name"
            required
            maxLength={40}
            autoComplete="nickname"
          />
        </label>
      )}
      <label className="block text-sm">
        <span className="label text-xs text-ink/60">{t.auth.email}</span>
        <input className="field mt-1" name="email" type="email" required autoComplete="email" />
      </label>
      <label className="block text-sm">
        <span className="label text-xs text-ink/60">{t.auth.password}</span>
        <input
          className="field mt-1"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={register ? "new-password" : "current-password"}
        />
      </label>
      {register && (
        <label className="block text-sm">
          <span className="label text-xs text-ink/60">{t.auth.password2}</span>
          <input
            className="field mt-1"
            name="password2"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
          />
        </label>
      )}
      {error && (
        <p className="text-sm text-red" role="alert">
          {error}
        </p>
      )}
      <button className="btn btn-red w-full" disabled={busy}>
        {busy ? "…" : register ? t.auth.register : t.auth.login}
      </button>
      {discord && (
        <button
          type="button"
          className="btn btn-ghost w-full"
          disabled={busy}
          onClick={() => void withDiscord()}
        >
          {register ? t.auth.registerDiscord : t.auth.loginDiscord}
        </button>
      )}
      <p className="text-center text-sm text-ink/70">
        {register ? (
          <>
            {t.auth.haveAccount}{" "}
            <Link className="text-red underline" href="/ingresar">
              {t.common.signInLink}
            </Link>
          </>
        ) : (
          <>
            {t.auth.noAccount}{" "}
            <Link className="text-red underline" href="/registro">
              {t.auth.createFree}
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
