import { en } from "./en";
import { es, type Messages } from "./es";

export type { Messages };
export const LANGS = ["es", "en"] as const;
export type Lang = (typeof LANGS)[number];

/** Cookie donde se guarda el idioma elegido con el selector. */
export const LANG_COOKIE = "lang";

export const MESSAGES: Record<Lang, Messages> = { es, en };

export const isLang = (v: unknown): v is Lang => v === "es" || v === "en";

/**
 * El idioma elegido (cookie) o, si no hay, el del navegador. Sin `Accept-Language`
 * (buscadores, scripts) queda en español: el sitio ya está indexado así.
 */
export function pickLang(cookie: string | undefined, acceptLanguage: string | null): Lang {
  if (isLang(cookie)) return cookie;
  if (!acceptLanguage?.trim()) return "es";
  const first = acceptLanguage.split(",")[0]!.trim().slice(0, 2).toLowerCase();
  return first === "es" ? "es" : "en";
}
