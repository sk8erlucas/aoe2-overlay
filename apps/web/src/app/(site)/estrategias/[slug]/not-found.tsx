import Link from "next/link";
import { getT } from "@/lib/i18n/server";

export default async function NotFound() {
  const t = await getT();
  return (
    <div className="py-20 text-center">
      <h1 className="font-display text-5xl text-red">{t.strategy.notFoundTitle}</h1>
      <p className="mt-3 text-ink/70">{t.strategy.notFoundText}</p>
      <Link className="btn btn-red mt-6" href="/estrategias">
        {t.strategy.seeAll}
      </Link>
    </div>
  );
}
