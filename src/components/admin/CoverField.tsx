"use client";

import { useRef, useState } from "react";
import { ImagePlus, Link2, LoaderCircle, Upload, X } from "lucide-react";
import { uploadImage, type UploadFolder } from "./upload";

export default function CoverField({
  defaultValue,
  name = "cover_image",
  folder = "portadas",
  previewClassName = "aspect-[16/9] w-full object-cover",
  dropzoneClassName = "aspect-[16/9]",
}: {
  defaultValue: string | null;
  /** Nombre del input oculto que se envía con el formulario. */
  name?: string;
  folder?: UploadFolder;
  /** Clases de la vista previa (los banners usan w-full h-auto para respetar la proporción). */
  previewClassName?: string;
  dropzoneClassName?: string;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      setUrl(await uploadImage(file, folder));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo subir la imagen");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <input type="hidden" name={name} value={url} />

      {url ? (
        <div className="relative overflow-hidden rounded-md bg-neutral-100 ring-1 ring-neutral-200">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Vista previa" className={previewClassName} />
          <button
            type="button"
            onClick={() => setUrl("")}
            className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white hover:bg-black"
            title="Quitar imagen"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : mode === "upload" ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          disabled={uploading}
          className={`flex ${dropzoneClassName} w-full flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed text-sm transition-colors ${
            dragOver ? "border-brand bg-red-50 text-brand" : "border-neutral-300 text-neutral-500 hover:border-neutral-400"
          }`}
        >
          {uploading ? (
            <>
              <LoaderCircle className="h-6 w-6 animate-spin" /> Subiendo…
            </>
          ) : (
            <>
              <ImagePlus className="h-7 w-7" />
              <span>
                <strong>Haz clic</strong> o arrastra una imagen
              </span>
              <span className="text-xs text-neutral-400">JPG, PNG, WEBP · máx. 10 MB</span>
            </>
          )}
        </button>
      ) : (
        <input
          type="url"
          placeholder="https://…/imagen.jpg"
          onBlur={(e) => e.target.value && setUrl(e.target.value.trim())}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              const v = (e.target as HTMLInputElement).value.trim();
              if (v) setUrl(v);
            }
          }}
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-500 focus:outline-none"
        />
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

      <div className="mt-2 flex gap-3 text-xs">
        {url ? (
          <button type="button" onClick={() => inputRef.current?.click()} className="inline-flex items-center gap-1 text-neutral-600 hover:text-neutral-900">
            {uploading ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />} Reemplazar
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMode(mode === "upload" ? "url" : "upload")}
            className="inline-flex items-center gap-1 text-neutral-600 hover:text-neutral-900"
          >
            {mode === "upload" ? (
              <>
                <Link2 className="h-3.5 w-3.5" /> Usar URL externa
              </>
            ) : (
              <>
                <Upload className="h-3.5 w-3.5" /> Subir archivo
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
