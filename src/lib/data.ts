import { cacheLife, cacheTag } from "next/cache";
import { getPublicClient } from "@/lib/supabase/public";
import { formatLongDate } from "@/lib/format";
import type { Banner, BannerSlot, Category, CategoryWithCount, PostCard, PostFull } from "@/lib/types";

/**
 * Lecturas públicas del portal. Todas usan "use cache" + cacheTag para que el
 * panel /admin pueda invalidarlas con updateTag("posts") / updateTag("categories").
 */

export const POSTS_TAG = "posts";
export const CATEGORIES_TAG = "categories";

const CARD_FIELDS =
  "id, title, slug, excerpt, cover_image, is_featured, published_at, category:categories(id, name, slug)";

type Row = Record<string, unknown>;

function toCard(row: Row): PostCard {
  const cat = Array.isArray(row.category) ? row.category[0] : row.category;
  return { ...(row as unknown as PostCard), category: (cat as PostCard["category"]) ?? null };
}

/** Limpia la consulta para usarla dentro de un filtro .or() de PostgREST. */
function sanitizeQuery(q: string): string {
  return q.replace(/[%_,().*\\:"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

export async function getTodayLabel(): Promise<{ label: string; year: number }> {
  "use cache";
  cacheLife("hours");
  const now = new Date();
  return { label: formatLongDate(now), year: now.getFullYear() };
}

/** Categorías con número de notas publicadas, ordenadas por volumen. */
export async function getCategoriesWithCounts(): Promise<CategoryWithCount[]> {
  "use cache";
  cacheTag(CATEGORIES_TAG, POSTS_TAG);
  cacheLife("hours");

  const { data, error } = await getPublicClient()
    .from("categories")
    .select("id, name, slug, posts(count)")
    .eq("posts.status", "published");
  if (error) throw new Error(`Categorías: ${error.message}`);

  return (data ?? [])
    .map((c: Row) => ({
      id: c.id as string,
      name: c.name as string,
      slug: c.slug as string,
      post_count: ((c.posts as { count: number }[] | null)?.[0]?.count ?? 0) as number,
    }))
    .sort((a, b) => b.post_count - a.post_count || a.name.localeCompare(b.name, "es"));
}

/** Categorías visibles en el menú: las que tienen al menos una nota. */
export async function getMenuCategories(): Promise<CategoryWithCount[]> {
  const all = await getCategoriesWithCounts();
  return all.filter((c) => c.post_count > 0);
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  "use cache";
  cacheTag(CATEGORIES_TAG);
  cacheLife("hours");
  const { data } = await getPublicClient()
    .from("categories")
    .select("id, name, slug")
    .eq("slug", slug)
    .maybeSingle();
  return (data as Category | null) ?? null;
}

export async function getLatestPosts(limit = 12, offset = 0, excludeIds: string[] = []): Promise<PostCard[]> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("minutes");

  let query = getPublicClient()
    .from("posts")
    .select(CARD_FIELDS)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .range(offset, offset + limit - 1);
  if (excludeIds.length) query = query.not("id", "in", `(${excludeIds.join(",")})`);

  const { data, error } = await query;
  if (error) throw new Error(`Notas: ${error.message}`);
  return (data ?? []).map(toCard);
}

export async function getFeaturedPosts(limit = 5): Promise<PostCard[]> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("minutes");
  const { data, error } = await getPublicClient()
    .from("posts")
    .select(CARD_FIELDS)
    .eq("status", "published")
    .eq("is_featured", true)
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Destacadas: ${error.message}`);
  return (data ?? []).map(toCard);
}

export async function getPostsByCategory(
  categoryId: string,
  page = 1,
  perPage = 12,
): Promise<{ posts: PostCard[]; total: number }> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("minutes");
  const from = (page - 1) * perPage;
  const { data, error, count } = await getPublicClient()
    .from("posts")
    .select(CARD_FIELDS, { count: "exact" })
    .eq("status", "published")
    .eq("category_id", categoryId)
    .order("published_at", { ascending: false })
    .range(from, from + perPage - 1);
  if (error) throw new Error(`Notas por categoría: ${error.message}`);
  return { posts: (data ?? []).map(toCard), total: count ?? 0 };
}

export async function searchPosts(
  rawQuery: string,
  page = 1,
  perPage = 12,
): Promise<{ posts: PostCard[]; total: number }> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("minutes");
  const q = sanitizeQuery(rawQuery);
  if (!q) return { posts: [], total: 0 };

  const from = (page - 1) * perPage;
  const pattern = `%${q.replace(/ /g, "%")}%`;
  const { data, error, count } = await getPublicClient()
    .from("posts")
    .select(CARD_FIELDS, { count: "exact" })
    .eq("status", "published")
    .or(`title.ilike.${pattern},excerpt.ilike.${pattern}`)
    .order("published_at", { ascending: false })
    .range(from, from + perPage - 1);
  if (error) throw new Error(`Búsqueda: ${error.message}`);
  return { posts: (data ?? []).map(toCard), total: count ?? 0 };
}

export async function getPostBySlug(slug: string): Promise<PostFull | null> {
  "use cache";
  cacheTag(POSTS_TAG, `post:${slug}`);
  cacheLife("hours");
  const { data, error } = await getPublicClient()
    .from("posts")
    .select(
      "*, category:categories(id, name, slug), author:authors(id, name, slug, bio, avatar_url)",
    )
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw new Error(`Nota: ${error.message}`);
  if (!data) return null;
  const row = data as Row;
  const one = (v: unknown) => (Array.isArray(v) ? v[0] : v) ?? null;
  return { ...(row as unknown as PostFull), category: one(row.category), author: one(row.author) } as PostFull;
}

export async function getRelatedPosts(postId: string, categoryId: string | null, limit = 4): Promise<PostCard[]> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("hours");
  let query = getPublicClient()
    .from("posts")
    .select(CARD_FIELDS)
    .eq("status", "published")
    .neq("id", postId)
    .order("published_at", { ascending: false })
    .limit(limit);
  if (categoryId) query = query.eq("category_id", categoryId);
  const { data } = await query;
  return (data ?? []).map(toCard);
}

/** Slugs recientes para prerenderizar en build. */
export async function getRecentSlugs(limit = 40): Promise<string[]> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("hours");
  const { data } = await getPublicClient()
    .from("posts")
    .select("slug")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map((p: Row) => p.slug as string);
}

// ---------------- Banners ----------------

export const BANNERS_TAG = "banners";

/** Banners visibles (activos y con imagen), indexados por slot. */
export async function getActiveBanners(): Promise<Partial<Record<BannerSlot, Banner>>> {
  "use cache";
  cacheTag(BANNERS_TAG);
  cacheLife("hours");
  const { data, error } = await getPublicClient()
    .from("banners")
    .select("slot, label, image_url, target_url, is_active, open_in_new_tab, updated_at")
    .eq("is_active", true)
    .not("image_url", "is", null);
  if (error) throw new Error(`Banners: ${error.message}`);
  const out: Partial<Record<BannerSlot, Banner>> = {};
  for (const b of (data ?? []) as Banner[]) if (b.image_url?.trim()) out[b.slot] = b;
  return out;
}
