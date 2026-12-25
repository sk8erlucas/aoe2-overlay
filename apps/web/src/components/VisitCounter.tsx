"use client";

import { sectionOf } from "@age-overlay/shared";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { API_URL } from "@/lib/config";

/**
 * Avisa a la API cada página abierta, para /estadisticas. Manda solo la sección (y en la
 * página de una estrategia, cuál): nunca la dirección completa ni nada del visitante.
 */
export function VisitCounter() {
  const pathname = usePathname();
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    const section = sectionOf(pathname);
    const strategy =
      section === "strategy" ? decodeURIComponent(pathname.split("/")[2] ?? "") : undefined;
    fetch(`${API_URL}/api/visits`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ section, strategy }),
      credentials: "omit",
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);
  return null;
}
