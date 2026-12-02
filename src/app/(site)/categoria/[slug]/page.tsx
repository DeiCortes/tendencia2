import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCategoriesWithCounts, getCategoryBySlug, getPostsByCategory } from "@/lib/data";
import { SITE_URL } from "@/lib/format";
import { PostCardItem } from "@/components/site/PostCards";
import Pagination from "@/components/site/Pagination";
import { GridSkeleton } from "@/components/site/Skeletons";

const PER_PAGE = 12;

export async function generateStaticParams() {
  const categories = await getCategoriesWithCounts();
  return categories.length ? categories.map((c) => ({ slug: c.slug })) : [{ slug: "general" }];
}

export async function generateMetadata({ params }: PageProps<"/categoria/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) return { title: "Categoría no encontrada" };
  const description = `Últimas noticias de ${category.name} en Puerto Vallarta y Bahía de Banderas.`;
  return {
    title: category.name,
    description,
    alternates: { canonical: `${SITE_URL}/categoria/${category.slug}` },
    openGraph: { title: category.name, description, url: `${SITE_URL}/categoria/${category.slug}` },
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/categoria/[slug]">) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <header className="mb-10 border-b-4 border-double border-neutral-900 pb-4">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-brand">Sección</p>
        <h1 className="mt-1 font-serif text-4xl font-black uppercase tracking-tight sm:text-5xl">{category.name}</h1>
      </header>
      <Suspense fallback={<GridSkeleton />}>
        <CategoryPosts categoryId={category.id} slug={category.slug} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CategoryPosts({
  categoryId,
  slug,
  searchParams,
}: {
  categoryId: string;
  slug: string;
  searchParams: PageProps<"/categoria/[slug]">["searchParams"];
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(Array.isArray(sp.pagina) ? sp.pagina[0] : sp.pagina) || 1);
  const { posts, total } = await getPostsByCategory(categoryId, page, PER_PAGE);
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  if (posts.length === 0) {
    return <p className="py-16 text-center text-neutral-500">No hay notas en esta sección todavía.</p>;
  }

  return (
    <>
      <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((p) => (
          <PostCardItem key={p.id} post={p} />
        ))}
      </div>
      <Pagination
        page={page}
        totalPages={totalPages}
        buildHref={(n) => (n === 1 ? `/categoria/${slug}` : `/categoria/${slug}?pagina=${n}`)}
      />
    </>
  );
}
