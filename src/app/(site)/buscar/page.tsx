import type { Metadata } from "next";
import { Suspense } from "react";
import { searchPosts } from "@/lib/data";
import { PostCardItem } from "@/components/site/PostCards";
import Pagination from "@/components/site/Pagination";
import SearchForm from "@/components/site/SearchForm";
import { GridSkeleton } from "@/components/site/Skeletons";

const PER_PAGE = 12;

export const metadata: Metadata = {
  title: "Buscar",
  description: "Busca noticias de Puerto Vallarta y Bahía de Banderas en Tendencia2.",
  robots: { index: false, follow: true },
};

export default function SearchPage({ searchParams }: PageProps<"/buscar">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-serif text-4xl font-black">Buscar noticias</h1>
      <Suspense
        fallback={
          <>
            <div className="mt-6 max-w-2xl">
              <SearchForm variant="large" />
            </div>
            <div className="mt-10">
              <GridSkeleton />
            </div>
          </>
        }
      >
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SearchResults({ searchParams }: { searchParams: PageProps<"/buscar">["searchParams"] }) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim() ?? "";
  const page = Math.max(1, Number(Array.isArray(sp.pagina) ? sp.pagina[0] : sp.pagina) || 1);
  const { posts, total } = q ? await searchPosts(q, page, PER_PAGE) : { posts: [], total: 0 };
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  return (
    <>
      <div className="mt-6 max-w-2xl">
        {/* key fuerza a reiniciar el valor del input cuando cambia la búsqueda */}
        <SearchForm key={q} variant="large" defaultValue={q} />
      </div>

      {q && (
        <p className="mt-6 text-sm text-neutral-600">
          {total === 0 ? (
            <>No encontramos resultados para <strong>“{q}”</strong>.</>
          ) : (
            <>
              {total} {total === 1 ? "resultado" : "resultados"} para <strong>“{q}”</strong>
            </>
          )}
        </p>
      )}

      {posts.length > 0 && (
        <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <PostCardItem key={p.id} post={p} />
          ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        buildHref={(n) => `/buscar?q=${encodeURIComponent(q)}${n > 1 ? `&pagina=${n}` : ""}`}
      />
    </>
  );
}
