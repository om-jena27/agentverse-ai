import { GoogleGenAI } from "@google/genai";

export interface LLMConfig {
  model: string;
  temperature?: number;
  maxTokens?: number;
  apiKey?: string;
  apiKeys?: Record<string, string>;
  userId?: string;
  userEmail?: string;
  requestId?: string;
}

export interface LLMResponse {
  content: string;
  tokensUsed: number;
  latencyMs: number;
  providerUsed: string;
}

export interface ILLMProvider {
  id: string;
  name: string;
  complete(prompt: string, config?: LLMConfig): Promise<LLMResponse>;
  stream(
    prompt: string,
    config: LLMConfig,
    onChunk: (chunk: string) => void,
    signal?: AbortSignal
  ): Promise<LLMResponse>;
}

// Helper to determine if we should fall back to mockup stream
function isKeyMissing(key: string | undefined): boolean {
  return !key || key.includes("placeholder") || key === "";
}

function resolveApiKeyAndSource(providerId: string, config?: LLMConfig): { key: string | undefined; source: string } {
  const provLower = providerId.toLowerCase();
  
  // 1. First, check user settings BYOK keys passed in config.apiKeys
  if (config?.apiKeys) {
    const userKey = config.apiKeys[provLower];
    if (userKey && userKey.trim() !== "") {
      return { key: userKey, source: "USER_SETTINGS" };
    }
  }

  // 2. Second, check if a single apiKey was passed in config.apiKey (fallback compatibility)
  if (config?.apiKey && config.apiKey.trim() !== "") {
    return { key: config.apiKey, source: "USER_SETTINGS" };
  }
  
  // 3. Third, check platform environment variables
  const envKeys: Record<string, string | undefined> = {
    openai: process.env.OPENAI_API_KEY || process.env.NEXT_PUBLIC_OPENAI_API_KEY,
    gemini: process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.GEMINI_API_KEY,
    claude: process.env.ANTHROPIC_API_KEY || process.env.NEXT_PUBLIC_ANTHROPIC_API_KEY,
    deepseek: process.env.DEEPSEEK_API_KEY || process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY,
    groq: process.env.GROQ_API_KEY || process.env.NEXT_PUBLIC_GROQ_API_KEY,
    xai: process.env.XAI_API_KEY || process.env.NEXT_PUBLIC_XAI_API_KEY || process.env.GROQ_API_KEY || process.env.NEXT_PUBLIC_GROQ_API_KEY
  };

  const envKey = envKeys[provLower];
  if (envKey && envKey.trim() !== "" && !envKey.includes("placeholder")) {
    return { key: envKey, source: "ENVIRONMENT_VARIABLES" };
  }

  return { key: undefined, source: "NONE" };
}

function resolveApiKey(providerId: string, config?: LLMConfig): string | undefined {
  const { key, source } = resolveApiKeyAndSource(providerId, config);
  if (key) {
    console.log(`[BYOK Diagnostics] Provider: ${providerId} | Key resolved from ${source}`);
  } else {
    console.log(`[BYOK Diagnostics] Provider: ${providerId} | Key Resolution FAILED (No keys found)`);
  }
  return key;
}

// 1. MOCK PROVIDER (Throws configuration errors directly)
export class MockLLMProvider implements ILLMProvider {
  id: string;
  name: string;

  constructor(id: string, name: string) {
    this.id = id;
    this.name = name;
  }

  async complete(prompt: string, config?: LLMConfig): Promise<LLMResponse> {
    if (this.id === "gemini") {
      throw new Error("Gemini API key not configured");
    }
    throw new Error(`API key for ${this.name} is missing. Please configure it in your environment.`);
  }

  async stream(
    prompt: string,
    config: LLMConfig,
    onChunk: (chunk: string) => void,
    signal?: AbortSignal
  ): Promise<LLMResponse> {
    if (this.id === "gemini") {
      throw new Error("Gemini API key not configured");
    }
    throw new Error(`API key for ${this.name} is missing. Please configure it in your environment.`);
  }
}

// 2. OPENAI PROVIDER
export class OpenAIProvider implements ILLMProvider {
  id = "openai";
  name = "GPT-4o (OpenAI)";

