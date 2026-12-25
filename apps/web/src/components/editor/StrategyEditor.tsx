"use client";

import { DIFFICULTIES, MAP_TYPES, POSITIONS, strategySchema } from "@age-overlay/shared";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { downloadJson } from "@/components/StrategyActions";
import { StepTimeline } from "@/components/StepTimeline";
import { api, errorMessage } from "@/lib/api";
import { civsByName, mapsByName } from "@/lib/labels";
import type { StrategyDetail, Visibility } from "@/lib/types";
import { useLang, useT } from "../LangProvider";
import { ChipSelect } from "./ChipSelect";
import { takeImported } from "./imported";
import {
  emptyForm,
  emptyStep,
  fromStrategy,
  toStrategy,
  validate,
  warnings,
  type EditorForm,
  type StepForm,
} from "./form-state";

const RES_FIELDS: [keyof StepForm, string][] = [
  ["food", "🍖"],
  ["wood", "🪵"],
  ["gold", "🪙"],
  ["stone", "🪨"],
  ["builder", "🔨"],
];

interface Props {
  /** Si viene, se edita esa estrategia; si no, se crea una nueva. */
  existing?: StrategyDetail;
  /** Fork: arranca con una copia de esta estrategia y la guarda como "basada en". */
  basedOn?: StrategyDetail;
  authorName: string;
  /** Arranca con la estrategia que dejó `/estrategias/importar` (si sigue ahí). */
  imported?: boolean;
}

