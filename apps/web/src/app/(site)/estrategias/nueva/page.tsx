import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StrategyEditor } from "@/components/editor/StrategyEditor";
import { getT } from "@/lib/i18n/server";
import { getMe, serverApi } from "@/lib/server";
import type { StrategyDetail } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).strategy.newMeta };
}

type Props = { searchParams: Promise<{ "basada-en"?: string; importada?: string }> };

/**
 * `/estrategias/nueva?basada-en=<slug>` arranca con una copia de esa estrategia (fork);
 * `?importada=1`, con la que llegó en un link a `/estrategias/importar`.
 */
export default async function NewStrategyPage({ searchParams }: Props) {
  const params = await searchParams;
  const base = params["basada-en"];
  const imported = !base && params.importada === "1";
  const [me, t] = await Promise.all([getMe(), getT()]);
  if (!me) {
    const next = base
      ? `/estrategias/nueva?basada-en=${encodeURIComponent(base)}`
      : imported
        ? "/estrategias/nueva?importada=1"
        : "/estrategias/nueva";
    redirect(`/ingresar?next=${encodeURIComponent(next)}`);
  }
  const basedOn = base
    ? await serverApi<StrategyDetail>(`/api/strategies/${encodeURIComponent(base)}`).catch(
        () => undefined,
      )
    : undefined;
  return (
    <div className="space-y-6">
      <h1 className="font-display text-5xl tracking-wide">
        {basedOn ? t.strategy.newVariantTitle : t.strategy.newTitle}
      </h1>
      {basedOn && (
        <p className="text-sm text-ink/70">
          {t.strategy.basedOnBefore} <strong>{basedOn.name}</strong>
          {t.strategy.basedOnAfter}
        </p>
      )}
      <StrategyEditor authorName={me.name} basedOn={basedOn} imported={imported} />
    </div>
  );
}
