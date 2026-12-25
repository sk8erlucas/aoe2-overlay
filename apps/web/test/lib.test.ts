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
  it("incluye los problemas de validación, traducidos por su código", () => {
    const e = new ApiError(
      400,
      "Datos inválidos",
      [
        { path: "/name", message: "Too small", code: "too_small", origin: "string", minimum: 1 },
        { path: "/reason", message: "Too big", code: "too_big", origin: "string", maximum: 500 },
        { path: "", message: "algo raro" },
      ],
      "INVALID_DATA",
    );
    expect(errorMessage(e)).toBe(
      "Datos inválidos: name no puede estar vacío; reason puede tener como mucho 500 caracteres; (raíz) algo raro",
    );
    expect(errorMessage(e, MESSAGES.en)).toBe(
      "Invalid data: name can't be empty; reason can have at most 500 characters; (root) algo raro",
    );
  });

  it("traduce los errores de la API y de Better Auth por su código", () => {
    const notFound = new ApiError(404, "Estrategia no encontrada", undefined, "STRATEGY_NOT_FOUND");
    expect(errorMessage(notFound, MESSAGES.en)).toBe("Strategy not found");
    const wrong = new ApiError(
      401,
      "Invalid email or password",
      undefined,
      "INVALID_EMAIL_OR_PASSWORD",
    );
    expect(errorMessage(wrong)).toBe("Email o contraseña incorrectos");
    expect(errorMessage(new ApiError(429, "Rate limit exceeded"), MESSAGES.en)).toMatch(/Too many/);
    // Un código desconocido deja el mensaje original.
    expect(errorMessage(new ApiError(400, "Otro", undefined, "toString"))).toBe("Otro");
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
