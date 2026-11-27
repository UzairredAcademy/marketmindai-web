import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Supabase client for server components, server actions and route handlers.
// It acts as the signed-in person, so row level security applies.
export function createClient() {
  const store = cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return store.getAll();
        },
        setAll(list) {
          try {
            list.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // Called from a server component, where cookies are read only. The middleware refreshes them.
          }
        },
      },
    }
  );
}
