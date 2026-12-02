import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { getActiveBanners, getMenuCategories, getTodayLabel } from "@/lib/data";
import SearchForm from "./SearchForm";
import MobileMenu from "./MobileMenu";
import BannerSlot from "./BannerSlot";

export default async function Header() {
  const [categories, today, banners] = await Promise.all([
    getMenuCategories(),
    getTodayLabel(),
    getActiveBanners(),
  ]);
  const menu = categories.map(({ name, slug }) => ({ name, slug }));

  return (
    <header className="relative border-b border-neutral-200 bg-white">
      {/* Barra superior */}
      <div className="bg-neutral-950 text-neutral-200">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5 text-xs">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden />
            {today.label}
          </span>
          <span className="hidden items-center gap-1.5 sm:flex">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            Puerto Vallarta · Bahía de Banderas
          </span>
        </div>
      </div>

      {/* Logotipo + Banner 1 (a la derecha en escritorio, debajo en móvil) */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-4 px-4 py-5">
        <Link href="/" className="group flex shrink-0 flex-col leading-none" aria-label="Tendencia2, ir a portada">
          <span className="font-serif text-4xl font-black tracking-tight text-neutral-950 sm:text-5xl">
            Tendencia<span className="text-brand">2</span>
          </span>
          <span className="mt-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.25em] text-neutral-500">
            Noticias de la Bahía
          </span>
        </Link>
        <MobileMenu categories={menu} />
        <BannerSlot
          banner={banners.header}
          priority
          className="order-last w-full md:order-none md:ml-auto md:w-auto md:max-w-[728px] md:flex-1"
          imgClassName="mx-auto md:ml-auto md:mr-0 md:max-h-[90px] md:w-auto md:max-w-full"
        />
      </div>

      {/* Menú de categorías */}
      <nav aria-label="Secciones" className="hidden border-t-4 border-double border-neutral-900 md:block">
        <ul className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-1 px-2">
          <li>
            <Link href="/" className="block px-3 py-3 text-[0.8rem] font-bold uppercase tracking-wider hover:text-brand">
              Portada
            </Link>
          </li>
          {menu.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/categoria/${c.slug}`}
                className="block px-3 py-3 text-[0.8rem] font-bold uppercase tracking-wider hover:text-brand"
              >
                {c.name}
              </Link>
            </li>
          ))}
          <li className="ml-auto w-64 py-2 pr-2">
            <SearchForm />
          </li>
        </ul>
      </nav>
    </header>
  );
}
