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
import { MESSAGES, type Lang, type Messages } from "@/lib/i18n";
import { getLang, getT } from "@/lib/i18n/server";
import { civLabel } from "@/lib/labels";
import type { SiteStats, TopStrategy } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const t = (await getT()).stats;
  return { title: t.metaTitle, description: t.metaDescription };
}

const CODE_URL = `${GITHUB_URL}/blob/main/apps/api/src/lib/visits.ts`;

type Format = {
  t: Messages["stats"];
  lang: Lang;
  number: (n: number) => string;
  percent: (n: number) => string;
  date: (day: string, options: Intl.DateTimeFormatOptions) => string;
};

function formatFor(lang: Lang): Format {
  const locale = MESSAGES[lang].common.dateLocale;
  return {
    t: MESSAGES[lang].stats,
    lang,
    number: (n) => n.toLocaleString(locale),
    percent: (n) => n.toLocaleString(locale, { style: "percent" }),
    date: (day, options) =>
      new Date(day).toLocaleDateString(locale, { ...options, timeZone: "UTC" }),
  };
}

/** Puntos para un gráfico: por semana, con el año, cuando el período es largo. */
function points(
  f: Format,
  list: StatPoint[],
  today: string,
  weekly = list.length > 0 && isWeekly(list[0]!.day, today),
): ChartPoint[] {
  return list.map((p) => {
    const short = f.date(p.day, {
      day: "numeric",
      month: "short",
      ...(weekly && { year: "2-digit" }),
    });
    return { label: weekly ? f.t.weekOf(short) : short, short, values: p.values };
  });
}

type BarRow = { key: string; label: string; count: number; text: string };

function toBars(f: Format, entries: StatEntry[], names: Record<string, string>, share = false) {
  const total = entries.reduce((sum, e) => sum + e.count, 0);
  return entries.map((e): BarRow => ({
    key: e.key,
    label: names[e.key] ?? e.key,
    count: e.count,
    text: share ? f.percent(e.count / total) : f.number(e.count),
  }));
}

