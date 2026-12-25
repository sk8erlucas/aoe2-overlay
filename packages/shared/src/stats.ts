// Estadísticas públicas (/estadisticas): qué se cuenta y cómo se arman los totales.
// Lo usan la API (que cuenta y suma) y la web (que dibuja). Funciones puras, sin dependencias.

/** Partes de la web. El navegador manda una de estas, nunca la dirección de la página. */
export const STAT_SECTIONS = [
  "home",
  "strategies",
  "strategy",
  "create",
  "import",
  "download",
  "account",
  "moderation",
  "privacy",
  "stats",
  "other",
] as const;
export type StatSection = (typeof STAT_SECTIONS)[number];

const BY_PATH: Record<string, StatSection> = {
  "": "home",
  estrategias: "strategies",
  descargar: "download",
  ingresar: "account",
  registro: "account",
  perfil: "account",
  dispositivo: "account",
  moderacion: "moderation",
  privacidad: "privacy",
  estadisticas: "stats",
};

/** La sección de una dirección de la web ("/estrategias/hunos-fc" → "strategy"). */
export function sectionOf(pathname: string): StatSection {
  const [first = "", second, third] = pathname.split("/").slice(1);
  if (first === "estrategias" && second) {
    if (second === "nueva" || third === "editar") return "create";
    if (second === "importar") return "import";
    return "strategy";
  }
  return Object.hasOwn(BY_PATH, first) ? BY_PATH[first]! : "other";
}

export const isStatSection = (v: unknown): v is StatSection =>
  (STAT_SECTIONS as readonly unknown[]).includes(v);

/** Buscadores, vistas previas de links y monitores que ejecutan JavaScript. Sin user agent no es un navegador. */
export function isBot(userAgent: string | null | undefined): boolean {
  return (
    !userAgent ||
    /bot\b|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|monitor|pingdom|uptime|python|curl|wget/i.test(
      userAgent,
    )
  );
}

export const deviceOf = (userAgent: string) =>
  /Mobi|Android|iPhone|iPad|Tablet/i.test(userAgent) ? "mobile" : "desktop";

/** Idioma preferido del navegador, reducido a los que importan para el proyecto. */
export function languageOf(acceptLanguage: string | null | undefined): "es" | "en" | "other" {
  const first = acceptLanguage?.split(",")[0]?.trim().slice(0, 2).toLowerCase();
  return first === "es" || first === "en" ? first : "other";
}

/** Días que se pueden elegir en la página. */
export const STAT_RANGES = [7, 30, 90, 365] as const;
export type StatRange = (typeof STAT_RANGES)[number];
export const DEFAULT_STAT_RANGE: StatRange = 30;

export const parseStatRange = (v: unknown): StatRange =>
  STAT_RANGES.find((r) => String(r) === String(v)) ?? DEFAULT_STAT_RANGE;

/** Una estrategia con menos vistas (o partidas) en el período no entra en el ranking. */
export const MIN_TOP_COUNT = 3;

const DAY_MS = 86_400_000;

/** Un día UTC como AAAA-MM-DD. */
export const dayOf = (date: Date) => date.toISOString().slice(0, 10);
export const addDays = (day: string, n: number) => dayOf(new Date(Date.parse(day) + n * DAY_MS));
/** El primer día de un período que termina hoy. */
export const rangeStart = (today: string, days: number) => addDays(today, 1 - days);

export type DayCount = { day: string; metric: string; count: number };
/** Un punto de un gráfico: un día, o la semana que empieza ese día. */
export type StatPoint = { day: string; values: number[] };

/** Más días que estos no entran de a uno en un celular. */
const MAX_DAILY = 92;

/** El lunes de la semana de un día. */
const weekOf = (day: string) => addDays(day, -((new Date(day).getUTCDay() + 6) % 7));

export const isWeekly = (from: string, today: string) => from < rangeStart(today, MAX_DAILY);

/**
 * Un valor por métrica para cada día (o semana) del período, con ceros donde no pasó
 * nada. Empieza en el primer día con datos: antes no se contaba, y eso no es un cero.
 */
export function series(
  rows: DayCount[],
  metrics: string[],
  from: string,
  today: string,
): StatPoint[] {
  const own = rows.filter((r) => metrics.includes(r.metric) && r.day >= from && r.day <= today);
  if (own.length === 0) return [];
  const start = own.reduce((min, r) => (r.day < min ? r.day : min), today);
  const bucket = isWeekly(start, today) ? weekOf : (day: string) => day;
  const points = new Map<string, StatPoint>();
  for (let day = start; day <= today; day = addDays(day, 1)) {
    const key = bucket(day);
    if (!points.has(key)) points.set(key, { day: key, values: metrics.map(() => 0) });
  }
  for (const r of own) points.get(bucket(r.day))!.values[metrics.indexOf(r.metric)]! += r.count;
  return [...points.values()];
}

/** Total acumulado al final de cada semana, hasta `weeks` semanas atrás. */
export function cumulative(
  rows: Array<{ day: string; count: number }>,
  today: string,
  weeks: number,
): StatPoint[] {
  if (rows.length === 0) return [];
  const sorted = [...rows].sort((a, b) => (a.day < b.day ? -1 : 1));
  const oldest = addDays(weekOf(today), -7 * (weeks - 1));
  const first = weekOf(sorted[0]!.day);
  const points: StatPoint[] = [];
  let total = 0;
  let i = 0;
  for (let week = first > oldest ? first : oldest; week <= today; week = addDays(week, 7)) {
    const end = addDays(week, 7);
    for (; i < sorted.length && sorted[i]!.day < end; i++) total += sorted[i]!.count;
    points.push({ day: week, values: [total] });
  }
  return points;
}

export type StatEntry = { key: string; count: number };

/** Mayor primero; a igual cantidad, por nombre, para que el orden no salte entre visitas. */
export const byCount = (a: StatEntry, b: StatEntry) =>
  b.count - a.count || a.key.localeCompare(b.key);

/** Un tope redondo para el eje de un gráfico, y la mitad cuando es un número entero. */
export function axisTicks(max: number): number[] {
  if (max <= 1) return [0, 1];
  const base = 10 ** Math.floor(Math.log10(max));
  const top = [1, 2, 4, 5, 10].map((m) => m * base).find((v) => v >= max)!;
  return top % 2 === 0 ? [0, top / 2, top] : [0, top];
}

/** Versión del overlay tal como la manda ("0.4.4"), o null si no parece una. */
export const overlayVersionOf = (v: unknown): string | null =>
  typeof v === "string" && /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v) ? v : null;
