"use client";

/** Sube una imagen al bucket "media" mediante /admin/api/upload y devuelve su URL pública. */
export type UploadFolder = "portadas" | "contenido" | "banners";

export async function uploadImage(file: File, folder: UploadFolder = "portadas"): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  body.append("folder", folder);
  const res = await fetch("/admin/api/upload", { method: "POST", body });
  const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !json.url) throw new Error(json.error || `Error ${res.status} al subir la imagen`);
  return json.url;
}
