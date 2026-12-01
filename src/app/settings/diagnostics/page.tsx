"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ChevronLeft, ShieldCheck, Activity, Key, AlertCircle, RefreshCcw, Shield } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";

interface DiagnosticItem {
  id: string;
  name: string;
  platformConfigured: boolean;
  userConfigured: boolean;
  status: "user-key" | "platform" | "unavailable";
}

export default function DiagnosticsPage() {
  const [items, setItems] = useState<DiagnosticItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDiagnostics = async () => {
    try {
      const res = await fetch("/api/providers/diagnostics");
      const json = await res.json();
      if (json.success && json.diagnostics) {
        setItems(json.diagnostics);
      }
    } catch (err) {
      console.error("Failed to load provider diagnostics", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDiagnostics();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDiagnostics();
  };

  return (
    <div className="w-full flex flex-col gap-6 text-left pb-10">
      
      {/* Back to Settings Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <Link 
            href="/settings" 
            className="flex items-center gap-1 text-xs text-muted hover:text-white transition-colors mb-2 w-fit cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Back to Settings
          </Link>
          <h1 className="font-display text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Activity className="w-7 h-7 text-blue" />
            Provider Diagnostics
          </h1>
          <p className="text-sm text-muted">Verify active routing resolutions across user-managed BYOK and platform keys.</p>
        </div>

        <GlassButton 
          variant="secondary" 
          onClick={handleRefresh} 
          disabled={refreshing || loading}
          className="flex items-center gap-2 text-xs w-fit"
        >
          <RefreshCcw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} /> 
          Refresh Diagnostics
        </GlassButton>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
          <div className="w-8 h-8 rounded-full border-2 border-white/10 border-t-primary animate-spin" />
          <p className="text-xs text-muted">Running system provider diagnostics checks...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Main Resolution Hierarchy Card */}
          <GlassCard className="p-6 bg-glass border-glass md:col-span-2 text-left" hoverEffect="none">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue" />
              Routing Resolution Hierarchy
            </h3>
            
            <div className="text-xs text-slate-300 flex flex-col gap-3 leading-relaxed">
              <div className="flex items-start gap-2.5">
                <span className="px-2 py-0.5 rounded-full bg-success/20 text-success text-[10px] font-bold uppercase mt-0.5">Priority 1</span>
                <div>
                  <p className="font-bold text-white">User-Managed BYOK Override</p>
                  <p className="text-muted">If you have configured a personal API key in Settings, the system encrypts and stores it on Supabase, routing all completions through your personal limits. Platform keys are bypassed entirely.</p>
                </div>
              </div>
              <div className="h-px bg-white/5 my-1" />
              <div className="flex items-start gap-2.5">
                <span className="px-2 py-0.5 rounded-full bg-blue/20 text-blue text-[10px] font-bold uppercase mt-0.5">Priority 2</span>
                <div>
                  <p className="font-bold text-white">Platform-Managed Shared Key</p>
                  <p className="text-muted">If you do not specify a personal key, requests default to shared platform keys defined on the server environment. Ideal for trial allocations or sandbox testing.</p>
                </div>
              </div>
              <div className="h-px bg-white/5 my-1" />
              <div className="flex items-start gap-2.5">
                <span className="px-2 py-0.5 rounded-full bg-pink/20 text-pink text-[10px] font-bold uppercase mt-0.5">Priority 3</span>
                <div>
                  <p className="font-bold text-white">Resolution Failure</p>
                  <p className="text-muted">If neither key is active, requests fail immediately. You will be prompted to add a secret key on the Settings panel.</p>
                </div>
              </div>
            </div>
          </GlassCard>

          {/* Diagnostic List Card */}
          <GlassCard className="p-6 bg-glass border-glass md:col-span-2 text-left flex flex-col gap-4" hoverEffect="none">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2 flex items-center gap-2">
              <Key className="w-4 h-4 text-purple" />
              Active Routing Matrix
            </h3>

            <div className="flex flex-col gap-3">
              {items.map((item) => {
                let badgeClass = "";
                let badgeText = "";
                let icon = null;

                if (item.status === "user-key") {
                  badgeClass = "bg-success/15 border border-success/30 text-success text-glow-success";
                  badgeText = "Provider configured via user key";
                  icon = <ShieldCheck className="w-3.5 h-3.5" />;
                } else if (item.status === "platform") {
                  badgeClass = "bg-blue/15 border border-blue/30 text-blue text-glow-blue";
                  badgeText = "Provider configured via platform";
                  icon = <ShieldCheck className="w-3.5 h-3.5" />;
                } else {
                  badgeClass = "bg-pink/15 border border-pink/30 text-pink text-glow-pink";
                  badgeText = "Provider unavailable";
                  icon = <AlertCircle className="w-3.5 h-3.5" />;
                }

                return (
                  <div 
                    key={item.id} 
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-white/5 border border-white/5 rounded-2xl hover:border-white/10 transition-all gap-3"
                  >
                    <div className="text-left">
                      <p className="text-sm font-bold text-white">{item.name}</p>
                      <p className="text-[10px] text-muted font-mono mt-0.5 uppercase tracking-wider">ID: {item.id}</p>
                    </div>

                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${badgeClass}`}>
                      {icon}
                      {badgeText}
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>

        </div>
      )}

    </div>
  );
}
