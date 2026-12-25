import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StrategyCard } from "@/components/StrategyCard";
import { StrategyFilters } from "@/components/StrategyFilters";
import { buildQuery, errorMessage } from "@/lib/api";
import { getT } from "@/lib/i18n/server";
import { serverApi } from "@/lib/server";
import type { StrategyList } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).strategies.metaTitle };
}

const KEYS = ["civ", "map", "mapType", "position", "q", "sort", "page"] as const;

export default async function StrategiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [raw, t] = await Promise.all([searchParams, getT()]);
  const query = Object.fromEntries(
    KEYS.map((k) => [k, typeof raw[k] === "string" ? raw[k] : undefined]),
  ) as Record<(typeof KEYS)[number], string | undefined>;

  let list: StrategyList | null = null;
  let error: string | null = null;
  try {
    list = await serverApi<StrategyList>(
      `/api/strategies${buildQuery({ ...query, pageSize: 24 })}`,
    );
  } catch (e) {
    error = errorMessage(e, t);
  }

  const page = list?.page ?? 1;
  const pages = list ? Math.max(1, Math.ceil(list.total / list.pageSize)) : 1;
  const pageHref = (n: number) =>
    `/estrategias${buildQuery({ ...query, page: n === 1 ? undefined : n })}`;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label text-xs text-red">{t.strategies.eyebrow}</p>
          <h1 className="font-display text-5xl tracking-wide md:text-6xl">{t.strategies.title}</h1>
        </div>
        <Link href="/estrategias/nueva" className="btn btn-red">
          {t.strategies.create}
        </Link>
      </header>

      <Suspense>
        <StrategyFilters />
      </Suspense>

      {error && <p className="card p-4 text-red">{error}</p>}

      {list && (
        <>
          <p className="text-sm text-ink/60">{t.strategies.count(list.total)}</p>
          {list.items.length === 0 ? (
            <p className="card p-8 text-center text-ink/60">
              {t.strategies.none}{" "}
              <Link href="/estrategias/nueva" className="text-red underline">
                {t.strategies.createFirst}
              </Link>
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.items.map((s) => (
                <StrategyCard key={s.id} s={s} heading="h2" />
              ))}
            </div>
          )}
          {pages > 1 && (
            <nav className="flex items-center justify-center gap-3 text-sm">
              {page > 1 && (
                <Link className="btn btn-ghost text-xs" href={pageHref(page - 1)}>
                  {t.strategies.prev}
                </Link>
              )}
              <span>{t.strategies.page(page, pages)}</span>
              {page < pages && (
                <Link className="btn btn-ghost text-xs" href={pageHref(page + 1)}>
                  {t.strategies.next}
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
