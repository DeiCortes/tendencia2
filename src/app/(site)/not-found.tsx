import Link from "next/link";
import SearchForm from "@/components/site/SearchForm";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-serif text-7xl font-black text-brand">404</p>
      <h1 className="mt-4 font-serif text-3xl font-bold">No encontramos esta página</h1>
      <p className="mt-3 text-neutral-600">La nota pudo haberse movido o eliminado. Intenta buscarla:</p>
      <div className="mt-6">
        <SearchForm variant="large" />
      </div>
      <Link href="/" className="mt-8 inline-block font-semibold text-brand hover:underline">
        ← Volver a la portada
      </Link>
    </div>
  );
}
