"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BookOpen, Terminal, Code, Settings, Layers, Key, ArrowRight, HelpCircle } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";

export default function DocsPage() {
  const [selectedTopic, setSelectedTopic] = useState("intro");

  const topics = [
    { id: "intro", title: "Core Architecture", icon: BookOpen },
    { id: "providers", title: "Provider Swappability", icon: Key },
    { id: "workflows", title: "Visual Workflow schemas", icon: Layers },
    { id: "custom-agents", title: "Registering new Agents", icon: Code },
  ];

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start text-left pb-10">
      
      {/* 1. Left Nav list */}
      <div className="lg:col-span-3">
        <GlassCard className="p-4 bg-glass border-glass text-left" hoverEffect="none">
          <span className="text-[10px] font-bold text-muted uppercase tracking-widest pl-1 border-b border-white/10 pb-2 mb-3 block">
            Documentation Index
          </span>
          <div className="flex flex-col gap-1.5">
            {topics.map((t) => {
              const Icon = t.icon;
              const isSelected = selectedTopic === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedTopic(t.id)}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs transition-all border cursor-pointer text-left ${
                    isSelected 
                      ? "bg-primary border-primary/30 text-white shadow-md shadow-primary/10" 
                      : "bg-transparent border-transparent text-slate-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="font-semibold">{t.title}</span>
                </button>
              );
            })}
          </div>
        </GlassCard>
      </div>

      {/* 2. Right Markdown content display */}
      <div className="lg:col-span-9">
        <GlassCard className="p-6 md:p-8 bg-glass border-glass select-text text-left" hoverEffect="none">
          
          {selectedTopic === "intro" && (
            <div className="flex flex-col gap-5">
              <h2 className="font-display text-2xl font-extrabold text-white">AgentVerse AI Core Architecture</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                AgentVerse AI operates as an immersive AI operating system built utilizing **Next.js 15 App Router**, **TypeScript**, and **Tailwind CSS**. 
                Decoupled from hardcoded dependencies, the system coordinates specialized AI experts inside sandboxed workflows and visual automation pipelines.
              </p>
              
              <h3 className="text-sm font-bold text-white uppercase tracking-wider mt-4">Core Visual Guidelines</h3>
              <ul className="list-disc pl-5 flex flex-col gap-2.5 text-xs text-muted leading-relaxed">
                <li><strong className="text-white">Apple VisionOS Glassmorphism:</strong> Panels utilize blurry alpha backing controls (<code className="bg-slate-900 border border-white/10 px-1 py-0.5 rounded text-pink">bg-glass</code>) to support layered visual depths.</li>
                <li><strong className="text-white">Responsive break-points:</strong> Mobile layouts collapse sidebars and responsive charts to accommodate vertical viewports cleanly.</li>
                <li><strong className="text-white">Command Palette:</strong> Key bindings trigger interactive command models immediately (press <kbd className="px-1 bg-white/15 rounded text-[10px]">Ctrl+K</kbd>).</li>
              </ul>
            </div>
          )}

          {selectedTopic === "providers" && (
            <div className="flex flex-col gap-5">
              <h2 className="font-display text-2xl font-extrabold text-white">Provider Swappability Layer</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                To guarantee production swappability, all model requests are handled inside an abstraction layer (`@/lib/services/llm.ts`).
                This isolates the user interface from upstream changes. Providers such as OpenAI, Google Gemini, Anthropic Claude, DeepSeek-V3, and Groq are registered inside a unified interface:
              </p>
              
              <pre className="p-4 bg-slate-950/80 border border-white/10 rounded-xl font-mono text-xs leading-relaxed text-slate-300 overflow-x-auto text-left">
{`export interface ILLMProvider {
  id: string;
  name: string;
  complete(prompt: string, config?: LLMConfig): Promise<LLMResponse>;
  stream(
    prompt: string,
    config: LLMConfig,
    onChunk: (chunk: string) => void
  ): Promise<LLMResponse>;
}`}
              </pre>
              
              <p className="text-xs text-muted">
                To switch providers, update the default configuration dropdown in the chat workspace. The registry automatically loads the corresponding credentials and triggers the new endpoint.
              </p>
            </div>
          )}

          {selectedTopic === "workflows" && (
            <div className="flex flex-col gap-5">
              <h2 className="font-display text-2xl font-extrabold text-white">Visual Workflow Schemas</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Workflows consist of visually structured processing arrays. Each step references a target Agent ID.
                During execution, outputs generated by Step N are fed to Step N+1:
              </p>

              <pre className="p-4 bg-slate-950/80 border border-white/10 rounded-xl font-mono text-xs leading-relaxed text-slate-300 overflow-x-auto text-left">
{`export interface WorkflowStep {
  id: string;
  agentId: string;
  name: string;
  promptOverride?: string;
  input: string;
  output?: string;
  status: "idle" | "running" | "completed" | "failed";
}`}
              </pre>

              <p className="text-xs text-muted leading-relaxed">
                Users can save workflows to Supabase, clone their structural indices, and copy shareable base64-encoded strings directly to the clipboard.
              </p>
            </div>
          )}

          {selectedTopic === "custom-agents" && (
            <div className="flex flex-col gap-5">
              <h2 className="font-display text-2xl font-extrabold text-white">Registering New AI Agents</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Adding custom AI agents takes less than a minute. You only need to register the agent metadata inside the global configuration file: 
                <span className="text-primary font-semibold"> [agents.ts](file:///C:/Users/ompra/.gemini/antigravity/scratch/agentverse-ai/src/config/agents.ts)</span>.
              </p>

              <pre className="p-4 bg-slate-950/80 border border-white/10 rounded-xl font-mono text-xs leading-relaxed text-slate-300 overflow-x-auto text-left">
{`{
  id: "custom-agent-id",
  name: "Custom Agent Name",
  description: "Specialized model task outline",
  capabilities: ["Feature 1", "Feature 2"],
  examplePrompts: ["Sample prompt query"],
  modelProvider: "Claude",
  estimatedTimeSec: 2.5,
  tokenEstimate: 1200,
  category: "Development",
  rating: 4.9,
  usageCount: 120,
  recentActivity: "Optimized script code 5m ago",
  iconName: "Terminal"
}`}
              </pre>

              <p className="text-xs text-muted">
                Once saved, the marketplace catalog, visual workflow builder list, and keyboard command search registry automatically update dynamically!
              </p>
            </div>
          )}

        </GlassCard>
      </div>

    </div>
  );
}
