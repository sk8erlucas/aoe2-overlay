import { strategySchema, type Strategy } from "@age-overlay/shared";

/**
 * Estrategias que llegan en un link: `/estrategias/importar#bo=<payload>`.
 *
 * Las manda AoE2 Replays (https://github.com/sk8erlucas/aoe2-replays) con la apertura
 * sacada de una partida. Van en el fragmento (`#`) para que no lleguen al servidor
 * ni a los logs. Formato: `1.` + base64url(deflate-raw(JSON)); el número permite
 * cambiarlo más adelante sin romper los links viejos.
 */
const VERSION = "1";
/** Tope del JSON descomprimido: una estrategia normal pesa unos pocos KB. */
export const MAX_IMPORT_BYTES = 256 * 1024;

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Lee un stream entero, cortando si pasa el tope (evita una "bomba" de compresión). */
async function readAll(stream: ReadableStream<Uint8Array>, max: number): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new Error("too large");
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.byteLength;
  }
  return out;
}

/** Estrategia → payload para el fragmento de un link. */
export async function encodeStrategyPayload(strategy: Strategy): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(strategy));
  const compressed = new Blob([json]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return `${VERSION}.${toBase64Url(await readAll(compressed, Infinity))}`;
}

export type ImportResult =
  { ok: true; strategy: Strategy } | { ok: false; error: "format" | "invalid" };

/**
 * Payload → estrategia validada. `format`: no se pudo leer (versión desconocida,
 * link cortado, demasiado grande); `invalid`: se leyó pero no es una estrategia válida.
 */
export async function decodeStrategyPayload(payload: string): Promise<ImportResult> {
  const [version, data, ...rest] = payload.trim().split(".");
  if (version !== VERSION || !data || rest.length) return { ok: false, error: "format" };
  let json: unknown;
  try {
    const stream = new Blob([fromBase64Url(data)])
      .stream()
      .pipeThrough(new DecompressionStream("deflate-raw"));
    json = JSON.parse(new TextDecoder().decode(await readAll(stream, MAX_IMPORT_BYTES)));
  } catch {
    return { ok: false, error: "format" };
  }
  const parsed = strategySchema.safeParse(json);
  return parsed.success ? { ok: true, strategy: parsed.data } : { ok: false, error: "invalid" };
}

/** El payload del fragmento de una URL (`#bo=...`), o null. */
export function payloadFromHash(hash: string): string | null {
  const value = new URLSearchParams(hash.replace(/^#/, "")).get("bo");
  return value || null;
}
