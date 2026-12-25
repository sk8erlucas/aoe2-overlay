"use client";

// Gráficos de /estadisticas que reaccionan al puntero. Todo lo que muestran al pasar el
// mouse también está en la tabla de cada gráfico.
import { axisTicks } from "@age-overlay/shared";
import { useState } from "react";
import { useT } from "./LangProvider";

/** `short` es la etiqueta del eje, donde hay poco lugar. */
export type ChartPoint = { label: string; short: string; values: number[] };

type TimeChartProps = {
  title: string;
  points: ChartPoint[];
  /** Nombres, en el mismo orden que los valores de cada punto. Los colores siguen ese orden. */
  names: string[];
  kind?: "line" | "columns";
  /** Columnas apiladas (ganadas y perdidas) en vez de una sola serie. */
  stacked?: boolean;
};

const COLORS = ["var(--color-red)", "var(--color-gold-dark)"];
const color = (i: number) => COLORS[i] ?? "var(--color-ink)";
const percent = (v: number) => `${v * 100}%`;

export function TimeChart({
  title,
  points,
  names,
  kind = "line",
  stacked = false,
}: TimeChartProps) {
  const t = useT();
  const format = (v: number) => v.toLocaleString(t.common.dateLocale);
  const [active, setActive] = useState<number | null>(null);
  if (points.length === 0) return <p className="chart-empty">{t.stats.empty}</p>;

  const last = points.length - 1;
  // Otro período puede tener menos puntos que el que se estaba mirando.
  const current = active === null ? null : Math.min(active, last);
  const height = (p: ChartPoint) =>
    stacked ? p.values.reduce((a, b) => a + b, 0) : Math.max(...p.values);
  const ticks = axisTicks(Math.max(...points.map(height)));
  const top = ticks[ticks.length - 1]!;
  const x = (i: number) =>
    kind === "columns" ? (i + 0.5) / points.length : last === 0 ? 0.5 : i / last;
  const y = (v: number) => 1 - v / top;
  // Primero, medio y último: el resto está en el cartel.
  const labels = last === 0 ? [0] : last < 4 ? [0, last] : [0, Math.round(last / 2), last];

  function follow(event: React.PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (event.clientX - box.left) / box.width;
    const i = kind === "columns" ? Math.floor(share * points.length) : Math.round(share * last);
    setActive(Math.max(0, Math.min(last, i)));
  }
  function step(event: React.KeyboardEvent) {
    const move = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (!move) return;
    event.preventDefault();
    setActive(Math.max(0, Math.min(last, (current ?? last) + move)));
  }

  return (
    <figure className="time-chart">
      {names.length > 1 && (
        <ul className="chart-legend">
          {names.map((name, i) => (
            <li key={name}>
              <span className="chart-key" style={{ background: color(i) }} />
              {name}
            </li>
          ))}
        </ul>
      )}
      <div className="chart-area">
        <div className="chart-ticks" aria-hidden="true">
          {ticks.map((v) => (
            <div key={v} style={{ top: percent(y(v)) }}>
              <span>{format(v)}</span>
            </div>
          ))}
        </div>
        <div
          className="chart-plot"
          role="group"
          aria-label={`${title}. ${t.stats.browse}`}
          tabIndex={0}
          onPointerMove={follow}
          onPointerDown={follow}
          onPointerLeave={() => setActive(null)}
          onFocus={() => setActive((i) => i ?? last)}
          onBlur={() => setActive(null)}
          onKeyDown={step}
        >
          {kind === "columns" ? (
            <div className="chart-columns" aria-hidden="true">
              {points.map((p, i) => (
                <span key={p.label} className={i === current ? "active" : undefined}>
                  {(stacked ? p.values : p.values.slice(0, 1)).map((v, s) => (
                    <i key={names[s]} style={{ height: percent(v / top), background: color(s) }} />
                  ))}
                </span>
              ))}
            </div>
          ) : (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {names.map((name, s) => (
                <polyline
                  key={name}
                  points={points.map((p, i) => `${x(i) * 100},${y(p.values[s]!) * 100}`).join(" ")}
                  style={{ stroke: color(s) }}
                />
              ))}
            </svg>
          )}
          {kind === "line" && current !== null && (
            <span className="chart-crosshair" style={{ left: percent(x(current)) }} />
          )}
          {kind === "line" &&
            names.map((name, s) => (
              <span
                key={name}
                className="chart-dot"
                style={{
                  left: percent(x(current ?? last)),
                  top: percent(y(points[current ?? last]!.values[s]!)),
                  background: color(s),
                }}
              />
            ))}
          {current !== null && (
            <div
              className={`chart-tip${x(current) > 0.5 ? " left" : ""}`}
              style={{ left: percent(x(current)) }}
              role="status"
            >
              <span>{points[current]!.label}</span>
              {names.map((name, s) => (
                <p key={name}>
                  <span className="chart-key" style={{ background: color(s) }} />
                  <strong>{format(points[current]!.values[s]!)}</strong> {name}
                </p>
              ))}
            </div>
          )}
        </div>
        <div className="chart-dates" aria-hidden="true">
          {labels.map((i) => (
            <span
              key={i}
              className={
                last === 0 ? undefined : i === 0 ? "start" : i === last ? "end" : undefined
              }
              style={{ left: percent(last === 0 ? 0.5 : x(i)) }}
            >
              {points[i]!.short}
            </span>
          ))}
        </div>
      </div>
      <details className="chart-table">
        <summary>{t.stats.asTable}</summary>
        <div className="max-h-72 overflow-auto">
          <table>
            <thead>
              <tr>
                <th scope="col">{t.stats.date}</th>
                {names.map((name) => (
                  <th key={name} scope="col">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...points].reverse().map((p) => (
                <tr key={p.label}>
                  <th scope="row">{p.label}</th>
                  {p.values.map((v, s) => (
                    <td key={names[s]}>{format(v)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
