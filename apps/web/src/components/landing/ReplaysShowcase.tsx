import { REPLAYS_REPO, replaysLink } from "@/lib/config";
import { getT } from "@/lib/i18n/server";
import { ShowcaseVideo } from "./ShowcaseVideo";

/** Proyecto hermano: AoE2 Replays, con su video. Los links llevan UTM para medir las visitas. */
export async function ReplaysShowcase() {
  const t = await getT();
  return (
    <section className="showcase-section dark grain" id="replays">
      <div className="frame-rule left" />
      <div className="frame-rule right" />
      <span className="side-label left" style={{ top: "50%" }}>
        05 / 05
      </span>
      <span className="side-label right" style={{ top: "50%" }}>
        {t.landing.moreTools}
      </span>

      <header className="showcase-head">
        <p className="showcase-eyebrow">{t.landing.moreTools}</p>
        <h2 className="showcase-title">AoE2 Replays</h2>
        <p className="showcase-lead">{t.landing.replaysLead}</p>
      </header>

      <div className="showcase reverse">
        <ShowcaseVideo
          src="/videos/aoe2-replays-demo.mp4"
          poster="/videos/aoe2-replays-demo.webp"
          label={t.landing.replaysVideo}
        />
        <div className="showcase-body">
          <ul className="showcase-points">
            {t.landing.replaysPoints.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <p className="showcase-text">{t.landing.replaysText}</p>
          <div className="flex flex-wrap gap-3">
            <a className="btn btn-gold" href={replaysLink("/")}>
              {t.landing.openReplays}
            </a>
            <a className="btn btn-ghost" href={REPLAYS_REPO} target="_blank" rel="noreferrer">
              {t.landing.seeCode}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