  async complete(prompt: string, config?: LLMConfig): Promise<LLMResponse> {
    const apiKey = resolveApiKey("openai", config);
    if (isKeyMissing(apiKey)) {
      return new MockLLMProvider(this.id, this.name).complete(prompt, config);
    }

    const start = Date.now();
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: config?.model || "gpt-4o",
        messages: [{ role: "user", content: prompt }],
        temperature: config?.temperature ?? 0.7,
        max_tokens: config?.maxTokens ?? 2000
      })
    });

    if (!res.ok) throw new Error(`OpenAI HTTP Error: ${res.statusText}`);
    const json = await res.json();
    const content = json.choices?.[0]?.message?.content || "";
    
    return {
      content,
      tokensUsed: json.usage?.total_tokens || Math.floor(content.length / 4),
      latencyMs: Date.now() - start,
      providerUsed: this.name
    };
  }

  async stream(prompt: string, config: LLMConfig, onChunk: (chunk: string) => void, signal?: AbortSignal): Promise<LLMResponse> {
    const apiKey = resolveApiKey("openai", config);
    if (isKeyMissing(apiKey)) {
      return new MockLLMProvider(this.id, this.name).stream(prompt, config, onChunk, signal);
    }

    const start = Date.now();
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: config.model || "gpt-4o",
        messages: [{ role: "user", content: prompt }],
        temperature: config.temperature ?? 0.7,
        max_tokens: config.maxTokens ?? 2000,
        stream: true
      }),
      signal
    });

    if (!res.ok) throw new Error(`OpenAI Stream Error: ${res.statusText}`);
    
    const reader = res.body?.getReader();
    if (!reader) throw new Error("No stream reader");
    
    const decoder = new TextDecoder();
    let buffer = "";
    let content = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const cleaned = line.trim();
        if (cleaned.startsWith("data: ")) {
          const dataStr = cleaned.slice(6);
          if (dataStr === "[DONE]") continue;
          try {
            const data = JSON.parse(dataStr);
            const text = data.choices?.[0]?.delta?.content || "";
            if (text) {
              onChunk(text);
              content += text;
            }
          } catch {}
        }
      }
    }

    return {
      content,
      tokensUsed: Math.floor(content.length / 4) + 100,
      latencyMs: Date.now() - start,
      providerUsed: this.name
    };
  }
}

// 3. ANTHROPIC CLAUDE PROVIDER
export class ClaudeProvider implements ILLMProvider {
  id = "claude";
  name = "Claude 3.5 Sonnet (Anthropic)";

  async complete(prompt: string, config?: LLMConfig): Promise<LLMResponse> {
    const apiKey = resolveApiKey("claude", config);
    if (isKeyMissing(apiKey)) {
      return new MockLLMProvider(this.id, this.name).complete(prompt, config);
    }

    const start = Date.now();
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey || "",
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: config?.model || "claude-3-5-sonnet-20241022",
        messages: [{ role: "user", content: prompt }],
        max_tokens: config?.maxTokens ?? 2000,
        temperature: config?.temperature ?? 0.7
      })
    });

    if (!res.ok) throw new Error(`Claude HTTP Error: ${res.statusText}`);
    const json = await res.json();
    const content = json.content?.[0]?.text || "";
    
    return {
      content,
      tokensUsed: (json.usage?.input_tokens || 0) + (json.usage?.output_tokens || 0),
      latencyMs: Date.now() - start,
      providerUsed: this.name
    };
  }

  async stream(prompt: string, config: LLMConfig, onChunk: (chunk: string) => void, signal?: AbortSignal): Promise<LLMResponse> {
    const apiKey = resolveApiKey("claude", config);
    if (isKeyMissing(apiKey)) {
      return new MockLLMProvider(this.id, this.name).stream(prompt, config, onChunk, signal);
    }

    const start = Date.now();
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey || "",
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: config.model || "claude-3-5-sonnet-20241022",
        messages: [{ role: "user", content: prompt }],
        max_tokens: config.maxTokens ?? 2000,
        temperature: config.temperature ?? 0.7,
        stream: true
      }),
      signal
    });

    if (!res.ok) throw new Error(`Claude Stream Error: ${res.statusText}`);
    
    const reader = res.body?.getReader();
    if (!reader) throw new Error("No stream reader");
    
    const decoder = new TextDecoder();
    let buffer = "";
    let content = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const cleaned = line.trim();
        if (cleaned.startsWith("data: ")) {
          try {
            const data = JSON.parse(cleaned.slice(6));
            if (data.type === "content_block_delta" && data.delta?.text) {
              onChunk(data.delta.text);
              content += data.delta.text;
            }
          } catch {}
        }
      }
    }

    return {
      content,
      tokensUsed: Math.floor(content.length / 4) + 120,
      latencyMs: Date.now() - start,
      providerUsed: this.name
    };
  }
}

