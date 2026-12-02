import Link from "next/link";
import { getMenuCategories, getTodayLabel } from "@/lib/data";
import { SITE_DESCRIPTION } from "@/lib/format";

export default async function Footer() {
  const [categories, today] = await Promise.all([getMenuCategories(), getTodayLabel()]);

  return (
    <footer className="mt-16 bg-neutral-950 text-neutral-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-3">
        <div>
          <p className="font-serif text-3xl font-black text-white">
            Tendencia<span className="text-red-500">2</span>
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-neutral-400">{SITE_DESCRIPTION}</p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-white">Secciones</p>
          <ul className="mt-4 grid grid-cols-2 gap-2 text-sm">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/categoria/${c.slug}`} className="hover:text-white">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-white">Contacto</p>
          <p className="mt-4 text-sm text-neutral-400">
            Dirección editorial: Rodrigo Aguilera
            <br />
            Puerto Vallarta, Jalisco · Bahía de Banderas, Nayarit
          </p>
        </div>
      </div>
      <div className="border-t border-neutral-800">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-neutral-500">
          © {today.year} Tendencia2. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  );
}
