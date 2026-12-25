import { describe, expect, it } from "vitest";
import {
  axisTicks,
  cumulative,
  isBot,
  languageOf,
  overlayVersionOf,
  parseStatRange,
  sectionOf,
  series,
} from "../src/stats";

describe("sectionOf", () => {
  it("reconoce las páginas de la web", () => {
    expect(sectionOf("/")).toBe("home");
    expect(sectionOf("/estrategias")).toBe("strategies");
    expect(sectionOf("/estrategias/hunos-fc")).toBe("strategy");
    expect(sectionOf("/estrategias/nueva")).toBe("create");
    expect(sectionOf("/estrategias/hunos-fc/editar")).toBe("create");
    expect(sectionOf("/estrategias/importar")).toBe("import");
    expect(sectionOf("/perfil")).toBe("account");
    expect(sectionOf("/estadisticas")).toBe("stats");
    expect(sectionOf("/no-existe")).toBe("other");
    expect(sectionOf("/constructor")).toBe("other");
  });
});

describe("filtros", () => {
  it("descarta robots y pedidos sin navegador", () => {
    expect(isBot(null)).toBe(true);
    expect(isBot("Googlebot/2.1")).toBe(true);
    expect(isBot("curl/8.0")).toBe(true);
    expect(isBot("Mozilla/5.0 (Windows NT 10.0) Chrome/130")).toBe(false);
  });

  it("reduce el idioma a es, en u otro", () => {
    expect(languageOf("es-AR,es;q=0.9")).toBe("es");
    expect(languageOf("en-US")).toBe("en");
    expect(languageOf("pt-BR")).toBe("other");
    expect(languageOf(null)).toBe("other");
  });

  it("solo acepta versiones con forma de versión", () => {
    expect(overlayVersionOf("0.4.4")).toBe("0.4.4");
    expect(overlayVersionOf("0.4")).toBeNull();
    expect(overlayVersionOf("<script>")).toBeNull();
    expect(overlayVersionOf(4)).toBeNull();
  });

  it("usa 30 días si el período no es válido", () => {
    expect(parseStatRange("7")).toBe(7);
    expect(parseStatRange(365)).toBe(365);
    expect(parseStatRange("8")).toBe(30);
    expect(parseStatRange(undefined)).toBe(30);
  });
});

describe("series", () => {
  const rows = [
    { day: "2026-12-20", metric: "views", count: 4 },
    { day: "2026-12-22", metric: "views", count: 2 },
    { day: "2026-12-22", metric: "visitors", count: 1 },
  ];

  it("empieza en el primer día con datos y rellena con ceros", () => {
    expect(series(rows, ["visitors", "views"], "2026-11-26", "2026-12-23")).toEqual([
      { day: "2026-12-20", values: [0, 4] },
      { day: "2026-12-21", values: [0, 0] },
      { day: "2026-12-22", values: [1, 2] },
      { day: "2026-12-23", values: [0, 0] },
    ]);
  });

  it("sin datos no hay puntos", () => {
    expect(series(rows, ["plays"], "2026-11-26", "2026-12-23")).toEqual([]);
  });

  it("agrupa por semana los períodos largos", () => {
    const long = [
      { day: "2026-01-05", metric: "views", count: 1 },
      { day: "2026-01-07", metric: "views", count: 2 },
    ];
    const points = series(long, ["views"], "2025-12-24", "2026-12-23");
    expect(points[0]).toEqual({ day: "2026-01-05", values: [3] });
    expect(points.every((p) => new Date(p.day).getUTCDay() === 1)).toBe(true);
  });
});

describe("cumulative", () => {
  it("suma semana a semana", () => {
    const rows = [
      { day: "2026-12-01", count: 2 },
      { day: "2026-12-09", count: 1 },
    ];
    expect(cumulative(rows, "2026-12-16", 26)).toEqual([
      { day: "2026-11-30", values: [2] },
      { day: "2026-12-07", values: [3] },
      { day: "2026-12-14", values: [3] },
    ]);
  });
});

describe("axisTicks", () => {
  it("redondea el tope", () => {
    expect(axisTicks(0)).toEqual([0, 1]);
    expect(axisTicks(7)).toEqual([0, 5, 10]);
    expect(axisTicks(130)).toEqual([0, 100, 200]);
  });
});
