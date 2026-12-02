import { requireAdmin } from "@/lib/auth";
import { getAdminClient } from "@/lib/supabase/admin";
import type { Author, Banner, CategoryWithCount, Post } from "@/lib/types";

/**
 * Lecturas del panel. Cada función verifica la sesión (requireAdmin) antes de usar
 * la service role key, así que nunca exponen datos a usuarios sin permisos.
 */

export interface AdminPostRow {
  id: string;
  title: string;
  slug: string;
  status: "published" | "draft";
  is_featured: boolean;
  published_at: string;
  updated_at: string;
  cover_image: string | null;
  category: { name: string } | null;
}

export async function listPostsAdmin(opts: {
  q?: string;
  status?: string;
  page?: number;
  perPage?: number;
}): Promise<{ posts: AdminPostRow[]; total: number }> {
  await requireAdmin();
  const page = Math.max(1, opts.page ?? 1);
  const perPage = opts.perPage ?? 25;
  const from = (page - 1) * perPage;

  let query = getAdminClient()
    .from("posts")
    .select("id, title, slug, status, is_featured, published_at, updated_at, cover_image, category:categories(name)", {
      count: "exact",
    })
    .order("published_at", { ascending: false })
    .range(from, from + perPage - 1);

  if (opts.status === "published" || opts.status === "draft") query = query.eq("status", opts.status);
  if (opts.status === "featured") query = query.eq("is_featured", true);

  const q = (opts.q ?? "").replace(/[%_,().*\\:"']/g, " ").trim();
  if (q) query = query.or(`title.ilike.%${q}%,slug.ilike.%${q}%`);

  const { data, error, count } = await query;
  if (error) throw new Error(error.message);
  const posts = (data ?? []).map((r: Record<string, unknown>) => ({
    ...(r as unknown as AdminPostRow),
    category: (Array.isArray(r.category) ? r.category[0] : r.category) as AdminPostRow["category"],
  }));
  return { posts, total: count ?? 0 };
}

export async function getPostCountsAdmin(): Promise<{ all: number; published: number; draft: number; featured: number }> {
  await requireAdmin();
  const db = getAdminClient();
  const head = { count: "exact" as const, head: true };
  const [all, published, draft, featured] = await Promise.all([
    db.from("posts").select("id", head),
    db.from("posts").select("id", head).eq("status", "published"),
    db.from("posts").select("id", head).eq("status", "draft"),
    db.from("posts").select("id", head).eq("is_featured", true),
  ]);
  return {
    all: all.count ?? 0,
    published: published.count ?? 0,
    draft: draft.count ?? 0,
    featured: featured.count ?? 0,
  };
}

export async function getPostByIdAdmin(id: string): Promise<Post | null> {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await getAdminClient().from("posts").select("*").eq("id", id).maybeSingle();
  return (data as Post | null) ?? null;
}

export async function getCategoriesAdmin(): Promise<CategoryWithCount[]> {
  await requireAdmin();
  const { data, error } = await getAdminClient().from("categories").select("id, name, slug, posts(count)").order("name");
  if (error) throw new Error(error.message);
  return (data ?? []).map((c: Record<string, unknown>) => ({
    id: c.id as string,
    name: c.name as string,
    slug: c.slug as string,
    post_count: (c.posts as { count: number }[] | null)?.[0]?.count ?? 0,
  }));
}

export async function getAuthorsAdmin(): Promise<Author[]> {
  await requireAdmin();
  const { data, error } = await getAdminClient()
    .from("authors")
    .select("id, name, slug, bio, avatar_url, is_default")
    .order("is_default", { ascending: false })
    .order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as Author[];
}

export async function getBannersAdmin(): Promise<Banner[]> {
  await requireAdmin();
  const { data, error } = await getAdminClient()
    .from("banners")
    .select("slot, label, image_url, target_url, is_active, open_in_new_tab, updated_at");
  if (error) throw new Error(error.message);
  const order = ["header", "below_ticker"];
  return ((data ?? []) as Banner[]).sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot));
}
