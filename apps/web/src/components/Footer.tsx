import Link from "next/link";
import { GITHUB_URL, replaysLink } from "@/lib/config";
import { getT } from "@/lib/i18n/server";
import { LangSwitch } from "./LangSwitch";

export async function Footer() {
  const t = await getT();
  return (
    <footer className="grain border-t border-red/30 bg-cream">
      <div className="relative z-10 mx-auto flex max-w-6xl flex-col gap-4 px-6 py-10 text-sm text-ink/70 md:flex-row md:justify-between">
        <div className="max-w-xl space-y-2">
          <p className="label text-xs text-red">{t.footer.tagline}</p>
          <p>
            {t.footer.legalBefore}{" "}
            <a
              className="underline"
              href="https://www.xbox.com/en-US/developers/rules"
              target="_blank"
              rel="noreferrer"
            >
              {t.footer.legalRules}
            </a>{" "}
            {t.footer.legalAfter}
          </p>
        </div>
        <div className="space-y-4">
          <nav className="flex flex-wrap gap-4 label text-xs">
            <Link href="/estrategias">{t.nav.strategies}</Link>
            <Link href="/descargar">{t.nav.download}</Link>
            <Link href="/estadisticas">{t.nav.stats}</Link>
            <Link href="/privacidad">{t.nav.privacy}</Link>
            <a href={replaysLink("/", "footer")}>AoE2 Replays</a>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href={`${GITHUB_URL}/blob/main/SECURITY.md`} target="_blank" rel="noreferrer">
              {t.nav.security}
            </a>
          </nav>
          <LangSwitch />
        </div>
      </div>
    </footer>
  );
}