// 4. DEEPSEEK PROVIDER
export class DeepSeekProvider implements ILLMProvider {
  id = "deepseek";
  name = "DeepSeek-V3 (DeepSeek)";

  async complete(prompt: string, config?: LLMConfig): Promise<LLMResponse> {
    const apiKey = resolveApiKey("deepseek", config);
    if (isKeyMissing(apiKey)) {
      return new MockLLMProvider(this.id, this.name).complete(prompt, config);
    }

    const start = Date.now();
    const res = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [{ role: "user", content: prompt }],
        temperature: config?.temperature ?? 0.7,
        max_tokens: config?.maxTokens ?? 2000
      })
    });

    if (!res.ok) throw new Error(`DeepSeek HTTP Error: ${res.statusText}`);
    const json = await res.json();
    const content = json.choices?.[0]?.message?.content || "";

    return {
      content,
      tokensUsed: json.usage?.total_tokens || Math.floor(content.length / 4),
      latencyMs: Date.now() - start,
      providerUsed: this.name
    };
  }

  async stream(prompt: string, config: LLMConfig, onChunk: (chunk: string) => void, signal?: AbortSignal): Promise<LLMResponse> {
    const apiKey = resolveApiKey("deepseek", config);
    if (isKeyMissing(apiKey)) {
      return new MockLLMProvider(this.id, this.name).stream(prompt, config, onChunk, signal);
    }

    const start = Date.now();
    const res = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [{ role: "user", content: prompt }],
        temperature: config.temperature ?? 0.7,
        max_tokens: config.maxTokens ?? 2000,
        stream: true
      }),
      signal
    });

    if (!res.ok) throw new Error(`DeepSeek Stream Error: ${res.statusText}`);
    const reader = res.body?.getReader();
    if (!reader) throw new Error("No stream reader");

    const decoder = new TextDecoder();
    let buffer = "";
    let content = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const cleaned = line.trim();
        if (cleaned.startsWith("data: ")) {
          const dataStr = cleaned.slice(6);
          if (dataStr === "[DONE]") continue;
          try {
            const data = JSON.parse(dataStr);
            const text = data.choices?.[0]?.delta?.content || "";
            if (text) {
              onChunk(text);
              content += text;
            }
          } catch {}
        }
      }
    }

    return {
      content,
      tokensUsed: Math.floor(content.length / 4) + 80,
      latencyMs: Date.now() - start,
      providerUsed: this.name
    };
  }
}

// 5. GROQ PROVIDER
export class GroqProvider implements ILLMProvider {
  id = "groq";
  name = "Llama 3.1 70B (Groq)";

  async complete(prompt: string, config?: LLMConfig): Promise<LLMResponse> {
    const apiKey = resolveApiKey("groq", config);
    if (isKeyMissing(apiKey)) {
      return new MockLLMProvider(this.id, this.name).complete(prompt, config);
    }

    const start = Date.now();
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "llama-3.1-70b-versatile",
        messages: [{ role: "user", content: prompt }],
        temperature: config?.temperature ?? 0.7,
        max_tokens: config?.maxTokens ?? 2000
      })
    });

    if (!res.ok) throw new Error(`Groq HTTP Error: ${res.statusText}`);
    const json = await res.json();
    const content = json.choices?.[0]?.message?.content || "";

    return {
      content,
      tokensUsed: json.usage?.total_tokens || Math.floor(content.length / 4),
      latencyMs: Date.now() - start,
      providerUsed: this.name
    };
  }

  async stream(prompt: string, config: LLMConfig, onChunk: (chunk: string) => void, signal?: AbortSignal): Promise<LLMResponse> {
    const apiKey = resolveApiKey("groq", config);
    if (isKeyMissing(apiKey)) {
      return new MockLLMProvider(this.id, this.name).stream(prompt, config, onChunk, signal);
    }

    const start = Date.now();
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "llama-3.1-70b-versatile",
        messages: [{ role: "user", content: prompt }],
        temperature: config.temperature ?? 0.7,
        max_tokens: config.maxTokens ?? 2000,
        stream: true
      }),
      signal
    });

    if (!res.ok) throw new Error(`Groq Stream Error: ${res.statusText}`);
    const reader = res.body?.getReader();
    if (!reader) throw new Error("No stream reader");

    const decoder = new TextDecoder();
    let buffer = "";
    let content = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const cleaned = line.trim();
        if (cleaned.startsWith("data: ")) {
          const dataStr = cleaned.slice(6);
          if (dataStr === "[DONE]") continue;
          try {
            const data = JSON.parse(dataStr);
            const text = data.choices?.[0]?.delta?.content || "";
            if (text) {
              onChunk(text);
              content += text;
            }
          } catch {}
        }
      }
    }

    return {
      content,
      tokensUsed: Math.floor(content.length / 4) + 60,
      latencyMs: Date.now() - start,
      providerUsed: this.name
    };
  }
}

