import { describe, expect, it } from "vitest";
import type { Strategy } from "@age-overlay/shared";
import {
  decodeStrategyPayload,
  encodeStrategyPayload,
  MAX_IMPORT_BYTES,
  payloadFromHash,
} from "../src/lib/transfer";

const strategy: Strategy = {
  name: "Apertura de Ana con Britons en Arabia",
  civilization: "Britons",
  author: "Ana",
  maps: ["arabia"],
  tags: ["replay"],
  build_order: [
    {
      villager_count: 6,
      age: 1,
      time: 90,
      resources: { food: 6, wood: 0, gold: 0, stone: 0, builder: 0 },
      notes: ["Entrena Villager ×3"],
    },
  ],
};

async function deflate(text: string): Promise<string> {
  const stream = new Blob([new TextEncoder().encode(text)])
    .stream()
    .pipeThrough(new CompressionStream("deflate-raw"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return "1." + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

describe("payload de importación", () => {
  it("ida y vuelta", async () => {
    const payload = await encodeStrategyPayload(strategy);
    expect(payload).toMatch(/^1\.[A-Za-z0-9_-]+$/);
    expect(await decodeStrategyPayload(payload)).toEqual({ ok: true, strategy });
  });

  it("rechaza versiones desconocidas y links cortados", async () => {
    const payload = await encodeStrategyPayload(strategy);
    expect(await decodeStrategyPayload(payload.replace(/^1\./, "2."))).toEqual({
      ok: false,
      error: "format",
    });
    expect(await decodeStrategyPayload(payload.slice(0, 20))).toEqual({
      ok: false,
      error: "format",
    });
    expect(await decodeStrategyPayload("basura")).toEqual({ ok: false, error: "format" });
  });

  it("rechaza lo que no es una estrategia", async () => {
    expect(await decodeStrategyPayload(await deflate('{"name":"x"}'))).toEqual({
      ok: false,
      error: "invalid",
    });
  });

  it("corta lo que descomprimido pasa el tope", async () => {
    const huge = JSON.stringify({ ...strategy, description: "a".repeat(MAX_IMPORT_BYTES) });
    expect(await decodeStrategyPayload(await deflate(huge))).toEqual({
      ok: false,
      error: "format",
    });
  });

  it("lee el fragmento", () => {
    expect(payloadFromHash("#bo=1.abc")).toBe("1.abc");
    expect(payloadFromHash("#otra=1")).toBeNull();
    expect(payloadFromHash("")).toBeNull();
  });
});
