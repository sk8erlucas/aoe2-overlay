import { getCivilizations, sameName, type Step, type Strategy } from "./schema";

/** Velocidad "Normal" de AoE2 DE. */
export const DEFAULT_SPEED = 1.7;

/** Segundos de juego para entrenar un aldeano. */
export const VILLAGER_TRAIN_TIME = 25;
/** Aldeanos con los que se empieza (salvo chinos y mayas, ver CIV_TIMING). */
export const STARTING_VILLAGERS = 3;
/** Segundos de juego para avanzar A esa edad (sin bonus de civilización). */
export const AGE_UP_TIME: Record<number, number> = { 2: 130, 3: 160, 4: 190 };

/** Convierte segundos de juego a segundos reales según la velocidad de la partida. */
export function gameToReal(gameSeconds: number, speed = DEFAULT_SPEED): number {
  return gameSeconds / speed;
}

/** Convierte segundos reales a segundos de juego según la velocidad de la partida. */
export function realToGame(realSeconds: number, speed = DEFAULT_SPEED): number {
  return realSeconds * speed;
}

/** 125 → "2:05". Negativos se muestran como 0:00. */
export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** "2:05" → 125. Lanza error si el formato es inválido. */
export function parseClock(value: string): number {
  const match = /^(\d{1,3}):([0-5]\d)$/.exec(value.trim());
  if (!match) throw new Error(`Formato de tiempo inválido: "${value}" (se espera m:ss)`);
  return Number(match[1]) * 60 + Number(match[2]);
}

function explicitTime(step: Step): number | undefined {
  if (step.time === undefined) return undefined;
  return typeof step.time === "number" ? step.time : parseClock(step.time);
}

/** Tecnologías que ocupan el centro urbano (no produce aldeanos mientras las investiga). */
const TC_TECHS = [
  { id: "loom", time: 25, pattern: /loom|\btelar\b/i },
  { id: "wheelbarrow", time: 75, pattern: /wheelbarrow|\bcarretilla\b/i },
  { id: "handCart", time: 55, pattern: /hand[ _-]?cart|\bcarro de mano\b/i },
  { id: "townWatch", time: 25, pattern: /town[ _-]?watch|\bguardia urbana\b/i },
  { id: "townPatrol", time: 40, pattern: /town[ _-]?patrol|\bpatrulla urbana\b/i },
] as const;
type TcTech = (typeof TC_TECHS)[number]["id"];