/** Una barra por fila con la misma escala: el valor siempre está escrito al lado. */
function Bars({ rows, empty }: { rows: BarRow[]; empty: string }) {
  if (rows.length === 0) return <p className="chart-empty">{empty}</p>;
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

function TopList({
  f,
  items,
  unit,
}: {
  f: Format;
  items: TopStrategy[];
  unit: (n: number) => string;
}) {
  if (items.length === 0) {
    return <p className="chart-empty">{f.t.topEmpty(MIN_TOP_COUNT, unit(MIN_TOP_COUNT))}</p>;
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
            <p className="truncate text-xs text-ink/60">
              {civLabel(s.civilization.split(", "), f.lang)}
            </p>
          </div>
          <strong className="tabular-nums">
            {f.number(s.count)} {unit(s.count)}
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
  const [params, lang] = await Promise.all([searchParams, getLang()]);
  const range = parseStatRange(params.days);
  const f = formatFor(lang);
  const { t } = f;
  const stats = await api<SiteStats>(`/api/stats?days=${range}`, {
    next: { revalidate: 300 },
  }).catch(() => null);

  const header = (
    <header className="space-y-3">
      <p className="label text-xs text-red">{t.eyebrow}</p>
      <h1 className="font-display text-5xl tracking-wide md:text-6xl">{t.title}</h1>
      <p className="max-w-2xl text-ink/70">{t.lead}</p>
    </header>
  );
  if (!stats) {
    return (
      <div className="space-y-6">
        {header}
        <p className="card p-5 text-ink/70">{t.unavailable}</p>
      </div>
    );
  }

  const inRange = (list: StatPoint[]) => points(f, list, stats.today);
  const downloads = stats.releases?.reduce((sum, r) => sum + r.downloads, 0) ?? null;
  const winrate = stats.results.games ? f.percent(stats.results.wins / stats.results.games) : null;
  const tiles: [string, number | null, string?][] = [
    [t.tiles.visitors, stats.totals.visitors],
    [t.tiles.views, stats.totals.views],
    [t.tiles.strategyViews, stats.totals.strategyViews],
    [t.tiles.overlays, stats.totals.overlays],
    [t.tiles.plays, stats.totals.plays],
    [t.tiles.downloads, downloads, t.sinceFirst],
  ];

  return (
    <div className="space-y-8">
      {header}

      <nav aria-label={t.period} className="range-picker label flex flex-wrap gap-2 text-xs">
        {STAT_RANGES.map((r) => (
          <Link
            key={r}
            href={r === DEFAULT_STAT_RANGE ? "/estadisticas" : `/estadisticas?days=${r}`}
            aria-current={r === range ? "page" : undefined}
            prefetch={false}
            scroll={false}
          >
            {t.days(r)}
          </Link>
        ))}
      </nav>

      <div className="space-y-2">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {tiles.map(([label, value, hint]) => (
            <div key={label} className="card p-4">
              <dt className="label text-[0.7rem] text-ink/60">{label}</dt>
              <dd className="font-display text-3xl tracking-wide tabular-nums">
                {value === null ? "—" : f.number(value)}
              </dd>
              {hint && <p className="text-[0.7rem] text-ink/50">{hint}</p>}
            </div>
          ))}
        </dl>
        <p className="text-xs text-ink/60">
          {stats.since
            ? t.since(f.date(stats.since, { day: "numeric", month: "long", year: "numeric" }))
            : t.notStarted}{" "}
          {t.perDay}
        </p>
      </div>

      <Card title={t.traffic}>
        <TimeChart
          title={t.traffic}
          names={[t.tiles.visitors, t.tiles.views]}
          points={inRange(stats.traffic)}
        />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t.overlaysTitle} note={t.overlaysNote}>
          <TimeChart
            title={t.overlaysTitle}
            names={[t.overlaysName]}
            points={inRange(stats.overlays)}
            kind="columns"
          />
          <h3 className="label pt-2 text-xs text-ink/70">{t.versions}</h3>
          <Bars
            empty={t.empty}
            rows={toBars(f, stats.versions, { "": t.oldVersions }, true).sort((a, b) =>
              b.label.localeCompare(a.label, "en", { numeric: true }),
            )}
          />
        </Card>

        <Card title={t.playsTitle} note={t.playsNote}>
          <TimeChart
            title={t.playsTitle}
            names={[t.playsName]}
            points={inRange(stats.plays)}
            kind="columns"
          />
          <h3 className="label pt-2 text-xs text-ink/70">{t.topPlayed}</h3>
          <TopList f={f} items={stats.topPlayed} unit={t.plays} />
        </Card>

        <Card title={t.viewedTitle} note={t.viewedNote}>
          <TopList f={f} items={stats.topViewed} unit={t.views} />
        </Card>

        <Card
          title={t.resultsTitle}
          note={winrate ? t.resultsWinrate(f.number(stats.results.games), winrate) : t.resultsNote}
        >
          <TimeChart
            title={t.resultsTitle}
            names={[t.won, t.lost]}
            points={inRange(stats.results.daily)}
            kind="columns"
            stacked
          />
        </Card>

        <Card title={t.sections}>
          <Bars empty={t.empty} rows={toBars(f, stats.sections, t.sectionNames)} />
        </Card>

        <Card title={t.devicesTitle}>
          <Bars empty={t.empty} rows={toBars(f, stats.devices, t.deviceNames, true)} />
          <h3 className="label pt-2 text-xs text-ink/70">{t.languagesTitle}</h3>
          <Bars empty={t.empty} rows={toBars(f, stats.languages, t.languageNames, true)} />
        </Card>

        <Card title={t.downloadsTitle} note={t.downloadsNote}>
          {stats.releases ? (
            <>
              <Bars
                empty={t.empty}
                rows={stats.releases.map((r) => ({
                  key: r.version,
                  label: `${r.version} · ${f.date(r.publishedAt, { day: "numeric", month: "short", year: "numeric" })}`,
                  count: r.downloads,
                  text: f.number(r.downloads),
                }))}
              />
              <a href={DOWNLOAD_URL} className="btn btn-gold text-xs">
                {t.downloadLatest}
              </a>
            </>
          ) : (
            <p className="chart-empty">{t.githubDown}</p>
          )}
        </Card>

        <Card title={t.accountsTitle} note={t.accountsNote}>
          <TimeChart
            title={t.accountsChart}
            names={[t.accountsName]}
            points={points(f, stats.accounts.weekly, stats.today, true)}
          />
          <p className="text-sm text-ink/70">
            {t.accountsLine(f.number(stats.accounts.total), f.number(stats.strategies.public))}
          </p>
        </Card>
      </div>

      <section className="card space-y-3 p-5 text-sm text-ink/70">
        <h2 className="label text-sm text-red">{t.howTitle}</h2>
        <ul className="list-disc space-y-1 pl-5">
          {t.how(MIN_TOP_COUNT).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p>
          <Link href="/privacidad" className="underline">
            {MESSAGES[lang].nav.privacy}
          </Link>{" "}
          ·{" "}
          <a href={CODE_URL} className="underline" target="_blank" rel="noreferrer">
            {t.code}
          </a>
        </p>
      </section>
    </div>
  );
}
