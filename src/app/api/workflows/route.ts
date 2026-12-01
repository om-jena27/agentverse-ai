import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { WorkflowExecutor } from "@/lib/services/workflow/executor";
import { Workflow } from "@/lib/services/db";
import { decrypt } from "@/lib/security/encryption";

export async function GET(request: NextRequest) {
  const reqId = `flow-${Math.random().toString(36).substr(2, 9)}`;
  const searchParams = request.nextUrl.searchParams;
  const id = searchParams.get("id");

  try {
    const supabase = await createClient();


    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return Response.json({ requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Auth session expired" } }, { status: 401 });
    }

    let query = supabase.from("workflows").select("*").eq("user_id", user.id);
    if (id) {
      query = query.eq("id", id);
    }

    const { data, error } = await query;
    if (error) throw error;

    return Response.json({ requestId: reqId, success: true, workflows: data });

  } catch (err: any) {
    return Response.json(
      { requestId: reqId, success: false, error: { code: "FETCH_FAILED", message: err?.message } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const reqId = `flow-${Math.random().toString(36).substr(2, 9)}`;
  
  try {
    const body = await request.json();
    const { action = "save", workflow } = body;

    if (!workflow) {
      return Response.json(
        { requestId: reqId, success: false, error: { code: "MISSING_DATA", message: "Workflow configuration data required" } },
        { status: 400 }
      );
    }

    if (action === "run") {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return Response.json({ requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Session invalid" } }, { status: 401 });
      }

      // Retrieve and decrypt user BYOK API Keys
      const decryptedKeys: Record<string, string> = {};
      try {
        const { data: settings } = await supabase
          .from("user_settings")
          .select("api_keys")
          .eq("user_id", user.id)
          .single();
        
        if (settings?.api_keys) {
          const providers = ["openai"];
          providers.forEach((prov) => {
            const encryptedKey = settings.api_keys[prov];
            if (encryptedKey) {
              const decrypted = decrypt(encryptedKey);
              if (decrypted) {
                decryptedKeys[prov] = decrypted;
              }
            }
          });
        }
      } catch (err) {
        console.warn("[API Workflows] Failed to fetch settings API keys:", err);
      }

      const logsList: string[] = [];
      const onLog = (msg: string) => logsList.push(msg);
      const onStepComplete = (stepId: string, output: string, metrics: any) => {
        // Log step metrics
        logsList.push(`[SYSTEM] Step ${stepId} cached metrics: ${metrics.durationMs}ms`);
      };

      // Run pipeline step-by-step
      const resultWorkflow = await WorkflowExecutor.run(workflow, onLog, onStepComplete, decryptedKeys);
      
      return Response.json({
        requestId: reqId,
        success: true,
        workflow: resultWorkflow,
        logs: logsList
      });
    }



    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return Response.json({ requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Session invalid" } }, { status: 401 });
    }

    // Upsert database record
    const { data, error } = await supabase
      .from("workflows")
      .upsert({
        id: workflow.id,
        user_id: user.id,
        name: workflow.name,
        description: workflow.description,
        steps: workflow.steps,
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;
    return Response.json({ requestId: reqId, success: true, workflow: data });

  } catch (err: any) {
    return Response.json(
      { requestId: reqId, success: false, error: { code: "OPERATION_FAILED", message: err?.message } },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const reqId = `flow-${Math.random().toString(36).substr(2, 9)}`;
  const searchParams = request.nextUrl.searchParams;
  const id = searchParams.get("id");

  if (!id) {
    return Response.json({ requestId: reqId, success: false, error: { code: "MISSING_ID", message: "ID is required" } }, { status: 400 });
  }

  try {


    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return Response.json({ requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Invalid session" } }, { status: 401 });
    }

    const { error } = await supabase
      .from("workflows")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) throw error;
    return Response.json({ requestId: reqId, success: true, message: "Pipeline deleted successfully" });

  } catch (err: any) {
    return Response.json(
      { requestId: reqId, success: false, error: { code: "DELETE_FAILED", message: err?.message } },
      { status: 500 }
    );
  }
}
