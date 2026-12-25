// Cuenta visitas para las estadísticas públicas, guardando solo totales por día.
//
// Para contar a un visitante una sola vez por día, cada uno deja marcas: hashes de su
// dirección y su navegador con una clave al azar. La clave vive solo en memoria (nunca
// en la base ni en sus backups) y cambia cada día: sin ella una marca no dice nada, y
// nadie puede ser seguido de un día al otro. El precio: si la API se reinicia, quien
// vuelve ese mismo día cuenta otra vez. Supone una sola instancia de la API.
//
// Métricas de `daily_stats` (key entre paréntesis):
//   views                    páginas vistas de la web
//   visitors                 visitantes de la web (una vez por día)
//   section (sección)        páginas vistas por sección
//   device (mobile|desktop)  y language (es|en|other): de cada visitante, una vez por día
//   strategy (id)            vistas de la página de una estrategia, una vez por día y visitante
//   overlays                 overlays abiertos (cada PC una vez por día)
//   overlay_version (versión, "" = 0.4.3 o anterior)
//   plays                    estrategias jugadas en el overlay
//   played (id)              jugadas de cada estrategia, una vez por día y PC
import { createHmac, randomBytes } from "node:crypto";
import { type StatSection, addDays, dayOf, deviceOf, isBot, languageOf } from "@age-overlay/shared";
import { lt, sql } from "drizzle-orm";
import type { FastifyRequest } from "fastify";
import type { Database } from "../db/client";
import { dailyStats, visitMarks } from "../db/schema";

/** Suma uno a un total. Con `mark`, solo si nadie dejó esa marca hoy. */
type Add = { metric: string; key?: string; mark?: string };

/** El período más largo de la página, dos veces. Los totales más viejos no se muestran. */
const KEEP_DAYS = 730;

const hmac = (key: string, value: string) =>
  createHmac("sha256", key).update(value).digest("base64url");

let today = { day: "", key: "" };

/** La clave del día: nueva cada día UTC y solo en memoria. */
function keyOf(day: string) {
  if (today.day !== day) today = { day, key: randomBytes(32).toString("base64url") };
  return today.key;
}

/** Ventanas de tiempo en memoria: cuántos avisos mandó cada dirección. */
const windows = new Map<string, { count: number; until: number }>();

function allow(id: string, max: number, ms: number, now = Date.now()): boolean {
  const hit = windows.get(id);
  if (!hit || hit.until <= now) {
    // No dejar crecer el mapa sin límite: se limpia lo vencido cuando se llena.
    if (windows.size > 50_000) for (const [k, v] of windows) if (v.until <= now) windows.delete(k);
    windows.set(id, { count: 1, until: now + ms });
    return true;
  }
  hit.count += 1;
  return hit.count <= max;
}

type Visitor = { address: string; userAgent: string };

/** A quién contar, o null para robots y para quien manda demasiados avisos. */
function visitorOf(req: FastifyRequest): Visitor | null {
  const userAgent = req.headers["user-agent"];
  if (!userAgent || isBot(userAgent)) return null;
  const address = req.ip || "local";
  // Nadie abre tantas páginas: evita que una dirección infle los totales o llene la tabla.
  if (!allow(`minute:${address}`, 60, 60_000) || !allow(`day:${address}`, 1000, 86_400_000)) {
    return null;
  }
  // Tampoco llega tanto a todo el sitio: contar nunca debe frenar la base para el resto.
  if (!allow("all", 1200, 60_000)) return null;
  return { address, userAgent };
}

/** La marca de hacer `what` hoy: distinta para cada cosa, así no se pueden unir entre sí. */
const markOf = (day: string, what: string, { address, userAgent }: Visitor) =>
  hmac(keyOf(day), JSON.stringify([what, address, userAgent]));

export function createVisits(db: Database) {
  /** Deja las marcas y suma a los totales en una sola consulta: se guarda todo o nada. */
  async function add(day: string, adds: Add[]) {
    // Siempre en el mismo orden, así dos visitas a la vez no se esperan entre sí.
    const order = ({ metric, key = "", mark }: Add) => `${mark ? 0 : 1} ${metric} ${key}`;
    const rows = [...adds].sort((a, b) => (order(a) < order(b) ? -1 : 1));
    const marks = [...new Set(rows.flatMap((r) => r.mark ?? []))].sort();
    const fresh = marks.length
      ? sql`INSERT INTO visit_marks (day, mark) VALUES ${sql.join(
          marks.map((m) => sql`(${day}::date, ${m})`),
          sql`, `,
        )} ON CONFLICT DO NOTHING RETURNING mark`
      : sql`SELECT NULL::text AS mark WHERE false`;
    const values = sql.join(
      rows.map((r) => sql`(${r.metric}::text, ${r.key ?? ""}::text, ${r.mark ?? ""}::text)`),
      sql`, `,
    );
    await db.execute(sql`
      WITH fresh AS (${fresh})
      INSERT INTO daily_stats (day, metric, key, count)
      SELECT ${day}::date, t.metric, t.key, 1
      FROM (VALUES ${values}) AS t(metric, key, mark)
      WHERE t.mark = '' OR t.mark IN (SELECT mark FROM fresh)
      ON CONFLICT (metric, day, key) DO UPDATE SET count = daily_stats.count + 1`);
  }

  /** Una página de la web, y el dispositivo y el idioma si es la primera del visitante hoy. */
  async function countPage(req: FastifyRequest, section: StatSection, strategyId?: string) {
    const visitor = visitorOf(req);
    if (!visitor) return;
    const day = dayOf(new Date());
    const mark = markOf(day, "visit", visitor);
    await add(day, [
      { metric: "views" },
      { metric: "section", key: section },
      { metric: "visitors", mark },
      { metric: "device", key: deviceOf(visitor.userAgent), mark },
      { metric: "language", key: languageOf(req.headers["accept-language"]), mark },
      ...(strategyId
        ? [
            {
              metric: "strategy",
              key: strategyId,
              mark: markOf(day, `strategy:${strategyId}`, visitor),
            },
          ]
        : []),
    ]);
  }

  /** Un overlay que pidió las estrategias: cada PC una vez por día, con su versión. */
  async function countOverlay(req: FastifyRequest, version: string | null) {
    const visitor = visitorOf(req);
    if (!visitor) return;
    const day = dayOf(new Date());
    const mark = markOf(day, "overlay", visitor);
    await add(day, [
      { metric: "overlays", mark },
      { metric: "overlay_version", key: version ?? "", mark },
    ]);
  }

  /** Una estrategia jugada en el overlay: una vez por día, PC y estrategia. */
  async function countPlay(req: FastifyRequest, strategyId: string) {
    const visitor = visitorOf(req);
    if (!visitor) return;
    const day = dayOf(new Date());
    await add(day, [
      { metric: "plays", mark: markOf(day, `play:${strategyId}`, visitor) },
      { metric: "played", key: strategyId, mark: markOf(day, `play:${strategyId}`, visitor) },
    ]);
  }

  /** Corre cada hora: borra las marcas de días pasados y los totales de hace más de dos años. */
  async function deleteStale() {
    const now = dayOf(new Date());
    await db.delete(visitMarks).where(lt(visitMarks.day, now));
    await db.delete(dailyStats).where(lt(dailyStats.day, addDays(now, -KEEP_DAYS)));
  }

  return { countPage, countOverlay, countPlay, deleteStale };
}

export type Visits = ReturnType<typeof createVisits>;

/** Para los tests: vacía los topes en memoria. */
export function resetVisitLimits() {
  windows.clear();
}
