import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Comments } from "@/components/Comments";
import { ResultReport } from "@/components/ResultReport";
import { StepTimeline } from "@/components/StepTimeline";
import { StrategyActions } from "@/components/StrategyActions";
import { ApiError } from "@/lib/api";
import { MESSAGES } from "@/lib/i18n";
import { getLang } from "@/lib/i18n/server";
import { civLabel, mapLabel } from "@/lib/labels";
import { getMe, serverApi } from "@/lib/server";
import type { StrategyDetail } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  try {
    return await serverApi<StrategyDetail>(`/api/strategies/${encodeURIComponent(slug)}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await load((await params).slug);
  return { title: s.name, description: s.description ?? undefined };
}

export default async function StrategyPage({ params }: Props) {
  const { slug } = await params;
  const [s, me, lang] = await Promise.all([load(slug), getMe(), getLang()]);
  const t = MESSAGES[lang];
  const d = s.data;
  const L = t.labels;

  const facts: [string, string][] = [
    [t.strategy.civ, civLabel(s.civilization, lang)],
    [t.strategy.maps, s.maps.map((m) => mapLabel(m, lang)).join(", ") || "—"],
    [t.strategy.mapType, s.mapTypes.map((m) => L.mapTypes[m] ?? m).join(", ") || t.common.any],
    [t.strategy.position, s.positions.map((p) => L.positions[p] ?? p).join(", ") || t.common.any],
    [t.strategy.difficulty, s.difficulty ? (L.difficulties[s.difficulty] ?? s.difficulty) : "—"],
    [
      t.strategy.vsCivs,
      (d.vs_civilizations ?? []).length ? civLabel(d.vs_civilizations!, lang) : "—",
    ],
  ];

  return (
    <article className="grid gap-10 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <Link href="/estrategias" className="label text-xs text-ink/60 hover:text-red">
          {t.strategy.back}
        </Link>
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="label text-xs text-red">{civLabel(s.civilization, lang)}</span>
            {s.verified && (
              <span className="label text-xs text-gold-dark">{t.common.verified}</span>
            )}
            {s.visibility !== "public" && (
              <span className="label text-xs text-red">
                {s.visibility === "unlisted" ? t.common.unlisted : t.common.hiddenByModeration}
              </span>
            )}
          </div>
          <h1 className="font-display text-4xl leading-none tracking-wide uppercase md:text-6xl">
            {s.name}
          </h1>
          {s.description && <p className="max-w-2xl text-ink/75">{s.description}</p>}
          <p className="text-sm text-ink/60">
            {t.common.by} <strong>{s.authorName}</strong>
            {s.author && s.author.name !== s.authorName && (
              <> · {t.common.uploadedBy(s.author.name)}</>
            )}
            {d.source && (
              <>
                {" · "}
                <a className="underline" href={d.source} target="_blank" rel="noreferrer nofollow">
                  {t.strategy.source}
                </a>
              </>
            )}
          </p>
          {s.basedOn && (
            <p className="text-sm text-ink/60">
              {t.strategy.basedOn}{" "}
              <Link className="underline" href={`/estrategias/${s.basedOn.slug}`}>
                {s.basedOn.name}
              </Link>
            </p>
          )}
          <StrategyActions s={s} loggedIn={!!me} />
        </header>

        <section>
          <h2 className="label mb-4 text-sm text-red">{t.strategy.steps(s.stepCount)}</h2>
          <StepTimeline strategy={d} lang={lang} />
          <p className="mt-4 text-xs text-ink/50">{t.strategy.timesNote}</p>
        </section>

        <Comments strategyId={s.id} slug={s.slug} loggedIn={!!me} />
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <dl className="card divide-y divide-ink/10">
          {facts.map(([k, v]) => (
            <div key={k} className="px-4 py-3">
              <dt className="label text-xs text-ink/50">{k}</dt>
              <dd className="font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        {s.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {s.tags.map((t) => (
              <span key={t} className="rounded-full bg-ink/5 px-3 py-1 text-xs">
                #{t}
              </span>
            ))}
          </div>
        )}
        <ResultReport
          strategyId={s.id}
          slug={s.slug}
          loggedIn={!!me}
          initial={{ games: s.games, wins: s.wins }}
        />
        <div className="card space-y-2 p-4 text-sm">
          <p className="font-bold">{t.strategy.changeTitle}</p>
          <p className="text-ink/70">{t.strategy.changeText}</p>
          <Link
            href={`/estrategias/nueva?basada-en=${encodeURIComponent(s.slug)}`}
            className="btn btn-ghost w-full text-xs"
          >
            {t.strategy.makeVariant}
          </Link>
        </div>
        <div className="card space-y-2 p-4 text-sm">
          <p className="font-bold">{t.strategy.useTitle}</p>
          <p className="text-ink/70">{t.strategy.useText}</p>
          <Link href="/descargar" className="btn btn-gold w-full text-xs">
            {t.strategy.downloadOverlay}
          </Link>
        </div>
      </aside>
    </article>
  );
}
