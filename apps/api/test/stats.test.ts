import { dayOf } from "@age-overlay/shared";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { dailyStats, visitMarks } from "../src/db/schema";
import { toReleases } from "../src/lib/stats";
import { resetVisitLimits } from "../src/lib/visits";
import { createTestApp, ORIGIN, type TestApp } from "./helpers";

let t: TestApp;
let slug: string;

const BROWSER = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36";
const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Mobile Safari/604.1";
const OVERLAY = "http://tauri.localhost";

beforeAll(async () => {
  t = await createTestApp();
  const list = JSON.parse((await t.app.inject("/api/strategies?pageSize=1")).body) as {
    items: Array<{ slug: string }>;
  };
  slug = list.items[0]!.slug;
});
afterAll(() => t.close());
beforeEach(async () => {
  resetVisitLimits();
  await t.db.delete(dailyStats);
  await t.db.delete(visitMarks);
});

const visit = (body: object, headers: Record<string, string> = {}, ip = "10.0.0.1") =>
  t.app.inject({
    method: "POST",
    url: "/api/visits",
    remoteAddress: ip,
    headers: { origin: ORIGIN, "user-agent": BROWSER, "accept-language": "es-AR", ...headers },
    payload: body,
  });

async function totals() {
  const rows = await t.db.select().from(dailyStats);
  const out: Record<string, number> = {};
  for (const r of rows) out[r.key ? `${r.metric}:${r.key}` : r.metric] = r.count;
  return out;
}

describe("conteo de visitas", () => {
  it("cuenta páginas siempre y visitantes una vez por día", async () => {
    expect((await visit({ section: "home" })).statusCode).toBe(204);
    await visit({ section: "strategies" });
    await visit(
      { section: "home" },
      { "user-agent": PHONE, "accept-language": "en-US" },
      "10.0.0.2",
    );
    expect(await totals()).toMatchObject({
      views: 3,
      visitors: 2,
      "section:home": 2,
      "section:strategies": 1,
      "device:desktop": 1,
      "device:mobile": 1,
      "language:es": 1,
      "language:en": 1,
    });
  });

  it("cuenta la vista de una estrategia una vez por visitante", async () => {
    await visit({ section: "strategy", strategy: slug });
    await visit({ section: "strategy", strategy: slug });
    await visit({ section: "strategy", strategy: "no-existe" });
    const strategyRows = Object.entries(await totals()).filter(([k]) => k.startsWith("strategy:"));
    expect(strategyRows).toHaveLength(1);
    expect(strategyRows[0]![1]).toBe(1);
  });

  it("ignora otros sitios, robots y secciones inventadas", async () => {
    await visit({ section: "home" }, { origin: "https://otro.sitio" });
    await visit({ section: "home" }, { "user-agent": "Googlebot/2.1" });
    expect((await visit({ section: "inventada" })).statusCode).toBe(400);
    expect(await totals()).toEqual({});
  });

  it("no guarda direcciones: solo marcas que no se pueden revertir", async () => {
    await visit({ section: "home" }, {}, "203.0.113.9");
    const marks = await t.db.select().from(visitMarks);
    expect(marks.length).toBeGreaterThan(0);
    expect(JSON.stringify(marks)).not.toContain("203.0.113.9");
  });
});

describe("conteo del overlay", () => {
  const sync = (headers: Record<string, string>, v?: string, ip = "10.0.1.1") =>
    t.app.inject({
      url: `/api/overlay/strategies${v ? `?v=${v}` : ""}`,
      remoteAddress: ip,
      headers: { "user-agent": BROWSER, ...headers },
    });

  it("cuenta cada PC una vez por día, con su versión", async () => {
    await sync({ origin: OVERLAY }, "0.4.4");
    await sync({ origin: OVERLAY }, "0.4.4");
    await sync({ origin: OVERLAY }, undefined, "10.0.1.2");
    // Desde la web o un script no es un overlay.
    await sync({});
    await new Promise((r) => setTimeout(r, 50));
    expect(await totals()).toEqual({
      overlays: 2,
      "overlay_version:0.4.4": 1,
      overlay_version: 1,
    });
  });

  it("cuenta una estrategia jugada una vez por día y PC", async () => {
    const play = (s: string) =>
      t.app.inject({
        method: "POST",
        url: "/api/overlay/played",
        remoteAddress: "10.0.2.1",
        headers: { origin: OVERLAY, "user-agent": BROWSER },
        payload: { slug: s },
      });
    expect((await play(slug)).statusCode).toBe(204);
    await play(slug);
    await play("no-existe");
    const rows = await totals();
    expect(rows.plays).toBe(1);
    expect(Object.keys(rows).filter((k) => k.startsWith("played:"))).toHaveLength(1);
  });
});

describe("GET /api/stats", () => {
  it("devuelve los totales del período y las descargas", async () => {
    await visit({ section: "home" });
    await visit({ section: "strategy", strategy: slug });
    for (const ip of ["10.0.3.1", "10.0.3.2", "10.0.3.3"]) {
      await visit({ section: "strategy", strategy: slug }, {}, ip);
    }
    const res = await t.app.inject("/api/stats?days=7");
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    const today = dayOf(new Date());
    expect(body.today).toBe(today);
    expect(body.since).toBe(today);
    // Puede venir de la caché de otro test del mismo período: los mínimos alcanzan.
    expect(body.totals.views).toBeGreaterThanOrEqual(5);
    expect(body.traffic.at(-1).day).toBe(today);
    expect(body.topViewed[0]).toMatchObject({ slug, count: 4 });
    expect(body.strategies.public).toBeGreaterThan(0);
    expect(body.releases[0]).toEqual({
      version: "0.4.3",
      publishedAt: "2026-12-17",
      downloads: 12,
    });
  });

  it("no nombra estrategias con pocas vistas", async () => {
    await visit({ section: "strategy", strategy: slug });
    const body = JSON.parse((await t.app.inject("/api/stats?days=90")).body);
    expect(body.topViewed).toEqual([]);
  });
});

describe("toReleases", () => {
  it("suma solo los instaladores y deja afuera los borradores", () => {
    expect(
      toReleases([
        {
          tag_name: "v0.4.3",
          published_at: "2026-12-17T12:21:16Z",
          draft: false,
          assets: [
            { name: "AoE2.Overlay_0.4.3_x64-setup.exe", download_count: 10 },
            { name: "AoE2.Overlay_0.4.3_x64-setup.exe.sig", download_count: 99 },
            { name: "AoE2.Overlay_0.4.3_x64_en-US.msi", download_count: 2 },
            { name: "latest.json", download_count: 500 },
          ],
        },
        { tag_name: "v0.5.0", published_at: null, draft: true, assets: [] },
      ]),
    ).toEqual([{ version: "0.4.3", publishedAt: "2026-12-17", downloads: 12 }]);
  });
});
