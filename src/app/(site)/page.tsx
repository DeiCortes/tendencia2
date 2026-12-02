import Link from "next/link";
import {
  getActiveBanners,
  getCategoriesWithCounts,
  getFeaturedPosts,
  getLatestPosts,
  getPostsByCategory,
} from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import type { PostCard } from "@/lib/types";
import { HeroCard, PostCardItem, PostListItem, SectionTitle } from "@/components/site/PostCards";
import BannerSlot from "@/components/site/BannerSlot";

const HIDDEN_FROM_BLOCKS = new Set(["uncategorized", "sin-categoria"]);

export default async function HomePage() {
  const [featured, latest, categories, banners] = await Promise.all([
    getFeaturedPosts(5),
    getLatestPosts(30),
    getCategoriesWithCounts(),
    getActiveBanners(),
  ]);

  if (latest.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center text-neutral-500">
        Aún no hay notas publicadas.
      </div>
    );
  }

  // Hero: la destacada más reciente o, si no hay, la última nota.
  const hero = featured[0] ?? latest[0];
  const used = new Set<string>([hero.id]);
  const take = (pool: PostCard[], n: number) => {
    const out: PostCard[] = [];
    for (const p of pool) {
      if (out.length >= n) break;
      if (!used.has(p.id)) {
        used.add(p.id);
        out.push(p);
      }
    }
    return out;
  };

  const secondary = take([...featured.slice(1), ...latest], 4);
  const latestGrid = take(latest, 8);
  const sidebar = take(latest, 6);

  const mainCategories = categories
    .filter((c) => c.post_count > 0 && !HIDDEN_FROM_BLOCKS.has(c.slug))
    .slice(0, 4);
  const blocks = await Promise.all(
    mainCategories.map(async (c) => ({ category: c, posts: (await getPostsByCategory(c.id, 1, 4)).posts })),
  );

  const lastEntry = latest[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* Franja "Última entrada" */}
      <div className="flex items-stretch overflow-hidden rounded-md border border-neutral-200 bg-neutral-50 text-sm">
        <span className="flex shrink-0 items-center gap-2 bg-brand px-3 py-2 text-[0.7rem] font-black uppercase tracking-widest text-white">
          <span className="h-2 w-2 animate-pulse rounded-full bg-white" aria-hidden />
          Última entrada
        </span>
        <Link
          href={`/${lastEntry.slug}`}
          className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2 hover:text-brand"
        >
          <time dateTime={lastEntry.published_at} className="hidden shrink-0 text-xs text-neutral-500 sm:inline">
            {formatDateTime(lastEntry.published_at)}
          </time>
          <span className="truncate font-semibold">{lastEntry.title}</span>
        </Link>
      </div>

      {/* Banner 2: debajo de "Última entrada" */}
      <BannerSlot banner={banners.below_ticker} className="mx-auto mt-6 w-full max-w-5xl" imgClassName="mx-auto" />

      {/* Hero + secundarias */}
      <section aria-label="Noticias principales" className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <HeroCard post={hero} />
        </div>
        <div className="flex flex-col gap-5 divide-y divide-neutral-200">
          {secondary.map((p, i) => (
            <div key={p.id} className={i > 0 ? "pt-5" : ""}>
              <PostListItem post={p} />
            </div>
          ))}
        </div>
      </section>

      {/* Últimas noticias + columna lateral */}
      <section className="mt-14 grid gap-10 lg:grid-cols-4">
        <div className="lg:col-span-3">
          <SectionTitle>Últimas noticias</SectionTitle>
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {latestGrid.map((p) => (
              <PostCardItem key={p.id} post={p} showExcerpt={false} />
            ))}
          </div>
        </div>
        <aside>
          <SectionTitle>Lo más reciente</SectionTitle>
          <ol className="space-y-5">
            {sidebar.map((p, i) => (
              <li key={p.id} className="flex gap-3">
                <span className="font-serif text-3xl font-black leading-none text-brand/80">{i + 1}</span>
                <Link href={`/${p.slug}`} className="font-serif text-[0.95rem] font-bold leading-snug hover:text-brand">
                  {p.title}
                </Link>
              </li>
            ))}
          </ol>
        </aside>
      </section>

      {/* Bloques por categoría */}
      {blocks
        .filter((b) => b.posts.length > 0)
        .map(({ category, posts }) => (
          <section key={category.id} className="mt-14" aria-label={category.name}>
            <SectionTitle href={`/categoria/${category.slug}`}>{category.name}</SectionTitle>
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {posts.map((p) => (
                <PostCardItem key={p.id} post={p} />
              ))}
            </div>
          </section>
        ))}
    </div>
  );
}
