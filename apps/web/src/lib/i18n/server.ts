import "server-only";
import { cookies, headers } from "next/headers";
import { LANG_COOKIE, MESSAGES, pickLang, type Lang, type Messages } from ".";

/** Idioma del pedido actual (Server Components y generateMetadata). */
export async function getLang(): Promise<Lang> {
  const [jar, h] = await Promise.all([cookies(), headers()]);
  return pickLang(jar.get(LANG_COOKIE)?.value, h.get("accept-language"));
}

/** Textos del idioma del pedido actual. */
export async function getT(): Promise<Messages> {
  return MESSAGES[await getLang()];
}
