import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth";
import { getAdminClient } from "@/lib/supabase/admin";

const MAX_BYTES = 10 * 1024 * 1024;
const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

/** Sube una imagen al bucket "media" de Supabase Storage y devuelve su URL pública. */
export async function POST(request: Request) {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Falta el archivo" }, { status: 400 });
  if (!EXT[file.type]) {
    return NextResponse.json({ error: "Formato no permitido (usa JPG, PNG, WEBP, GIF o AVIF)" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "La imagen supera 10 MB" }, { status: 400 });

  const now = new Date();
  const folder = String(form?.get("folder") ?? "portadas").replace(/[^a-z0-9-]/gi, "") || "portadas";
  const path = `${folder}/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}.${EXT[file.type]}`;

  const storage = getAdminClient().storage.from("media");
  const { error } = await storage.upload(path, file, { contentType: file.type, upsert: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data } = storage.getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl, path });
}
