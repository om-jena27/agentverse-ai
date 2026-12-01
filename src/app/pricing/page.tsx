"use client";

import React from "react";
import Link from "next/link";
import { Check, Sparkles, Shield, Gift, Key, Lock, Cpu, Layers, ExternalLink } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";

export default function PricingPage() {
  return (
    <div className="w-full flex flex-col gap-12 text-left pb-16 max-w-5xl mx-auto">

      {/* Hero Header */}
      <div className="text-center max-w-2xl mx-auto flex flex-col gap-4 mt-6">
        <div className="inline-flex items-center gap-2 bg-primary/20 border border-primary/30 rounded-full px-4 py-1.5 w-fit mx-auto animate-pulse">
          <Gift className="w-4 h-4 text-primary" />
          <span className="text-xs font-bold uppercase tracking-widest text-primary text-glow-primary">100% Free & Open Platform</span>
        </div>
        
        <h1 className="font-display text-4xl md:text-6xl font-extrabold text-white tracking-tight leading-none">
          Zero Costs. <br className="hidden sm:inline" />
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary via-blue to-teal-400">
            Bring Your Own Keys.
          </span>
        </h1>
        
        <p className="text-sm md:text-base text-muted max-w-lg mx-auto leading-relaxed">
          AgentVerse AI is a decentralized, locally-encrypted playground. We charge no subscription fees, enforce no limits, and place zero markups on LLM requests.
        </p>
      </div>

      {/* Central Announcement Card */}
      <GlassCard 
        className="border-primary/30 bg-gradient-to-br from-primary/10 via-slate-950/20 to-blue/5 p-8 relative overflow-hidden rounded-3xl"
        hoverEffect="none"
        glowColor="primary"
      >
        <div className="absolute top-0 right-0 bg-primary/20 text-primary border-b border-l border-primary/20 font-bold text-[9px] uppercase tracking-widest px-4 py-1.5 rounded-bl-2xl flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 fill-current animate-spin-slow" /> Active System Status
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7 flex flex-col gap-5 text-left">
            <h2 className="text-xl md:text-2xl font-display font-extrabold text-white">
              Why is AgentVerse AI free?
            </h2>
            <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
              Traditional SaaS products wrap AI APIs, charge a high premium, and set tight usage quotas. AgentVerse AI operates on a **BYOK (Bring Your Own Key)** model. You provide your OpenAI API key, and the app communicates directly with official endpoints. 
            </p>
            <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
              You only pay OpenAI directly for the raw tokens you actually consume, with zero platform markup. This keeps developer operations extremely cost-efficient.
            </p>

            <div className="flex flex-wrap gap-4 mt-2">
              <Link href="/settings">
                <GlassButton variant="primary" glow className="flex items-center gap-1.5 text-xs font-semibold py-2.5">
                  <Key className="w-4 h-4" /> Configure OpenAI Key
                </GlassButton>
              </Link>
              <Link href="/chat">
                <GlassButton variant="secondary" className="flex items-center gap-1.5 text-xs font-semibold py-2.5">
                  Start Chatting Now
                </GlassButton>
              </Link>
            </div>
          </div>

          <div className="md:col-span-5 flex flex-col gap-3.5 bg-slate-950/40 border border-white/5 rounded-2xl p-5">
            <span className="text-[10px] font-bold text-muted uppercase tracking-widest pl-1">Unlocked Platform Benefits</span>
            <ul className="flex flex-col gap-3 text-xs text-slate-300">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>Unlimited workflow pipeline builds</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>All 20+ specialized AI agents unlocked</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>Advanced telemetry and local analytics</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>Save, load, and export custom pipelines</span>
              </li>
            </ul>
          </div>
        </div>
      </GlassCard>

      {/* Key Architectural Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
        {/* Pillar 1: Encryption */}
        <GlassCard className="p-6 bg-glass border-glass text-left flex flex-col gap-4" hoverEffect="scale">
          <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
            <Lock className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">AES-256 Encryption</h3>
            <p className="text-xs text-muted mt-2 leading-relaxed">
              Your API keys are encrypted client-side using industry-standard AES-256 before being stored in Supabase. They are decrypted in memory only during requests.
            </p>
          </div>
        </GlassCard>

        {/* Pillar 2: Cost Control */}
        <GlassCard className="p-6 bg-glass border-glass text-left flex flex-col gap-4" hoverEffect="scale">
          <div className="w-10 h-10 rounded-xl bg-blue/20 flex items-center justify-center">
            <Cpu className="w-5 h-5 text-blue" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Direct API Routing</h3>
            <p className="text-xs text-muted mt-2 leading-relaxed">
              No middleman servers delay or modify your prompts. Your app calls OpenAI directly. You pay exactly the raw developer pricing of $2.50/1M tokens (GPT-4o).
            </p>
          </div>
        </GlassCard>

        {/* Pillar 3: Multi-Agent Nodes */}
        <GlassCard className="p-6 bg-glass border-glass text-left flex flex-col gap-4" hoverEffect="scale">
          <div className="w-10 h-10 rounded-xl bg-purple/20 flex items-center justify-center">
            <Layers className="w-5 h-5 text-purple" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Unlocked Marketplace</h3>
            <p className="text-xs text-muted mt-2 leading-relaxed">
              Connect agents like React Expert and Python Expert in sequential execution nodes. Build powerful, custom autonomous pipelines with zero artificial limits.
            </p>
          </div>
        </GlassCard>
      </div>

      {/* FAQ or Security Note */}
      <GlassCard className="p-6 bg-glass border-glass text-left" hoverEffect="none">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-3 flex items-center gap-2">
          <Shield className="w-4 h-4 text-blue" /> Security & Key Management Protocols
        </h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          AgentVerse AI prioritizes safety. We recommend using scoped keys with usage limits. You can generate a dedicated key in your OpenAI Developer Dashboard, set hard monthly cost ceilings (e.g. $5 or $10), and delete or rotate the key at any time.
        </p>
        <div className="mt-4 flex justify-start">
          <a 
            href="https://platform.openai.com/api-keys" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="text-[10px] text-blue hover:text-blue/80 font-bold uppercase tracking-wider flex items-center gap-1 transition-colors"
          >
            OpenAI Developer Dashboard <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </GlassCard>

      {/* Footer Support CTA */}
      <div className="text-center">
        <p className="text-xs text-muted">
          Need assistance setting up? Read our <Link href="/docs" className="text-primary hover:underline">Documentation</Link> or contact <a href="mailto:support@agentverse.ai" className="text-primary hover:underline">support@agentverse.ai</a>.
        </p>
      </div>

    </div>
  );
}
