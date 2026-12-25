"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useT } from "./LangProvider";

type Step = "enter" | "confirm" | "approved" | "denied";

/** Formato del código que muestra el overlay: ABCD-EFGH. */
const pretty = (code: string) => {
  const c = code.replace(/[^a-z0-9]/gi, "").toUpperCase();
  return c.length === 8 ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
};

export function DeviceApproval({
  initialCode,
  userName,
}: {
  initialCode: string;
  userName: string;
}) {
  const t = useT();
  const [code, setCode] = useState(pretty(initialCode));
  const [step, setStep] = useState<Step>("enter");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const userCode = code.replace(/[^a-z0-9]/gi, "").toUpperCase();

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      const msg = errorMessage(e, t);
      setError(
        /invalid user code/i.test(msg)
          ? t.device.badCode
          : /expired/i.test(msg)
            ? t.device.expired
            : /already processed/i.test(msg)
              ? t.device.used
              : msg,
      );
    } finally {
      setBusy(false);
    }
  };

  // GET /device asocia el código a la sesión actual; después se aprueba o rechaza.
  const check = () =>
    run(async () => {
      const r = await api<{ status: string }>(
        `/api/auth/device?user_code=${encodeURIComponent(userCode)}`,
      );
      if (r.status !== "pending") throw new Error("already processed");
      setStep("confirm");
    });

  const decide = (approve: boolean) =>
    run(async () => {
      await api(`/api/auth/device/${approve ? "approve" : "deny"}`, {
        method: "POST",
        body: { userCode },
      });
      setStep(approve ? "approved" : "denied");
    });

  return (
    <div className="card mx-auto max-w-md space-y-4 p-6">
      <h1 className="font-display text-4xl tracking-wide">{t.device.title}</h1>

      {step === "enter" && (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void check();
          }}
        >
          <p className="text-sm text-ink/70">
            {t.device.enterBefore} <strong>{t.device.enterWhere}</strong>.
          </p>
          <input
            className="field text-center font-mono text-2xl tracking-[0.3em] uppercase"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="ABCD-EFGH"
            autoComplete="off"
            spellCheck={false}
            maxLength={12}
            required
            aria-label={t.device.codeLabel}
          />
          <button className="btn btn-red w-full" disabled={busy || userCode.length < 8}>
            {busy ? "…" : t.common.continue}
          </button>
        </form>
      )}

      {step === "confirm" && (
        <div className="space-y-4">
          <p className="text-ink/80">
            {t.device.confirmBefore} <strong>{userName}</strong>
            {t.device.confirmAfter}
          </p>
          <p className="text-center font-mono text-2xl tracking-[0.3em]">{pretty(userCode)}</p>
          <p className="text-xs text-ink/60">{t.device.warning}</p>
          <div className="flex gap-2">
            <button className="btn btn-red flex-1" disabled={busy} onClick={() => decide(true)}>
              {t.device.connect}
            </button>
            <button className="btn btn-ghost flex-1" disabled={busy} onClick={() => decide(false)}>
              {t.common.cancel}
            </button>
          </div>
        </div>
      )}

      {step === "approved" && <p className="text-ink/80">{t.device.approved}</p>}
      {step === "denied" && <p className="text-ink/80">{t.device.denied}</p>}

      {error && (
        <p className="text-sm text-red" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