/** "Sin telar", "don't research loom": la nota nombra la tecnología para decir que no se haga. */
const NEGATION = /(?:\b(?:no|not|sin|without|skip|never|nunca)\b|n[’']t\b)[^.,;:]{0,20}$/i;

/** Bonus de civilización que cambian los tiempos del centro urbano. */
interface CivTiming {
  startingVillagers?: number;
  /** Cuánto más rápido trabaja el centro urbano en cada edad (1.05 = +5 %). */
  tcRate?: (age: number) => number;
  /** Cuánto más rápido se avanza de edad. */
  ageUpRate?: number;
  /** Cuánto más rápido se investiga cada tecnología (Infinity = al instante). */
  techRate?: Partial<Record<TcTech, number>>;
  /** Aldeanos gratis al llegar a cada edad. */
  villagersPerAge?: number;
}

/** Las civs que no están acá usan los tiempos estándar. Claves: nombre en inglés. */
const CIV_TIMING: Record<string, CivTiming> = {
  Chinese: { startingVillagers: 6 },
  Mayans: { startingVillagers: 4 },
  Persians: { tcRate: (age) => 1 + 0.05 * age },
  Malay: { ageUpRate: 1.66 },
  Bengalis: { villagersPerAge: 2 },
  Goths: { techRate: { loom: Infinity } },
  Vikings: { techRate: { wheelbarrow: Infinity, handCart: Infinity } },
  Vietnamese: { techRate: { wheelbarrow: 2, handCart: 2 } },
  Byzantines: { techRate: { townWatch: Infinity, townPatrol: Infinity } },
  Portuguese: {
    techRate: { loom: 1.25, wheelbarrow: 1.25, handCart: 1.25, townWatch: 1.25, townPatrol: 1.25 },
  },
};

/**
 * Civ con la que se calculan los tiempos: la del jugador si la estrategia sirve para ella;
 * si no, la de la estrategia cuando es de una sola civ.
 */
export function timingCiv(
  strategy: Pick<Strategy, "civilization">,
  playerCiv?: string,
): string | undefined {
  const civs = getCivilizations(strategy);
  if (playerCiv && (civs.length === 0 || civs.some((c) => sameName(c, playerCiv)))) {
    return playerCiv;
  }
  return civs.length === 1 ? civs[0] : undefined;
}

const AGE_NAME = String.raw`.{0,12}(?:@age\/|feudal|castle|castillos|imperial)`;
/** "Before Feudal", "Mientras avanzás": el paso se hace durante el avance de edad. */
const WHILE_ADVANCING = new RegExp(
  String.raw`^\s*(?:mientras avan|while (?:advancing|aging)|(?:before|antes de)\b${AGE_NAME})`,
  "i",
);
/** "In Feudal", "En Castillos": el paso empieza al llegar a la edad. */
const AGE_REACHED = new RegExp(String.raw`^\s*(?:in|en|al llegar a)\b${AGE_NAME}`, "i");

/** Separación mínima entre pasos, para que los que no ocupan al centro urbano se lleguen a leer. */
export const MIN_STEP_SECONDS = 15;

/**
 * Estima el tiempo de juego (segundos) en que EMPIEZA cada paso, que es cuando hay que mostrarlo.
 *
 * `villager_count` y `time` describen el FINAL del paso, como en RTS Overlay: "4 a madera" con 10
 * aldeanos va del aldeano 7 al 10. Por eso cada paso empieza cuando termina el anterior.
 *
 * Se simula un solo centro urbano que nunca para: entrena aldeanos desde los iniciales de la
 * civ, investiga las tecnologías que nombran las notas (telar, carretilla…) y avanza de edad.
 * No se tienen en cuenta los centros urbanos extra ni las esperas por falta de recursos.
 *
 * El primer paso de una edad ocurre mientras se avanza, salvo que la nota diga lo contrario
 * ("En Feudal…") o que sume aldeanos (no se pueden entrenar durante el avance).
 *
 * `MIN_STEP_SECONDS` tiene prioridad sobre todo lo anterior, también sobre el clic de avance: si
 * no, el paso previo (que suele ser el que dice "avanzar a Feudal") no se llegaría a ver.
 */
export function estimateStepTimes(steps: readonly Step[], civ?: string): number[] {
  const bonus = Object.entries(CIV_TIMING).find(([name]) => civ && sameName(name, civ))?.[1] ?? {};
  const tcRate = (age: number) => bonus.tcRate?.(age) ?? 1;

  const starts: number[] = [];
  const researched = new Set<TcTech>();
  let villagers = bonus.startingVillagers ?? STARTING_VILLAGERS;
  let age = 1;
  /** Momento en que el centro urbano queda libre (final del paso anterior). */
  let free = 0;
  /** Llegada a la edad, solo si el paso anterior fue el del avance. */
  let pendingArrival: number | undefined;

  for (const step of steps) {
    const marker = step.notes[0] ?? "";
    const previousEnd = free;
    const end = explicitTime(step);
    const arrival = pendingArrival;
    pendingArrival = undefined;
    let start = free;

    if (step.age > age) {
      const advancing =
        WHILE_ADVANCING.test(marker) ||
        (!AGE_REACHED.test(marker) && step.villager_count <= villagers);
      while (age < step.age) {
        // Si se saltean edades, el paso corresponde al último avance.
        if (advancing) start = free;
        free += (AGE_UP_TIME[age + 1] ?? 0) / (tcRate(age) * (bonus.ageUpRate ?? 1));
        age += 1;
        villagers += bonus.villagersPerAge ?? 0;
      }
      if (advancing) pendingArrival = free;
      else start = free;
    } else if (arrival !== undefined && AGE_REACHED.test(marker)) {
      // Aunque el paso del avance haya dejado aldeanos en cola, este empieza al llegar.
      start = Math.min(free, arrival);
    }

    const created = Math.max(0, step.villager_count - villagers);
    villagers += created;
    free += (created * VILLAGER_TRAIN_TIME) / tcRate(age);
    for (const tech of TC_TECHS) {
      if (researched.has(tech.id) || !step.notes.some((n) => mentions(n, tech.pattern))) continue;
      researched.add(tech.id);
      free += tech.time / (tcRate(age) * (bonus.techRate?.[tech.id] ?? 1));
    }
    if (end !== undefined) {
      // Con hora propia manda la hora: la edad pudo haber llegado antes de lo estimado.
      free = end;
      if (pendingArrival !== undefined) pendingArrival = Math.min(pendingArrival, end);
      if (start >= end) start = previousEnd;
    }

    const previous = starts.at(-1);
    const earliest = previous === undefined ? 0 : previous + MIN_STEP_SECONDS;
    starts.push(Math.max(earliest, Math.round(start)));
  }
  return starts;
}

function mentions(note: string, pattern: RegExp): boolean {
  // Sin la carpeta del ícono ("@town_center/LoomDE.png@"), que alejaría la negación.
  const text = note.replace(/@[^@\s/]+\//g, "@");
  const match = pattern.exec(text);
  return match !== null && !NEGATION.test(text.slice(0, match.index));
}

export interface StepPosition {
  /** Índice del paso actual (0 antes de que arranque el primero). */
  index: number;
  /** Índice del siguiente paso, o null si es el último. */
  nextIndex: number | null;
  /** Segundos de juego hasta el siguiente paso, o null si es el último. */
  secondsToNext: number | null;
}

/** Dado el tiempo de juego actual, devuelve el paso actual y cuánto falta para el siguiente. */
export function getStepAt(stepTimes: readonly number[], gameSeconds: number): StepPosition {
  let index = 0;
  for (let i = 0; i < stepTimes.length; i++) {
    if ((stepTimes[i] ?? Infinity) <= gameSeconds) index = i;
    else break;
  }
  const nextIndex = index + 1 < stepTimes.length ? index + 1 : null;
  const secondsToNext =
    nextIndex === null ? null : Math.max(0, (stepTimes[nextIndex] ?? 0) - gameSeconds);
  return { index, nextIndex, secondsToNext };
}

/** Explorador con el que arranca toda partida estándar (cuenta para la población). */
export const STARTING_SCOUTS = 1;

/**
 * Población total de un paso: aldeanos + el explorador inicial.
 * No incluye unidades militares producidas en el paso (no las conocemos).
 */
export function populationOf(step: Pick<Step, "villager_count">): number {
  return step.villager_count + STARTING_SCOUTS;
}
