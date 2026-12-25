import type { Metadata } from "next";
import { GITHUB_URL } from "@/lib/config";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).privacy.metaTitle };
}

export default async function PrivacyPage() {
  const t = (await getT()).privacy;
  const sections: [string, React.ReactNode][] = [
    [
      t.dataTitle,
      <ul key="datos" className="list-disc space-y-1 pl-5">
        {t.data.map((line) => (
          <li key={line}>{line}</li>
        ))}
        <li>
          {t.statsBefore}{" "}
          <a className="underline" href="/estadisticas">
            {t.statsLink}
          </a>
          {t.statsAfter}
        </li>
      </ul>,
    ],
    [t.publicTitle, t.public],
    [t.useTitle, t.use],
    [t.cookiesTitle, t.cookies],
    [t.overlayTitle, t.overlay],
    [
      t.rightsTitle,
      <p key="derechos">
        {t.rightsBefore}{" "}
        <a className="underline" href="/perfil">
          {t.rightsProfile}
        </a>
        {t.rightsMiddle}{" "}
        <a
          className="underline"
          href={`${GITHUB_URL}/issues/new/choose`}
          target="_blank"
          rel="noreferrer"
        >
          {t.rightsIssue}
        </a>{" "}
        {t.rightsAfter}
      </p>,
    ],
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-2">
        <p className="label text-xs text-red">{t.updated}</p>
        <h1 className="font-display text-5xl tracking-wide uppercase">{t.title}</h1>
        <p className="text-ink/70">{t.lead}</p>
      </header>

      {sections.map(([title, body]) => (
        <section key={title} className="card space-y-2 p-5 text-sm text-ink/70">
          <h2 className="label text-sm text-red">{title}</h2>
          {typeof body === "string" ? <p>{body}</p> : body}
        </section>
      ))}
    </div>
  );
}
