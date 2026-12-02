import type { Metadata } from "next";
import Link from "next/link";
import LoginForm from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function LoginPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="text-center">
          <Link href="/" className="font-serif text-4xl font-black tracking-tight">
            Tendencia<span className="text-brand">2</span>
          </Link>
          <p className="mt-2 text-sm text-neutral-500">Panel de administración</p>
        </div>
        <div className="mt-8 rounded-lg bg-white p-6 shadow-sm ring-1 ring-neutral-200">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
