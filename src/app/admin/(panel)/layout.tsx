import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink, LogOut, Plus } from "lucide-react";
import { getAdminUser } from "@/lib/auth";
import { logoutAction } from "@/app/admin/actions";

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-neutral-800 bg-neutral-950 text-white">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3">
          <Link href="/admin" className="font-serif text-xl font-black">
            Tendencia<span className="text-red-500">2</span>
            <span className="ml-2 align-middle text-xs font-sans font-medium uppercase tracking-widest text-neutral-400">
              Panel
            </span>
          </Link>
          <nav className="flex flex-1 items-center gap-4 text-sm">
            <Link href="/admin" className="text-neutral-300 hover:text-white">
              Notas
            </Link>
            <Link href="/admin/banners" className="text-neutral-300 hover:text-white">
              Banners
            </Link>
            <Link
              href="/admin/nueva"
              className="inline-flex items-center gap-1 rounded-md bg-red-600 px-3 py-1.5 font-semibold hover:bg-red-500"
            >
              <Plus className="h-4 w-4" /> Nueva nota
            </Link>
            <Link href="/" target="_blank" className="ml-auto hidden items-center gap-1 text-neutral-300 hover:text-white sm:inline-flex">
              Ver sitio <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </nav>
          <Suspense fallback={<span className="h-5 w-24 animate-pulse rounded bg-neutral-800" />}>
            <UserMenu />
          </Suspense>
        </div>
      </header>
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">{children}</div>
    </>
  );
}

async function UserMenu() {
  const user = await getAdminUser();
  if (!user) return null;
  return (
    <form action={logoutAction} className="flex items-center gap-3 text-sm">
      <span className="hidden max-w-48 truncate text-neutral-400 md:inline">{user.email}</span>
      <button type="submit" className="inline-flex items-center gap-1 text-neutral-300 hover:text-white" title="Cerrar sesión">
        <LogOut className="h-4 w-4" />
        <span className="sr-only sm:not-sr-only">Salir</span>
      </button>
    </form>
  );
}
