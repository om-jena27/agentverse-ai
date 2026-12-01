import { NextRequest } from "next/server";
import { ProviderRegistry } from "@/lib/services/llm";

export async function GET(request: NextRequest) {
  const reqId = `prov-${Math.random().toString(36).substr(2, 9)}`;

  try {
    const providers = ProviderRegistry.getAllProviders();
    
    // Check which provider environment keys are actually loaded on the server
    const checkKeyLoaded = (id: string) => {
      const keysMap: Record<string, string | undefined> = {
        openai: process.env.OPENAI_API_KEY || process.env.NEXT_PUBLIC_OPENAI_API_KEY,
        gemini: process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY,
        claude: process.env.ANTHROPIC_API_KEY || process.env.NEXT_PUBLIC_ANTHROPIC_API_KEY,
        deepseek: process.env.DEEPSEEK_API_KEY || process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY,
        groq: process.env.GROQ_API_KEY || process.env.NEXT_PUBLIC_GROQ_API_KEY
      };
      
      const key = keysMap[id.toLowerCase()];
      return !!key && !key.includes("placeholder");
    };

    const statusList = providers.map(p => ({
      id: p.id,
      name: p.name,
      active: true,
      hasServerKey: checkKeyLoaded(p.id),
      sandboxFallback: !checkKeyLoaded(p.id)
    }));

    return Response.json({
      requestId: reqId,
      success: true,
      providers: statusList,
      diagnosticMode: statusList.every(s => s.sandboxFallback) ? "sandbox-simulation" : "production-ready"
    });

  } catch (err: any) {
    return Response.json(
      { requestId: reqId, success: false, error: { code: "DIAGNOSTICS_FAILED", message: err?.message } },
      { status: 500 }
    );
  }
}
