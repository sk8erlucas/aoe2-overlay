import { CIVS, MAPS } from "@age-overlay/game-data";
import { DEFAULT_SPEED } from "@age-overlay/shared";
import Image from "next/image";
import { DOWNLOAD_URL, GITHUB_URL } from "@/lib/config";
import { getT } from "@/lib/i18n/server";

const CORNERS = [
  { left: "0%", top: "0%" },
  { left: "100%", top: "0%" },
  { left: "0%", top: "100%" },
  { left: "100%", top: "100%" },
];

/** Sección crema: datos del proyecto y tarjeta de presentación con la descarga. */
export async function About({ strategyCount }: { strategyCount: number | null }) {
  const t = await getT();
  const a = t.landing.aboutStats;
  const stats = [
    { label: a.strategies, value: strategyCount === null ? "—" : String(strategyCount) },
    { label: a.civs, value: String(CIVS.length) },
    { label: a.maps, value: String(MAPS.length) },
    { label: a.speed, value: `${DEFAULT_SPEED}×` },
    { label: a.code, value: a.codeValue },
    { label: a.price, value: a.priceValue },
  ];

  return (
    <section className="about grain" id="que-es">
      <div className="frame-rule left" />
      <div className="frame-rule right" />

      <div className="biodata">
        <span className="side-label left" style={{ top: "50%" }}>
          {t.landing.project}
        </span>
        <span className="side-label right" style={{ top: "50%" }}>
          03 / 05
        </span>
        <div>
          <p className="crest-label">[ AoE2 Overlay ]</p>
          <Image
            className="crest"
            src="/logo.svg"
            alt={t.landing.logoAlt}
            width={232}
            height={232}
          />
        </div>
        <dl className="stats">
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="stat-label">{s.label}</dt>
              <dd className="stat-value">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="card-row">
        <span className="side-label left" style={{ top: "20%" }}>
          04 / 05
        </span>
        <span className="side-label left" style={{ top: "60%" }}>
          AoE2 Overlay
        </span>
        <span className="side-label right" style={{ top: "40%" }}>
          {t.landing.downloadLabel}
        </span>
        <div className="intro-card">
          {CORNERS.map((c, i) => (
            <span key={i} className="corner" style={c} />
          ))}
          <Image className="intro-icon" src="/logo.svg" alt="" width={118} height={118} />
          <p className="statement">
            {t.landing.statement.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </p>
          <p className="intro-text">{t.landing.introText}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <a className="btn btn-gold" href={DOWNLOAD_URL}>
              {t.landing.downloadWindows}
            </a>
            <a className="btn btn-ghost" href={GITHUB_URL} target="_blank" rel="noreferrer">
              {t.landing.seeCode}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
