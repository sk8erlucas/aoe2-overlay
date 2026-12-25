import Image from "next/image";
import Link from "next/link";
import { getMe } from "@/lib/server";
import { SignOutButton } from "./SignOutButton";

/** Barra superior de las páginas internas (la landing tiene su propia nav). */
export async function SiteHeader() {
  const me = await getMe();
  const staff = me?.role === "moderator" || me?.role === "admin";

  return (
    <header className="z-40 border-b border-ink/10 bg-cream/95 backdrop-blur lg:sticky lg:top-0">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-6 py-3 lg:min-h-16 lg:flex-nowrap lg:py-0">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/logo.svg" alt="" width={30} height={30} />
          <span className="font-display text-xl tracking-wide text-red">AOE2 OVERLAY</span>
        </Link>
        <nav
          aria-label="Navegación principal"
          className="label order-last flex w-full flex-wrap gap-x-5 gap-y-2 text-sm lg:order-none lg:w-auto lg:flex-1"
        >
          <Link href="/estrategias" className="hover:text-red">
            Estrategias
          </Link>
          <Link href="/estrategias/nueva" className="hover:text-red">
            Crear
          </Link>
          <Link href="/descargar" className="hover:text-red">
            Descargar
          </Link>
          <Link href="/estadisticas" className="hover:text-red">
            Estadísticas
          </Link>
          {staff && (
            <Link href="/moderacion" className="hover:text-red">
              Moderación
            </Link>
          )}
        </nav>
        {me ? (
          <div className="flex min-w-0 flex-wrap items-center gap-3 text-sm lg:ml-0">
            <Link href="/perfil" className="max-w-40 truncate font-semibold hover:text-red">
              {me.name}
            </Link>
            <SignOutButton />
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 lg:ml-0">
            <Link href="/ingresar" className="btn btn-ghost text-xs">
              Ingresar
            </Link>
            <Link href="/registro" className="btn btn-red text-xs">
              Crear cuenta
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
