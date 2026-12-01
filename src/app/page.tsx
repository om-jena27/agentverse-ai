"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowRight, Shield, Cpu, Zap, Activity, Star, 
  Terminal, ChevronRight, HelpCircle, Check, Users, MessageSquare, Play, Layers
} from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";
import Footer from "@/components/shared/Footer";
import { AGENT_REGISTRY } from "@/config/agents";
import { AreaChart, Area, ResponsiveContainer } from "recharts";

// Mock chart data for OS mockup
const chartData = [
  { value: 20 }, { value: 45 }, { value: 30 }, { value: 80 },
  { value: 50 }, { value: 95 }, { value: 70 }, { value: 110 }
];

export default function Home() {
  const [activeStep, setActiveStep] = useState(0);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  // Auto transition animated pipeline steps
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % pipelineSteps.length);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  const pipelineSteps = [
    { label: "Idea", agent: "Idea Generator", icon: "💡", desc: "Refines high-level tasks into detailed outlines" },
    { label: "Research", agent: "Research Assistant", icon: "🔍", desc: "Performs qualitative scans and collects facts" },
    { label: "Script Writer", agent: "YouTube Script Writer", icon: "📝", desc: "Drafts hook, narrative body, and pacing marks" },
    { label: "SEO Optimizer", agent: "Blog Writer", icon: "🏷️", desc: "Injects search terms and headings layout structures" },
    { label: "Video Editor", agent: "Video Editing Coach", icon: "🎬", desc: "Suggests cuts, key B-rolls, and auditory cues" },
    { label: "Thumbnail Generator", agent: "Thumbnail Generator", icon: "🎨", desc: "Outlines high-contrast layout prompts for assets" },
    { label: "Publish", agent: "Social Media Strategist", icon: "🚀", desc: "Generates distribution copy and schedules release" },
  ];

  const stats = [
    { value: "142M+", label: "Tokens Processed", desc: "Daily system allocation" },
    { value: "99.98%", label: "Uptime SLA", desc: "Across all provider endpoints" },
    { value: "20+", label: "Specialized Experts", desc: "Registered in main core configs" },
    { value: "14.2K+", label: "Saved Pipelines", desc: "Chained by global operators" },
  ];

  const featuredAgents = AGENT_REGISTRY.slice(0, 4);

  const testimonials = [
    {
      quote: "AgentVerse completely redesigned how we structure content. Chaining our script writers directly with SEO optimizers saves us 15 hours a week.",
      name: "Marcus Aurelius",
      title: "Content Director",
      company: "Linear Flows",
      avatar: "MA",
      rating: 5
    },
    {
      quote: "The Apple VisionOS aesthetic is not just visual—the visual workflow builder makes nesting complex agent nodes an absolute joy to operate.",
      name: "Selene Vance",
      title: "Core Engineer",
      company: "Vercel Systems",
      avatar: "SV",
      rating: 5
    }
  ];

  const faqs = [
    {
      q: "What is an AI Operating System compared to a regular chatbot?",
      a: "A regular chatbot operates in isolated chat windows. AgentVerse AI operates as an OS: you can chain multiple specialized agents together in a visual pipeline. The output of one agent automatically feeds as the input of the next, allowing complete workflow automation."
    },
    {
      q: "Can I swap the underlying AI models (GPT-4, Claude, DeepSeek)?",
      a: "Yes. AgentVerse uses a modular API Provider Registry. You can select your preferred provider (OpenAI, Anthropic, Google, DeepSeek, Groq) or configure your own custom API keys directly inside the Settings console."
    },
    {
      q: "How does the Stripe and Supabase simulation work?",
      a: "For this workspace, we have integrated a real Supabase database system. Clicking checkout simulates a premium Stripe billing transaction, and all your workflows, chat history, and configurations are securely stored in the Supabase backend database."
    }
  ];

  return (
    <div className="w-full flex flex-col gap-20">
      
      {/* 1. HERO SECTION */}
      <section className="min-h-[80vh] grid grid-cols-1 lg:grid-cols-12 gap-12 items-center pt-8">
        
        {/* Left Side Copy */}
        <div className="lg:col-span-6 flex flex-col items-start gap-6 text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-full text-xs font-semibold text-blue text-glow-blue animate-pulse">
            <Activity className="w-3.5 h-3.5" />
            V1.5 Operating System Live
          </div>
          
          <h1 className="font-display text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.1] text-white">
            One Platform.<br />
            <span className="text-gradient-aurora">Unlimited AI Experts.</span>
          </h1>
          
          <p className="text-base md:text-lg text-muted max-w-lg leading-relaxed">
            Run, chain, and audit specialized AI agents inside a unified VisionOS dashboard built for autonomous workflows. Zero configuration, absolute pipeline transparency.
          </p>
          
          <div className="flex flex-wrap gap-4 w-full sm:w-auto mt-2">
            <Link href="/marketplace" className="w-full sm:w-auto">
              <GlassButton variant="primary" className="w-full justify-center group" glow>
                Start Operating Free
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </GlassButton>
            </Link>
            <Link href="/marketplace" className="w-full sm:w-auto">
              <GlassButton variant="outline" className="w-full justify-center">
                Explore Agents
              </GlassButton>
            </Link>
          </div>

          {/* Trusted logos */}
          <div className="flex flex-col gap-3 mt-8">
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted">Trusted by operators at</span>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-slate-400">
              <span className="hover:text-white transition-colors">Google</span>
              <span className="hover:text-white transition-colors">Microsoft</span>
              <span className="hover:text-white transition-colors">OpenAI</span>
              <span className="hover:text-white transition-colors">NVIDIA</span>
              <span className="hover:text-white transition-colors">Meta</span>
            </div>
          </div>
        </div>

        {/* Right Side OS Mockup */}
        <div className="lg:col-span-6 w-full flex justify-center">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            className="w-full max-w-xl rounded-2xl border border-glass bg-slate-950/80 p-5 shadow-2xl relative overflow-hidden backdrop-blur-xl"
          >
            {/* Window control dots */}
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
              <div className="flex gap-1.5">
                <span className="w-3 h-3 rounded-full bg-danger/75" />
                <span className="w-3 h-3 rounded-full bg-warning/75" />
                <span className="w-3 h-3 rounded-full bg-success/75" />
              </div>
              <span className="text-xs font-mono text-muted tracking-widest">AGENTVERSE_OS // ACTIVE</span>
            </div>

            {/* Simulated Workspace content */}
            <div className="flex flex-col gap-4">
              {/* Dashboard stats row */}
              <div className="grid grid-cols-3 gap-3">
                <GlassCard hoverEffect="none" className="p-3 bg-white/5 border-white/5 flex flex-col gap-1">
                  <span className="text-[10px] uppercase font-bold text-muted">Memory</span>
                  <span className="text-sm font-semibold text-white">82% Alloc</span>
                </GlassCard>
                <GlassCard hoverEffect="none" className="p-3 bg-white/5 border-white/5 flex flex-col gap-1">
                  <span className="text-[10px] uppercase font-bold text-muted">Daily Tokens</span>
                  <span className="text-sm font-semibold text-blue">84.2K</span>
                </GlassCard>
                <GlassCard hoverEffect="none" className="p-3 bg-white/5 border-white/5 flex flex-col gap-1 animate-pulse">
                  <span className="text-[10px] uppercase font-bold text-muted">Core Temp</span>
                  <span className="text-sm font-semibold text-pink">0.75</span>
                </GlassCard>
              </div>

              {/* Chart Mockup */}
              <div className="h-28 w-full bg-white/5 rounded-xl border border-white/5 p-3 flex flex-col justify-between">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-white">Execution Frequency</span>
                  <span className="text-[10px] text-success font-semibold">+12% vs hourly avg</span>
                </div>
                <div className="h-16 w-full mt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="glowColor" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6A5CFF" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#6A5CFF" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <Area type="monotone" dataKey="value" stroke="#6A5CFF" strokeWidth={2} fillOpacity={1} fill="url(#glowColor)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Active Conversation Activity */}
              <div className="flex flex-col gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted ml-1">Live Agents Core Channels</span>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between p-2.5 bg-white/5 border border-white/5 rounded-xl text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-success animate-ping" />
                      <span className="font-semibold text-white">Prompt Engineer</span>
                    </div>
                    <span className="font-mono text-muted">Compiling chains...</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-white/5 border border-white/5 rounded-xl text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-purple animate-pulse" />
                      <span className="font-semibold text-white">React Expert</span>
                    </div>
                    <span className="font-mono text-blue">Streaming UI hooks (15s)</span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Visual Aurora glow behind mockup */}
            <div className="absolute -bottom-10 -left-10 w-44 h-44 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
          </motion.div>
        </div>

      </section>

      {/* 2. STATS GRID */}
      <section className="w-full">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, i) => (
            <GlassCard key={i} className="flex flex-col items-center text-center p-6 bg-glass/40 border-glass" hoverEffect="glow">
              <span className="text-3xl md:text-5xl font-extrabold tracking-tight text-white mb-2 text-gradient">
                {stat.value}
              </span>
              <span className="text-sm font-semibold text-white mb-1">{stat.label}</span>
              <span className="text-xs text-muted">{stat.desc}</span>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* 3. HOW IT WORKS (Animated Pipeline) */}
      <section className="w-full flex flex-col gap-10">
        <div className="text-center max-w-2xl mx-auto flex flex-col gap-3">
          <span className="text-xs font-bold uppercase tracking-widest text-primary text-glow-primary">System Mechanics</span>
          <h2 className="font-display text-3xl md:text-4xl font-extrabold text-white">How AgentVerse Works</h2>
          <p className="text-sm md:text-base text-muted leading-relaxed">
            Create unified automations by nesting agents. The output of one agent dynamically routes as the input of the next.
          </p>
        </div>

        {/* Visual Pipeline flow */}
        <div className="w-full flex flex-col gap-6">
          {/* Timeline Nodes Chain */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 relative">
            {pipelineSteps.map((step, idx) => {
              const isActive = idx === activeStep;
              return (
                <div 
                  key={idx} 
                  onClick={() => setActiveStep(idx)}
                  className={`flex flex-col gap-3 p-4 rounded-2xl border text-left transition-all duration-300 cursor-pointer ${
                    isActive 
                      ? "bg-slate-900/90 border-primary shadow-[0_0_15px_rgba(106,92,255,0.2)]" 
                      : "bg-glass border-glass hover:border-white/20"
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xl">{step.icon}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isActive ? "bg-primary text-white" : "bg-white/10 text-muted"}`}>
                      {idx + 1}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">{step.label}</h4>
                    <p className="text-[10px] text-muted truncate mt-0.5">{step.agent}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active step display panel */}
          <div className="w-full">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="w-full p-6 rounded-2xl border border-glass bg-glass/20 backdrop-blur-xl flex flex-col md:flex-row gap-6 justify-between items-start md:items-center"
              >
                <div>
                  <span className="text-[10px] font-bold text-blue uppercase tracking-widest">Active Processing Block</span>
                  <h3 className="text-lg font-bold text-white mt-1 flex items-center gap-2">
                    {pipelineSteps[activeStep].icon} {pipelineSteps[activeStep].agent}
                  </h3>
                  <p className="text-sm text-muted mt-1 max-w-xl">
                    {pipelineSteps[activeStep].desc}. In a workflow, this step receives data from Step {activeStep === 0 ? "Initial Input" : activeStep}, processes it using configured prompt templates, and outputs variables for the next node.
                  </p>
                </div>
                <Link href="/workflows">
                  <GlassButton variant="secondary" size="sm" className="whitespace-nowrap flex items-center gap-2">
                    Open Workflow Editor
                    <ArrowRight className="w-3.5 h-3.5" />
                  </GlassButton>
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* 4. FEATURED AGENTS */}
      <section className="w-full flex flex-col gap-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-primary text-glow-primary">Agent Directory</span>
            <h2 className="font-display text-3xl md:text-4xl font-extrabold text-white">Meet the Operators</h2>
            <p className="text-sm text-muted max-w-md leading-relaxed">
              Launch dedicated single expert rooms or nest them into automated pipelines.
            </p>
          </div>
          <Link href="/marketplace">
            <GlassButton variant="outline" size="sm">
              View All 20 Experts
            </GlassButton>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredAgents.map((agent) => (
            <GlassCard key={agent.id} className="flex flex-col justify-between h-64 p-5" hoverEffect="lift">
              <div className="flex flex-col gap-3">
                <div className="flex justify-between items-start">
                  <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center font-bold text-sm text-white">
                    {agent.name.split(" ").map(w => w[0]).join("")}
                  </div>
                  <div className="flex items-center gap-1 bg-white/5 px-2 py-0.5 rounded-full text-[10px] text-slate-300 font-semibold border border-white/5">
                    <Star className="w-3 h-3 text-warning fill-warning" />
                    {agent.rating}
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-white text-base leading-snug">{agent.name}</h3>
                  <span className="text-[10px] font-bold text-blue uppercase tracking-widest mt-1 block">
                    {agent.modelProvider}
                  </span>
                  <p className="text-xs text-muted mt-2 line-clamp-3 leading-relaxed">
                    {agent.description}
                  </p>
                </div>
              </div>

              <div className="flex gap-2.5 mt-4 pt-3 border-t border-white/5">
                <Link href={`/chat?agent=${agent.id}`} className="flex-1">
                  <GlassButton variant="primary" size="sm" className="w-full text-xs font-semibold py-2">
                    Launch
                  </GlassButton>
                </Link>
                <Link href={`/marketplace?preview=${agent.id}`}>
                  <GlassButton variant="secondary" size="sm" className="text-xs py-2 px-3">
                    Details
                  </GlassButton>
                </Link>
              </div>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* 5. BYOK ARCHITECTURE SECTION */}
      <section className="w-full flex flex-col gap-10">
        <div className="text-center max-w-2xl mx-auto flex flex-col gap-3">
          <span className="text-xs font-bold uppercase tracking-widest text-primary text-glow-primary">A Platform For Operators</span>
          <h2 className="font-display text-3xl md:text-4xl font-extrabold text-white">Bring Your Own Keys. 100% Free.</h2>
          <p className="text-sm text-muted leading-relaxed">
            AgentVerse AI operates on a decentralized BYOK model. No pricing tiers, no token limits, and no markup on provider usage.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto w-full">
          {/* Feature 1: AES-256 Encryption */}
          <GlassCard className="flex flex-col justify-between p-6 bg-glass border-glass" hoverEffect="scale">
            <div className="flex flex-col gap-4 text-left">
              <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white uppercase tracking-wider">AES-256 Key Security</h3>
                <p className="text-xs text-muted mt-2 leading-relaxed">
                  Your credentials are AES-256-CBC encrypted at rest. They are decrypted in-memory only during API requests and never exposed.
                </p>
              </div>
            </div>
          </GlassCard>

          {/* Feature 2: Direct API Paths */}
          <GlassCard className="flex flex-col justify-between p-6 bg-glass border-glass" hoverEffect="scale">
            <div className="flex flex-col gap-4 text-left">
              <div className="w-10 h-10 rounded-xl bg-blue/20 flex items-center justify-center">
                <Zap className="w-5 h-5 text-blue" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white uppercase tracking-wider">Direct Endpoint Routing</h3>
                <p className="text-xs text-muted mt-2 leading-relaxed">
                  We route prompts directly to OpenAI, Anthropic, Google, and DeepSeek official edge endpoints. No server markups or artificial latency.
                </p>
              </div>
            </div>
          </GlassCard>

          {/* Feature 3: Unlimited Workflows */}
          <GlassCard className="flex flex-col justify-between p-6 bg-glass border-glass" hoverEffect="scale">
            <div className="flex flex-col gap-4 text-left">
              <div className="w-10 h-10 rounded-xl bg-purple/20 flex items-center justify-center">
                <Layers className="w-5 h-5 text-purple" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white uppercase tracking-wider">Unlimited Chained Pipelines</h3>
                <p className="text-xs text-muted mt-2 leading-relaxed">
                  Create, chain, and duplicate multi-agent pipelines without subscription blockades. Build production automations on your own terms.
                </p>
              </div>
            </div>
          </GlassCard>
        </div>
      </section>

      {/* 6. TESTIMONIALS */}
      <section className="w-full flex flex-col gap-8">
        <div className="text-center max-w-xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-widest text-primary">Operator Feedback</span>
          <h2 className="font-display text-3xl font-extrabold text-white mt-1">Trusted globally</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto w-full">
          {testimonials.map((t, idx) => (
            <GlassCard key={idx} className="p-6 bg-glass/30 border-glass" hoverEffect="none">
              <div className="flex gap-1.5 mb-4">
                {[...Array(t.rating)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 text-warning fill-warning" />
                ))}
              </div>
              <p className="text-sm italic text-slate-200 leading-relaxed">
                "{t.quote}"
              </p>
              <div className="flex items-center gap-3 mt-5 pt-4 border-t border-white/5">
                <div className="w-9 h-9 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-xs uppercase">
                  {t.avatar}
                </div>
                <div className="text-left">
                  <h4 className="text-xs font-bold text-white">{t.name}</h4>
                  <span className="text-[10px] text-muted">{t.title} • {t.company}</span>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* 7. FAQ ACCORDION */}
      <section className="w-full flex flex-col gap-8 max-w-3xl mx-auto">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-primary">System Inquiries</span>
          <h2 className="font-display text-3xl font-extrabold text-white mt-1">Frequently Asked Questions</h2>
        </div>
        <div className="flex flex-col gap-3">
          {faqs.map((faq, i) => {
            const isOpen = activeFaq === i;
            return (
              <div 
                key={i}
                className="rounded-2xl border border-glass bg-glass/20 overflow-hidden transition-all duration-300"
              >
                <button
                  onClick={() => setActiveFaq(isOpen ? null : i)}
                  className="w-full px-6 py-4 flex justify-between items-center text-left text-sm font-semibold text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronRight className={`w-4 h-4 text-muted transition-transform duration-300 ${isOpen ? "rotate-90 text-white" : ""}`} />
                </button>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="border-t border-white/5"
                    >
                      <p className="px-6 py-4 text-xs md:text-sm text-muted leading-relaxed">
                        {faq.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. FINAL CTA BANNER */}
      <section className="w-full max-w-5xl mx-auto">
        <GlassCard 
          className="p-8 md:p-12 text-center bg-radial-aurora border-primary/40 relative overflow-hidden flex flex-col items-center gap-6"
          hoverEffect="none"
        >
          <div className="absolute inset-0 bg-slate-950/60 z-0" />
          <div className="relative z-10 flex flex-col items-center gap-4 max-w-xl">
            <span className="text-xs font-bold uppercase tracking-widest text-blue text-glow-blue">Get Started Today</span>
            <h2 className="font-display text-3xl md:text-5xl font-extrabold text-white leading-tight">
              Ready to enter the AI Workspace?
            </h2>
            <p className="text-xs md:text-sm text-muted leading-relaxed">
              Launch custom pipelines, chain operators, inspect real-time metrics, and maximize automation bandwidth inside the premium VisionOS dashboard.
            </p>
            <div className="flex gap-4 mt-2 w-full sm:w-auto">
              <Link href="/chat" className="w-full sm:w-auto">
                <GlassButton variant="primary" glow className="w-full justify-center">
                  Launch Chat OS
                </GlassButton>
              </Link>
              <Link href="/marketplace" className="w-full sm:w-auto">
                <GlassButton variant="outline" className="w-full justify-center">
                  Explore Marketplace
                </GlassButton>
              </Link>
            </div>
          </div>
        </GlassCard>
      </section>

      {/* FOOTER */}
      <Footer />

    </div>
  );
}
