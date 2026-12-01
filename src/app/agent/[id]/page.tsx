"use client";

import React, { use, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  ArrowLeft, Star, Play, Clock, Cpu, Layers, Bookmark, 
  CheckCircle2, Terminal, AlertCircle, RefreshCw, Send, Sparkles 
} from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";
import GlassInput from "@/components/ui/GlassInput";
import { AGENT_REGISTRY, Agent } from "@/config/agents";
import { ProviderRegistry } from "@/lib/services/llm";
import { useToast } from "@/components/shared/ToastProvider";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function AgentDetailsPage({ params }: PageProps) {
  const router = useRouter();
  const { toast } = useToast();
  const { id } = use(params);

  const [agent, setAgent] = useState<Agent | null>(null);
  const [isFav, setIsFav] = useState(false);
  const [sandboxPrompt, setSandboxPrompt] = useState("");
  const [sandboxOutput, setSandboxOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [latency, setLatency] = useState<number | null>(null);
  const [tokensUsed, setTokensUsed] = useState<number | null>(null);

  useEffect(() => {
    const found = AGENT_REGISTRY.find(a => a.id === id);
    if (found) {
      setAgent(found);
      
      // Load favorite status from Supabase API
      fetch("/api/favorites")
        .then(res => res.json())
        .then(json => {
          if (json.success && json.favorites) {
            setIsFav(json.favorites.includes(found.id));
          }
        })
        .catch(err => console.error("Failed to fetch favorites:", err));
    }
  }, [id]);

  const handleToggleFavorite = async () => {
    if (!agent) return;
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId: agent.id })
      });
      const json = await res.json();
      if (json.success) {
        if (json.action === "added") {
          setIsFav(true);
          toast("Agent added to favorites", "success");
        } else {
          setIsFav(false);
          toast("Agent removed from favorites", "info");
        }
      }
    } catch {
      toast("Failed to toggle favorite status", "error");
    }
  };

  const handleRunSandbox = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agent || !sandboxPrompt.trim() || isRunning) return;

    setIsRunning(true);
    setSandboxOutput("");
    setLatency(null);
    setTokensUsed(null);

    try {
      const provider = ProviderRegistry.getProvider(agent.modelProvider);
      
      // Call stream to simulate dynamic typing
      const response = await provider.stream(
        sandboxPrompt,
        { model: agent.modelProvider, temperature: 0.7 },
        (chunk) => {
          setSandboxOutput((prev) => prev + chunk);
        }
      );

      setLatency(response.latencyMs);
      setTokensUsed(response.tokensUsed);
      toast("Prompt executed successfully in sandbox", "success");
    } catch (err) {
      toast("Error running sandbox prompt", "error");
    } finally {
      setIsRunning(false);
    }
  };

  if (!agent) {
    return (
      <div className="w-full min-h-[60vh] flex flex-col items-center justify-center gap-4 text-center">
        <AlertCircle className="w-12 h-12 text-danger animate-pulse" />
        <h2 className="text-xl font-bold text-white">Agent Not Found</h2>
        <p className="text-sm text-muted">The requested AI expert model code could not be verified in registry configurations.</p>
        <Link href="/marketplace">
          <GlassButton variant="primary">Return to Marketplace</GlassButton>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-6 text-left">
      
      {/* Back button */}
      <div>
        <Link 
          href="/marketplace" 
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Marketplace
        </Link>
      </div>

      {/* Hero Header panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left main specs */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <GlassCard className="p-6 md:p-8 bg-glass border-glass" hoverEffect="none">
            <div className="flex flex-col md:flex-row justify-between items-start gap-4">
              <div className="flex gap-4 items-center">
                <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center font-bold text-2xl text-white shadow-xl">
                  {agent.name.split(" ").map(w => w[0]).join("")}
                </div>
                <div className="text-left">
                  <h1 className="font-display text-2xl md:text-3xl font-extrabold text-white">
                    {agent.name}
                  </h1>
                  <div className="flex gap-2 mt-1.5">
                    <span className="text-[9px] font-bold text-blue uppercase tracking-widest bg-blue/5 border border-blue/20 px-2 py-0.5 rounded-full">
                      {agent.modelProvider}
                    </span>
                    <span className="text-[9px] font-bold text-primary uppercase tracking-widest bg-primary/5 border border-primary/20 px-2 py-0.5 rounded-full">
                      {agent.category}
                    </span>
                  </div>
                </div>
              </div>

              {/* Main Launch Button */}
              <div className="flex gap-2.5 w-full md:w-auto">
                <Link href={`/chat?agent=${agent.id}`} className="flex-1 md:flex-none">
                  <GlassButton variant="primary" className="w-full justify-center flex items-center gap-2" glow>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Launch Workspace
                  </GlassButton>
                </Link>
                <GlassButton variant="secondary" onClick={handleToggleFavorite}>
                  <Bookmark className={`w-4 h-4 ${isFav ? "text-primary fill-primary" : ""}`} />
                </GlassButton>
              </div>
            </div>

            <div className="h-px bg-white/10 my-6" />

            {/* Expanded details */}
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Operator Mission</h3>
                <p className="text-sm md:text-base text-slate-200 leading-relaxed">
                  {agent.description}
                </p>
              </div>

              <div className="mt-2">
                <h3 className="text-xs font-bold text-muted uppercase tracking-wider mb-2.5">Specific Capabilities</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {agent.capabilities.map((cap, i) => (
                    <div key={i} className="flex items-center gap-2 p-2.5 bg-white/5 border border-white/5 rounded-xl text-xs text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                      <span>{cap}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </GlassCard>

          {/* Prompt Templates sandbox */}
          <GlassCard className="p-6 bg-glass border-glass" hoverEffect="none">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue" />
              Sandboxed prompt playground
            </h3>
            
            <form onSubmit={handleRunSandbox} className="flex flex-col gap-4">
              <div className="flex gap-2">
                <GlassInput
                  value={sandboxPrompt}
                  onChange={(e) => setSandboxPrompt(e.target.value)}
                  placeholder={`Instruct this agent (e.g., "${agent.examplePrompts[0]}")`}
                  disabled={isRunning}
                  className="bg-slate-950/50"
                />
                <GlassButton 
                  type="submit" 
                  variant="primary" 
                  disabled={!sandboxPrompt.trim() || isRunning}
                  className="aspect-square p-2.5 self-end"
                >
                  {isRunning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </GlassButton>
              </div>

              {/* Sample prompts triggers */}
              <div className="flex flex-wrap gap-2">
                {agent.examplePrompts.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSandboxPrompt(p)}
                    className="px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-[10px] text-muted hover:text-white transition-all cursor-pointer"
                  >
                    "{p}"
                  </button>
                ))}
              </div>

              {/* Playground Output Console */}
              {(sandboxOutput || isRunning) && (
                <div className="mt-4 border border-white/10 bg-slate-950/80 rounded-xl p-4 font-mono text-xs flex flex-col gap-3 relative overflow-hidden">
                  <div className="flex justify-between items-center text-[10px] text-muted border-b border-white/5 pb-2">
                    <span className="flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full bg-success ${isRunning ? "animate-ping" : ""}`} />
                      Terminal Output Stream
                    </span>
                    {latency && tokensUsed && (
                      <span>
                        Latency: {latency}ms • Cost: {tokensUsed} tokens
                      </span>
                    )}
                  </div>
                  <div className="whitespace-pre-wrap leading-relaxed text-slate-200 min-h-[60px] text-left">
                    {sandboxOutput}
                    {isRunning && <span className="w-1.5 h-3.5 bg-white inline-block animate-pulse ml-0.5" />}
                  </div>
                </div>
              )}
            </form>
          </GlassCard>
        </div>

        {/* Right side diagnostics summary */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <GlassCard className="p-6 bg-glass border-glass flex flex-col gap-4 text-left" hoverEffect="none">
            <h3 className="text-xs font-bold text-muted uppercase tracking-wider border-b border-white/10 pb-2">
              Operational Statistics
            </h3>

            <div className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted flex items-center gap-2"><Clock className="w-3.5 h-3.5 text-blue" /> Latency Speed</span>
                <span className="font-bold text-white">~{agent.estimatedTimeSec} seconds</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted flex items-center gap-2"><Cpu className="w-3.5 h-3.5 text-purple" /> Max Output Cost</span>
                <span className="font-bold text-white">{agent.tokenEstimate.toLocaleString()} tokens</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted flex items-center gap-2"><Star className="w-3.5 h-3.5 text-warning fill-warning" /> Expert Rating</span>
                <span className="font-bold text-white">{agent.rating} / 5.0</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted flex items-center gap-2"><Layers className="w-3.5 h-3.5 text-pink" /> Run Volume</span>
                <span className="font-bold text-white">{agent.usageCount.toLocaleString()} times</span>
              </div>
            </div>

            <div className="h-px bg-white/10 my-1" />

            <div>
              <span className="text-[10px] uppercase font-bold text-muted block mb-1">Recent telemetry log</span>
              <p className="text-xs font-mono text-slate-300 bg-white/5 border border-white/5 rounded-xl p-3 leading-relaxed">
                {agent.recentActivity}
              </p>
            </div>
          </GlassCard>
        </div>

      </div>

    </div>
  );
}
