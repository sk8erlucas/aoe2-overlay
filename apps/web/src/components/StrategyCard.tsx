import Link from "next/link";
import { getLang } from "@/lib/i18n/server";
import { MESSAGES } from "@/lib/i18n";
import { civLabel, mapLabel } from "@/lib/labels";
import { winrateLabel, type StrategySummary } from "@/lib/types";

/** `heading`: nivel del título según la página (h2 si no hay otro h2 arriba). */
export async function StrategyCard({
  s,
  heading: Heading = "h3",
}: {
  s: StrategySummary;
  heading?: "h2" | "h3";
}) {
  const lang = await getLang();
  const t = MESSAGES[lang];
  const where = s.maps.length
    ? s.maps
        .slice(0, 3)
        .map((m) => mapLabel(m, lang))
        .join(", ")
    : s.mapTypes.map((m) => t.labels.mapTypes[m] ?? m).join(", ") || t.common.anyMap;

  return (
    <Link
      href={`/estrategias/${s.slug}`}
      className="card group flex flex-col gap-3 p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <Heading className="text-lg leading-tight font-extrabold group-hover:text-red">
          {s.name}
        </Heading>
        <span
          className={`label shrink-0 rounded-full px-2 py-0.5 text-xs ${
            s.score > 0 ? "bg-gold/30" : s.score < 0 ? "bg-red/10 text-red" : "bg-ink/5"
          }`}
          title={t.common.votes}
        >
          ▲ {s.score}
        </span>
      </div>
      <p className="label text-xs text-red">{civLabel(s.civilization, lang)}</p>
      {s.description && <p className="line-clamp-2 text-sm text-ink/70">{s.description}</p>}
      <div className="mt-auto flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink/60">
        <span>🗺 {where}</span>
        <span>{t.common.steps(s.stepCount)}</span>
        {winrateLabel(s, t) && <span title={t.common.winsReported}>🏆 {winrateLabel(s, t)}</span>}
        {s.difficulty && <span>{t.labels.difficulties[s.difficulty] ?? s.difficulty}</span>}
        {s.verified && <span className="font-bold text-gold-dark">{t.common.verified}</span>}
        {s.visibility !== "public" && (
          <span className="font-bold text-red">
            {s.visibility === "unlisted" ? t.common.unlisted : t.common.hidden}
          </span>
        )}
      </div>
      <p className="text-xs text-ink/50">
        {t.common.by} {s.authorName}
        {s.author && s.author.name !== s.authorName
          ? ` · ${t.common.uploadedBy(s.author.name)}`
          : ""}
      </p>
    </Link>
  );
}
