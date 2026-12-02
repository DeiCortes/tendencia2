"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { ArrowLeft, ExternalLink, LoaderCircle, Save } from "lucide-react";
import { savePost } from "@/app/admin/actions";
import { slugify } from "@/lib/format";
import type { Author, Category, Post } from "@/lib/types";
import CoverField from "./CoverField";
import RichTextEditor from "./RichTextEditor";

const input =
  "w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-500 focus:outline-none focus:ring-2 focus:ring-neutral-200";
const label = "mb-1 block text-xs font-semibold uppercase tracking-wider text-neutral-600";

export default function PostEditor({
  post,
  categories,
  authors,
  defaultPublishedAt,
}: {
  post: Post | null;
  categories: Category[];
  authors: Author[];
  /** Fecha inicial en formato datetime-local (hora de México). */
  defaultPublishedAt: string;
}) {
  const [state, formAction, pending] = useActionState(savePost, undefined);
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  // En notas nuevas el slug sigue al título hasta que el usuario lo edita a mano.
  const [slugTouched, setSlugTouched] = useState(!!post);
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");

  const defaultAuthor = post?.author_id ?? authors.find((a) => a.is_default)?.id ?? authors[0]?.id ?? "";
  const effectiveSlug = slugTouched ? slug : slugify(title);

  return (
    <form
      onSubmit={(e) => {
        // Envío manual: evita que React reinicie los campos si el servidor devuelve un error.
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      {post && <input type="hidden" name="id" value={post.id} />}

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link href="/admin" className="inline-flex items-center gap-1 text-sm text-neutral-600 hover:text-neutral-900">
          <ArrowLeft className="h-4 w-4" /> Notas
        </Link>
        <h1 className="text-2xl font-bold text-neutral-900">{post ? "Editar nota" : "Nueva nota"}</h1>
        <div className="ml-auto flex items-center gap-3">
          {post?.status === "published" && (
            <Link
              href={`/${post.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1 text-sm text-neutral-600 hover:text-neutral-900"
            >
              Ver publicada <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-2 rounded-md bg-red-700 px-5 py-2 font-semibold text-white hover:bg-red-600 disabled:opacity-60"
          >
            {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Guardar
          </button>
        </div>
      </div>

      {state?.error && (
        <p role="alert" className="mb-6 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
          {state.error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Columna principal */}
        <div className="space-y-5">
          <div>
            <label htmlFor="title" className={label}>
              Título
            </label>
            <input
              id="title"
              name="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="Titular de la nota"
              className={`${input} font-serif text-2xl font-bold`}
            />
          </div>

          <div>
            <label htmlFor="slug" className={label}>
              Slug (URL)
            </label>
            <div className="flex items-center rounded-md border border-neutral-300 bg-white focus-within:border-neutral-500">
              <span className="select-none pl-3 text-sm text-neutral-400">tendencia2.com/</span>
              <input
                id="slug"
                name="slug"
                value={effectiveSlug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                onBlur={() => slugTouched && setSlug(slugify(slug))}
                className="min-w-0 flex-1 rounded-r-md bg-transparent px-1 py-2 font-mono text-sm focus:outline-none"
              />
              {slugTouched && !post && (
                <button
                  type="button"
                  onClick={() => setSlugTouched(false)}
                  className="px-3 text-xs text-neutral-500 hover:text-neutral-900"
                >
                  Auto
                </button>
              )}
            </div>
            {post && post.slug !== effectiveSlug && post.status === "published" && (
              <p className="mt-1 text-xs text-amber-700">
                Cambiar el slug de una nota publicada rompe los enlaces que ya se compartieron.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="excerpt" className={label}>
              Extracto <span className="font-normal normal-case text-neutral-400">({excerpt.length}/300)</span>
            </label>
            <textarea
              id="excerpt"
              name="excerpt"
              rows={3}
              maxLength={300}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Resumen que aparece en portada y al compartir en redes"
              className={input}
            />
          </div>

          <div>
            <span className={label}>Contenido</span>
            <RichTextEditor name="content" defaultValue={post?.content ?? ""} />
          </div>
        </div>

        {/* Columna lateral */}
        <aside className="space-y-5">
          <div className="space-y-4 rounded-lg bg-white p-4 ring-1 ring-neutral-200">
            <div>
              <label htmlFor="status" className={label}>
                Estado
              </label>
              <select id="status" name="status" defaultValue={post?.status ?? "published"} className={input}>
                <option value="published">Publicada</option>
                <option value="draft">Borrador</option>
              </select>
            </div>

            <div>
              <label htmlFor="published_at" className={label}>
                Fecha de publicación
              </label>
              <input
                id="published_at"
                name="published_at"
                type="datetime-local"
                defaultValue={defaultPublishedAt}
                className={input}
              />
              <p className="mt-1 text-xs text-neutral-400">Hora del centro de México.</p>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-neutral-800">
              <input
                type="checkbox"
                name="is_featured"
                defaultChecked={post?.is_featured ?? false}
                className="h-4 w-4 accent-red-700"
              />
              Destacar en portada
            </label>
          </div>

          <div className="space-y-4 rounded-lg bg-white p-4 ring-1 ring-neutral-200">
            <div>
              <label htmlFor="category_id" className={label}>
                Categoría
              </label>
              <select id="category_id" name="category_id" defaultValue={post?.category_id ?? ""} className={input}>
                <option value="">Sin categoría</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="author_id" className={label}>
                Autor
              </label>
              <select id="author_id" name="author_id" defaultValue={defaultAuthor} className={input}>
                {authors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                    {a.is_default ? " (predeterminado)" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-lg bg-white p-4 ring-1 ring-neutral-200">
            <span className={label}>Imagen de portada</span>
            <CoverField defaultValue={post?.cover_image ?? null} />
          </div>
        </aside>
      </div>
    </form>
  );
}
