import { describe, expect, it } from "vitest";
import { ApiError, buildQuery, errorMessage } from "../src/lib/api";
import { MESSAGES, pickLang } from "../src/lib/i18n";
import { civLabel, mapLabel } from "../src/lib/labels";

describe("buildQuery", () => {
  it("omite vacíos", () => {
    expect(buildQuery({ civ: "Malay", q: "", page: 2, map: undefined })).toBe("?civ=Malay&page=2");
    expect(buildQuery({})).toBe("");
  });
});

describe("errorMessage", () => {
  it("incluye los problemas de validación", () => {
    const e = new ApiError(400, "Datos inválidos", [{ path: "/name", message: "requerido" }]);
    expect(errorMessage(e)).toBe("Datos inválidos: /name requerido");
  });

  it("explica cuando la API no responde", () => {
    expect(errorMessage(new TypeError("fetch failed"))).toMatch(/conectar/);
  });
});

describe("etiquetas", () => {
  it("civs en español y en inglés", () => {
    expect(civLabel("Malay", "es")).toBe("Malayos");
    expect(civLabel(["Britons", "Franks"], "es")).toBe("Britanos, Francos");
    expect(civLabel("Generic", "es")).toBe("Cualquier civ");
    expect(civLabel("Malay", "en")).toBe("Malay");
    expect(civLabel("Generic", "en")).toBe("Any civ");
  });

  it("mapas en español y en inglés", () => {
    expect(mapLabel("black_forest", "es")).toBe("Selva Negra");
    expect(mapLabel("black_forest", "en")).toBe("Black Forest");
  });
});

describe("idioma", () => {
  it("la cookie manda; si no, el navegador; sin navegador, español", () => {
    expect(pickLang("en", "es-AR")).toBe("en");
    expect(pickLang(undefined, "es-AR,es;q=0.9")).toBe("es");
    expect(pickLang(undefined, "en-US,en;q=0.9")).toBe("en");
    expect(pickLang(undefined, "pt-BR")).toBe("en");
    expect(pickLang(undefined, null)).toBe("es");
    expect(pickLang("fr", "")).toBe("es");
  });

  it("inglés tiene los mismos textos, sin ninguno vacío", () => {
    const keys = (o: object, prefix = ""): string[] =>
      Object.entries(o).flatMap(([k, v]) =>
        v && typeof v === "object" && !Array.isArray(v)
          ? keys(v, `${prefix}${k}.`)
          : [`${prefix}${k}`],
      );
    expect(keys(MESSAGES.en)).toEqual(keys(MESSAGES.es));
    const empty = (o: object): boolean =>
      Object.values(o).some((v) =>
        typeof v === "string" ? !v.trim() : v && typeof v === "object" ? empty(v) : false,
      );
    expect(empty(MESSAGES.en)).toBe(false);
  });

  it("los errores se traducen", () => {
    expect(errorMessage(new TypeError("fetch failed"), MESSAGES.en)).toMatch(/connect/);
  });
});

describe("safeNext", () => {
  it("acepta rutas internas y rechaza otros sitios", async () => {
    const { safeNext } = await import("../src/lib/safe-next");
    expect(safeNext("/perfil")).toBe("/perfil");
    for (const bad of ["https://malo.com", "//malo.com", "/\\malo.com", null, ""]) {
      expect(safeNext(bad)).toBe("/estrategias");
    }
  });
});
