"use client";

import { MAP_TYPES, POSITIONS } from "@age-overlay/shared";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { civsByName, MAP_TYPE_LABELS, mapsByName, POSITION_LABELS } from "@/lib/labels";

/** Filtros del listado: cada cambio actualiza la URL (y la página se vuelve a renderizar). */
export function StrategyFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const query = params.get("q") ?? "";
  const [search, setSearch] = useState(query);
  const filterKeys = ["q", "civ", "map", "mapType", "position"];
  const hasFilters = filterKeys.some((key) => params.has(key));

  useEffect(() => setSearch(query), [query]);

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    startTransition(() => router.push(`${pathname}?${next.toString()}`));
  };

  const clearFilters = () => {
    const next = new URLSearchParams(params);
    filterKeys.forEach((key) => next.delete(key));
    next.delete("page");
    setSearch("");
    const queryString = next.toString();
    startTransition(() => router.push(queryString ? `${pathname}?${queryString}` : pathname));
  };

  const select = (key: string, label: string, options: [string, string][]) => (
    <label className="text-sm">
      <span className="label text-xs text-ink/60">{label}</span>
      <select
        className="field mt-1"
        value={params.get(key) ?? ""}
        onChange={(e) => set(key, e.target.value)}
      >
        <option value="">Todos</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <form
      className={`grid gap-3 md:grid-cols-6 ${pending ? "opacity-60" : ""}`}
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        set("q", String(new FormData(e.currentTarget).get("q") ?? ""));
      }}
    >
      <div className="text-sm md:col-span-2">
        <label htmlFor="strategy-search" className="label text-xs text-ink/60">
          Buscar
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="strategy-search"
            name="q"
            className="field min-w-0"
            placeholder="Nombre de la estrategia"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn btn-ghost shrink-0 text-xs">
            Buscar
          </button>
        </div>
      </div>
      {select(
        "civ",
        "Civilización",
        civsByName.map((c) => [c.name.en, c.name.es]),
      )}
      {select(
        "map",
        "Mapa",
        mapsByName.map((m) => [m.id, m.name.es]),
      )}
      {select(
        "mapType",
        "Tipo de mapa",
        MAP_TYPES.map((t) => [t, MAP_TYPE_LABELS[t] ?? t]),
      )}
      {select(
        "position",
        "Posición",
        POSITIONS.map((p) => [p, POSITION_LABELS[p] ?? p]),
      )}
      <div className="flex flex-wrap items-center gap-2 md:col-span-6">
        <span className="label text-xs text-ink/60">Orden:</span>
        {[
          ["top", "Más votadas"],
          ["new", "Más nuevas"],
        ].map(([value, text]) => (
          <button
            key={value}
            type="button"
            onClick={() => set("sort", value === "top" ? "" : value!)}
            aria-pressed={(params.get("sort") ?? "top") === value}
            className={`btn text-xs ${(params.get("sort") ?? "top") === value ? "btn-red" : "btn-ghost"}`}
          >
            {text}
          </button>
        ))}
        {hasFilters && (
          <button type="button" onClick={clearFilters} className="btn btn-ghost text-xs">
            Limpiar filtros
          </button>
        )}
      </div>
    </form>
  );
}
