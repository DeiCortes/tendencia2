"use client";

import { useTransition } from "react";
import { LoaderCircle, Star, Trash2 } from "lucide-react";
import { deletePost, toggleFeatured } from "@/app/admin/actions";

export function FeaturedToggle({ id, featured }: { id: string; featured: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => toggleFeatured(id, !featured))}
      title={featured ? "Quitar de destacadas" : "Destacar en portada"}
      aria-pressed={featured}
      className={`rounded p-2 hover:bg-neutral-100 ${featured ? "text-amber-500" : "text-neutral-400 hover:text-neutral-700"}`}
    >
      {pending ? (
        <LoaderCircle className="h-4 w-4 animate-spin" />
      ) : (
        <Star className="h-4 w-4" fill={featured ? "currentColor" : "none"} />
      )}
    </button>
  );
}

export function DeletePostButton({ id, title }: { id: string; title: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!confirm(`¿Eliminar definitivamente la nota?\n\n“${title}”`)) return;
        start(async () => {
          const res = await deletePost(id);
          if (res?.error) alert(`No se pudo eliminar: ${res.error}`);
        });
      }}
      title="Eliminar"
      className="rounded p-2 text-neutral-400 hover:bg-red-50 hover:text-red-600"
    >
      {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
    </button>
  );
}
