/** Lista blanca opcional: ADMIN_EMAILS="a@x.com,b@y.com". Vacía = cualquier usuario autenticado. */
export function isAllowedAdmin(email: string | undefined | null): boolean {
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (list.length === 0) return true;
  return !!email && list.includes(email.toLowerCase());
}
