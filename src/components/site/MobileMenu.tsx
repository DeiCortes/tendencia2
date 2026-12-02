"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import SearchForm from "./SearchForm";

export default function MobileMenu({ categories }: { categories: { name: string; slug: string }[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Cerrar menú" : "Abrir menú"}
        className="rounded p-2 text-neutral-800 hover:bg-neutral-100"
      >
        {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      {open && (
        <div className="absolute inset-x-0 top-full z-50 border-b border-neutral-200 bg-white px-4 pb-6 pt-4 shadow-lg">
          <SearchForm variant="large" onSubmitted={() => setOpen(false)} />
          <nav className="mt-4 flex flex-col divide-y divide-neutral-100">
            <Link href="/" onClick={() => setOpen(false)} className="py-3 text-sm font-bold uppercase tracking-wide">
              Portada
            </Link>
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/categoria/${c.slug}`}
                onClick={() => setOpen(false)}
                className="py-3 text-sm font-bold uppercase tracking-wide hover:text-brand"
              >
                {c.name}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}
