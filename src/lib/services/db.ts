import { Agent, AGENT_REGISTRY } from "@/config/agents";

export interface WorkflowStep {
  id: string;
  agentId: string;
  name: string;
  provider?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  promptOverride?: string;
  systemPrompt?: string;
  input: string;
  output?: string;
  status: "idle" | "running" | "completed" | "failed";
  executionTimeMs?: number;
  tokensUsed?: number;
  providerUsed?: string;
  modelUsed?: string;
}

export interface ExecutionRun {
  id: string;
  workflowId: string;
  workflowName: string;
  startTime: string;
  endTime?: string;
  durationMs?: number;
  status: "running" | "completed" | "failed";
  logs: string[];
  outputs: Record<string, string>;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  steps: WorkflowStep[];
  createdAt: string;
  updatedAt: string;
  created_at?: string;
  updated_at?: string;
}

export function formatWorkflowDate(dateInput?: string): string {
  if (!dateInput) return new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  } catch (e) {
    return String(dateInput);
  }
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  tokensUsed?: number;
  latencyMs?: number;
}

export interface ChatSession {
  id: string;
  title: string;
  agentId: string;
  pinned: boolean;
  messages: Message[];
  updatedAt: string;
  model?: string;
  provider?: string;
}

export interface UserSettings {
  appearance: "dark" | "vision" | "aurora";
  appearanceTheme?: string;
  language: string;
  notificationsEnabled: boolean;
  defaultProvider: string;
  apiKeys: {
    openai?: string;
    gemini?: string;
    claude?: string;
    deepseek?: string;
    groq?: string;
  };
  privacyTelemetry: boolean;
}

export interface IDatabaseService {
  getWorkflows(): Promise<Workflow[]>;
  saveWorkflow(workflow: Workflow): Promise<Workflow>;
  deleteWorkflow(id: string): Promise<boolean>;
  duplicateWorkflow(id: string): Promise<Workflow | null>;
  getChatSessions(): Promise<ChatSession[]>;
  saveChatSession(session: ChatSession): Promise<ChatSession>;
  deleteChatSession(id: string): Promise<boolean>;
  getUserSettings(): Promise<UserSettings>;
  saveUserSettings(settings: UserSettings): Promise<UserSettings>;
}

const DEFAULT_WORKFLOWS: Workflow[] = [
  {
    id: "content-pipeline-viral",
    name: "Viral Content Pipeline",
    description: "Chain agents together to go from raw idea to fully optimized script, social media post, and video description.",
    steps: [
      {
        id: "step-1",
        agentId: "prompt-engineer",
        name: "Idea Refinement",
        input: "A video about how nextjs 15 routing compiles server components",
        status: "idle"
      },
      {
        id: "step-2",
        agentId: "youtube-script-writer",
        name: "Retentive Script Drafting",
        input: "",
        status: "idle"
      },
      {
        id: "step-3",
        agentId: "marketing-strategist",
        name: "Social Media Distribution",
        input: "",
        status: "idle"
      }
    ],
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString()
  }
];

const DEFAULT_SETTINGS: UserSettings = {
  appearance: "vision",
  language: "English (US)",
  notificationsEnabled: true,
  defaultProvider: "Claude",
  apiKeys: {},
  privacyTelemetry: false
};

export class BrowserDatabaseService implements IDatabaseService {
  private isBrowser(): boolean {
    return typeof window !== "undefined";
  }

  async getWorkflows(): Promise<Workflow[]> {
    if (!this.isBrowser()) return DEFAULT_WORKFLOWS;
    try {
      const res = await fetch("/api/workflows");
      const json = await res.json();
      if (json.success && Array.isArray(json.workflows)) {
        return json.workflows.map((w: any) => ({
          ...w,
          createdAt: w.createdAt || w.created_at || new Date().toISOString(),
          updatedAt: w.updatedAt || w.updated_at || new Date().toISOString()
        }));
      }
    } catch (e) {
      console.error("[DB Sync] Failed to fetch workflows:", e);
    }
    return DEFAULT_WORKFLOWS;
  }

  async saveWorkflow(workflow: Workflow): Promise<Workflow> {
    const updated = {
      ...workflow,
      updatedAt: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    if (!this.isBrowser()) return updated;
    try {
      const res = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save", workflow: updated })
      });
      const json = await res.json();
      if (json.success && json.workflow) {
        return {
          ...json.workflow,
          createdAt: json.workflow.createdAt || json.workflow.created_at || updated.createdAt,
          updatedAt: json.workflow.updatedAt || json.workflow.updated_at || updated.updatedAt
        };
      }
    } catch (e) {
      console.error("[DB Sync] Failed to save workflow:", e);
    }
    return updated;
  }

  async deleteWorkflow(id: string): Promise<boolean> {
    if (!this.isBrowser()) return false;
    try {
      const res = await fetch(`/api/workflows?id=${id}`, { method: "DELETE" });
      const json = await res.json();
      return !!json.success;
    } catch (e) {
      console.error("[DB Sync] Failed to delete workflow:", e);
      return false;
    }
  }

  async duplicateWorkflow(id: string): Promise<Workflow | null> {
    const list = await this.getWorkflows();
    const target = list.find(w => w.id === id);
    if (!target) return null;

    const copy: Workflow = {
      ...target,
      id: `workflow-${Math.random().toString(36).substr(2, 9)}`,
      name: `${target.name} (Copy)`,
      steps: target.steps.map(step => ({
        ...step,
        id: `step-${Math.random().toString(36).substr(2, 9)}`,
        status: "idle",
        output: undefined
      })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    return this.saveWorkflow(copy);
  }

  async getChatSessions(): Promise<ChatSession[]> {
    if (!this.isBrowser()) return [];
    try {
      const res = await fetch("/api/history");
      const json = await res.json();
      if (json.success && json.sessions) {
        return json.sessions;
      }
    } catch (e) {
      console.error("[DB Sync] Failed to fetch chat history:", e);
    }
    return [];
  }

  async saveChatSession(session: ChatSession): Promise<ChatSession> {
    const updated = { ...session, updatedAt: new Date().toISOString() };
    if (!this.isBrowser()) return updated;
    try {
      const res = await fetch("/api/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session: updated })
      });
      const json = await res.json();
      if (json.success && json.session) {
        return json.session;
      }
    } catch (e) {
      console.error("[DB Sync] Failed to save chat session:", e);
    }
    return updated;
  }

  async deleteChatSession(id: string): Promise<boolean> {
    if (!this.isBrowser()) return false;
    try {
      const res = await fetch(`/api/history?id=${id}`, { method: "DELETE" });
      const json = await res.json();
      return !!json.success;
    } catch (e) {
      console.error("[DB Sync] Failed to delete chat session:", e);
      return false;
    }
  }

  async getUserSettings(): Promise<UserSettings> {
    if (!this.isBrowser()) return DEFAULT_SETTINGS;
    try {
      const res = await fetch("/api/settings");
      const json = await res.json();
      if (json.success && json.settings) {
        return json.settings;
      }
    } catch (e) {
      console.error("[DB Sync] Failed to fetch settings:", e);
    }
    return DEFAULT_SETTINGS;
  }

  async saveUserSettings(settings: UserSettings): Promise<UserSettings> {
    if (!this.isBrowser()) return settings;
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings)
      });
      const json = await res.json();
      if (json.success && json.settings) {
        return json.settings;
      }
    } catch (e) {
      console.error("[DB Sync] Failed to save settings:", e);
    }
    return settings;
  }
}

const DatabaseService = new BrowserDatabaseService();
export default DatabaseService;
