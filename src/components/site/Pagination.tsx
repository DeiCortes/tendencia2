import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({
  page,
  totalPages,
  buildHref,
}: {
  page: number;
  totalPages: number;
  buildHref: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  const btn =
    "inline-flex items-center gap-1 rounded border border-neutral-300 px-4 py-2 text-sm font-semibold hover:border-brand hover:text-brand";
  return (
    <nav aria-label="Paginación" className="mt-12 flex items-center justify-center gap-4">
      {page > 1 ? (
        <Link href={buildHref(page - 1)} className={btn}>
          <ChevronLeft className="h-4 w-4" /> Anteriores
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-neutral-500">
        Página {page} de {totalPages}
      </span>
      {page < totalPages ? (
        <Link href={buildHref(page + 1)} className={btn}>
          Siguientes <ChevronRight className="h-4 w-4" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
