import { createHash } from "node:crypto";
import { overlayVersionOf } from "@age-overlay/shared";
import { desc, eq, sql } from "drizzle-orm";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import type { Database } from "../db/client";
import { strategies } from "../db/schema";
import type { Visits } from "../lib/visits";

/** Máximo de estrategias que descarga el overlay (las mejores primero). */
export const OVERLAY_SYNC_LIMIT = 500;

const itemSchema = z.object({
  slug: z.string(),
  score: z.number().int(),
  verified: z.boolean(),
  updatedAt: z.string(),
  /** JSON completo de la estrategia (formato de strategies/README.md). */
  data: z.unknown(),
});

/**
 * Sincronización del overlay: todas las estrategias públicas con su JSON completo.
 * Soporta ETag: si nada cambió, responde 304 sin cuerpo (el overlay usa su caché).
 */
export const overlayRoutes: FastifyPluginAsyncZod<{
  db: Database;
  visits: Visits;
  overlayOrigins: string[];
}> = async (app, { db, visits, overlayOrigins }) => {
  app.get(
    "/overlay/strategies",
    {
      schema: {
        tags: ["overlay"],
        summary: "Estrategias públicas completas para el overlay (con ETag)",
        querystring: z.object({
          /** Versión del overlay que pide, para las estadísticas (desde la 0.4.4). */
          v: z.string().max(20).optional(),
        }),
        response: {
          200: z.object({ items: z.array(itemSchema), generatedAt: z.string() }),
          304: z.null(),
        },
      },
    },
    async (req, reply) => {
      // Cada overlay abierto pide esto al arrancar: se cuenta una vez por día y PC.
      // Las versiones hasta la 0.4.3 no mandan `v`: se las reconoce por el origen.
      const version = overlayVersionOf(req.query.v);
      if (version || overlayOrigins.includes(req.headers.origin ?? "")) {
        void visits
          .countOverlay(req, version)
          .catch((e: unknown) => req.log.error(e, "no se pudo contar el overlay"));
      }

      const publicOnly = eq(strategies.visibility, "public");

      // Firma barata del estado: cantidad, última edición y suma de votos.
      const [sig] = await db
        .select({
          n: sql<number>`count(*)::int`,
          last: sql<string>`coalesce(max(${strategies.updatedAt})::text, '')`,
          votes: sql<number>`coalesce(sum(${strategies.score}), 0)::int`,
        })
        .from(strategies)
        .where(publicOnly);
      const etag = `"${createHash("sha1")
        .update(`${sig?.n}|${sig?.last}|${sig?.votes}|${OVERLAY_SYNC_LIMIT}`)
        .digest("base64url")}"`;

      reply.header("etag", etag);
      reply.header("cache-control", "no-cache");
      if (req.headers["if-none-match"] === etag) {
        return reply.status(304).send(null);
      }

      const rows = await db
        .select()
        .from(strategies)
        .where(publicOnly)
        .orderBy(desc(strategies.verified), desc(strategies.score), desc(strategies.updatedAt))
        .limit(OVERLAY_SYNC_LIMIT);

      return {
        generatedAt: new Date().toISOString(),
        items: rows.map((r) => ({
          slug: r.slug,
          score: r.score,
          verified: r.verified,
          updatedAt: r.updatedAt.toISOString(),
          data: r.data,
        })),
      };
    },
  );
};
