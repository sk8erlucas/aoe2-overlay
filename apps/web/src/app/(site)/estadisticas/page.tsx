// Estadísticas públicas del sitio y del overlay. Se arman en el servidor; acá solo llegan totales.
import {
  DEFAULT_STAT_RANGE,
  MIN_TOP_COUNT,
  STAT_RANGES,
  type StatEntry,
  type StatPoint,
  isWeekly,
  parseStatRange,
} from "@age-overlay/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { type ChartPoint, TimeChart } from "@/components/StatsCharts";
import { api } from "@/lib/api";
import { DOWNLOAD_URL, GITHUB_URL } from "@/lib/config";
import { civLabel } from "@/lib/labels";
import type { SiteStats, TopStrategy } from "@/lib/types";

export const metadata: Metadata = {
  title: "Estadísticas",
  description:
    "Visitas de la web, overlays en uso, estrategias más vistas y jugadas, y descargas de AoE2 Overlay. Públicas y sin datos personales.",
};

const CODE_URL = `${GITHUB_URL}/blob/main/apps/api/src/lib/visits.ts`;

const SECTION_NAMES: Record<string, string> = {
  home: "Inicio",
  strategies: "Lista de estrategias",
  strategy: "Página de una estrategia",
  create: "Crear o editar",
  import: "Importar",
  download: "Descargar",
  account: "Cuenta",
  moderation: "Moderación",
  privacy: "Privacidad",
  stats: "Estadísticas",
  other: "Otras",
};
const DEVICE_NAMES: Record<string, string> = { desktop: "Computadora", mobile: "Celular o tablet" };
const LANGUAGE_NAMES: Record<string, string> = { es: "Español", en: "Inglés", other: "Otros" };

const number = (n: number) => n.toLocaleString("es-AR");
const date = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Date(day).toLocaleDateString("es-AR", { ...options, timeZone: "UTC" });

/** Puntos para un gráfico: por semana, con el año, cuando el período es largo. */
function points(
  list: StatPoint[],
  today: string,
  weekly = list.length > 0 && isWeekly(list[0]!.day, today),
): ChartPoint[] {
  return list.map((p) => {
    const short = date(p.day, {
      day: "numeric",
      month: "short",
      ...(weekly && { year: "2-digit" }),
    });
    return { label: weekly ? `Semana del ${short}` : short, short, values: p.values };
  });
}

type BarRow = { key: string; label: string; count: number; text: string };

function toBars(entries: StatEntry[], names: Record<string, string>, share = false): BarRow[] {
  const total = entries.reduce((sum, e) => sum + e.count, 0);
  return entries.map((e) => ({
    key: e.key,
    label: names[e.key] ?? e.key,
    count: e.count,
    text: share ? (e.count / total).toLocaleString("es-AR", { style: "percent" }) : number(e.count),
  }));
}

/** Una barra por fila con la misma escala: el valor siempre está escrito al lado. */
function Bars({ rows }: { rows: BarRow[] }) {
  if (rows.length === 0) return <p className="chart-empty">Todavía no hay datos.</p>;
  const max = Math.max(...rows.map((r) => r.count));
  return (
    <ul className="bar-list">
      {rows.map((r) => (
        <li key={r.key}>
          <span>{r.label}</span>
          <strong>{r.text}</strong>
          <i aria-hidden="true">
            <b style={{ width: `${(r.count / max) * 100}%` }} />
          </i>
        </li>
      ))}
    </ul>
  );
}

function TopList({ items, unit }: { items: TopStrategy[]; unit: [string, string] }) {
  if (items.length === 0) {
    return (
      <p className="chart-empty">
        Ninguna estrategia llegó a {MIN_TOP_COUNT} {unit[1]} en este período.
      </p>
    );
  }
  return (
    <ol className="space-y-2 text-sm">
      {items.map((s, i) => (
        <li key={s.slug} className="flex items-baseline gap-3">
          <span className="font-display w-6 text-right text-lg text-red">{i + 1}</span>
          <div className="min-w-0 flex-1">
            <Link href={`/estrategias/${s.slug}`} className="font-semibold hover:text-red">
              {s.name}
            </Link>
            <p className="truncate text-xs text-ink/60">{civLabel(s.civilization.split(", "))}</p>
          </div>
          <strong className="tabular-nums">
            {number(s.count)} {s.count === 1 ? unit[0] : unit[1]}
          </strong>
        </li>
      ))}
    </ol>
  );
}

