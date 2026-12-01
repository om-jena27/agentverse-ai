import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const reqId = `auth-${Math.random().toString(36).substr(2, 9)}`;
  
  try {
    const supabase = await createClient();
    


    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return Response.json({ requestId: reqId, success: true, user: null });
    }

    // Retrieve public profile details
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    const fullName = user.user_metadata?.full_name || user.user_metadata?.name || "Operator";
    const avatarUrl = user.user_metadata?.avatar_url || `https://avatar.vercel.sh/${user.email}`;
    const organization = user.user_metadata?.organization || "Independent Operator";

    if (profile) {
      if (profile.full_name !== fullName || profile.avatar_url !== avatarUrl) {
        await supabase
          .from("profiles")
          .update({ full_name: fullName, avatar_url: avatarUrl })
          .eq("id", user.id);
      }
    } else {
      await supabase
        .from("profiles")
        .insert({ id: user.id, full_name: fullName, avatar_url: avatarUrl });
    }

    return Response.json({
      requestId: reqId,
      success: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: fullName,
        avatarUrl: avatarUrl,
        role: "Operator",
        organization: organization,
        createdAt: user.created_at
      }
    });

  } catch (err: any) {
    return Response.json(
      { requestId: reqId, success: false, error: { code: "AUTH_ERROR", message: err?.message || "Auth verify failed" } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const reqId = `auth-${Math.random().toString(36).substr(2, 9)}`;
  
  try {
    const body = await request.json();
    const { action, email, password, fullName } = body;

    const supabase = await createClient();


    if (action === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            avatar_url: `https://avatar.vercel.sh/${email}`
          }
        }
      });
      if (error) throw error;
      return Response.json({ requestId: reqId, success: true, user: data.user });
    }

    if (action === "login") {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return Response.json({ requestId: reqId, success: true, user: data.user });
    }

    if (action === "logout") {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return Response.json({ requestId: reqId, success: true, message: "Signout complete" });
    }

    return Response.json(
      { requestId: reqId, success: false, error: { code: "INVALID_ACTION", message: "Unsupported auth action." } },
      { status: 400 }
    );

  } catch (err: any) {
    return Response.json(
      { requestId: reqId, success: false, error: { code: "AUTH_ACTION_FAILED", message: err?.message || "Action failed" } },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const reqId = `auth-${Math.random().toString(36).substr(2, 9)}`;
  
  try {
    const body = await request.json();
    const { fullName, avatarUrl, organization } = body;

    const supabase = await createClient();


    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return Response.json({ requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Auth session required" } }, { status: 401 });
    }

    // Sync database profiles details
    await supabase
      .from("profiles")
      .update({
        full_name: fullName,
        avatar_url: avatarUrl
      })
      .eq("id", user.id);

    // Sync auth user metadata attributes (stores organization too)
    const { error } = await supabase.auth.updateUser({
      data: {
        full_name: fullName,
        avatar_url: avatarUrl,
        organization: organization
      }
    });

    if (error) throw error;

    return Response.json({ requestId: reqId, success: true, message: "Operator profile updated successfully" });

  } catch (err: any) {
    return Response.json(
      { requestId: reqId, success: false, error: { code: "PROFILE_UPDATE_FAILED", message: err?.message } },
      { status: 500 }
    );
  }
}
