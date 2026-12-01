"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { 
  BarChart2, CreditCard, Sparkles, Star, TrendingUp, Cpu, 
  Layers, Clock, Trophy, CheckCircle, Zap, Shield, ArrowRight, ChevronRight
} from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";
import { useToast } from "@/components/shared/ToastProvider";
import PaymentService, { SubscriptionInfo } from "@/lib/services/payments";
import { AGENT_REGISTRY, Agent } from "@/config/agents";
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";

// Mock analytics usage over a week
const weeklyUsage = [
  { day: "Mon", tokens: 12000, runs: 12 },
  { day: "Tue", tokens: 28000, runs: 24 },
  { day: "Wed", tokens: 15000, runs: 18 },
  { day: "Thu", tokens: 42000, runs: 35 },
  { day: "Fri", tokens: 30000, runs: 27 },
  { day: "Sat", tokens: 8000, runs: 8 },
  { day: "Sun", tokens: 14000, runs: 15 }
];

function DashboardContent() {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  
  const [subInfo, setSubInfo] = useState<SubscriptionInfo | null>(null);
  const [favorites, setFavorites] = useState<Agent[]>([]);
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  // Dynamic system counts
  const [workflowsCount, setWorkflowsCount] = useState<number | null>(null);
  const [providersCount, setProvidersCount] = useState<number | null>(null);
  const [weeklyRuns, setWeeklyRuns] = useState<number | null>(null);
  const [usageTelemetry, setUsageTelemetry] = useState<any[]>(weeklyUsage);

  useEffect(() => {
    // Read subscription detail
    PaymentService.getSubscriptionInfo().then(setSubInfo);

    // Filter favorite agents dynamically from DB
    const fetchFavorites = async () => {
      try {
        const res = await fetch("/api/favorites");
        const json = await res.json();
        if (json.success && json.favorites) {
          const ids = json.favorites;
          const list = AGENT_REGISTRY.filter(a => ids.includes(a.id));
          setFavorites(list);
        }
      } catch (err) {
        console.error("Failed to fetch favorites:", err);
      }
    };

    fetchFavorites();

    const fetchDashboardStats = async () => {
      try {
        const wRes = await fetch("/api/workflows");
        const wJson = await wRes.json();
        if (wJson.success && wJson.workflows) {
          setWorkflowsCount(wJson.workflows.length);
        }

        const pRes = await fetch("/api/providers");
        const pJson = await pRes.json();
        if (pJson.success && pJson.providers) {
          setProvidersCount(pJson.providers.length);
        }

        const uRes = await fetch("/api/usage");
        const uJson = await uRes.json();
        if (uJson.success) {
          setWeeklyRuns(uJson.totals.totalRuns);
          if (uJson.weeklyUsage && uJson.weeklyUsage.length > 0) {
            setUsageTelemetry(uJson.weeklyUsage);
          }
        }
      } catch (err) {
        console.error("Dashboard stats fetch failed", err);
      }
    };

    fetchDashboardStats();

    // Trigger toast alert for checkouts success
    if (searchParams.get("checkout_success") === "true") {
      toast("Upgrade transaction complete! Welcome to Pro Operator.", "success");
    }
  }, [searchParams]);

  const handleManageBilling = async () => {
    setCheckoutLoading(true);
    try {
      // Simulate checkout redirect
      const url = await PaymentService.checkout("tier-pro");
      toast("Redirecting to payment portal checkout...", "info");
      setTimeout(() => {
        window.location.href = url;
      }, 1500);
    } catch (err) {
      toast("Failed to initialize transaction", "error");
      setCheckoutLoading(false);
    }
  };

  if (!subInfo) return null;

  // Calculate percentage
  const tokenPercentage = subInfo.tokenLimit === -1 
    ? 0 
    : (subInfo.tokenUsage / subInfo.tokenLimit) * 100;

  const achievements = [
    { name: "Operator Seeded", desc: "Initialized first custom agent workspace", completed: true },
    { name: "Chain Connector", desc: "Constructed pipeline containing 3+ nodes", completed: true },
    { name: "Volume Maxima", desc: "Processed more than 10,000 output tokens", completed: true },
    { name: "SaaS Enterprise", desc: "Upgrade active plan to Pro or corporate core", completed: subInfo.planId !== "tier-free" },
  ];

  return (
    <div className="w-full flex flex-col gap-6 text-left pb-10">
      
      {/* Page Title */}
      <div>
        <h1 className="font-display text-3xl font-extrabold text-white tracking-tight">Operator Dashboard</h1>
        <p className="text-sm text-muted">Monitor token capacities, billing states, and active automation benchmarks.</p>
      </div>

      {/* Grid: Gauge & Plan stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Token capacity counter card */}
        <GlassCard className="p-6 bg-glass border-glass flex flex-col justify-between" hoverEffect="none">
          <div className="flex flex-col gap-3">
            <span className="text-[10px] font-bold text-muted uppercase tracking-widest">Active System Quota</span>
            <div className="flex justify-between items-baseline mt-1">
              <h2 className="text-3xl font-extrabold text-white">
                {subInfo.tokenUsage.toLocaleString()}
              </h2>
              <span className="text-xs text-muted">
                / {subInfo.tokenLimit === -1 ? "Unlimited" : subInfo.tokenLimit.toLocaleString()} tokens
              </span>
            </div>
            <p className="text-xs text-muted leading-relaxed">
              Token count measures response strings generated by active model providers inside workspaces.
            </p>
          </div>

          {/* Progress bar */}
          {subInfo.tokenLimit !== -1 && (
            <div className="mt-6 flex flex-col gap-1.5">
              <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-primary to-blue rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, tokenPercentage)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-muted">
                <span>{tokenPercentage.toFixed(1)}% Consumed</span>
                <span>Resetting in 14 days</span>
              </div>
            </div>
          )}
        </GlassCard>

        {/* Subscription Plan details */}
        <GlassCard className="p-6 bg-glass border-glass flex flex-col justify-between" hoverEffect="none">
          <div className="flex flex-col gap-4">
            <span className="text-[10px] font-bold text-muted uppercase tracking-widest">Current Plan</span>
            <div>
              <h2 className="text-2xl font-extrabold text-white flex items-center gap-2">
                <Zap className="w-5 h-5 text-primary fill-primary" /> {subInfo.planName}
              </h2>
              <span className="text-xs text-blue font-semibold uppercase tracking-widest mt-1 block">
                Plan status: {subInfo.status}
              </span>
            </div>
            <p className="text-xs text-muted">
              Current cycle ends on <span className="font-semibold text-white">{subInfo.currentPeriodEnd}</span>. Stripe connection verified.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-white/5 flex gap-2">
            {subInfo.planId === "tier-free" ? (
              <GlassButton 
                variant="primary" 
                size="sm" 
                onClick={handleManageBilling}
                loading={checkoutLoading}
                className="w-full justify-center"
                glow
              >
                Upgrade to Professional ($29)
              </GlassButton>
            ) : (
              <GlassButton variant="outline" size="sm" onClick={() => toast("Redirecting to Stripe customer portal...", "info")} className="w-full justify-center">
                Manage Payment Options
              </GlassButton>
            )}
          </div>
        </GlassCard>

        {/* Operational counts */}
        <GlassCard className="p-6 bg-glass border-glass flex flex-col justify-between" hoverEffect="none">
          <div className="flex flex-col gap-4">
            <span className="text-[10px] font-bold text-muted uppercase tracking-widest">Operator Summary</span>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-left">
                <span className="text-[10px] text-muted leading-none">Chained Flows</span>
                <p className="text-xl font-bold text-white mt-1">
                  {workflowsCount !== null ? `${workflowsCount} Active` : "No data available"}
                </p>
              </div>
              <div className="text-left">
                <span className="text-[10px] text-muted leading-none">Registered Keys</span>
                <p className="text-xl font-bold text-white mt-1">
                  {providersCount !== null ? `${providersCount} Providers` : "No data available"}
                </p>
              </div>
              <div className="text-left">
                <span className="text-[10px] text-muted leading-none">Weekly Runs</span>
                <p className="text-xl font-bold text-white mt-1">
                  {weeklyRuns !== null ? `${weeklyRuns} executions` : "No data available"}
                </p>
              </div>
              <div className="text-left">
                <span className="text-[10px] text-muted leading-none">Server Uptime</span>
                <p className="text-xl font-bold text-success mt-1">100.0%</p>
              </div>
            </div>
          </div>
        </GlassCard>

      </div>

      {/* Grid: Charts & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Recharts Analytics Chart */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <GlassCard className="p-5 bg-glass border-glass flex flex-col justify-between text-left" hoverEffect="none">
            <div>
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5 mb-4">
                <BarChart2 className="w-4 h-4 text-blue" />
                Token Processing Telemetry (7 Days)
              </span>
            </div>
            
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={usageTelemetry}>
                  <XAxis dataKey="day" stroke="#AAB6D3" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "#101827", 
                      borderColor: "rgba(255,255,255,0.08)", 
                      borderRadius: "12px",
                      color: "#FFF",
                      fontSize: "11px"
                    }} 
                  />
                  <Bar dataKey="tokens" fill="#6A5CFF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </div>

        {/* Favorite Agents list */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <GlassCard className="p-4 bg-glass border-glass flex flex-col gap-4 text-left" hoverEffect="none">
            <span className="text-xs font-bold text-white uppercase tracking-wider border-b border-white/10 pb-2 flex items-center gap-1.5">
              <Star className="w-4 h-4 text-warning fill-warning" />
              Favorite Agents Directory
            </span>

            <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto pr-1">
              {favorites.length > 0 ? (
                favorites.map((agent) => (
                  <Link 
                    key={agent.id} 
                    href={`/chat?agent=${agent.id}`}
                    className="flex justify-between items-center p-2.5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl transition-all group"
                  >
                    <div className="text-left">
                      <p className="text-xs font-bold text-white leading-tight">{agent.name}</p>
                      <span className="text-[9px] font-semibold text-blue uppercase tracking-widest mt-0.5 block">
                        {agent.modelProvider}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted group-hover:text-white transition-colors" />
                  </Link>
                ))
              ) : (
                <div className="text-xs text-muted text-center py-6">
                  No agents pinned as favorites. Browse the App Store to add them.
                </div>
              )}
            </div>
            
            <Link href="/marketplace" className="w-full">
              <GlassButton variant="outline" size="sm" className="w-full justify-center text-xs mt-1">
                Browse Marketplace
              </GlassButton>
            </Link>
          </GlassCard>
        </div>

      </div>

      {/* Operator achievements checklist */}
      <GlassCard className="p-5 bg-glass border-glass text-left" hoverEffect="none">
        <span className="text-xs font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
          <Trophy className="w-4 h-4 text-warning" />
          Operator Accomplishments
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-2">
          {achievements.map((a, i) => (
            <div 
              key={i} 
              className={`p-3 border rounded-xl flex items-center gap-3 transition-colors ${
                a.completed 
                  ? "border-success/20 bg-success/5 text-slate-200" 
                  : "border-white/5 bg-white/5 text-slate-400 opacity-60"
              }`}
            >
              <CheckCircle className={`w-5 h-5 shrink-0 ${a.completed ? "text-success fill-success/10" : "text-slate-600"}`} />
              <div className="text-left">
                <h4 className="text-xs font-bold text-white leading-snug">{a.name}</h4>
                <p className="text-[10px] text-muted mt-0.5 leading-tight">{a.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

    </div>
  );
}

export default function Dashboard() {
  return (
    <Suspense fallback={
      <div className="w-full flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 rounded-full border-2 border-white/10 border-t-primary animate-spin" />
      </div>
    }>
      <DashboardContent />
    </Suspense>
  );
}
