import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckCircle2, Eye, Pencil, Search } from "lucide-react";
import { getCategoriesAdmin, getPostCountsAdmin, listPostsAdmin } from "@/lib/admin-data";
import { formatDateTime } from "@/lib/format";
import { DeletePostButton, FeaturedToggle } from "@/components/admin/PostRowActions";
import CategoryManager from "@/components/admin/CategoryManager";

export const metadata: Metadata = { title: "Notas" };

const PER_PAGE = 25;
const FILTERS = [
  { value: "", label: "Todas", key: "all" },
  { value: "published", label: "Publicadas", key: "published" },
  { value: "draft", label: "Borradores", key: "draft" },
  { value: "featured", label: "Destacadas", key: "featured" },
] as const;

export default function AdminDashboard({ searchParams }: PageProps<"/admin">) {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <section>
        <h1 className="text-2xl font-bold text-neutral-900">Notas</h1>
        <Suspense fallback={<TableSkeleton />}>
          <PostsTable searchParams={searchParams} />
        </Suspense>
      </section>
      <aside>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-white" />}>
          <Categories />
        </Suspense>
      </aside>
    </div>
  );
}

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

async function PostsTable({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const sp = await searchParams;
  const q = first(sp.q).trim();
  const estado = first(sp.estado);
  const page = Math.max(1, Number(first(sp.pagina)) || 1);
  const saved = first(sp.guardado);

  const [{ posts, total }, counts] = await Promise.all([
    listPostsAdmin({ q, status: estado, page, perPage: PER_PAGE }),
    getPostCountsAdmin(),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const href = (params: Record<string, string | number>) => {
    const u = new URLSearchParams();
    const merged: Record<string, string | number> = { q, estado, ...params };
    for (const [k, v] of Object.entries(merged)) if (v && !(k === "pagina" && Number(v) === 1)) u.set(k, String(v));
    const s = u.toString();
    return s ? `/admin?${s}` : "/admin";
  };

  return (
    <>
      {saved && (
        <div className="mt-4 flex items-center gap-2 rounded-md bg-green-50 px-4 py-3 text-sm text-green-800 ring-1 ring-green-200">
          <CheckCircle2 className="h-4 w-4" />
          Nota guardada.
          <Link href={`/${saved}`} target="_blank" className="ml-auto font-semibold underline">
            Ver en el sitio
          </Link>
        </div>
      )}

      {/* Filtros */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <form action="/admin" method="get" className="relative min-w-60 flex-1">
          {estado && <input type="hidden" name="estado" value={estado} />}
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Buscar por título o slug…"
            className="w-full rounded-md border border-neutral-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-neutral-500 focus:outline-none"
          />
        </form>
        <div className="flex flex-wrap gap-1 rounded-md bg-white p-1 ring-1 ring-neutral-200">
          {FILTERS.map((f) => (
            <Link
              key={f.key}
              href={href({ estado: f.value, pagina: 1 })}
              className={`rounded px-3 py-1.5 text-sm font-medium ${
                estado === f.value ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100"
              }`}
            >
              {f.label} <span className="opacity-60">{counts[f.key]}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Tabla */}
      <div className="mt-4 overflow-hidden rounded-lg bg-white ring-1 ring-neutral-200">
        {posts.length === 0 ? (
          <p className="px-6 py-16 text-center text-sm text-neutral-500">No hay notas con estos filtros.</p>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {posts.map((p) => (
              <li key={p.id} className="flex items-center gap-4 px-4 py-3 hover:bg-neutral-50">
                <div className="h-12 w-16 shrink-0 overflow-hidden rounded bg-neutral-200">
                  {p.cover_image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.cover_image} alt="" className="h-full w-full object-cover" loading="lazy" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/editar/${p.id}`} className="line-clamp-1 font-semibold text-neutral-900 hover:text-brand">
                    {p.title}
                  </Link>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500">
                    <span
                      className={`rounded px-1.5 py-0.5 font-semibold ${
                        p.status === "published" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {p.status === "published" ? "Publicada" : "Borrador"}
                    </span>
                    {p.category && <span>{p.category.name}</span>}
                    <span>{formatDateTime(p.published_at)}</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <FeaturedToggle id={p.id} featured={p.is_featured} />
                  {p.status === "published" && (
                    <Link
                      href={`/${p.slug}`}
                      target="_blank"
                      title="Ver en el sitio"
                      className="rounded p-2 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                    >
                      <Eye className="h-4 w-4" />
                    </Link>
                  )}
                  <Link
                    href={`/admin/editar/${p.id}`}
                    title="Editar"
                    className="rounded p-2 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
                  >
                    <Pencil className="h-4 w-4" />
                  </Link>
                  <DeletePostButton id={p.id} title={p.title} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-neutral-500">
            {total} notas · página {page} de {totalPages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={href({ pagina: page - 1 })} className="rounded-md bg-white px-3 py-1.5 ring-1 ring-neutral-200 hover:bg-neutral-50">
                ← Anterior
              </Link>
            )}
            {page < totalPages && (
              <Link href={href({ pagina: page + 1 })} className="rounded-md bg-white px-3 py-1.5 ring-1 ring-neutral-200 hover:bg-neutral-50">
                Siguiente →
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}

async function Categories() {
  const categories = await getCategoriesAdmin();
  return <CategoryManager categories={categories} />;
}

function TableSkeleton() {
  return (
    <div className="mt-4 space-y-2">
      <div className="h-10 animate-pulse rounded-md bg-white" />
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-md bg-white" />
      ))}
    </div>
  );
}
