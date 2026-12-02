export type PostStatus = "published" | "draft";

export interface Category {
  id: string;
  name: string;
  slug: string;
  created_at?: string;
}

export interface CategoryWithCount extends Category {
  post_count: number;
}

export interface Author {
  id: string;
  name: string;
  slug: string;
  bio: string | null;
  avatar_url: string | null;
  is_default: boolean;
}

export interface Post {
  id: string;
  wp_id: number | null;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image: string | null;
  category_id: string | null;
  author_id: string | null;
  is_featured: boolean;
  status: PostStatus;
  published_at: string;
  created_at: string;
  updated_at: string;
}

/** Nota para listados (sin el cuerpo HTML). */
export interface PostCard {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  cover_image: string | null;
  is_featured: boolean;
  published_at: string;
  category: Pick<Category, "id" | "name" | "slug"> | null;
}

export interface PostFull extends Post {
  category: Pick<Category, "id" | "name" | "slug"> | null;
  author: Pick<Author, "id" | "name" | "slug" | "bio" | "avatar_url"> | null;
}

export type BannerSlot = "header" | "below_ticker";

export interface Banner {
  slot: BannerSlot;
  label: string;
  image_url: string | null;
  target_url: string | null;
  is_active: boolean;
  open_in_new_tab: boolean;
  updated_at: string;
}
