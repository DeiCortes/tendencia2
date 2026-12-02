"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";

export default function SearchForm({
  defaultValue = "",
  variant = "compact",
  onSubmitted,
}: {
  defaultValue?: string;
  variant?: "compact" | "large";
  onSubmitted?: () => void;
}) {
  const router = useRouter();
  const [q, setQ] = useState(defaultValue);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    router.push(`/buscar?q=${encodeURIComponent(term)}`);
    onSubmitted?.();
  }

  const large = variant === "large";
  return (
    <form onSubmit={onSubmit} role="search" className="relative w-full">
      <label htmlFor={`search-${variant}`} className="sr-only">
        Buscar noticias
      </label>
      <input
        id={`search-${variant}`}
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar noticias…"
        className={
          large
            ? "w-full rounded-md border border-neutral-300 bg-white py-3 pl-4 pr-12 text-lg focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            : "w-full rounded-full border border-neutral-300 bg-neutral-50 py-1.5 pl-4 pr-9 text-sm focus:border-brand focus:bg-white focus:outline-none"
        }
      />
      <button
        type="submit"
        aria-label="Buscar"
        className={`absolute top-1/2 -translate-y-1/2 text-neutral-500 hover:text-brand ${large ? "right-3" : "right-2.5"}`}
      >
        <Search className={large ? "h-5 w-5" : "h-4 w-4"} />
      </button>
    </form>
  );
}