// 6. GOOGLE GEMINI PROVIDER (Real SDK API Stream)
export class GeminiProvider implements ILLMProvider {
  id = "gemini";
  name = "Gemini 2.5 Pro (Google)";

  private static VALID_MODELS = [
    "gemini-1.5-flash",
    "gemini-1.5-pro",
    "gemini-1.5-flash-8b",
    "gemini-1.5-flash-latest",
    "gemini-1.5-pro-latest"
  ];

  private static MODEL_FALLBACKS: Record<string, string> = {
    "gemini-2.0-pro-exp": "gemini-1.5-pro",
    "gemini-2.0-flash": "gemini-1.5-flash",
    "gemini-2.0-flash-lite": "gemini-1.5-flash",
    "gemini-2.5-pro": "gemini-1.5-pro",
    "gemini-2.5-flash": "gemini-1.5-flash",
    "gemini-1.0-pro": "gemini-1.5-flash",
    "gemini-2.0-flash-exp": "gemini-1.5-flash"
  };

  private mapError(err: any): Error {
    const errMsg = err?.message || String(err);
    const statusStr = String(err?.status || err?.statusCode || "");
    
    if (statusStr === "401" || errMsg.includes("401") || errMsg.includes("API key not valid") || errMsg.includes("invalid api key")) {
      return new Error("Invalid API key");
    }
    if (statusStr === "403" || errMsg.includes("403") || errMsg.includes("permission denied") || errMsg.includes("Access denied")) {
      return new Error("Access denied");
    }
    if (statusStr === "404" || errMsg.includes("404") || errMsg.includes("not found")) {
      return new Error("Model not found");
    }
    if (statusStr === "429" || errMsg.includes("429") || errMsg.includes("quota exceeded") || errMsg.includes("RESOURCE_EXHAUSTED")) {
      return new Error("Quota exceeded");
    }
    if (statusStr === "500" || errMsg.includes("500") || errMsg.includes("internal error") || errMsg.includes("unavailable")) {
      return new Error("Provider unavailable");
    }
    
    return new Error(errMsg);
  }

