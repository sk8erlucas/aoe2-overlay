// Los totales de /estadisticas, leídos como mucho cada pocos minutos por período.
import {
  type StatEntry,
  type StatPoint,
  type StatRange,
  MIN_TOP_COUNT,
  byCount,
  cumulative,
  dayOf,
  rangeStart,
  series,
} from "@age-overlay/shared";
import { and, eq, gte, inArray, sql } from "drizzle-orm";
import type { Database } from "../db/client";
import { dailyStats, results, strategies, user } from "../db/schema";

const TTL_MS = 5 * 60_000;
const TOP = 10;
const ACCOUNT_WEEKS = 26;

export type TopStrategy = { slug: string; name: string; civilization: string; count: number };
export type Release = { version: string; publishedAt: string; downloads: number };

export type Stats = {
  /** Desde qué día se cuentan las visitas; null antes de la primera. */
  since: string | null;
  from: string;
  today: string;
  totals: Record<"visitors" | "views" | "strategyViews" | "overlays" | "plays", number>;
  /** Visitantes y páginas vistas. */
  traffic: StatPoint[];
  overlays: StatPoint[];
  plays: StatPoint[];
  sections: StatEntry[];
  devices: StatEntry[];
  languages: StatEntry[];
  /** Versiones del overlay en uso ("" = 0.4.3 o anterior, que no la mandan). */
  versions: StatEntry[];
  topViewed: TopStrategy[];
  topPlayed: TopStrategy[];
  /** Resultados reportados en el período: partidas y ganadas, por día. */
  results: { games: number; wins: number; daily: StatPoint[] };
  accounts: { total: number; weekly: StatPoint[] };
  strategies: { public: number; weekly: StatPoint[] };
};

type DailyRow = { day: string; metric: string; count: number };

/** Las estrategias públicas más vistas o jugadas: las ocultas no se nombran. */
async function top(db: Database, metric: string, from: string): Promise<TopStrategy[]> {
  const rows = await db
    .select({ key: dailyStats.key, count: sql<number>`sum(${dailyStats.count})::int` })
    .from(dailyStats)
    .where(and(eq(dailyStats.metric, metric), gte(dailyStats.day, from)))
    .groupBy(dailyStats.key)
    .having(sql`sum(${dailyStats.count}) >= ${MIN_TOP_COUNT}`)
    .orderBy(sql`2 desc`, dailyStats.key)
    .limit(TOP * 3);
  // Las claves son UUID: lo que no lo sea no se busca (Postgres rechazaría la consulta).
  const ids = rows.map((r) => r.key).filter((k) => /^[0-9a-f-]{36}$/i.test(k));
  if (ids.length === 0) return [];
  const found = await db
    .select({
      id: strategies.id,
      slug: strategies.slug,
      name: strategies.name,
      data: strategies.data,
    })
    .from(strategies)
    .where(and(inArray(strategies.id, ids), eq(strategies.visibility, "public")));
  const byId = new Map(found.map((s) => [s.id, s]));
  return rows
    .flatMap((r) => {
      const s = byId.get(r.key);
      if (!s) return [];
      const civ = s.data.civilization;
      return [
        {
          slug: s.slug,
          name: s.name,
          civilization: Array.isArray(civ) ? civ.join(", ") : civ,
          count: r.count,
        },
      ];
    })
    .slice(0, TOP);
}

/** Cuántas filas se crearon por día (cuentas, estrategias): solo la cantidad. */
async function createdPerDay(db: Database, table: typeof user | typeof strategies) {
  const day = sql<string>`to_char(${table.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`;
  const query = db
    .select({ day, count: sql<number>`count(*)::int` })
    .from(table)
    .$dynamic();
  if (table === strategies) query.where(eq(strategies.visibility, "public"));
  return query.groupBy(day);
}

