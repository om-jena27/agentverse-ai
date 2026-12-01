import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || url.includes("placeholder") || url === "") {
    throw new Error("CRITICAL STARTUP ERROR: NEXT_PUBLIC_SUPABASE_URL is missing. Please configure it in your .env.local file.");
  }
  if (!anonKey || anonKey.includes("placeholder") || anonKey === "") {
    throw new Error("CRITICAL STARTUP ERROR: NEXT_PUBLIC_SUPABASE_ANON_KEY is missing. Please configure it in your .env.local file.");
  }

  return createBrowserClient(url, anonKey);
}
