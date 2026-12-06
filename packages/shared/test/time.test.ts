import { describe, expect, it } from "vitest";
import {
  estimateStepTimes,
  formatClock,
  gameToReal,
  getStepAt,
  parseClock,
  realToGame,
  timingCiv,
  type Step,
} from "../src";

const step = (villager_count: number, age = 1, time?: Step["time"], note = "-"): Step => ({
  villager_count,
  age,
  resources: { wood: 0, food: 0, gold: 0, stone: 0 },
  notes: [note],
  ...(time === undefined ? {} : { time }),
});

describe("conversión de velocidad", () => {
  it("a 1.7, 170 s de juego son 100 s reales", () => {
    expect(gameToReal(170)).toBeCloseTo(100);
    expect(realToGame(100)).toBeCloseTo(170);
  });

  it("respeta otras velocidades", () => {
    expect(gameToReal(150, 1.5)).toBeCloseTo(100);
  });
});

describe("formatClock / parseClock", () => {
  it("formatea", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(125)).toBe("2:05");
    expect(formatClock(-3)).toBe("0:00");
    expect(formatClock(3725.9)).toBe("62:05");
  });

  it("parsea", () => {
    expect(parseClock("2:05")).toBe(125);
    expect(() => parseClock("2:5")).toThrow();
  });
});

describe("estimateStepTimes", () => {
  const noted = (villagers: number, age: number, note: string) =>
    step(villagers, age, undefined, note);

  it("cada paso empieza cuando termina el anterior, con 3 aldeanos iniciales", () => {
    expect(estimateStepTimes([step(6), step(10), step(11)])).toEqual([0, 75, 175]);
  });

  it("chinos empiezan con 6 y mayas con 4", () => {
    const steps = [step(7), step(10), step(11)];
    expect(estimateStepTimes(steps, "Chinese")).toEqual([0, 25, 100]);
    expect(estimateStepTimes(steps, "mayans")).toEqual([0, 75, 150]);
    expect(estimateStepTimes(steps, "Britons")).toEqual([0, 100, 175]);
  });

  it("telar y avance: 21 aldeanos, clic a 7:55 y Feudal a 10:05", () => {
    const steps = [
      noted(21, 1, "Investigar telar y avanzar a Feudal"),
      noted(21, 2, "Mientras avanzás: 3 aldeanos a madera"),
      noted(21, 2, "En Feudal: construir el establo"),
      noted(27, 2, "Nuevos aldeanos a granjas"),
    ];
    expect(estimateStepTimes(steps).slice(0, 3)).toEqual([0, 475, 605]);
    expect(estimateStepTimes(steps, "Goths")[1]).toBe(450);
    expect(estimateStepTimes(steps, "Malay")[2]).toBe(Math.round(475 + 130 / 1.66));
    expect(estimateStepTimes(steps, "Persians")[1]).toBe(Math.round(475 / 1.05));
  });

  it("formato de Build Order Guide: Before / In con íconos", () => {
    const before = noted(20, 2, "Before @age/FeudalAgeIconDE_alpha.png@");
    const reached = noted(22, 2, "In @age/FeudalAgeIconDE_alpha.png@");
    expect(estimateStepTimes([step(20), before, reached, step(23, 2)])).toEqual([0, 425, 555, 605]);
    // Sin paso "Before", el primero de la edad empieza al llegar.
    expect(estimateStepTimes([step(20), reached])).toEqual([0, 555]);
    // Aldeanos en cola durante el avance: "In" igual empieza al llegar.
    expect(estimateStepTimes([step(20), { ...before, villager_count: 22 }, reached])).toEqual([
      0, 425, 555,
    ]);
  });

  it('un "En Feudal" posterior no vuelve a la hora de llegada', () => {
    const steps = [
      step(20),
      noted(20, 2, "While advancing"),
      step(24, 2),
      noted(24, 2, "In Feudal: build a stable"),
      step(25, 2),
    ];
    expect(estimateStepTimes(steps)).toEqual([0, 425, 555, 655, 670]);
  });

  it("el mínimo entre pasos tiene prioridad sobre el clic de avance", () => {
    expect(estimateStepTimes([step(20), step(20), step(20, 2)])).toEqual([0, 425, 440]);
  });

  it("sin marca: si suma aldeanos es al llegar; si no, durante el avance", () => {
    expect(estimateStepTimes([step(20), step(24, 2)])).toEqual([0, 555]);
    expect(estimateStepTimes([step(20), step(20, 2), step(24, 2)])).toEqual([0, 425, 555]);
  });

  it("bengalíes: 2 aldeanos gratis al llegar a cada edad", () => {
    const steps = [step(20), step(20, 2), step(24, 2), step(25, 2)];
    expect(estimateStepTimes(steps)[3]).toBe(655);
    expect(estimateStepTimes(steps, "Bengalis")[3]).toBe(605);
  });

  it("cada tecnología cuenta una vez y no si la nota dice que no", () => {
    const loom = "Research @town_center/LoomDE.png@";
    expect(estimateStepTimes([noted(6, 1, loom), noted(7, 1, loom), step(8)])).toEqual([
      0, 100, 125,
    ]);
    expect(estimateStepTimes([noted(6, 1, "Avanzar sin telar"), step(7)])).toEqual([0, 75]);
    expect(estimateStepTimes([noted(6, 1, "Don't research loom"), step(7)])).toEqual([0, 75]);
    const skipIcon = noted(6, 1, "Don't research @town_center/LoomDE.png@");
    expect(estimateStepTimes([skipIcon, step(7)])).toEqual([0, 75]);
  });

  it("los pasos sin aldeanos nuevos se ven 15 s sin atrasar al resto", () => {
    expect(estimateStepTimes([step(10), step(10), step(10), step(14), step(15)])).toEqual([
      0, 175, 190, 205, 275,
    ]);
  });

  it("`time` es el final del paso y reubica a los siguientes", () => {
    expect(estimateStepTimes([step(10, 1, "4:00"), step(11), step(12)])).toEqual([0, 240, 265]);
  });

  it("partida importada: con hora en todos los pasos no se suma el avance", () => {
    const steps = [step(20, 1, 600), step(21, 2, 630), step(22, 2, 660)];
    expect(estimateStepTimes(steps)).toEqual([0, 600, 630]);
  });

  it("nunca retrocede", () => {
    expect(estimateStepTimes([step(10, 1, 240), step(12, 1, 30), step(13)])).toEqual([0, 240, 255]);
  });
});