async function load(db: Database, range: StatRange): Promise<Stats> {
  const today = dayOf(new Date());
  const from = rangeStart(today, range);
  const [first, daily, keyed, viewed, played, games, accounts, created] = await Promise.all([
    db
      .select({ day: sql<string | null>`min(${dailyStats.day})` })
      .from(dailyStats)
      .where(eq(dailyStats.metric, "views")),
    db
      .select({
        day: dailyStats.day,
        metric: dailyStats.metric,
        count: sql<number>`sum(${dailyStats.count})::int`,
      })
      .from(dailyStats)
      .where(
        and(
          inArray(dailyStats.metric, ["visitors", "views", "overlays", "plays", "strategy"]),
          gte(dailyStats.day, from),
        ),
      )
      .groupBy(dailyStats.day, dailyStats.metric),
    db
      .select({
        metric: dailyStats.metric,
        key: dailyStats.key,
        count: sql<number>`sum(${dailyStats.count})::int`,
      })
      .from(dailyStats)
      .where(
        and(
          inArray(dailyStats.metric, ["section", "device", "language", "overlay_version"]),
          gte(dailyStats.day, from),
        ),
      )
      .groupBy(dailyStats.metric, dailyStats.key),
    top(db, "strategy", from),
    top(db, "played", from),
    db
      .select({
        day: sql<string>`to_char(${results.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`,
        won: results.won,
        count: sql<number>`count(*)::int`,
      })
      .from(results)
      .where(gte(results.createdAt, new Date(from)))
      .groupBy(sql`1`, results.won),
    createdPerDay(db, user),
    createdPerDay(db, strategies),
  ]);

  const days: DailyRow[] = daily.map((r) => ({
    day: String(r.day),
    metric: r.metric,
    count: r.count,
  }));
  const total = (metric: string) =>
    days.reduce((sum, r) => (r.metric === metric ? sum + r.count : sum), 0);
  const entries = (metric: string) =>
    keyed
      .filter((r) => r.metric === metric)
      .map((r) => ({ key: r.key, count: r.count }))
      .sort(byCount);
  const resultDays: DailyRow[] = games.map((g) => ({
    day: g.day,
    metric: g.won ? "wins" : "losses",
    count: g.count,
  }));
  const sum = (rows: Array<{ count: number }>) => rows.reduce((n, r) => n + r.count, 0);

  return {
    since: first[0]?.day ? String(first[0].day) : null,
    from,
    today,
    totals: {
      visitors: total("visitors"),
      views: total("views"),
      strategyViews: total("strategy"),
      overlays: total("overlays"),
      plays: total("plays"),
    },
    traffic: series(days, ["visitors", "views"], from, today),
    overlays: series(days, ["overlays"], from, today),
    plays: series(days, ["plays"], from, today),
    sections: entries("section"),
    devices: entries("device"),
    languages: entries("language"),
    versions: entries("overlay_version"),
    topViewed: viewed,
    topPlayed: played,
    results: {
      games: sum(resultDays),
      wins: sum(resultDays.filter((r) => r.metric === "wins")),
      daily: series(resultDays, ["wins", "losses"], from, today),
    },
    accounts: { total: sum(accounts), weekly: cumulative(accounts, today, ACCOUNT_WEEKS) },
    strategies: { public: sum(created), weekly: cumulative(created, today, ACCOUNT_WEEKS) },
  };
}

export function createStats(db: Database) {
  const cached = new Map<StatRange, { at: number; value: Promise<Stats> }>();
  return (range: StatRange): Promise<Stats> => {
    const hit = cached.get(range);
    if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
    const entry = { at: Date.now(), value: load(db, range) };
    cached.set(range, entry);
    // Un error no se guarda: la próxima visita vuelve a intentar.
    entry.value.catch(() => {
      if (cached.get(range) === entry) cached.delete(range);
    });
    return entry.value;
  };
}

// --- Descargas del instalador, según GitHub ---------------------------------

export const RELEASES_API = "https://api.github.com/repos/sk8erlucas/aoe2-overlay/releases";
const RELEASES_TTL_MS = 60 * 60_000;

type GitHubRelease = {
  tag_name: string;
  published_at: string | null;
  draft: boolean;
  assets: Array<{ name: string; download_count: number }>;
};

/** Descargas de los instaladores (.exe y .msi) de cada versión. Las del actualizador cuentan. */
export function toReleases(list: GitHubRelease[]): Release[] {
  return list
    .filter((r) => !r.draft && r.published_at)
    .map((r) => ({
      version: r.tag_name.replace(/^v/, ""),
      publishedAt: r.published_at!.slice(0, 10),
      downloads: r.assets
        .filter((a) => /\.(exe|msi)$/i.test(a.name))
        .reduce((n, a) => n + a.download_count, 0),
    }));
}

export function createReleases(fetchImpl: typeof fetch = fetch) {
  let cached: { at: number; value: Promise<Release[] | null> } | null = null;
  async function load(): Promise<Release[] | null> {
    const res = await fetchImpl(`${RELEASES_API}?per_page=100`, {
      headers: { accept: "application/vnd.github+json", "user-agent": "aoe2-overlay-api" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`GitHub respondió ${res.status}`);
    return toReleases((await res.json()) as GitHubRelease[]);
  }
  /** null si GitHub no responde: la página lo dice en vez de mostrar un cero. */
  return (): Promise<Release[] | null> => {
    if (cached && Date.now() - cached.at < RELEASES_TTL_MS) return cached.value;
    const entry: { at: number; value: Promise<Release[] | null> } = {
      at: Date.now(),
      value: null!,
    };
    entry.value = load().catch(() => {
      // Reintentar en un minuto, no en cada visita.
      entry.at = Date.now() - RELEASES_TTL_MS + 60_000;
      return null;
    });
    cached = entry;
    return entry.value;
  };
}
