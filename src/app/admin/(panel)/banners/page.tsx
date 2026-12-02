import type { Metadata } from "next";
import { Suspense } from "react";
import { getBannersAdmin } from "@/lib/admin-data";
import BannerForm from "@/components/admin/BannerForm";

export const metadata: Metadata = { title: "Banners" };

export default function BannersPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-bold text-neutral-900">Banners</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Los cambios se publican en el sitio al guardar. Un banner solo se muestra si está activo y tiene imagen.
      </p>
      <Suspense
        fallback={
          <div className="mt-6 space-y-6">
            <div className="h-72 animate-pulse rounded-lg bg-white" />
            <div className="h-72 animate-pulse rounded-lg bg-white" />
          </div>
        }
      >
        <BannerList />
      </Suspense>
    </div>
  );
}

async function BannerList() {
  const banners = await getBannersAdmin();
  if (banners.length === 0) {
    return (
      <p className="mt-6 rounded-lg bg-white p-6 text-sm text-neutral-500 ring-1 ring-neutral-200">
        No hay filas en la tabla <code>banners</code>. Deben existir los slots <code>header</code> y{" "}
        <code>below_ticker</code>.
      </p>
    );
  }
  return (
    <div className="mt-6 space-y-6">
      {banners.map((b) => (
        <BannerForm key={b.slot} banner={b} />
      ))}
    </div>
  );
}
