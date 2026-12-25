/**
 * Cliente de la API. Funciona en el navegador (envía la cookie de sesión con
 * `credentials: "include"`) y en el servidor (reenviando la cookie a mano).
 */
import { API_URL } from "./config";
import { MESSAGES, type Messages } from "./i18n";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public issues?: { path: string; message: string }[],
  ) {
    super(message);
  }
}

type QueryValue = string | number | boolean | undefined | null;

/** { civ: "Malay", page: 2, q: "" } → "?civ=Malay&page=2" (omite vacíos). */
export function buildQuery(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const s = search.toString();
  return s ? `?${s}` : "";
}

export interface ApiOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  /** Cookie a reenviar cuando se llama desde el servidor. */
  cookie?: string;
  next?: { revalidate?: number | false; tags?: string[] };
}

export async function api<T>(path: string, { body, cookie, headers, ...init }: ApiOptions = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: "include",
    cache: init.cache ?? (init.next ? undefined : "no-store"),
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const data = text ? (JSON.parse(text) as unknown) : undefined;
  if (!res.ok) {
    const err = (data ?? {}) as {
      error?: string;
      error_description?: string;
      message?: string;
      issues?: ApiError["issues"];
    };
    // Los endpoints OAuth de Better Auth (device code) usan `error` + `error_description`.
    const message = err.error_description ?? err.error ?? err.message ?? `Error ${res.status}`;
    throw new ApiError(res.status, message, err.issues);
  }
  return data as T;
}

/** Mensaje legible para mostrar en un formulario. Los de la API vienen en español. */
export function errorMessage(e: unknown, t: Messages = MESSAGES.es): string {
  if (e instanceof ApiError) {
    if (e.issues?.length) {
      return `${e.message}: ${e.issues.map((i) => `${i.path || t.common.root} ${i.message}`).join("; ")}`;
    }
    return e.message;
  }
  if (e instanceof TypeError) return t.common.noApi;
  return e instanceof Error ? e.message : t.common.unexpected;
}
