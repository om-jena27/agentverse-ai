"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Search, Star, Check, ArrowRight, Play, X, Clock, 
  Cpu, Layers, Sparkles, Flame, UserCheck, Bookmark 
} from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";
import GlassInput from "@/components/ui/GlassInput";
import { AGENT_REGISTRY, Agent } from "@/config/agents";
import { useToast } from "@/components/shared/ToastProvider";
import { getRecommendedModelForAgent } from "@/config/models";

function MarketplaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);

  // Open preview drawer if agent id is passed in URL query
  useEffect(() => {
    const previewId = searchParams.get("preview");
    if (previewId) {
      const agent = AGENT_REGISTRY.find(a => a.id === previewId);
      if (agent) {
        setSelectedAgent(agent);
      }
    }

    // Load favorites from Supabase API
    fetch("/api/favorites")
      .then(res => res.json())
      .then(json => {
        if (json.success && json.favorites) {
          setFavorites(json.favorites);
        }
      })
      .catch(err => console.error("Failed to fetch favorites:", err));
  }, [searchParams]);

  const toggleFavorite = async (agentId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId })
      });
      const json = await res.json();
      if (json.success) {
        if (json.action === "added") {
          setFavorites(prev => [...prev, agentId]);
          toast("Agent added to favorites", "success");
        } else {
          setFavorites(prev => prev.filter(id => id !== agentId));
          toast("Agent removed from favorites", "info");
        }
      }
    } catch {
      toast("Failed to toggle favorite status", "error");
    }
  };

  const categories = ["All", "Content", "Development", "Business", "Productivity", "Research", "Design"];

  // Filter agents
  const filteredAgents = AGENT_REGISTRY.filter((agent) => {
    const matchesCategory = activeCategory === "All" || agent.category === activeCategory;
    const matchesSearch = 
      agent.name.toLowerCase().includes(search.toLowerCase()) ||
      agent.description.toLowerCase().includes(search.toLowerCase()) ||
      agent.capabilities.some(c => c.toLowerCase().includes(search.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const featuredAgent = AGENT_REGISTRY.find(a => a.id === "prompt-engineer") || AGENT_REGISTRY[0];
  const trendingAgents = AGENT_REGISTRY.slice(4, 7);

  return (
    <div className="w-full flex gap-8 relative min-h-[85vh]">
      
      {/* Main Grid content */}
      <div className="flex-1 flex flex-col gap-8 pb-10">
        
        {/* Banner Section (App Store Style) */}
        {activeCategory === "All" && !search && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full h-64 md:h-80 rounded-3xl border border-glass bg-radial-aurora relative overflow-hidden flex flex-col justify-end p-6 md:p-8"
          >
            <div className="absolute inset-0 bg-slate-950/65 z-0" />
            <div className="relative z-10 max-w-xl text-left flex flex-col items-start gap-3">
              <span className="text-[10px] font-bold text-blue uppercase tracking-widest flex items-center gap-1.5 text-glow-blue">
                <Flame className="w-3.5 h-3.5 animate-pulse" />
                Featured Agent of the Month
              </span>
              <h2 className="font-display text-2xl md:text-4xl font-extrabold text-white">
                {featuredAgent.name}
              </h2>
              <p className="text-xs md:text-sm text-slate-300 line-clamp-2">
                {featuredAgent.description}
              </p>
              <div className="flex items-center gap-4 mt-2">
                <GlassButton 
                  variant="primary" 
                  size="sm" 
                  onClick={() => router.push(`/chat?agent=${featuredAgent.id}`)}
                  className="flex items-center gap-2"
                  glow
                >
                  <Play className="w-3 h-3 fill-current" />
                  Launch Workspace
                </GlassButton>
                <GlassButton 
                  variant="secondary" 
                  size="sm" 
                  onClick={() => setSelectedAgent(featuredAgent)}
                >
                  Inspect Specifications
                </GlassButton>
              </div>
            </div>
            {/* Visual glow orb */}
            <div className="absolute -top-12 -right-12 w-64 h-64 rounded-full bg-primary/20 blur-3xl" />
          </motion.div>
        )}

        {/* Filters Controls Header (Sticky) */}
        <div className="sticky top-20 z-20 py-2.5 flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center bg-slate-950/40 backdrop-blur-xl border border-white/5 p-4 rounded-2xl">
          {/* Categories slider */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none max-w-full">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  activeCategory === cat 
                    ? "bg-primary text-white shadow-lg border border-primary/20" 
                    : "bg-white/5 border border-white/5 text-muted hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search bar */}
          <div className="w-full sm:w-64 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by capability, model..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-full text-xs text-white focus:outline-none focus:border-primary/50 transition-colors placeholder-slate-500"
            />
          </div>
        </div>

        {/* Agents Grid List */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] uppercase font-bold text-muted tracking-widest">
              Showing {filteredAgents.length} expert agents
            </span>
          </div>

          {filteredAgents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredAgents.map((agent) => {
                const isFav = favorites.includes(agent.id);
                return (
                  <GlassCard 
                    key={agent.id} 
                    className="flex flex-col justify-between h-64 p-5 text-left border-white/5 hover:border-primary/20" 
                    hoverEffect="lift"
                    onClick={() => setSelectedAgent(agent)}
                  >
                    <div className="flex flex-col gap-3">
                      <div className="flex justify-between items-start">
                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center font-bold text-sm text-white">
                          {agent.name.split(" ").map(w => w[0]).join("")}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={(e) => toggleFavorite(agent.id, e)}
                            className="p-1.5 rounded-lg bg-white/5 border border-white/5 hover:border-white/15 text-muted hover:text-white transition-all cursor-pointer"
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${isFav ? "text-primary fill-primary" : ""}`} />
                          </button>
                          <div className="flex items-center gap-1 bg-white/5 px-2.5 py-0.5 rounded-full text-[10px] text-slate-300 font-semibold border border-white/5">
                            <Star className="w-3 h-3 text-warning fill-warning" />
                            {agent.rating}
                          </div>
                        </div>
                      </div>
                      <div>
                        <h3 className="font-semibold text-white text-base leading-snug">{agent.name}</h3>
                        <span className="text-[10px] font-bold text-blue uppercase tracking-widest mt-0.5 block">
                          Recommended: {getRecommendedModelForAgent(agent.id).name}
                        </span>
                        <p className="text-xs text-muted mt-2 line-clamp-3 leading-relaxed">
                          {agent.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2.5 mt-4 pt-3 border-t border-white/5">
                      <GlassButton 
                        variant="primary" 
                        size="sm" 
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/chat?agent=${agent.id}`);
                        }}
                        className="flex-1 text-xs font-semibold py-2"
                      >
                        Launch
                      </GlassButton>
                      <GlassButton 
                        variant="secondary" 
                        size="sm" 
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedAgent(agent);
                        }}
                        className="text-xs py-2 px-3.5"
                      >
                        Preview
                      </GlassButton>
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          ) : (
            <div className="p-16 text-center text-muted border border-glass rounded-2xl bg-glass/25">
              No matching AI expert agents registered for your active search parameter.
            </div>
          )}
        </div>

      </div>

      {/* 2. PREVIEW DRAWER (Apple App Store Sliding Drawer) */}
      <AnimatePresence>
        {selectedAgent && (
          <>
            {/* Backdrop cover */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedAgent(null)}
              className="fixed inset-0 z-30 bg-slate-950"
            />
            
            {/* Sliding Panel */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 220 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-slate-950 border-l border-glass z-40 p-6 md:p-8 backdrop-blur-xl shadow-2xl flex flex-col justify-between overflow-y-auto text-left"
            >
              <div className="flex flex-col gap-6">
                
                {/* Header row */}
                <div className="flex justify-between items-start">
                  <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center font-bold text-xl text-white shadow-xl">
                    {selectedAgent.name.split(" ").map(w => w[0]).join("")}
                  </div>
                  <button 
                    onClick={() => setSelectedAgent(null)}
                    className="p-2 bg-white/5 hover:bg-white/10 rounded-full text-muted hover:text-white transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Details titles */}
                <div>
                  <h2 className="font-display text-xl md:text-2xl font-extrabold text-white">
                    {selectedAgent.name}
                  </h2>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <span className="text-[10px] font-bold text-blue uppercase tracking-widest bg-blue/5 border border-blue/20 px-2 py-0.5 rounded-full">
                      Recommended: {getRecommendedModelForAgent(selectedAgent.id).name}
                    </span>
                    <span className="text-[10px] font-bold text-primary uppercase tracking-widest bg-primary/5 border border-primary/20 px-2 py-0.5 rounded-full">
                      {selectedAgent.category}
                    </span>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <h4 className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Description</h4>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {selectedAgent.description}
                  </p>
                </div>

                {/* Capabilities Checklist */}
                <div>
                  <h4 className="text-xs font-bold text-muted uppercase tracking-wider mb-2">Capabilities</h4>
                  <div className="flex flex-col gap-2">
                    {selectedAgent.capabilities.map((cap, i) => (
                      <div key={i} className="flex items-center gap-2.5 text-xs text-slate-300">
                        <Check className="w-4 h-4 text-success shrink-0" />
                        <span>{cap}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Prompt templates */}
                <div>
                  <h4 className="text-xs font-bold text-muted uppercase tracking-wider mb-2">Example Prompts</h4>
                  <div className="flex flex-col gap-2">
                    {selectedAgent.examplePrompts.map((prompt, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setSelectedAgent(null);
                          router.push(`/chat?agent=${selectedAgent.id}&prompt=${encodeURIComponent(prompt)}`);
                        }}
                        className="p-3 bg-white/5 border border-white/5 hover:border-white/10 rounded-xl text-left text-xs text-muted hover:text-white transition-all cursor-pointer"
                      >
                        "{prompt}"
                      </button>
                    ))}
                  </div>
                </div>

                {/* Operational metrics */}
                <div className="grid grid-cols-2 gap-4 border-t border-b border-white/10 py-4">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue" />
                    <div className="text-left">
                      <p className="text-[10px] text-muted leading-none">Response Speed</p>
                      <p className="text-xs font-bold text-white mt-1">~{selectedAgent.estimatedTimeSec}s latency</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-purple" />
                    <div className="text-left">
                      <p className="text-[10px] text-muted leading-none">Usage Quota</p>
                      <p className="text-xs font-bold text-white mt-1">~{selectedAgent.tokenEstimate} tokens</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-warning fill-warning" />
                    <div className="text-left">
                      <p className="text-[10px] text-muted leading-none">Rating</p>
                      <p className="text-xs font-bold text-white mt-1">{selectedAgent.rating} / 5.0</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-pink" />
                    <div className="text-left">
                      <p className="text-[10px] text-muted leading-none">Total Executions</p>
                      <p className="text-xs font-bold text-white mt-1">{selectedAgent.usageCount.toLocaleString()}</p>
                    </div>
                  </div>
                </div>

                {/* Recent activity log */}
                <div>
                  <h4 className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Recent Activity</h4>
                  <p className="text-xs font-mono text-slate-400 bg-white/5 border border-white/5 rounded-xl p-2.5">
                    {selectedAgent.recentActivity}
                  </p>
                </div>

              </div>

              {/* Bottom Drawer Actions */}
              <div className="mt-8 pt-4 border-t border-white/10 flex gap-3">
                <GlassButton 
                  variant="primary" 
                  className="flex-1 justify-center flex items-center gap-2"
                  onClick={() => {
                    setSelectedAgent(null);
                    router.push(`/chat?agent=${selectedAgent.id}`);
                  }}
                  glow
                >
                  <Play className="w-4.5 h-4.5 fill-current" />
                  Launch Workspace
                </GlassButton>
                <GlassButton 
                  variant="secondary"
                  onClick={(e) => toggleFavorite(selectedAgent.id, e)}
                >
                  {favorites.includes(selectedAgent.id) ? "Unfavorite" : "Favorite"}
                </GlassButton>
              </div>
              
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}

export default function Marketplace() {
  return (
    <Suspense fallback={
      <div className="w-full flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 rounded-full border-2 border-white/10 border-t-primary animate-spin" />
      </div>
    }>
      <MarketplaceContent />
    </Suspense>
  );
}
