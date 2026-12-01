export interface AIModel {
  id: string;
  name: string;
  provider: "openai" | "gemini" | "claude" | "deepseek" | "groq" | "xai";
}

export const SUPPORTED_MODELS: AIModel[] = [
  { id: "gpt-4o", name: "GPT-4o (Default)", provider: "openai" },
  { id: "gpt-4o-mini", name: "GPT-4o-mini (Light)", provider: "openai" }
];

export function getRecommendedModelForAgent(agentId: string): AIModel {
  const norm = (agentId || "").replace(/_/g, "-");
  
  // Recommend GPT-4o-mini for lightweight tasks
  if (
    norm.includes("caption") || 
    norm.includes("thumbnail") || 
    norm.includes("travel") || 
    norm.includes("caption")
  ) {
    return SUPPORTED_MODELS[1]; // GPT-4o-mini
  }

  // Default recommendation for everything else
  return SUPPORTED_MODELS[0]; // GPT-4o
}