function Card({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card space-y-3 p-5">
      <h2 className="label text-sm text-red">{title}</h2>
      {note && <p className="text-xs text-ink/60">{note}</p>}
      {children}
    </section>
  );
}

export default async function StatsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const range = parseStatRange((await searchParams).days);
  const stats = await api<SiteStats>(`/api/stats?days=${range}`, {
    next: { revalidate: 300 },
  }).catch(() => null);

  const header = (
    <header className="space-y-3">
      <p className="label text-xs text-red">Públicas · Sin cookies · Sin servicios de terceros</p>
      <h1 className="font-display text-5xl tracking-wide md:text-6xl">ESTADÍSTICAS</h1>
      <p className="max-w-2xl text-ink/70">
        Cuánta gente usa AoE2 Overlay: visitas de la web, overlays abiertos, las estrategias que más
        se miran y se juegan, y las descargas. Solo guardamos totales por día.
      </p>
    </header>
  );
  if (!stats) {
    return (
      <div className="space-y-6">
        {header}
        <p className="card p-5 text-ink/70">
          No se pudieron leer las estadísticas. Probá de nuevo en unos minutos.
        </p>
      </div>
    );
  }

  const inRange = (list: StatPoint[]) => points(list, stats.today);
  const downloads = stats.releases?.reduce((sum, r) => sum + r.downloads, 0) ?? null;
  const winrate = stats.results.games
    ? (stats.results.wins / stats.results.games).toLocaleString("es-AR", { style: "percent" })
    : null;
  const tiles: [string, number | null, string?][] = [
    ["Visitantes", stats.totals.visitors],
    ["Páginas vistas", stats.totals.views],
    ["Estrategias vistas", stats.totals.strategyViews],
    ["Overlays abiertos", stats.totals.overlays],
    ["Estrategias jugadas", stats.totals.plays],
    ["Descargas", downloads, "desde el primer release"],
  ];

  return (
    <div className="space-y-8">
      {header}

      <nav aria-label="Período" className="range-picker label flex flex-wrap gap-2 text-xs">
        {STAT_RANGES.map((r) => (
          <Link
            key={r}
            href={r === DEFAULT_STAT_RANGE ? "/estadisticas" : `/estadisticas?days=${r}`}
            aria-current={r === range ? "page" : undefined}
            prefetch={false}
            scroll={false}
          >
            {r === 365 ? "Último año" : `${r} días`}
          </Link>
        ))}
      </nav>

      <div className="space-y-2">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {tiles.map(([label, value, hint]) => (
            <div key={label} className="card p-4">
              <dt className="label text-[0.7rem] text-ink/60">{label}</dt>
              <dd className="font-display text-3xl tracking-wide tabular-nums">
                {value === null ? "—" : number(value)}
              </dd>
              {hint && <p className="text-[0.7rem] text-ink/50">{hint}</p>}
            </div>
          ))}
        </dl>
        <p className="text-xs text-ink/60">
          {stats.since
            ? `Las visitas se cuentan desde el ${date(stats.since, { day: "numeric", month: "long", year: "numeric" })}.`
            : "Las visitas todavía no empezaron a contarse."}{" "}
          Los visitantes y los overlays se cuentan una vez por día: alguien que vuelve tres días
          suma tres.
        </p>
      </div>

      <Card title="Visitas a la web">
        <TimeChart
          title="Visitas a la web"
          names={["Visitantes", "Páginas vistas"]}
          points={inRange(stats.traffic)}
        />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          title="Overlays abiertos por día"
          note="Cada PC con el overlay abierto cuenta una vez por día, al bajar las estrategias."
        >
          <TimeChart
            title="Overlays abiertos por día"
            names={["Overlays"]}
            points={inRange(stats.overlays)}
            kind="columns"
          />
          <h3 className="label pt-2 text-xs text-ink/70">Versión en uso</h3>
          <Bars
            rows={toBars(stats.versions, { "": "0.4.3 o anterior" }, true).sort((a, b) =>
              b.label.localeCompare(a.label, "es", { numeric: true }),
            )}
          />
        </Card>

        <Card
          title="Estrategias jugadas en el overlay"
          note="Cada vez que alguien toca «Jugar». Una misma estrategia cuenta una vez por día y PC."
        >
          <TimeChart
            title="Estrategias jugadas en el overlay"
            names={["Jugadas"]}
            points={inRange(stats.plays)}
            kind="columns"
          />
          <h3 className="label pt-2 text-xs text-ink/70">Las más jugadas</h3>
          <TopList items={stats.topPlayed} unit={["partida", "partidas"]} />
        </Card>

        <Card
          title="Estrategias más vistas en la web"
          note="Cada visitante cuenta una vez por día en cada estrategia."
        >
          <TopList items={stats.topViewed} unit={["vista", "vistas"]} />
        </Card>

        <Card
          title="Resultados reportados"
          note={
            winrate
              ? `${number(stats.results.games)} partidas con resultado en el período: ${winrate} ganadas.`
              : "Partidas que los jugadores reportaron como ganadas o perdidas."
          }
        >
          <TimeChart
            title="Resultados reportados"
            names={["Ganadas", "Perdidas"]}
            points={inRange(stats.results.daily)}
            kind="columns"
            stacked
          />
        </Card>

        <Card title="Secciones de la web">
          <Bars rows={toBars(stats.sections, SECTION_NAMES)} />
        </Card>

        <Card title="Dispositivo e idioma de los visitantes">
          <Bars rows={toBars(stats.devices, DEVICE_NAMES, true)} />
          <h3 className="label pt-2 text-xs text-ink/70">Idioma del navegador</h3>
          <Bars rows={toBars(stats.languages, LANGUAGE_NAMES, true)} />
        </Card>

        <Card
          title="Descargas por versión"
          note="Según GitHub, desde que salió cada versión. Incluye las actualizaciones automáticas."
        >
          {stats.releases ? (
            <>
              <Bars
                rows={stats.releases.map((r) => ({
                  key: r.version,
                  label: `${r.version} · ${date(r.publishedAt, { day: "numeric", month: "short", year: "numeric" })}`,
                  count: r.downloads,
                  text: number(r.downloads),
                }))}
              />
              <a href={DOWNLOAD_URL} className="btn btn-gold text-xs">
                ⬇ Descargar la última
              </a>
            </>
          ) : (
            <p className="chart-empty">GitHub no respondió. Probá de nuevo más tarde.</p>
          )}
        </Card>

        <Card title="Cuentas y estrategias" note="Total acumulado al final de cada semana.">
          <TimeChart
            title="Cuentas creadas"
            names={["Cuentas"]}
            points={points(stats.accounts.weekly, stats.today, true)}
          />
          <p className="text-sm text-ink/70">
            <strong>{number(stats.accounts.total)}</strong> cuentas ·{" "}
            <strong>{number(stats.strategies.public)}</strong> estrategias públicas
          </p>
        </Card>
      </div>

      <section className="card space-y-3 p-5 text-sm text-ink/70">
        <h2 className="label text-sm text-red">Cómo se cuenta</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            La web avisa a nuestra API la sección de cada página que abrís (y en la de una
            estrategia, cuál). Nunca la dirección completa, ni de dónde venías.
          </li>
          <li>
            Para contarte una vez por día se guarda una marca: un hash de tu IP y tu navegador con
            una clave al azar que vive solo en memoria y cambia cada día. Las marcas se borran al
            terminar el día: no se puede saber quién fue ni seguir a nadie de un día al otro.
          </li>
          <li>
            El overlay se cuenta cuando baja las estrategias al abrirse, con su versión. Al tocar
            «Jugar» avisa qué estrategia elegiste. No manda nada de la partida ni de tu cuenta.
          </li>
          <li>
            Sin cookies, sin Google Analytics ni otros servicios. Los robots que se reconocen no
            cuentan, y una estrategia con menos de {MIN_TOP_COUNT} vistas o partidas no aparece en
            los rankings.
          </li>
          <li>Se guardan dos años de totales por día. Las descargas las cuenta GitHub.</li>
        </ul>
        <p>
          <Link href="/privacidad" className="underline">
            Privacidad
          </Link>{" "}
          ·{" "}
          <a href={CODE_URL} className="underline" target="_blank" rel="noreferrer">
            Ver el código
          </a>
        </p>
      </section>
    </div>
  );
}
