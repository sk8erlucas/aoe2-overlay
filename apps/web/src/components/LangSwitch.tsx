"use client";

import { useRouter } from "next/navigation";
import { LANG_COOKIE, LANGS } from "@/lib/i18n";
import { useLang, useT } from "./LangProvider";

/** ES / EN: guarda la elección en una cookie por un año y vuelve a pedir la página. */
export function LangSwitch({ className = "" }: { className?: string }) {
  const router = useRouter();
  const lang = useLang();
  const t = useT();
  return (
    <div role="group" aria-label={t.lang.label} className={`label flex gap-1 text-xs ${className}`}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={l === lang}
          title={t.lang[l]}
          className={`rounded-full px-2 py-1 ${l === lang ? "bg-ink text-cream" : "hover:text-red"}`}
          onClick={() => {
            if (l === lang) return;
            document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
            router.refresh();
          }}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
