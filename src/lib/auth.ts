import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAllowedAdmin } from "@/lib/auth-allowlist";

export { isAllowedAdmin };

/**
 * Devuelve el usuario autenticado y autorizado, o null.
 *
 * `await connection()` va primero: supabase.auth.getUser() lee Date.now() para validar
 * la expiración de la sesión. Con Cache Components + Partial Prefetching las cookies están
 * disponibles durante el prefetch, así que sin connection() Next.js intentaría prerenderizar
 * esa lectura del tiempo ("Blocking Route: … Date.now()"). connection() hace que todo lo que
 * sigue espere a una petición real. En Server Actions y Route Handlers se resuelve al instante.
 *
 * En Server Components, quien llame a esta función (o a requireAdmin) debe estar dentro de <Suspense>.
 */
export async function getAdminUser(): Promise<User | null> {
  await connection();
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAllowedAdmin(user.email)) return null;
  return user;
}

/** Para Server Components y Server Actions del panel: redirige al login si no hay sesión válida. */
export async function requireAdmin(): Promise<User> {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
  return user;
}
