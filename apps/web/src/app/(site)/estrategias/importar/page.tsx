import type { Metadata } from "next";
import { ImportFromLink } from "@/components/ImportFromLink";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: (await getT()).importLink.metaTitle,
    // El contenido viene en el link de cada uno: no hay nada que indexar.
    robots: { index: false },
  };
}

/** `/estrategias/importar#bo=<payload>`: estrategia que llega en un link (por ejemplo desde AoE2 Replays). */
export default async function ImportPage() {
  const t = await getT();
  return (
    <div className="space-y-6">
      <h1 className="font-display text-5xl tracking-wide">{t.importLink.title}</h1>
      <ImportFromLink />
    </div>
  );
}
