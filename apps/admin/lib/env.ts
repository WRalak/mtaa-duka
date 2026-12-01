/** Read lazily so `next build` works without secrets; a missing value fails when actually used. */
function need(name: string, value: string | undefined): string {
  if (!value) throw new Error(`${name} is not set (see infra/env/admin.env.example)`);
  return value;
}
export const supabaseUrl = () => need('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL);
export const supabaseAnonKey = () => need('NEXT_PUBLIC_SUPABASE_ANON_KEY', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const apiUrl = () => need('API_URL', process.env.API_URL);
