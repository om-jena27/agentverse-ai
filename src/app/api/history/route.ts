import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const reqId = `hist-${Math.random().toString(36).substr(2, 9)}`;
  const searchParams = request.nextUrl.searchParams;
  const sessionId = searchParams.get("sessionId");

  try {
    const supabase = await createClient();


    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return Response.json({ requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Session invalid" } }, { status: 401 });
    }

    if (sessionId) {
      // Fetch details & messages for a specific session
      const { data: session, error: err1 } = await supabase
        .from("conversations")
        .select("*")
        .eq("id", sessionId)
        .eq("user_id", user.id)
        .single();

      if (err1) throw err1;

      const { data: messages, error: err2 } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", sessionId)
        .order("created_at", { ascending: true });

      if (err2) throw err2;

      return Response.json({
        requestId: reqId,
        success: true,
        session: {
          ...session,
          messages: messages.map(m => ({
            id: m.id,
            role: m.role,
            content: m.content,
            timestamp: m.created_at,
            tokensUsed: m.tokens_used,
            latencyMs: m.latency_ms
          }))
        }
      });
    }

    // List all sessions for user
    const { data: conversations, error } = await supabase
      .from("conversations")
      .select("*")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });

    if (error) throw error;

    // Load messages for each conversation to return complete structures
    const fullSessions = await Promise.all(
      conversations.map(async (c) => {
        const { data: msgs } = await supabase
          .from("messages")
          .select("*")
          .eq("conversation_id", c.id)
          .order("created_at", { ascending: true });
        
        return {
          id: c.id,
          title: c.title,
          agentId: c.agent_id,
          pinned: c.pinned,
          archived: c.archived,
          updatedAt: c.updated_at,
          model: c.model,
          provider: c.provider,
          messages: (msgs || []).map(m => ({
            id: m.id,
            role: m.role,
            content: m.content,
            timestamp: m.created_at,
            tokensUsed: m.tokens_used,
            latencyMs: m.latency_ms
          }))
        };
      })
    );

    return Response.json({ requestId: reqId, success: true, sessions: fullSessions });

  } catch (err: any) {
    return Response.json({ requestId: reqId, success: false, error: { code: "FETCH_HISTORY_FAILED", message: err?.message } }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const reqId = `hist-${Math.random().toString(36).substr(2, 9)}`;

  try {
    const body = await request.json();
    const { session } = body;

    if (!session) {
      return Response.json({ requestId: reqId, success: false, error: { code: "MISSING_DATA", message: "Session config data required" } }, { status: 400 });
    }



    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return Response.json({ requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Session invalid" } }, { status: 401 });
    }

    // Upsert conversation details
    const { error: err1 } = await supabase
      .from("conversations")
      .upsert({
        id: session.id,
        user_id: user.id,
        title: session.title,
        agent_id: session.agentId,
        pinned: session.pinned,
        archived: session.archived || false,
        model: session.model || null,
        provider: session.provider || null,
        updated_at: new Date().toISOString()
      });

    if (err1) throw err1;

    // Save messages sequentially
    if (session.messages && session.messages.length > 0) {
      const messagesToUpsert = session.messages.map((m: any) => ({
        id: m.id,
        conversation_id: session.id,
        role: m.role,
        content: m.content,
        tokens_used: m.tokensUsed || null,
        latency_ms: m.latencyMs || null,
        created_at: m.timestamp || new Date().toISOString()
      }));

      const { error: err2 } = await supabase
        .from("messages")
        .upsert(messagesToUpsert);

      if (err2) throw err2;
    }

    return Response.json({ requestId: reqId, success: true, message: "Chat session saved successfully" });

  } catch (err: any) {
    return Response.json({ requestId: reqId, success: false, error: { code: "SAVE_HISTORY_FAILED", message: err?.message } }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const reqId = `hist-${Math.random().toString(36).substr(2, 9)}`;
  const searchParams = request.nextUrl.searchParams;
  const id = searchParams.get("id");

  if (!id) {
    return Response.json({ requestId: reqId, success: false, error: { code: "MISSING_ID", message: "ID is required" } }, { status: 400 });
  }

  try {


    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return Response.json({ requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Session expired" } }, { status: 401 });
    }

    const { error } = await supabase
      .from("conversations")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) throw error;
    return Response.json({ requestId: reqId, success: true, message: "Chat session deleted successfully" });

  } catch (err: any) {
    return Response.json({ requestId: reqId, success: false, error: { code: "DELETE_FAILED", message: err?.message } }, { status: 500 });
  }
}