export function StrategyEditor({ existing, basedOn, authorName, imported }: Props) {
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const civOptions = useMemo(
    () => civsByName(lang).map((c) => ({ value: c.name.en, label: c.name[lang] })),
    [lang],
  );
  const mapOptions = useMemo(
    () => mapsByName(lang).map((m) => ({ value: m.id, label: m.name[lang] })),
    [lang],
  );
  const [form, setForm] = useState<EditorForm>(() =>
    existing
      ? fromStrategy(existing.data, existing.visibility)
      : basedOn
        ? fromStrategy(
            {
              ...basedOn.data,
              name: t.editor.variant(basedOn.data.name).slice(0, 100),
              author: authorName,
              // La fuente es la original: se muestra aparte como "basada en".
              source: undefined,
            },
            "public",
          )
        : emptyForm(authorName),
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [importText, setImportText] = useState<string | null>(null);
  const [tab, setTab] = useState<"edit" | "preview">("edit");

  // sessionStorage solo existe en el navegador: se lee después de montar.
  useEffect(() => {
    if (!imported) return;
    const s = takeImported();
    if (s) setForm(fromStrategy(s, "public"));
  }, [imported]);

  const set = <K extends keyof EditorForm>(key: K, value: EditorForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const setStep = (i: number, patch: Partial<StepForm>) =>
    setForm((f) => ({ ...f, steps: f.steps.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));
  const moveStep = (i: number, dir: -1 | 1) =>
    setForm((f) => {
      const steps = [...f.steps];
      const j = i + dir;
      if (j < 0 || j >= steps.length) return f;
      [steps[i], steps[j]] = [steps[j]!, steps[i]!];
      return { ...f, steps };
    });

  const warns = useMemo(() => warnings(form, t), [form, t]);
  const preview = useMemo(() => validate(form, t), [form, t]);

  const doImport = () => {
    try {
      const parsed = strategySchema.parse(JSON.parse(importText ?? ""));
      setForm(fromStrategy(parsed, form.visibility));
      setImportText(null);
      setErrors([]);
    } catch (e) {
      setErrors([t.editor.importFailed(e instanceof SyntaxError)]);
    }
  };

  const save = async () => {
    const result = validate(form, t);
    if (!result.ok) {
      setErrors(result.errors);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setSaving(true);
    setErrors([]);
    try {
      const body = {
        ...result.strategy,
        visibility: form.visibility,
        ...(!existing && basedOn && { basedOnId: basedOn.id }),
      };
      const saved = existing
        ? await api<StrategyDetail>(`/api/strategies/${existing.id}`, { method: "PUT", body })
        : await api<StrategyDetail>("/api/strategies", { method: "POST", body });
      router.push(`/estrategias/${saved.slug}`);
      router.refresh();
    } catch (e) {
      setErrors([errorMessage(e, t)]);
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {errors.length > 0 && (
        <div className="card border-red p-4 text-sm text-red" role="alert">
          <p className="font-bold">{t.editor.check}</p>
          <ul className="list-disc pl-5">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          className={`btn text-xs ${tab === "edit" ? "btn-red" : "btn-ghost"}`}
          onClick={() => setTab("edit")}
        >
          {t.editor.edit}
        </button>
        <button
          className={`btn text-xs ${tab === "preview" ? "btn-red" : "btn-ghost"}`}
          onClick={() => setTab("preview")}
        >
          {t.editor.preview}
        </button>
        <span className="flex-1" />
        <button className="btn btn-ghost text-xs" onClick={() => setImportText("")}>
          {t.editor.importJson}
        </button>
        <button
          className="btn btn-ghost text-xs"
          onClick={() => downloadJson(form.name || t.editor.fileName, toStrategy(form))}
        >
          {t.common.exportJson}
        </button>
      </div>

      {importText !== null && (
        <div className="card space-y-3 p-4">
          <p className="text-sm">{t.editor.pasteJson}</p>
          <textarea
            className="field h-48 font-mono text-xs"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder='{ "name": "...", "civilization": "...", "build_order": [...] }'
          />
          <div className="flex gap-2">
            <button className="btn btn-red text-xs" onClick={doImport}>
              {t.editor.import}
            </button>
            <button className="btn btn-ghost text-xs" onClick={() => setImportText(null)}>
              {t.common.cancel}
            </button>
          </div>
        </div>
      )}

      {tab === "preview" ? (
        preview.ok ? (
          <StepTimeline strategy={preview.strategy} lang={lang} />
        ) : (
          <p className="card p-4 text-sm text-ink/70">{t.editor.fillRequired}</p>
        )
      ) : (
        <>
          <section className="card grid gap-4 p-5 md:grid-cols-2">
            <label className="text-sm md:col-span-2">
              <span className="label text-xs text-ink/60">{t.editor.name}</span>
              <input
                className="field mt-1"
                value={form.name}
                maxLength={100}
                onChange={(e) => set("name", e.target.value)}
              />
            </label>
            <ChipSelect
              label={t.editor.civs}
              value={form.civs}
              options={civOptions}
              onChange={(v) => set("civs", v)}
              emptyText={t.editor.civsEmpty}
            />
            <ChipSelect
              label={t.editor.vsCivs}
              value={form.vsCivs}
              options={civOptions}
              onChange={(v) => set("vsCivs", v)}
              emptyText={t.common.any}
            />
            <ChipSelect
              label={t.editor.maps}
              value={form.maps}
              options={mapOptions}
              onChange={(v) => set("maps", v)}
              emptyText={t.editor.mapsEmpty}
            />
            <div className="space-y-3 text-sm">
              <fieldset>
                <legend className="label text-xs text-ink/60">{t.editor.mapType}</legend>
                <div className="mt-1 flex flex-wrap gap-3">
                  {MAP_TYPES.map((m) => (
                    <label key={m} className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={form.mapTypes.includes(m)}
                        onChange={(e) =>
                          set(
                            "mapTypes",
                            e.target.checked
                              ? [...form.mapTypes, m]
                              : form.mapTypes.filter((x) => x !== m),
                          )
                        }
                      />
                      {t.labels.mapTypes[m]}
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="label text-xs text-ink/60">{t.editor.position}</legend>
                <div className="mt-1 flex flex-wrap gap-3">
                  {POSITIONS.map((p) => (
                    <label key={p} className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={form.positions.includes(p)}
                        onChange={(e) =>
                          set(
                            "positions",
                            e.target.checked
                              ? [...form.positions, p]
                              : form.positions.filter((x) => x !== p),
                          )
                        }
                      />
                      {t.labels.positions[p]}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
            <label className="text-sm">
              <span className="label text-xs text-ink/60">{t.editor.difficulty}</span>
              <select
                className="field mt-1"
                value={form.difficulty}
                onChange={(e) => set("difficulty", e.target.value as EditorForm["difficulty"])}
              >
                <option value="">—</option>
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {t.labels.difficulties[d]}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="label text-xs text-ink/60">{t.editor.visibility}</span>
              <select
                className="field mt-1"
                value={form.visibility}
                onChange={(e) => set("visibility", e.target.value as Visibility)}
              >
                <option value="public">{t.editor.public}</option>
                <option value="unlisted">{t.editor.unlisted}</option>
              </select>
            </label>
            <label className="text-sm">
              <span className="label text-xs text-ink/60">{t.editor.author}</span>
              <input
                className="field mt-1"
                value={form.author}
                onChange={(e) => set("author", e.target.value)}
              />
            </label>
            <label className="text-sm">
              <span className="label text-xs text-ink/60">{t.editor.source}</span>
              <input
                className="field mt-1"
                type="url"
                placeholder="https://…"
                value={form.source}
                onChange={(e) => set("source", e.target.value)}
              />
            </label>
            <label className="text-sm md:col-span-2">
              <span className="label text-xs text-ink/60">{t.editor.description}</span>
              <textarea
                className="field mt-1 h-20"
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </label>
            <label className="text-sm md:col-span-2">
              <span className="label text-xs text-ink/60">{t.editor.tags}</span>
              <input
                className="field mt-1"
                value={form.tags}
                placeholder={t.editor.tagsPlaceholder}
                onChange={(e) => set("tags", e.target.value)}
              />
            </label>
          </section>

          <section className="space-y-3">
            <h2 className="label text-sm text-red">{t.editor.steps}</h2>
            {form.steps.map((s, i) => (
              <div key={i} className="card space-y-3 p-4">
                <div className="flex flex-wrap items-end gap-3">
                  <span className="font-display text-2xl text-red">#{i + 1}</span>
                  <label className="w-24 text-xs">
                    <span className="label text-ink/60">{t.editor.villagers}</span>
                    <input
                      className="field mt-1"
                      type="number"
                      min={0}
                      value={s.villager_count}
                      onChange={(e) => setStep(i, { villager_count: Number(e.target.value) })}
                    />
                  </label>
                  <label className="w-44 text-xs">
                    <span className="label text-ink/60">{t.editor.age}</span>
                    <select
                      className="field mt-1"
                      value={s.age}
                      onChange={(e) => setStep(i, { age: Number(e.target.value) })}
                    >
                      {[1, 2, 3, 4].map((a) => (
                        <option key={a} value={a}>
                          {t.labels.ages[a]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="w-24 text-xs" title={t.editor.endsHint}>
                    <span className="label text-ink/60">{t.editor.ends}</span>
                    <input
                      className="field mt-1"
                      placeholder="auto"
                      value={s.time}
                      onChange={(e) => setStep(i, { time: e.target.value })}
                    />
                  </label>
                  {RES_FIELDS.map(([key, icon]) => (
                    <label key={key} className="w-16 text-xs">
                      <span className="text-ink/60">{icon}</span>
                      <input
                        className="field mt-1"
                        type="number"
                        min={0}
                        value={s[key] as number}
                        onChange={(e) => setStep(i, { [key]: Number(e.target.value) })}
                      />
                    </label>
                  ))}
                  <span className="flex-1" />
                  <div className="flex gap-1">
                    <button
                      className="btn btn-ghost px-2 text-xs"
                      onClick={() => moveStep(i, -1)}
                      disabled={i === 0}
                      aria-label={t.editor.up}
                    >
                      ↑
                    </button>
                    <button
                      className="btn btn-ghost px-2 text-xs"
                      onClick={() => moveStep(i, 1)}
                      disabled={i === form.steps.length - 1}
                      aria-label={t.editor.down}
                    >
                      ↓
                    </button>
                    <button
                      className="btn btn-ghost px-2 text-xs text-red"
                      disabled={form.steps.length === 1}
                      onClick={() =>
                        set(
                          "steps",
                          form.steps.filter((_, j) => j !== i),
                        )
                      }
                      aria-label={t.editor.deleteStep}
                    >
                      ✕
                    </button>
                  </div>
                </div>
                <label className="block text-xs">
                  <span className="label text-ink/60">{t.editor.notes}</span>
                  <textarea
                    className="field mt-1 h-20"
                    value={s.notes}
                    onChange={(e) => setStep(i, { notes: e.target.value })}
                    placeholder={t.editor.notesPlaceholder}
                  />
                </label>
              </div>
            ))}
            <button
              className="btn btn-ghost w-full"
              onClick={() => set("steps", [...form.steps, emptyStep(form.steps.at(-1))])}
            >
              {t.editor.addStep}
            </button>
          </section>
        </>
      )}

      {warns.length > 0 && (
        <ul className="list-disc pl-5 text-xs text-ink/60">
          {warns.map((w) => (
            <li key={w}>⚠ {w}</li>
          ))}
        </ul>
      )}

      <div className="sticky bottom-0 -mx-6 flex justify-end gap-3 border-t border-ink/10 bg-cream/95 px-6 py-4 backdrop-blur">
        <button className="btn btn-ghost" onClick={() => router.back()}>
          {t.common.cancel}
        </button>
        <button className="btn btn-red" onClick={save} disabled={saving}>
          {saving ? t.editor.saving : existing ? t.editor.saveChanges : t.editor.publish}
        </button>
      </div>
    </div>
  );
}
