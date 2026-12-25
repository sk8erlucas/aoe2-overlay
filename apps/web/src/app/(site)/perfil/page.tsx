import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DeleteAccount } from "@/components/DeleteAccount";
import { StrategyCard } from "@/components/StrategyCard";
import { getT } from "@/lib/i18n/server";
import { getMe, serverApi } from "@/lib/server";
import type { StrategySummary } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).profile.metaTitle };
}

export default async function ProfilePage() {
  const [me, t] = await Promise.all([getMe(), getT()]);
  if (!me) redirect("/ingresar?next=/perfil");

  const [mine, favs] = await Promise.all([
    serverApi<{ items: StrategySummary[] }>("/api/me/strategies"),
    serverApi<{ items: StrategySummary[] }>("/api/me/favorites"),
  ]);

  const grid = (items: StrategySummary[], empty: React.ReactNode) =>
    items.length === 0 ? (
      <p className="card p-6 text-sm text-ink/60">{empty}</p>
    ) : (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((s) => (
          <StrategyCard key={s.id} s={s} />
        ))}
      </div>
    );

  return (
    <div className="space-y-10">
      <header>
        <p className="label text-xs text-red">{t.labels.roles[me.role]}</p>
        <h1 className="font-display text-5xl tracking-wide uppercase">{me.name}</h1>
        <p className="text-sm text-ink/60">{me.email}</p>
      </header>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="label text-sm text-red">{t.profile.mine(mine.items.length)}</h2>
          <Link className="btn btn-red text-xs" href="/estrategias/nueva">
            {t.profile.create}
          </Link>
        </div>
        {grid(mine.items, t.profile.mineEmpty)}
      </section>

      <section className="space-y-4">
        <h2 className="label text-sm text-red">{t.profile.favorites(favs.items.length)}</h2>
        {grid(
          favs.items,
          <>
            {t.profile.favoritesEmpty}{" "}
            <Link className="text-red underline" href="/estrategias">
              {t.profile.explore}
            </Link>
          </>,
        )}
      </section>

      <section className="max-w-md">
        <DeleteAccount />
      </section>
    </div>
  );
}
