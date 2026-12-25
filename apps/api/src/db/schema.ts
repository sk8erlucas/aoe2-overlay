import type { Strategy } from "@age-overlay/shared";
import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());
const textArray = (name: string) =>
  text(name)
    .array()
    .notNull()
    .default(sql`'{}'::text[]`);

export const ROLES = ["user", "moderator", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const VISIBILITIES = ["public", "unlisted", "hidden"] as const;
export type Visibility = (typeof VISIBILITIES)[number];

export const REPORT_STATUSES = ["open", "resolved", "dismissed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

// ---------------------------------------------------------------------------
// Better Auth (los nombres de las propiedades tienen que coincidir con los suyos)
// ---------------------------------------------------------------------------

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role").$type<Role>().notNull().default("user"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/** Plugin device-authorization: login del overlay con un código que se confirma en la web. */
export const deviceCode = pgTable("device_code", {
  id: text("id").primaryKey(),
  deviceCode: text("device_code").notNull().unique(),
  userCode: text("user_code").notNull().unique(),
  userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  status: text("status").notNull(),
  lastPolledAt: timestamp("last_polled_at", { withTimezone: true }),
  pollingInterval: integer("polling_interval"),
  clientId: text("client_id"),
  scope: text("scope"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

// ---------------------------------------------------------------------------
// Estrategias
// ---------------------------------------------------------------------------

/**
 * Se guarda el JSON completo de la estrategia (`data`) y, aparte, columnas derivadas
 * para filtrar rápido. Las columnas se recalculan siempre desde `data` (ver toColumns).
 * Civs, mapas y civs rivales se guardan en minúsculas.
 */
export const strategies = pgTable(
  "strategies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    civs: textArray("civs"),
    maps: textArray("maps"),
    mapTypes: textArray("map_types"),
    positions: textArray("positions"),
    vsCivs: textArray("vs_civs"),
    difficulty: text("difficulty"),
    data: jsonb("data").$type<Strategy>().notNull(),
    visibility: text("visibility").$type<Visibility>().notNull().default("public"),
    verified: boolean("verified").notNull().default(false),
    /** Suma de votos (+1/−1), recalculada en cada voto. */
    score: integer("score").notNull().default(0),
    /** Fork: estrategia en la que se basa ("basada en…"). */
    basedOnId: uuid("based_on_id").references((): AnyPgColumn => strategies.id, {
      onDelete: "set null",
    }),
    /** Resultados reportados por los usuarios, recalculados en cada reporte. */
    games: integer("games").notNull().default(0),
    wins: integer("wins").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("strategies_civs_idx").using("gin", t.civs),
    index("strategies_maps_idx").using("gin", t.maps),
    index("strategies_map_types_idx").using("gin", t.mapTypes),
    index("strategies_positions_idx").using("gin", t.positions),
    index("strategies_author_idx").on(t.authorId),
    index("strategies_score_idx").on(t.score),
    index("strategies_created_idx").on(t.createdAt),
  ],
);

export const votes = pgTable(
  "votes",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    strategyId: uuid("strategy_id")
      .notNull()
      .references(() => strategies.id, { onDelete: "cascade" }),
    value: smallint("value").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.strategyId] }),
    index("votes_strategy_idx").on(t.strategyId),
  ],
);

export const favorites = pgTable(
  "favorites",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    strategyId: uuid("strategy_id")
      .notNull()
      .references(() => strategies.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.strategyId] })],
);

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    strategyId: uuid("strategy_id")
      .notNull()
      .references(() => strategies.id, { onDelete: "cascade" }),
    reporterId: text("reporter_id").references(() => user.id, { onDelete: "set null" }),
    reason: text("reason").notNull(),
    status: text("status").$type<ReportStatus>().notNull().default("open"),
    resolvedById: text("resolved_by_id").references(() => user.id, { onDelete: "set null" }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("reports_status_idx").on(t.status)],
);

export const comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    strategyId: uuid("strategy_id")
      .notNull()
      .references(() => strategies.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("comments_strategy_idx").on(t.strategyId, t.createdAt)],
);

/**
 * Resultado de una partida jugada con una estrategia (para el winrate). El overlay lo
 * reporta solo si detectó la partida (`matchId` de AoE2 Companion); si no, lo carga el
 * usuario a mano. Un mismo usuario no puede reportar dos veces la misma partida.
 */
export const results = pgTable(
  "results",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    strategyId: uuid("strategy_id")
      .notNull()
      .references(() => strategies.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    matchId: text("match_id"),
    won: boolean("won").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("results_strategy_idx").on(t.strategyId),
    uniqueIndex("results_user_match_idx").on(t.userId, t.matchId),
  ],
);

// ---------------------------------------------------------------------------
// Estadísticas públicas (/estadisticas): solo totales por día UTC
// ---------------------------------------------------------------------------

/**
 * Nada acá dice de quién fue una visita. `metric` y `key` se describen en src/lib/visits.ts.
 * `day` se lee como texto ("2026-12-24"), que se ordena igual que la fecha.
 */
export const dailyStats = pgTable(
  "daily_stats",
  {
    day: date("day").notNull(),
    metric: text("metric").notNull(),
    /** Qué se cuenta dentro de la métrica: una sección, una estrategia, una versión… o "". */
    key: text("key").notNull().default(""),
    count: integer("count").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.metric, t.day, t.key] }),
    index("daily_stats_day_idx").on(t.day),
  ],
);

/**
 * "Este visitante ya se contó hoy": un hash de su dirección y navegador con una clave
 * al azar que vive solo en memoria y cambia cada día. Se borran al terminar el día.
 */
export const visitMarks = pgTable(
  "visit_marks",
  {
    day: date("day").notNull(),
    mark: text("mark").notNull(),
  },
  (t) => [primaryKey({ columns: [t.day, t.mark] })],
);
