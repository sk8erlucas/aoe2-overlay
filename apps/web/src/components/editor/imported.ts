import { strategySchema, type Strategy } from "@age-overlay/shared";

/** Dónde deja `/estrategias/importar` la estrategia para el editor (sobrevive al login en la misma pestaña). */
export const IMPORT_STORAGE_KEY = "age-overlay:import";

/** La estrategia importada, una sola vez: se borra al leerla. */
export function takeImported(): Strategy | null {
  try {
    const raw = sessionStorage.getItem(IMPORT_STORAGE_KEY);
    sessionStorage.removeItem(IMPORT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = strategySchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
