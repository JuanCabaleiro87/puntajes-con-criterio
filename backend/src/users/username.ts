/** El nombre de usuario se guarda y se busca siempre en minúsculas: la unicidad no distingue mayúsculas. */
export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}
