import type { Messages } from "./i18n";
/** Tipos de las respuestas de la API (ver apps/api/src/lib/schemas.ts). */
import type { Strategy } from "@age-overlay/shared";

export type Role = "user" | "moderator" | "admin";
export type Visibility = "public" | "unlisted" | "hidden";

export interface Me {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface StrategySummary {
  id: string;
  slug: string;
  name: string;
  civilization: string | string[];
  description: string | null;
  authorName: string;
  author: { id: string; name: string } | null;
  maps: string[];
  mapTypes: string[];
  positions: string[];
  difficulty: string | null;
  tags: string[];
  stepCount: number;
  score: number;
  /** Partidas reportadas y ganadas (winrate = wins / games). */
  games: number;
  wins: number;
  verified: boolean;
  visibility: Visibility;
  createdAt: string;
  updatedAt: string;
}

export interface StrategyDetail extends StrategySummary {
  data: Strategy;
  myVote: number;
  isFavorite: boolean;
  canEdit: boolean;
  basedOn: { slug: string; name: string } | null;
}

export interface Comment {
  id: string;
  body: string;
  author: { id: string; name: string };
  createdAt: string;
  canDelete: boolean;
}

/** "62% de 13 partidas", o null si todavía no hay resultados. */
export function winrateLabel(
  s: Pick<StrategySummary, "games" | "wins">,
  t: Messages,
): string | null {
  if (s.games === 0) return null;
  return t.common.winrate(Math.round((s.wins / s.games) * 100), s.games);
}

export interface StrategyList {
  items: StrategySummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Report {
  id: string;
  reason: string;
  status: "open" | "resolved" | "dismissed";
  createdAt: string;
  resolvedAt: string | null;
  strategy: { id: string; slug: string; name: string; visibility: string };
}

/** Una estrategia de los rankings de /estadisticas. */
export interface TopStrategy {
  slug: string;
  name: string;
  civilization: string;
  count: number;
}

type StatPoint = { day: string; values: number[] };
type StatEntry = { key: string; count: number };

/** Respuesta de GET /api/stats (solo totales). */
export interface SiteStats {
  since: string | null;
  from: string;
  today: string;
  totals: Record<"visitors" | "views" | "strategyViews" | "overlays" | "plays", number>;
  traffic: StatPoint[];
  overlays: StatPoint[];
  plays: StatPoint[];
  sections: StatEntry[];
  devices: StatEntry[];
  languages: StatEntry[];
  versions: StatEntry[];
  topViewed: TopStrategy[];
  topPlayed: TopStrategy[];
  results: { games: number; wins: number; daily: StatPoint[] };
  accounts: { total: number; weekly: StatPoint[] };
  strategies: { public: number; weekly: StatPoint[] };
  /** null si GitHub no respondió. */
  releases: { version: string; publishedAt: string; downloads: number }[] | null;
}
