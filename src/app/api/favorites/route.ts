import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const reqId = `fav-${Math.random().toString(36).substr(2, 9)}`;
  
  try {
    const supabase = await createClient();


    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return Response.json({ requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Session expired" } }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("favorites")
      .select("agent_id")
      .eq("user_id", user.id);

    if (error) throw error;
    return Response.json({ requestId: reqId, success: true, favorites: data.map(f => f.agent_id) });

  } catch (err: any) {
    return Response.json({ requestId: reqId, success: false, error: { code: "FETCH_FAVORITES_FAILED", message: err?.message } }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const reqId = `fav-${Math.random().toString(36).substr(2, 9)}`;
  
  try {
    const body = await request.json();
    const { agentId } = body;

    if (!agentId) {
      return Response.json({ requestId: reqId, success: false, error: { code: "MISSING_DATA", message: "Agent ID required" } }, { status: 400 });
    }



    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return Response.json({ requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Session expired" } }, { status: 401 });
    }

    // Check if favorite exists
    const { data: existing } = await supabase
      .from("favorites")
      .select("id")
      .eq("user_id", user.id)
      .eq("agent_id", agentId)
      .single();

    if (existing) {
      // Remove favorite
      const { error } = await supabase
        .from("favorites")
        .delete()
        .eq("id", existing.id);

      if (error) throw error;
      return Response.json({ requestId: reqId, success: true, action: "removed" });
    } else {
      // Add favorite
      const { error } = await supabase
        .from("favorites")
        .insert({
          user_id: user.id,
          agent_id: agentId
        });

      if (error) throw error;
      return Response.json({ requestId: reqId, success: true, action: "added" });
    }

  } catch (err: any) {
    return Response.json({ requestId: reqId, success: false, error: { code: "TOGGLE_FAVORITE_FAILED", message: err?.message } }, { status: 500 });
  }
}
