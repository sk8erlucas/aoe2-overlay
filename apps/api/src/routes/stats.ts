import { type StatRange, STAT_SECTIONS, parseStatRange } from "@age-overlay/shared";
import { and, eq } from "drizzle-orm";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import type { Database } from "../db/client";
import { strategies } from "../db/schema";
import type { Release, Stats } from "../lib/stats";
import type { Visits } from "../lib/visits";

interface Deps {
  db: Database;
  visits: Visits;
  stats: (range: StatRange) => Promise<Stats>;
  releases: () => Promise<Release[] | null>;
  /** Orígenes que pueden avisar visitas (la web) y jugadas (el overlay). */
  webOrigins: string[];
  overlayOrigins: string[];
}

const entry = z.object({ key: z.string(), count: z.number() });
const point = z.object({ day: z.string(), values: z.array(z.number()) });
const topStrategy = z.object({
  slug: z.string(),
  name: z.string(),
  civilization: z.string(),
  count: z.number(),
});

const statsResponse = z.object({
  since: z.string().nullable(),
  from: z.string(),
  today: z.string(),
  totals: z.object({
    visitors: z.number(),
    views: z.number(),
    strategyViews: z.number(),
    overlays: z.number(),
    plays: z.number(),
  }),
  traffic: z.array(point),
  overlays: z.array(point),
  plays: z.array(point),
  sections: z.array(entry),
  devices: z.array(entry),
  languages: z.array(entry),
  versions: z.array(entry),
  topViewed: z.array(topStrategy),
  topPlayed: z.array(topStrategy),
  results: z.object({ games: z.number(), wins: z.number(), daily: z.array(point) }),
  accounts: z.object({ total: z.number(), weekly: z.array(point) }),
  strategies: z.object({ public: z.number(), weekly: z.array(point) }),
  /** null si GitHub no respondió. */
  releases: z
    .array(z.object({ version: z.string(), publishedAt: z.string(), downloads: z.number() }))
    .nullable(),
});

export type StatsResponse = z.infer<typeof statsResponse>;

const slug = z.string().min(1).max(200);

export const statsRoutes: FastifyPluginAsyncZod<Deps> = async (app, deps) => {
  const { db, visits } = deps;
  const from = (origin: string | undefined, allowed: string[]) =>
    !!origin && allowed.includes(origin);

  async function publicId(s: string): Promise<string | null> {
    const [row] = await db
      .select({ id: strategies.id })
      .from(strategies)
      .where(and(eq(strategies.slug, s), eq(strategies.visibility, "public")))
      .limit(1);
    return row?.id ?? null;
  }

  app.post(
    "/visits",
    {
      schema: {
        tags: ["estadísticas"],
        summary: "Avisa una página vista de la web (para /estadisticas). No responde nada",
        body: z.object({ section: z.enum(STAT_SECTIONS), strategy: slug.optional() }),
        response: { 204: z.null() },
      },
    },
    async (req, reply) => {
      // Solo desde la web: otro sitio no puede sumar visitas con el navegador de un usuario.
      if (from(req.headers.origin, deps.webOrigins)) {
        const id = req.body.strategy ? await publicId(req.body.strategy) : null;
        await visits
          .countPage(req, req.body.section, id ?? undefined)
          .catch((e: unknown) => req.log.error(e, "no se pudo contar la visita"));
      }
      return reply.status(204).send(null);
    },
  );

  app.post(
    "/overlay/played",
    {
      schema: {
        tags: ["overlay"],
        summary: "Avisa que se empezó a jugar una estrategia en el overlay. No responde nada",
        body: z.object({ slug }),
        response: { 204: z.null() },
      },
    },
    async (req, reply) => {
      if (from(req.headers.origin, deps.overlayOrigins)) {
        const id = await publicId(req.body.slug);
        if (id) {
          await visits
            .countPlay(req, id)
            .catch((e: unknown) => req.log.error(e, "no se pudo contar la jugada"));
        }
      }
      return reply.status(204).send(null);
    },
  );

  app.get(
    "/stats",
    {
      schema: {
        tags: ["estadísticas"],
        summary: "Estadísticas públicas del sitio y del overlay (solo totales)",
        querystring: z.object({ days: z.string().optional() }),
        response: { 200: statsResponse },
      },
    },
    async (req, reply) => {
      const [stats, releases] = await Promise.all([
        deps.stats(parseStatRange(req.query.days)),
        deps.releases(),
      ]);
      reply.header("cache-control", "public, max-age=300");
      return { ...stats, releases };
    },
  );
};
