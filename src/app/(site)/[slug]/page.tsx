import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, UserRound } from "lucide-react";
import { getPostBySlug, getRecentSlugs, getRelatedPosts } from "@/lib/data";
import { formatDate, formatDateTime, SITE_NAME, SITE_URL, stripHtml, truncate } from "@/lib/format";
import { PostCardItem, SectionTitle } from "@/components/site/PostCards";
import ShareButtons from "@/components/site/ShareButtons";

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Prerenderiza las notas más recientes; el resto se genera bajo demanda. */
export async function generateStaticParams() {
  const slugs = await getRecentSlugs(40);
  // Con Cache Components, generateStaticParams debe devolver al menos un valor.
  return slugs.length ? slugs.map((slug) => ({ slug })) : [{ slug: "portada" }];
}

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(safeDecode(slug));
  if (!post) return { title: "Nota no encontrada" };

  const description = truncate(post.excerpt || stripHtml(post.content), 180);
  const url = `${SITE_URL}/${post.slug}`;
  const images = post.cover_image ? [{ url: post.cover_image, alt: post.title }] : undefined;

  return {
    title: post.title,
    description,
    alternates: { canonical: url },
    authors: post.author ? [{ name: post.author.name }] : undefined,
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description,
      siteName: SITE_NAME,
      locale: "es_MX",
      publishedTime: post.published_at,
      modifiedTime: post.updated_at,
      section: post.category?.name,
      authors: post.author ? [post.author.name] : undefined,
      images,
    },
    twitter: {
      card: post.cover_image ? "summary_large_image" : "summary",
      title: post.title,
      description,
      images: post.cover_image ? [post.cover_image] : undefined,
    },
  };
}

export default async function PostPage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const post = await getPostBySlug(safeDecode(slug));
  if (!post) notFound();

  const related = await getRelatedPosts(post.id, post.category_id, 4);
  const url = `${SITE_URL}/${post.slug}`;
  const wasUpdated =
    new Date(post.updated_at).getTime() - new Date(post.published_at).getTime() > 60 * 60 * 1000;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: post.title,
    description: post.excerpt ?? undefined,
    image: post.cover_image ? [post.cover_image] : undefined,
    datePublished: post.published_at,
    dateModified: post.updated_at,
    author: post.author ? [{ "@type": "Person", name: post.author.name }] : undefined,
    publisher: { "@type": "Organization", name: SITE_NAME },
    mainEntityOfPage: url,
  };

  return (
    <article className="mx-auto max-w-7xl px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <header className="mx-auto max-w-3xl">
        <nav aria-label="Ruta" className="text-xs font-semibold uppercase tracking-widest text-neutral-500">
          <Link href="/" className="hover:text-brand">
            Portada
          </Link>
          {post.category && (
            <>
              <span className="mx-2">/</span>
              <Link href={`/categoria/${post.category.slug}`} className="text-brand hover:underline">
                {post.category.name}
              </Link>
            </>
          )}
        </nav>

        <h1 className="mt-4 font-serif text-3xl font-black leading-tight text-neutral-950 sm:text-5xl">
          {post.title}
        </h1>

        {post.excerpt && (
          <p className="mt-5 font-serif text-xl leading-relaxed text-neutral-600">{post.excerpt}</p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-neutral-200 py-4 text-sm text-neutral-600">
          {post.author && (
            <span className="flex items-center gap-2">
              {post.author.avatar_url ? (
                <Image
                  src={post.author.avatar_url}
                  alt={post.author.name}
                  width={32}
                  height={32}
                  className="h-8 w-8 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900 text-white">
                  <UserRound className="h-4 w-4" aria-hidden />
                </span>
              )}
              <span>
                Por <strong className="font-semibold text-neutral-900">{post.author.name}</strong>
              </span>
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" aria-hidden />
            <time dateTime={post.published_at}>{formatDate(post.published_at)}</time>
          </span>
          {wasUpdated && (
            <span className="text-xs text-neutral-500">Actualizado: {formatDateTime(post.updated_at)}</span>
          )}
        </div>
      </header>

      {post.cover_image && (
        <figure className="mx-auto mt-8 max-w-5xl">
          <div className="relative aspect-[16/9] overflow-hidden rounded-md bg-neutral-100">
            <Image
              src={post.cover_image}
              alt={post.title}
              fill
              priority
              sizes="(min-width: 1024px) 1024px, 100vw"
              className="object-cover"
            />
          </div>
        </figure>
      )}

      <div className="mx-auto mt-10 max-w-3xl">
        <div className="article-body" dangerouslySetInnerHTML={{ __html: post.content }} />

        <div className="mt-12 border-t border-neutral-200 pt-6">
          <ShareButtons url={url} title={post.title} />
        </div>

        {post.author?.bio && (
          <div className="mt-8 rounded-md bg-neutral-50 p-5 text-sm text-neutral-600">
            <p className="font-bold text-neutral-900">{post.author.name}</p>
            <p className="mt-1">{post.author.bio}</p>
          </div>
        )}
      </div>

      {related.length > 0 && (
        <section className="mt-16" aria-label="Notas relacionadas">
          <SectionTitle href={post.category ? `/categoria/${post.category.slug}` : undefined}>
            Notas relacionadas
          </SectionTitle>
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <PostCardItem key={p.id} post={p} showExcerpt={false} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
