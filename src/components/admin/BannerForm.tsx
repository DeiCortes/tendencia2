"use client";

import { startTransition, useActionState } from "react";
import { CheckCircle2, LoaderCircle, Save } from "lucide-react";
import { saveBanner } from "@/app/admin/actions";
import { formatDateTime } from "@/lib/format";
import type { Banner } from "@/lib/types";
import CoverField from "./CoverField";

const SLOT_INFO: Record<Banner["slot"], { title: string; where: string; size: string }> = {
  header: {
    title: "Banner 1 · Encabezado",
    where: "A la derecha del logotipo, en todas las páginas del sitio.",
    size: "Recomendado: 728 × 90 px (horizontal).",
  },
  below_ticker: {
    title: "Banner 2 · Bajo “Última entrada”",
    where: "En la portada, justo debajo de la franja de Última entrada.",
    size: "Recomendado: 970 × 250 px o 970 × 90 px.",
  },
};

export default function BannerForm({ banner }: { banner: Banner }) {
  const [state, formAction, pending] = useActionState(saveBanner, undefined);
  const info = SLOT_INFO[banner.slot];

  return (
    <form
      onSubmit={(e) => {
        // Envío manual: evita que React reinicie los campos si el servidor devuelve un error.
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
      className="rounded-lg bg-white p-5 ring-1 ring-neutral-200"
    >
      <input type="hidden" name="slot" value={banner.slot} />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-neutral-900">{info.title}</h2>
          <p className="mt-0.5 text-sm text-neutral-500">{info.where}</p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            banner.is_active && banner.image_url ? "bg-green-100 text-green-800" : "bg-neutral-100 text-neutral-600"
          }`}
        >
          {banner.is_active && banner.image_url ? "Visible en el sitio" : "Oculto"}
        </span>
      </div>

      <div className="mt-5 grid gap-6 md:grid-cols-[1fr_280px]">
        <div>
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-neutral-600">Imagen</span>
          <CoverField
            defaultValue={banner.image_url}
            name="image_url"
            folder="banners"
            previewClassName="block h-auto w-full"
            dropzoneClassName="min-h-36"
          />
          <p className="mt-1 text-xs text-neutral-400">{info.size}</p>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor={`target-${banner.slot}`}
              className="mb-1 block text-xs font-semibold uppercase tracking-wider text-neutral-600"
            >
              Enlace destino
            </label>
            <input
              id={`target-${banner.slot}`}
              name="target_url"
              type="url"
              defaultValue={banner.target_url ?? ""}
              placeholder="https://anunciante.com"
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-500 focus:outline-none"
            />
            <p className="mt-1 text-xs text-neutral-400">Opcional. Sin enlace se muestra solo la imagen.</p>
          </div>

          <Toggle name="is_active" label="Banner activo" defaultChecked={banner.is_active} />
          <Toggle name="open_in_new_tab" label="Abrir en pestaña nueva" defaultChecked={banner.open_in_new_tab} />

          <button
            type="submit"
            disabled={pending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-600 disabled:opacity-60"
          >
            {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Guardar banner
          </button>

          {state?.error && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {state.error}
            </p>
          )}
          {state?.ok && (
            <p className="flex items-center gap-1.5 rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">
              <CheckCircle2 className="h-4 w-4" /> {state.ok}
            </p>
          )}
          <p className="text-xs text-neutral-400">Última actualización: {formatDateTime(banner.updated_at)}</p>
        </div>
      </div>
    </form>
  );
}

function Toggle({ name, label, defaultChecked }: { name: string; label: string; defaultChecked: boolean }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium text-neutral-800">
      {label}
      <span className="relative inline-flex">
        <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
        <span className="h-6 w-11 rounded-full bg-neutral-300 transition-colors peer-checked:bg-red-700 peer-focus-visible:ring-2 peer-focus-visible:ring-red-300" />
        <span className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
