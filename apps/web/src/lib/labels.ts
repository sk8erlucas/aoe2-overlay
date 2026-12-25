import { CIVS, MAPS } from "@age-overlay/game-data";
import { MESSAGES, type Lang } from "./i18n";

/** Civilizaciones ordenadas por su nombre en el idioma pedido. */
export const civsByName = (lang: Lang) =>
  [...CIVS].sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang));
export const mapsByName = (lang: Lang) =>
  [...MAPS].sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang));

/** "Malay" → "Malayos" / "Malay"; "Generic" o lista vacía → "Cualquier civ". */
export function civLabel(civilization: string | string[], lang: Lang): string {
  const list = (Array.isArray(civilization) ? civilization : [civilization]).filter(
    (c) => !["any", "generic"].includes(c.toLowerCase()),
  );
  if (list.length === 0) return MESSAGES[lang].common.anyCiv;
  return list
    .map((c) => CIVS.find((x) => x.name.en.toLowerCase() === c.toLowerCase())?.name[lang] ?? c)
    .join(", ");
}

export function mapLabel(id: string, lang: Lang): string {
  return MAPS.find((m) => m.id === id.toLowerCase())?.name[lang] ?? id;
}
