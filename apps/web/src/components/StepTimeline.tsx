import {
  estimateStepTimes,
  formatClock,
  parseNote,
  populationOf,
  timingCiv,
  type Strategy,
} from "@age-overlay/shared";
import { MESSAGES, type Lang } from "@/lib/i18n";

const RES = [
  ["food", "🍖"],
  ["wood", "🪵"],
  ["gold", "🪙"],
  ["stone", "🪨"],
  ["builder", "🔨"],
] as const;

export function Note({ text, lang }: { text: string; lang: Lang }) {
  return (
    <>
      {parseNote(text, lang).map((seg, i) =>
        seg.type === "text" ? (
          <span key={i}>{seg.text}</span>
        ) : (
          <span key={i} className="rounded bg-gold/25 px-1 font-semibold" title={seg.path}>
            {seg.label}
          </span>
        ),
      )}
    </>
  );
}

/** Pasos de la estrategia con el tiempo estimado (el mismo cálculo que usa el overlay). */
export function StepTimeline({
  strategy,
  lang,
}: {
  strategy: Pick<Strategy, "civilization" | "build_order">;
  lang: Lang;
}) {
  const t = MESSAGES[lang];
  const steps = strategy.build_order;
  const times = estimateStepTimes(steps, timingCiv(strategy));
  let lastAge = 0;

  return (
    <ol className="relative space-y-3 border-l-2 border-red/30 pl-6">
      {steps.map((step, i) => {
        const newAge = step.age !== lastAge;
        lastAge = step.age;
        return (
          <li key={i} className="relative">
            {newAge && (
              <p className="label -ml-6 mb-2 pl-6 text-xs text-red">{t.labels.ages[step.age]}</p>
            )}
            <span className="absolute top-3 -left-[31px] h-3 w-3 rounded-full border-2 border-red bg-cream" />
            <div className="card p-4">
              {/* Primero lo que hay que hacer; los números, abajo y sin los que están en cero. */}
              <div className="flex items-baseline gap-3">
                <span
                  className="w-12 shrink-0 font-display text-xl text-red tabular-nums"
                  title={t.timeline.startsAt}
                >
                  {formatClock(times[i] ?? 0)}
                </span>
                <ul className="space-y-1">
                  {step.notes.map((n, j) => (
                    <li key={j} className={j === 0 ? "font-bold" : undefined}>
                      <Note text={n} lang={lang} />
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 pl-15 text-sm">
                <span className="font-bold" title={t.timeline.population}>
                  👥 {populationOf(step)}{" "}
                  <span className="font-normal text-ink/60">
                    {t.timeline.villagersAndScout(step.villager_count)}
                  </span>
                </span>
                <span className="flex gap-3 text-ink/70">
                  {RES.map(([key, icon]) => {
                    const v = step.resources[key];
                    if (!v) return null;
                    return (
                      <span key={key} title={key}>
                        {icon} {v}
                      </span>
                    );
                  })}
                </span>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
