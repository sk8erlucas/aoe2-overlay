import type { Metadata } from "next";
import { ImportFromLink } from "@/components/ImportFromLink";

export const metadata: Metadata = {
  title: "Importar estrategia",
  // El contenido viene en el link de cada uno: no hay nada que indexar.
  robots: { index: false },
};

/** `/estrategias/importar#bo=<payload>`: estrategia que llega en un link (por ejemplo desde AoE2 Replays). */
export default function ImportPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-5xl tracking-wide">IMPORTAR ESTRATEGIA</h1>
      <ImportFromLink />
    </div>
  );
}
