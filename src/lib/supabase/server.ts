import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || url.includes("placeholder") || url === "") {
    throw new Error("CRITICAL STARTUP ERROR: NEXT_PUBLIC_SUPABASE_URL is missing. Please configure it in your .env.local file.");
  }
  if (!anonKey || anonKey.includes("placeholder") || anonKey === "") {
    throw new Error("CRITICAL STARTUP ERROR: NEXT_PUBLIC_SUPABASE_ANON_KEY is missing. Please configure it in your .env.local file.");
  }

  return createServerClient(
    url,
    anonKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if there is middleware refreshing user sessions.
          }
        },
      },
    }
  );
}
