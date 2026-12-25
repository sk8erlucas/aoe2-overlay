import type { Metadata } from "next";
import { DOWNLOAD_URL, GITHUB_URL } from "@/lib/config";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).download.metaTitle };
}

/** Las teclas; qué hace cada una está en lib/i18n (`download.hotkeys`, en el mismo orden). */
const HOTKEYS = [
  "Ctrl + Alt + O",
  "Ctrl + Alt + P",
  "Ctrl + Alt + R",
  "Ctrl + Alt + L / J",
  "Ctrl + Alt + PageDown / PageUp",
  "Ctrl + Alt + H",
];

export default async function DownloadPage() {
  const t = (await getT()).download;
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
      <div className="space-y-8">
        <header className="space-y-3">
          <p className="label text-xs text-red">{t.eyebrow}</p>
          <h1 className="font-display text-5xl tracking-wide md:text-6xl">{t.title}</h1>
          <a className="btn btn-gold" href={DOWNLOAD_URL}>
            {t.button}
          </a>
        </header>

        <ol className="space-y-4">
          {t.steps.map(([title, text], i) => (
            <li key={title} className="card flex gap-4 p-5">
              <span className="font-display text-4xl leading-none text-red">{i + 1}</span>
              <div>
                <p className="font-bold">{title}</p>
                <p className="text-sm text-ink/70">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <aside className="space-y-4">
        <div className="card p-5">
          <h2 className="label mb-3 text-sm text-red">{t.hotkeysTitle}</h2>
          <dl className="space-y-2 text-sm">
            {HOTKEYS.map((k, i) => (
              <div key={k}>
                <dt>
                  <kbd className="rounded bg-ink/10 px-1.5 py-0.5 font-mono text-xs">{k}</kbd>
                </dt>
                <dd className="text-ink/70">{t.hotkeys[i]}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-ink/50">{t.hotkeysNote}</p>
        </div>
        <div className="card space-y-2 p-5 text-sm">
          <h2 className="label text-sm text-red">{t.safeTitle}</h2>
          <p className="text-ink/70">
            {t.safeText}{" "}
            <a className="underline" href={GITHUB_URL} target="_blank" rel="noreferrer">
              GitHub
            </a>
            .
          </p>
        </div>
        <div className="card space-y-2 p-5 text-sm">
          <h2 className="label text-sm text-red">{t.signingTitle}</h2>
          <p className="text-ink/70">
            {t.signingBefore} <code className="font-mono text-xs">SHA256SUMS.txt</code>{" "}
            {t.signingMiddle}{" "}
            <a
              className="underline"
              href={`${GITHUB_URL}/blob/main/CODE_SIGNING.md`}
              target="_blank"
              rel="noreferrer"
            >
              {t.signingLink}
            </a>
            .
          </p>
        </div>
      </aside>
    </div>
  );
}
