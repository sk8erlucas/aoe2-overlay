"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Comment } from "@/lib/types";
import { useT } from "./LangProvider";

/** Comentarios de una estrategia: se cargan en el navegador (no frenan la página). */
export function Comments({
  strategyId,
  slug,
  loggedIn,
}: {
  strategyId: string;
  slug: string;
  loggedIn: boolean;
}) {
  const t = useT();
  const dateFormat = new Intl.DateTimeFormat(t.common.dateLocale, { dateStyle: "medium" });
  const [items, setItems] = useState<Comment[] | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ items: Comment[] }>(`/api/strategies/${strategyId}/comments`)
      .then((r) => setItems(r.items))
      .catch(() => setItems([]));
  }, [strategyId]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const c = await api<Comment>(`/api/strategies/${strategyId}/comments`, {
        method: "POST",
        body: { body: text },
      });
      setItems((prev) => [...(prev ?? []), c]);
      setText("");
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm(t.comments.confirmDelete)) return;
    try {
      await api(`/api/comments/${id}`, { method: "DELETE" });
      setItems((prev) => prev?.filter((c) => c.id !== id) ?? null);
    } catch (err) {
      setError(errorMessage(err, t));
    }
  };

  return (
    <section className="space-y-4">
      <h2 className="label text-sm text-red">
        {t.comments.title}
        {items && items.length > 0 ? ` · ${items.length}` : ""}
      </h2>
      {items === null ? (
        <p className="text-sm text-ink/50">{t.common.loading}</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-ink/60">{t.comments.empty}</p>
      ) : (
        <ul className="space-y-3">
          {items.map((c) => (
            <li key={c.id} className="card p-4 text-sm">
              <div className="mb-1 flex items-center justify-between gap-2 text-xs text-ink/60">
                <span>
                  <strong className="text-ink">{c.author.name}</strong> ·{" "}
                  {dateFormat.format(new Date(c.createdAt))}
                </span>
                {c.canDelete && (
                  <button className="hover:text-red" onClick={() => void remove(c.id)}>
                    {t.common.delete}
                  </button>
                )}
              </div>
              <p className="whitespace-pre-line">{c.body}</p>
            </li>
          ))}
        </ul>
      )}
      {loggedIn ? (
        <form className="space-y-2" onSubmit={send}>
          <label className="block text-sm">
            <span className="sr-only">{t.comments.yours}</span>
            <textarea
              className="field min-h-24"
              maxLength={1000}
              placeholder={t.comments.placeholder}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          {error && (
            <p className="text-sm text-red" role="alert">
              {error}
            </p>
          )}
          <button className="btn btn-red text-xs" disabled={busy || !text.trim()}>
            {busy ? t.comments.sending : t.comments.send}
          </button>
        </form>
      ) : (
        <p className="text-sm text-ink/70">
          <Link className="text-red underline" href={`/ingresar?next=/estrategias/${slug}`}>
            {t.common.signInLink}
          </Link>{" "}
          {t.comments.toComment}
        </p>
      )}
    </section>
  );
}
