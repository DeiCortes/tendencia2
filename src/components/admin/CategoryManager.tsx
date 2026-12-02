"use client";

import { useActionState, useState, useTransition } from "react";
import { Check, LoaderCircle, Pencil, Plus, Tag, Trash2, X } from "lucide-react";
import { createCategory, deleteCategory, updateCategory } from "@/app/admin/actions";
import type { CategoryWithCount } from "@/lib/types";

export default function CategoryManager({ categories }: { categories: CategoryWithCount[] }) {
  const [state, formAction, adding] = useActionState(createCategory, undefined);

  return (
    <div className="rounded-lg bg-white p-4 ring-1 ring-neutral-200">
      <h2 className="flex items-center gap-2 font-bold text-neutral-900">
        <Tag className="h-4 w-4" /> Categorías
      </h2>

      <form action={formAction} className="mt-3 flex gap-2">
        <input
          name="name"
          required
          placeholder="Nueva categoría"
          className="min-w-0 flex-1 rounded-md border border-neutral-300 px-3 py-1.5 text-sm focus:border-neutral-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={adding}
          className="inline-flex items-center gap-1 rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-semibold text-white hover:bg-neutral-700 disabled:opacity-60"
        >
          {adding ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Añadir
        </button>
      </form>
      {state?.error && <p className="mt-2 text-xs text-red-600">{state.error}</p>}
      {state?.ok && <p className="mt-2 text-xs text-green-700">{state.ok}</p>}

      <ul className="mt-4 divide-y divide-neutral-100">
        {categories.map((c) => (
          <CategoryRow key={c.id} category={c} />
        ))}
      </ul>
    </div>
  );
}

function CategoryRow({ category }: { category: CategoryWithCount }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [slug, setSlug] = useState(category.slug);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function save() {
    setError(null);
    start(async () => {
      const res = await updateCategory(category.id, name, slug);
      if (res?.error) setError(res.error);
      else setEditing(false);
    });
  }

  function remove() {
    const msg =
      category.post_count > 0
        ? `¿Eliminar “${category.name}”? Sus ${category.post_count} notas quedarán sin categoría.`
        : `¿Eliminar “${category.name}”?`;
    if (!confirm(msg)) return;
    start(async () => {
      const res = await deleteCategory(category.id);
      if (res?.error) setError(res.error);
    });
  }

  if (editing) {
    return (
      <li className="space-y-2 py-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-label="Nombre"
          className="w-full rounded border border-neutral-300 px-2 py-1 text-sm"
        />
        <input
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          aria-label="Slug"
          className="w-full rounded border border-neutral-300 px-2 py-1 font-mono text-xs"
        />
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={save}
            disabled={pending}
            className="inline-flex items-center gap-1 rounded bg-neutral-900 px-2 py-1 text-xs font-semibold text-white"
          >
            {pending ? <LoaderCircle className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Guardar
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(false);
              setName(category.name);
              setSlug(category.slug);
              setError(null);
            }}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-neutral-600 hover:bg-neutral-100"
          >
            <X className="h-3 w-3" /> Cancelar
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className="group flex items-center gap-2 py-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-neutral-900">{category.name}</p>
        <p className="truncate font-mono text-[0.7rem] text-neutral-400">/{category.slug}</p>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
      <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600">{category.post_count}</span>
      <button
        type="button"
        onClick={() => setEditing(true)}
        title="Editar"
        className="rounded p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={remove}
        disabled={pending}
        title="Eliminar"
        className="rounded p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
      >
        {pending ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
      </button>
    </li>
  );
}
