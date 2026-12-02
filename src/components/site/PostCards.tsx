import Image from "next/image";
import Link from "next/link";
import type { PostCard } from "@/lib/types";
import { formatDate } from "@/lib/format";

function Cover({
  post,
  sizes,
  priority = false,
  className = "",
}: {
  post: PostCard;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden bg-neutral-200 ${className}`}>
      {post.cover_image ? (
        <Image
          src={post.cover_image}
          alt={post.title}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-neutral-800 to-neutral-950">
          <span className="font-serif text-3xl font-black text-white/80">
            T<span className="text-red-500">2</span>
          </span>
        </div>
      )}
    </div>
  );
}

export function CategoryTag({ category, light = false }: { category: PostCard["category"]; light?: boolean }) {
  if (!category) return null;
  return (
    <Link
      href={`/categoria/${category.slug}`}
      className={`relative z-10 text-[0.7rem] font-bold uppercase tracking-widest ${
        light ? "text-red-300 hover:text-white" : "text-brand hover:text-brand-dark"
      }`}
    >
      {category.name}
    </Link>
  );
}

/** Nota principal de la portada, imagen grande con texto superpuesto. */
export function HeroCard({ post }: { post: PostCard }) {
  return (
    <article className="group relative overflow-hidden rounded-md">
      <Cover post={post} priority sizes="(min-width: 1024px) 66vw, 100vw" className="aspect-[16/10] w-full" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
        <CategoryTag category={post.category} light />
        <h2 className="mt-2 font-serif text-2xl font-bold leading-tight text-white sm:text-4xl">
          <Link href={`/${post.slug}`} className="after:absolute after:inset-0">
            {post.title}
          </Link>
        </h2>
        {post.excerpt && (
          <p className="mt-3 line-clamp-2 max-w-3xl text-sm text-neutral-200 sm:text-base">{post.excerpt}</p>
        )}
        <time dateTime={post.published_at} className="mt-3 block text-xs text-neutral-300">
          {formatDate(post.published_at)}
        </time>
      </div>
    </article>
  );
}

/** Tarjeta vertical estándar. */
export function PostCardItem({ post, showExcerpt = true }: { post: PostCard; showExcerpt?: boolean }) {
  return (
    <article className="group relative flex flex-col">
      <Cover
        post={post}
        sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
        className="aspect-[16/10] w-full rounded"
      />
      <div className="mt-3 flex flex-1 flex-col">
        <CategoryTag category={post.category} />
        <h3 className="mt-1 font-serif text-lg font-bold leading-snug text-neutral-950 group-hover:text-brand">
          <Link href={`/${post.slug}`} className="after:absolute after:inset-0">
            {post.title}
          </Link>
        </h3>
        {showExcerpt && post.excerpt && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-neutral-600">{post.excerpt}</p>
        )}
        <time dateTime={post.published_at} className="mt-2 text-xs text-neutral-500">
          {formatDate(post.published_at)}
        </time>
      </div>
    </article>
  );
}

/** Fila horizontal compacta (imagen pequeña a la izquierda). */
export function PostListItem({ post }: { post: PostCard }) {
  return (
    <article className="group relative flex gap-4">
      <Cover post={post} sizes="128px" className="aspect-[4/3] w-28 shrink-0 rounded sm:w-32" />
      <div className="min-w-0">
        <CategoryTag category={post.category} />
        <h3 className="mt-0.5 line-clamp-3 font-serif text-base font-bold leading-snug text-neutral-950 group-hover:text-brand">
          <Link href={`/${post.slug}`} className="after:absolute after:inset-0">
            {post.title}
          </Link>
        </h3>
        <time dateTime={post.published_at} className="mt-1 block text-xs text-neutral-500">
          {formatDate(post.published_at)}
        </time>
      </div>
    </article>
  );
}

export function SectionTitle({ children, href }: { children: React.ReactNode; href?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between border-b-2 border-neutral-950 pb-2">
      <h2 className="text-sm font-black uppercase tracking-[0.2em] text-neutral-950">
        <span className="mr-2 inline-block h-3 w-3 bg-brand align-middle" aria-hidden />
        {children}
      </h2>
      {href && (
        <Link href={href} className="text-xs font-semibold uppercase tracking-wider text-brand hover:underline">
          Ver todo →
        </Link>
      )}
    </div>
  );
}
