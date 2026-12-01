import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        // Successfully authenticated
        return NextResponse.redirect(`${origin}${next}`);
      }
      console.error("[Auth Callback Route] Exchange error:", error.message);
      return NextResponse.redirect(`${origin}/auth?error=${encodeURIComponent(error.message)}`);
    } catch (err: any) {
      console.error("[Auth Callback Route] Exception during exchange:", err.message);
      return NextResponse.redirect(`${origin}/auth?error=${encodeURIComponent(err.message || "Failed to exchange authorization code")}`);
    }
  }

  // Fallback if no code is present
  const errorMsg = searchParams.get("error_description") || searchParams.get("error") || "Authentication failed";
  return NextResponse.redirect(`${origin}/auth?error=${encodeURIComponent(errorMsg)}`);
}
