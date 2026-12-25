"use client";

import type { Strategy } from "@age-overlay/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { StepTimeline } from "@/components/StepTimeline";
import { downloadJson } from "@/components/StrategyActions";
import { IMPORT_STORAGE_KEY } from "@/components/editor/imported";
import { civLabel, mapLabel } from "@/lib/labels";
import { decodeStrategyPayload, payloadFromHash } from "@/lib/transfer";
import { useLang, useT } from "./LangProvider";

type State =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "error"; error: "format" | "invalid" }
  | { status: "ok"; strategy: Strategy };

/** Lee la estrategia del fragmento del link, la muestra y permite pasarla al editor. */
export function ImportFromLink() {
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const payload = payloadFromHash(window.location.hash);
    if (!payload) {
      setState({ status: "empty" });
      return;
    }
    let alive = true;
    decodeStrategyPayload(payload).then((r) => {
      if (alive)
        setState(
          r.ok ? { status: "ok", strategy: r.strategy } : { status: "error", error: r.error },
        );
    });
    return () => {
      alive = false;
    };
  }, []);

  if (state.status === "loading")
    return <p className="text-sm text-ink/70">{t.importLink.reading}</p>;
  if (state.status !== "ok") {
    return (
      <div className="card space-y-3 p-5 text-sm">
        <p>{state.status === "empty" ? t.importLink.empty : t.importLink[state.error]}</p>
        <p className="text-ink/70">
          {t.importLink.alsoBefore} <strong>{t.importLink.alsoButton}</strong>{" "}
          {t.importLink.alsoMiddle}{" "}
          <Link href="/estrategias/nueva" className="underline hover:text-red">
            {t.importLink.alsoLink}
          </Link>
          .
        </p>
      </div>
    );
  }

  const s = state.strategy;
  const edit = () => {
    try {
      sessionStorage.setItem(IMPORT_STORAGE_KEY, JSON.stringify(s));
    } catch {
      // Sin sessionStorage el editor arranca vacío; queda la descarga del JSON.
    }
    router.push("/estrategias/nueva?importada=1");
  };

  return (
    <div className="space-y-6">
      <section className="card space-y-2 p-5">
        <p className="label text-xs text-red">{civLabel(s.civilization, lang)}</p>
        <h2 className="font-display text-3xl tracking-wide">{s.name}</h2>
        <p className="text-sm text-ink/70">
          {t.importLink.author(s.author)}
          {s.maps?.length ? t.importLink.maps(s.maps.map((m) => mapLabel(m, lang)).join(", ")) : ""}
        </p>
        {s.description && <p className="text-sm">{s.description}</p>}
        {s.source && (
          <p className="text-sm">
            <a
              href={s.source}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="underline hover:text-red"
            >
              {t.importLink.original}
            </a>
          </p>
        )}
        <p className="text-xs text-ink/60">{t.importLink.notSaved}</p>
        <div className="flex flex-wrap gap-2 pt-2">
          <button className="btn btn-red" onClick={edit}>
            {t.importLink.editPublish}
          </button>
          <button className="btn btn-ghost" onClick={() => downloadJson(s.name, s)}>
            {t.importLink.download}
          </button>
        </div>
      </section>
      <StepTimeline strategy={s} lang={lang} />
    </div>
  );
}