describe("timingCiv", () => {
  it("usa la civ del jugador solo si la estrategia sirve para ella", () => {
    expect(timingCiv({ civilization: "Generic" }, "Chinese")).toBe("Chinese");
    expect(timingCiv({ civilization: "Chinese" }, "Britons")).toBe("Chinese");
    expect(timingCiv({ civilization: ["Aztecs", "Mayans"] }, "Mayans")).toBe("Mayans");
    expect(timingCiv({ civilization: ["Aztecs", "Mayans"] })).toBeUndefined();
    expect(timingCiv({ civilization: "Any" })).toBeUndefined();
  });
});

describe("getStepAt", () => {
  const times = [0, 100, 200];

  it("antes y durante el primer paso", () => {
    expect(getStepAt(times, 0)).toEqual({ index: 0, nextIndex: 1, secondsToNext: 100 });
  });

  it("en medio", () => {
    expect(getStepAt(times, 150)).toEqual({ index: 1, nextIndex: 2, secondsToNext: 50 });
  });

  it("último paso", () => {
    expect(getStepAt(times, 999)).toEqual({ index: 2, nextIndex: null, secondsToNext: null });
  });
});

describe("populationOf", () => {
  it("suma el explorador inicial", async () => {
    const { populationOf } = await import("../src");
    expect(populationOf({ villager_count: 6 })).toBe(7);
  });
});
