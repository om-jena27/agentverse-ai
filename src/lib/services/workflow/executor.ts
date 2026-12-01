import { Workflow, WorkflowStep } from "@/lib/services/db";
import { AGENT_REGISTRY } from "@/config/agents";
import { ProviderRegistry } from "@/lib/services/llm";

export class WorkflowExecutor {
  static async run(
    workflow: Workflow,
    onLog: (msg: string) => void,
    onStepComplete: (stepId: string, output: string, metrics: { durationMs: number; tokensUsed: number; provider: string; model: string }) => void,
    apiKeys?: Record<string, string>,
    signal?: AbortSignal
  ): Promise<Workflow> {
    const steps = [...workflow.steps];
    let currentInput = steps[0]?.input || "";
    const startTimeStr = new Date().toLocaleTimeString();
    onLog(`[${startTimeStr}] Booting execution pipeline: "${workflow.name}" (${steps.length} nodes total)`);

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];

      // Check for AbortSignal cancellation
      if (signal?.aborted) {
        onLog(`[${new Date().toLocaleTimeString()}] Pipeline execution stopped by user signal.`);
        throw new Error("Workflow aborted by user operator");
      }

      // Skip completed steps if resuming
      if (step.status === "completed" && step.output) {
        onLog(`[${new Date().toLocaleTimeString()}] Step ${i + 1}/${steps.length} [${step.name}] already completed. Reusing previous output.`);
        currentInput = step.output;
        continue;
      }

      const agent = AGENT_REGISTRY.find((a) => a.id === step.agentId) || {
        id: step.agentId || "custom",
        name: step.name || "AI Agent",
        systemPrompt: "You are a helpful AI assistant in an automated pipeline.",
        modelProvider: "OpenAI" as any,
        temperature: 0.7,
        maxTokens: 2000
      };

      const selectedProvider = "openai";
      const selectedModel = step.model && step.model.includes("gpt") ? step.model : "gpt-4o-mini";
      const systemPrompt = step.systemPrompt || step.promptOverride || agent.systemPrompt || "";
      const temperature = step.temperature ?? agent.temperature ?? 0.7;
      const maxTokens = step.maxTokens ?? agent.maxTokens ?? 2000;

      onLog(`[${new Date().toLocaleTimeString()}] Step ${i + 1}/${steps.length} [${step.name}] starting (Provider: ${selectedProvider.toUpperCase()}${selectedModel ? ` / ${selectedModel}` : ""})...`);
      
      step.status = "running";
      step.input = currentInput;

      try {
        const promptText = systemPrompt 
          ? `${systemPrompt}\n\n[INPUT DATA FROM PREVIOUS STEP]:\n${currentInput}`
          : currentInput;

        const start = Date.now();
        const response = await ProviderRegistry.completeWithFailover(
          promptText,
          {
            model: selectedModel || selectedProvider,
            temperature,
            maxTokens,
            apiKeys
          },
          selectedProvider
        );
        const duration = Date.now() - start;

        step.status = "completed";
        step.output = response.content;
        step.executionTimeMs = duration;
        step.tokensUsed = response.tokensUsed;
        step.providerUsed = response.providerUsed || selectedProvider;
        step.modelUsed = selectedModel || "default";

        const durationSec = (duration / 1000).toFixed(1);
        onLog(`[${new Date().toLocaleTimeString()}] Step ${i + 1}/${steps.length} [${step.name}] completed (${durationSec}s, ${response.tokensUsed} tokens)`);
        
        onStepComplete(step.id, response.content, {
          durationMs: duration,
          tokensUsed: response.tokensUsed,
          provider: step.providerUsed,
          model: step.modelUsed
        });

        // Pass output as input to the next node in line
        currentInput = response.content;

      } catch (err: any) {
        step.status = "failed";
        const errorMsg = err?.message || "Execution exception occurred";
        onLog(`[${new Date().toLocaleTimeString()}] [ERROR] Step ${i + 1}/${steps.length} [${step.name}] failed: ${errorMsg}`);
        throw new Error(`Step ${i + 1} (${step.name}) failed: ${errorMsg}`);
      }
    }

    onLog(`[${new Date().toLocaleTimeString()}] Pipeline completed all ${steps.length} steps successfully!`);
    return { ...workflow, steps };
  }
}