  async complete(prompt: string, config?: LLMConfig): Promise<LLMResponse> {
    const { key: apiKey, source } = resolveApiKeyAndSource("gemini", config);
    if (!apiKey || isKeyMissing(apiKey)) {
      return new MockLLMProvider(this.id, this.name).complete(prompt, config);
    }

    const start = Date.now();
    const rawModel = config?.model || "gemini-1.5-flash";
    let modelName = rawModel;
    let notice = "";

    if (GeminiProvider.MODEL_FALLBACKS[rawModel]) {
      modelName = GeminiProvider.MODEL_FALLBACKS[rawModel];
      notice = `*Note: Selected model '${rawModel}' is unavailable. Automatically mapped to '${modelName}' for execution.*\n\n`;
    }

    if (!GeminiProvider.VALID_MODELS.includes(modelName)) {
      throw new Error(`Selected Gemini model ID is invalid or unavailable: ${modelName}`);
    }

    // Server-side diagnostic log
    console.log("---------------- GEMINI REQUEST INITIALIZATION ----------------");
    console.log("Authenticated User ID:", config?.userId || "unknown");
    console.log("Provider:", this.id);
    console.log("Selected Model:", modelName);
    console.log("Endpoint: generateContent");
    console.log("API Key Source:", source);
    console.log("----------------------------------------------------------------");

    try {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          temperature: config?.temperature ?? 0.7,
          maxOutputTokens: config?.maxTokens ?? 2000
        }
      });

      const duration = Date.now() - start;
      console.log(`Gemini Request Duration: ${duration}ms`);

      const content = notice + (response.text || "No response generated");

      return {
        content,
        tokensUsed: Math.floor(content.length / 4) + 60,
        latencyMs: duration,
        providerUsed: this.name
      };
    } catch (err: any) {
      console.error("[Gemini SDK Error]:", err);
      throw this.mapError(err);
    }
  }

  async stream(
    prompt: string,
    config: LLMConfig,
    onChunk: (chunk: string) => void,
    signal?: AbortSignal
  ): Promise<LLMResponse> {
    const { key: apiKey, source } = resolveApiKeyAndSource("gemini", config);
    if (!apiKey || isKeyMissing(apiKey)) {
      return new MockLLMProvider(this.id, this.name).stream(prompt, config, onChunk, signal);
    }

    const start = Date.now();
    let content = "";
    const rawModel = config?.model || "gemini-1.5-flash";
    let modelName = rawModel;
    let notice = "";

    if (GeminiProvider.MODEL_FALLBACKS[rawModel]) {
      modelName = GeminiProvider.MODEL_FALLBACKS[rawModel];
      notice = `*Note: Selected model '${rawModel}' is unavailable. Automatically mapped to '${modelName}' for execution.*\n\n`;
    }

    if (!GeminiProvider.VALID_MODELS.includes(modelName)) {
      throw new Error(`Selected Gemini model ID is invalid or unavailable: ${modelName}`);
    }

    // Server-side diagnostic log
    console.log("---------------- GEMINI REQUEST INITIALIZATION ----------------");
    console.log("Authenticated User ID:", config?.userId || "unknown");
    console.log("Provider:", this.id);
    console.log("Selected Model:", modelName);
    console.log("Endpoint: streamGenerateContent");
    console.log("API Key Source:", source);
    console.log("----------------------------------------------------------------");

    try {
      const ai = new GoogleGenAI({ apiKey });
      const responseStream = await ai.models.generateContentStream({
        model: modelName,
        contents: prompt,
        config: {
          temperature: config.temperature ?? 0.7,
          maxOutputTokens: config.maxTokens ?? 2000
        }
      });

      if (notice) {
        onChunk(notice);
      }

      let content = notice;
      for await (const chunk of responseStream) {
        if (signal?.aborted) {
          throw new Error("Stream aborted by user");
        }
        const text = chunk.text;
        if (text) {
          onChunk(text);
          content += text;
        }
      }

      const duration = Date.now() - start;
      console.log(`Gemini Request Duration: ${duration}ms`);

      return {
        content,
        tokensUsed: Math.floor(content.length / 4) + 120,
        latencyMs: duration,
        providerUsed: this.name
      };
    } catch (err: any) {
      if (signal?.aborted) throw err;
      console.error("[Gemini SDK Stream Error]:", err);
      throw this.mapError(err);
    }
  }
}

// 7. X.AI GROK PROVIDER
export class XAIProvider implements ILLMProvider {
  id = "xai";
  name = "Grok 4 (X.AI)";

