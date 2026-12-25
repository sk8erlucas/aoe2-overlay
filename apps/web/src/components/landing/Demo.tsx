import { DOWNLOAD_URL } from "@/lib/config";
import { getT } from "@/lib/i18n/server";
import { ShowcaseVideo } from "./ShowcaseVideo";

/** Sección oscura con el video demo del overlay. */
export async function Demo() {
  const t = await getT();
  return (
    <section className="showcase-section dark grain" id="demo">
      <div className="frame-rule left" />
      <div className="frame-rule right" />
      <span className="side-label left" style={{ top: "50%" }}>
        02 / 05
      </span>
      <span className="side-label right" style={{ top: "50%" }}>
        Demo
      </span>

      <header className="showcase-head">
        <p className="showcase-eyebrow">{t.landing.demoEyebrow}</p>
        <h2 className="showcase-title">{t.landing.demoTitle}</h2>
      </header>

      <div className="showcase">
        <ShowcaseVideo
          src="/videos/aoe2-overlay-demo.mp4"
          poster="/videos/aoe2-overlay-demo.webp"
          label={t.landing.demoVideo}
        />
        <div className="showcase-body">
          <ol className="showcase-steps">
            {t.landing.demoSteps3.map(([title, text], i) => (
              <li key={title}>
                <span className="showcase-num">{i + 1}</span>
                <div>
                  <p className="showcase-step-title">{title}</p>
                  <p className="showcase-text">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <a className="btn btn-gold" href={DOWNLOAD_URL}>
            {t.landing.downloadWindows}
          </a>
        </div>
      </div>
    </section>
  );
}
