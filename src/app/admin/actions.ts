"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { requireAdmin, isAllowedAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { BANNERS_TAG, CATEGORIES_TAG, POSTS_TAG } from "@/lib/data";
import { RESERVED_SLUGS, slugify } from "@/lib/format";

export type FormState = { error?: string; ok?: string } | undefined;

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

function refreshPublicSite() {
  updateTag(POSTS_TAG);
  updateTag(CATEGORIES_TAG);
}

// ---------------- Autenticación ----------------

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = str(formData, "email");
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Escribe tu correo y contraseña." };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "Correo o contraseña incorrectos." };

  if (!isAllowedAdmin(data.user.email)) {
    await supabase.auth.signOut();
    return { error: "Esta cuenta no tiene permisos de administración." };
  }
  redirect("/admin");
}

export async function logoutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// ---------------- Notas ----------------

/** Convierte "2026-12-02T10:30" (hora de México, UTC-6) a ISO. */
function localToIso(value: string): string {
  if (!value) return new Date().toISOString();
  const d = new Date(`${value}:00-06:00`);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export async function savePost(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const db = getAdminClient();

  const id = str(formData, "id") || null;
  const title = str(formData, "title");
  const slug = slugify(str(formData, "slug") || title);
  const status = str(formData, "status") === "draft" ? "draft" : "published";
  const coverImage = str(formData, "cover_image");

  if (!title) return { error: "El título es obligatorio." };
  if (!slug) return { error: "El slug no es válido." };
  if (RESERVED_SLUGS.has(slug)) return { error: `El slug “${slug}” está reservado por el sitio.` };
  if (coverImage && !/^https?:\/\//i.test(coverImage)) {
    return { error: "La URL de la portada debe empezar con http:// o https://" };
  }

  let dup = db.from("posts").select("id").eq("slug", slug).limit(1);
  if (id) dup = dup.neq("id", id);
  const { data: dupRows, error: dupError } = await dup;
  if (dupError) return { error: dupError.message };
  if (dupRows && dupRows.length > 0) return { error: `Ya existe otra nota con el slug “${slug}”.` };

  const row = {
    title,
    slug,
    excerpt: str(formData, "excerpt") || null,
    content: String(formData.get("content") ?? ""),
    cover_image: coverImage || null,
    category_id: str(formData, "category_id") || null,
    author_id: str(formData, "author_id") || null,
    status,
    is_featured: formData.get("is_featured") === "on",
    published_at: localToIso(str(formData, "published_at")),
    updated_at: new Date().toISOString(),
  };

  const { error } = id
    ? await db.from("posts").update(row).eq("id", id)
    : await db.from("posts").insert(row);
  if (error) return { error: `No se pudo guardar: ${error.message}` };

  refreshPublicSite();
  redirect(`/admin?guardado=${encodeURIComponent(slug)}`);
}

export async function deletePost(id: string): Promise<FormState> {
  await requireAdmin();
  const { error } = await getAdminClient().from("posts").delete().eq("id", id);
  if (error) return { error: error.message };
  refreshPublicSite();
  return { ok: "Nota eliminada." };
}

export async function toggleFeatured(id: string, value: boolean): Promise<void> {
  await requireAdmin();
  const { error } = await getAdminClient().from("posts").update({ is_featured: value }).eq("id", id);
  if (error) throw new Error(error.message);
  refreshPublicSite();
}

// ---------------- Categorías ----------------

export async function createCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const name = str(formData, "name");
  const slug = slugify(str(formData, "slug") || name);
  if (!name || !slug) return { error: "Escribe un nombre de categoría." };

  const db = getAdminClient();
  const { data: exists } = await db.from("categories").select("id").eq("slug", slug).maybeSingle();
  if (exists) return { error: `Ya existe una categoría con el slug “${slug}”.` };

  const { error } = await db.from("categories").insert({ name, slug });
  if (error) return { error: error.message };
  refreshPublicSite();
  return { ok: `Categoría “${name}” creada.` };
}

export async function updateCategory(id: string, name: string, rawSlug: string): Promise<FormState> {
  await requireAdmin();
  const cleanName = name.trim();
  const slug = slugify(rawSlug || cleanName);
  if (!cleanName || !slug) return { error: "Nombre y slug son obligatorios." };

  const db = getAdminClient();
  const { data: dup } = await db.from("categories").select("id").eq("slug", slug).neq("id", id).maybeSingle();
  if (dup) return { error: `Ya existe otra categoría con el slug “${slug}”.` };

  const { error } = await db.from("categories").update({ name: cleanName, slug }).eq("id", id);
  if (error) return { error: error.message };
  refreshPublicSite();
  return { ok: "Categoría actualizada." };
}

export async function deleteCategory(id: string): Promise<FormState> {
  await requireAdmin();
  const db = getAdminClient();
  // Las notas de la categoría quedan sin categoría en lugar de borrarse.
  const { error: detachError } = await db.from("posts").update({ category_id: null }).eq("category_id", id);
  if (detachError) return { error: detachError.message };
  const { error } = await db.from("categories").delete().eq("id", id);
  if (error) return { error: error.message };
  refreshPublicSite();
  return { ok: "Categoría eliminada." };
}

// ---------------- Banners ----------------

const BANNER_SLOTS = new Set(["header", "below_ticker"]);
const isHttpUrl = (v: string) => /^https?:\/\/\S+$/i.test(v);

export async function saveBanner(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const slot = str(formData, "slot");
  if (!BANNER_SLOTS.has(slot)) return { error: "Banner no válido." };

  const imageUrl = str(formData, "image_url");
  const targetUrl = str(formData, "target_url");
  const isActive = formData.get("is_active") === "on";

  if (imageUrl && !isHttpUrl(imageUrl)) return { error: "La URL de la imagen debe empezar con http:// o https://" };
  if (targetUrl && !isHttpUrl(targetUrl)) return { error: "El enlace destino debe empezar con http:// o https://" };
  if (isActive && !imageUrl) return { error: "Para activar el banner primero sube una imagen o indica su URL." };

  const { error } = await getAdminClient()
    .from("banners")
    .update({
      image_url: imageUrl || null,
      target_url: targetUrl || null,
      is_active: isActive,
      open_in_new_tab: formData.get("open_in_new_tab") === "on",
      updated_at: new Date().toISOString(),
    })
    .eq("slot", slot);
  if (error) return { error: `No se pudo guardar: ${error.message}` };

  updateTag(BANNERS_TAG);
  return { ok: isActive ? "Banner guardado y publicado." : "Banner guardado (desactivado)." };
}