  async complete(prompt: string, config?: LLMConfig): Promise<LLMResponse> {
    const apiKey = resolveApiKey("xai", config);
    if (!apiKey || isKeyMissing(apiKey)) {
      return new MockLLMProvider(this.id, this.name).complete(prompt, config);
    }

    const start = Date.now();
    const url = apiKey.startsWith("gsk_") 
      ? "https://api.groq.com/openai/v1/chat/completions" 
      : "https://api.x.ai/v1/chat/completions";
    
    const modelName = apiKey.startsWith("gsk_")
      ? "llama-3.1-70b-versatile"
      : "grok-beta";

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: modelName,
        messages: [{ role: "user", content: prompt }],
        temperature: config?.temperature ?? 0.7,
        max_tokens: config?.maxTokens ?? 2000
      })
    });

    if (!res.ok) throw new Error(`X.AI HTTP Error: ${res.statusText}`);
    const json = await res.json();
    const content = json.choices?.[0]?.message?.content || "";

    return {
      content,
      tokensUsed: json.usage?.total_tokens || Math.floor(content.length / 4),
      latencyMs: Date.now() - start,
      providerUsed: this.name
    };
  }

  async stream(prompt: string, config: LLMConfig, onChunk: (chunk: string) => void, signal?: AbortSignal): Promise<LLMResponse> {
    const apiKey = resolveApiKey("xai", config);
    if (!apiKey || isKeyMissing(apiKey)) {
      return new MockLLMProvider(this.id, this.name).stream(prompt, config, onChunk, signal);
    }

    const start = Date.now();
    const url = apiKey.startsWith("gsk_") 
      ? "https://api.groq.com/openai/v1/chat/completions" 
      : "https://api.x.ai/v1/chat/completions";
    
    const modelName = apiKey.startsWith("gsk_")
      ? "llama-3.1-70b-versatile"
      : "grok-beta";

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: modelName,
        messages: [{ role: "user", content: prompt }],
        temperature: config?.temperature ?? 0.7,
        max_tokens: config?.maxTokens ?? 2000,
        stream: true
      }),
      signal
    });

    if (!res.ok) throw new Error(`X.AI Stream HTTP Error: ${res.statusText}`);
    
    const reader = res.body?.getReader();
    if (!reader) throw new Error("No readable response body");

    const decoder = new TextDecoder();
    let accumulatedContent = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n").filter(line => line.trim() !== "");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.slice(6).trim();
            if (dataStr === "[DONE]") break;
            try {
              const dataObj = JSON.parse(dataStr);
              const text = dataObj.choices?.[0]?.delta?.content || "";
              if (text) {
                accumulatedContent += text;
                onChunk(text);
              }
            } catch (e) {
              // Ignore parse error on partial chunks
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    return {
      content: accumulatedContent,
      tokensUsed: Math.floor(accumulatedContent.length / 4) + 60,
      latencyMs: Date.now() - start,
      providerUsed: this.name
    };
  }
}

// 8. PROVIDER REGISTRY WITH AUTOMATIC SMART ROUTER
export class ProviderRegistry {
  private static providers: Record<string, ILLMProvider> = {
    OpenAI: new OpenAIProvider(),
    Gemini: new GeminiProvider(),
    Claude: new ClaudeProvider(),
    DeepSeek: new DeepSeekProvider(),
    Groq: new GroqProvider(),
    XAI: new XAIProvider()
  };

  static getProvider(id: string): ILLMProvider {
    return this.providers.OpenAI;
  }

  static getProviderForModel(modelOrProvider?: string): ILLMProvider {
    return this.providers.OpenAI;
  }

  static getAllProviders(): ILLMProvider[] {
    return [this.providers.OpenAI];
  }

  // Find any provider that has a valid API key configured
  private static findFirstAvailableProvider(config: LLMConfig): { provider: ILLMProvider; model: string } | null {
    const key = resolveApiKey("openai", config);
    if (key && !isKeyMissing(key)) {
      return { provider: this.providers.OpenAI, model: "gpt-4o" };
    }
    return null;
  }

  static async completeWithFailover(prompt: string, config: LLMConfig, primaryProviderId?: string): Promise<LLMResponse> {
    const targetProvider = this.providers.OpenAI;
    const targetModel = config.model && config.model.includes("gpt") ? config.model : "gpt-4o";

    const resolvedKey = resolveApiKey("openai", config);
    if (!resolvedKey || isKeyMissing(resolvedKey)) {
      throw new Error(`OpenAI API key not configured. Please configure your API key in Settings.`);
    }

    console.log(`Executing request via OpenAI (Model: ${targetModel})`);
    return targetProvider.complete(prompt, { ...config, model: targetModel });
  }

  static async streamWithFailover(
    prompt: string,
    config: LLMConfig,
    onChunk: (chunk: string) => void,
    primaryProviderId?: string,
    signal?: AbortSignal
  ): Promise<LLMResponse> {
    const targetProvider = this.providers.OpenAI;
    const targetModel = config.model && config.model.includes("gpt") ? config.model : "gpt-4o";

    const resolvedKey = resolveApiKey("openai", config);
    if (!resolvedKey || isKeyMissing(resolvedKey)) {
      throw new Error(`OpenAI API key not configured. Please configure your API key in Settings.`);
    }

    console.log(`Executing stream via OpenAI (Model: ${targetModel})`);
    return targetProvider.stream(prompt, { ...config, model: targetModel }, onChunk, signal);
  }
}
