"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Settings, Key, Sliders, Globe, Shield, CreditCard, Keyboard,
  ToggleLeft, ToggleRight, Check, Eye, EyeOff, Save, Trash2, Cpu
} from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";
import GlassInput from "@/components/ui/GlassInput";
import DatabaseService, { UserSettings } from "@/lib/services/db";
import PaymentService, { SubscriptionInfo } from "@/lib/services/payments";
import { useToast } from "@/components/shared/ToastProvider";
import { useAppTheme } from "@/components/shared/ThemeProvider";

const THEMES_LIST = [
  { id: "blue", name: "Midnight Blue (System Default)", color: "#4F7CFF" },
  { id: "purple", name: "Royal Purple", color: "#7C5CFF" },
  { id: "green", name: "Emerald Green", color: "#22C55E" },
  { id: "amber", name: "Amber / Orange", color: "#F59E0B" },
  { id: "rose", name: "Rose Pink", color: "#EC4899" },
  { id: "teal", name: "Teal / Cyan", color: "#06B6D4" },
  { id: "gold", name: "Gold", color: "#D4AF37" }
];

export default function SettingsPage() {
  const { toast } = useToast();
  const { setTheme } = useAppTheme();
  
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [subInfo, setSubInfo] = useState<SubscriptionInfo | null>(null);
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [isTestingOpenAI, setIsTestingOpenAI] = useState(false);

  const testOpenAIConnection = async () => {
    setIsTestingOpenAI(true);
    try {
      const res = await fetch("/api/providers/diagnostics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: "openai", model: "gpt-4o-mini" })
      });
      const json = await res.json();
      if (json.success) {
        toast(`Verified successfully. Sample response: "${json.responseSample}"`, "success");
      } else {
        toast(json.error?.message || "Verification failed.", "error");
      }
    } catch (e: any) {
      toast(e?.message || "An unexpected error occurred during the test.", "error");
    } finally {
      setIsTestingOpenAI(false);
    }
  };

  useEffect(() => {
    PaymentService.getSubscriptionInfo().then(setSubInfo);
    DatabaseService.getUserSettings().then(setSettings);
  }, []);

  const handleSave = async () => {
    if (!settings) return;
    try {
      const updated = await DatabaseService.saveUserSettings(settings);
      setSettings(updated);
      toast("Settings saved successfully", "success");
    } catch {
      toast("Error submitting settings updates", "error");
    }
  };

  const handleKeyChange = (provider: string, val: string) => {
    if (!settings) return;
    const apiKeys = { ...settings.apiKeys, [provider]: val };
    setSettings({ ...settings, apiKeys });
  };

  const toggleKeyVisibility = (provider: string) => {
    setShowKeys(prev => ({ ...prev, [provider]: !prev[provider] }));
  };

  if (!settings) return null;

  return (
    <div className="w-full flex flex-col gap-6 text-left pb-10">
      
      {/* Title */}
      <div>
        <h1 className="font-display text-3xl font-extrabold text-white tracking-tight">System Settings</h1>
        <p className="text-sm text-muted">Configure API provider credentials, UI aesthetics, and workspace shortcuts.</p>
      </div>

      {/* Grid panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left main form controls */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* API Keys Configuration */}
          <GlassCard className="p-6 bg-glass border-glass text-left" hoverEffect="none">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Key className="w-4 h-4 text-blue" />
              API Provider Credentials
            </h3>
            
            <p className="text-xs text-muted leading-relaxed mb-4">
              Enter your secret keys to route requests directly to official APIs. Leaves blank to continue running via visual workspace mock controllers.
            </p>

            <div className="flex flex-col gap-4">
              {["openai"].map((provider) => {
                const label = provider.toUpperCase();
                const value = (settings.apiKeys as any)[provider] || "";
                const isVisible = !!showKeys[provider];

                return (
                  <div key={provider} className="flex flex-col gap-1.5">
                    <div className="flex gap-2 items-end">
                      <div className="flex-1 text-left">
                        <label className="text-[10px] font-bold text-muted uppercase tracking-widest pl-1 mb-1.5 block">
                          {label} API Key
                        </label>
                        <input
                          type={isVisible ? "text" : "password"}
                          value={value}
                          onChange={(e) => handleKeyChange(provider, e.target.value)}
                          placeholder={`sk-...${provider.substring(0, 3)}...key`}
                          autoComplete="new-password"
                          name={`api_key_${provider}`}
                          className="w-full px-4 py-2.5 bg-slate-950/60 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-primary/50 placeholder-slate-600 transition-colors font-mono"
                        />
                      </div>
                      <button
                        onClick={() => toggleKeyVisibility(provider)}
                        type="button"
                        className="p-2.5 bg-white/5 border border-white/5 hover:bg-white/10 hover:text-white rounded-xl text-muted transition-colors cursor-pointer mb-0.5"
                      >
                        {isVisible ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                      </button>
                    </div>
                    {provider === "openai" && (
                      <button
                        type="button"
                        onClick={testOpenAIConnection}
                        disabled={isTestingOpenAI}
                        className="mt-1 text-[10px] text-blue hover:text-blue/80 font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer disabled:opacity-50 text-left pl-1"
                      >
                        {isTestingOpenAI ? "Testing Connection..." : "Test OpenAI Connection"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </GlassCard>

          {/* Preferences Details */}
          <GlassCard className="p-6 bg-glass border-glass text-left" hoverEffect="none">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-purple" />
              Workspace Preferences
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              
              {/* Appearance theme */}
              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-bold text-muted uppercase tracking-widest">Aesthetics theme</label>
                <select
                  value={settings.appearance}
                  onChange={(e) => setSettings({ ...settings, appearance: e.target.value as any })}
                  className="bg-slate-950 border border-white/10 rounded-xl text-xs px-3 py-2.5 focus:outline-none focus:border-primary/50 text-white"
                >
                  <option value="vision">Apple VisionOS (Glassmorphism)</option>
                  <option value="aurora">Neo Aurora Glow</option>
                  <option value="dark">Standard Sleek Space Dark</option>
                </select>
              </div>

              {/* Accent Theme Select Dropdown */}
              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-bold text-muted uppercase tracking-widest">Accent Color Theme</label>
                <div className="relative">
                  <select
                    value={settings.appearanceTheme || "blue"}
                    onChange={(e) => {
                      const newTheme = e.target.value;
                      setSettings({ ...settings, appearanceTheme: newTheme });
                      setTheme(newTheme);
                    }}
                    className="w-full bg-slate-950 border border-white/10 rounded-xl text-xs px-3 py-2.5 focus:outline-none focus:border-primary/50 text-white appearance-none cursor-pointer pr-10"
                  >
                    {THEMES_LIST.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none flex items-center">
                    <span 
                      className="w-3 h-3 rounded-full border border-white/20 shadow-sm"
                      style={{ 
                        backgroundColor: THEMES_LIST.find(t => t.id === (settings.appearanceTheme || "blue"))?.color || "#4F7CFF" 
                      }} 
                    />
                  </div>
                </div>
              </div>

              {/* Language selection */}
              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-bold text-muted uppercase tracking-widest">System Language</label>
                <select
                  value={settings.language}
                  onChange={(e) => setSettings({ ...settings, language: e.target.value })}
                  className="bg-slate-950 border border-white/10 rounded-xl text-xs px-3 py-2.5 focus:outline-none focus:border-primary/50 text-white"
                >
                  <option value="English (US)">English (US)</option>
                  <option value="Spanish (ES)">Español (ES)</option>
                  <option value="Japanese (JP)">日本語 (JP)</option>
                  <option value="German (DE)">Deutsch (DE)</option>
                </select>
              </div>

              {/* Default provider */}
              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-bold text-muted uppercase tracking-widest">Default Chat Provider</label>
                <select
                  value={settings.defaultProvider}
                  onChange={(e) => setSettings({ ...settings, defaultProvider: e.target.value })}
                  className="bg-slate-950 border border-white/10 rounded-xl text-xs px-3 py-2.5 focus:outline-none focus:border-primary/50 text-white"
                >
                  <option value="OpenAI">GPT-4o (OpenAI)</option>
                </select>
              </div>

              {/* Notifications toggle */}
              <div className="flex justify-between items-center text-xs">
                <div className="text-left">
                  <p className="font-semibold text-white">System notifications</p>
                  <p className="text-[10px] text-muted">Receive alerts on workflow completion</p>
                </div>
                <button
                  onClick={() => setSettings({ ...settings, notificationsEnabled: !settings.notificationsEnabled })}
                  className="cursor-pointer"
                >
                  {settings.notificationsEnabled ? <ToggleRight className="w-6.5 h-6.5 text-primary" /> : <ToggleLeft className="w-6.5 h-6.5 text-muted" />}
                </button>
              </div>

            </div>
          </GlassCard>

        </div>

        {/* Right side operational billing summaries */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Actions panel */}
          <GlassCard className="p-4 bg-glass border-glass flex flex-col gap-3" hoverEffect="none">
            <GlassButton variant="primary" onClick={handleSave} className="w-full justify-center flex items-center gap-2" glow>
              <Save className="w-4 h-4" /> Save System Changes
            </GlassButton>
            <GlassButton variant="secondary" onClick={() => DatabaseService.getUserSettings().then(setSettings)} className="w-full justify-center">
              Revert Preferences
            </GlassButton>
            <div className="h-px bg-white/10 my-1" />
            <Link href="/settings/diagnostics" className="w-full">
              <GlassButton variant="outline" className="w-full justify-center flex items-center gap-2">
                <Cpu className="w-4 h-4" /> Provider Diagnostics
              </GlassButton>
            </Link>
          </GlassCard>

          {/* BYOK Status Card */}
          <GlassCard className="p-4 bg-glass border-glass flex flex-col gap-3 text-left" hoverEffect="none">
            <span className="text-[10px] font-bold text-muted uppercase tracking-widest flex items-center gap-1.5 border-b border-white/10 pb-2">
              <Cpu className="w-4 h-4 text-primary" />
              API Provider Key Mode
            </span>
            <div className="text-left py-1">
              <p className="text-sm font-bold text-white leading-tight">Bring Your Own Key (BYOK)</p>
              <p className="text-xs text-muted mt-1.5 leading-relaxed">
                AgentVerse AI is running in free operator mode. Key storage is local-first, AES-256 encrypted, and routed directly to official endpoints.
              </p>
            </div>
          </GlassCard>

          {/* Keyboard shortcuts table */}
          <GlassCard className="p-4 bg-glass border-glass text-left flex flex-col gap-3" hoverEffect="none">
            <span className="text-[10px] font-bold text-muted uppercase tracking-widest flex items-center gap-1.5 border-b border-white/10 pb-2">
              <Keyboard className="w-4 h-4 text-purple" />
              Keyboard Shortcuts
            </span>

            <div className="flex flex-col gap-2.5 text-xs text-slate-300">
              <div className="flex justify-between items-center">
                <span>Command Palette</span>
                <kbd className="px-1.5 py-0.5 bg-white/10 rounded font-mono text-[10px] text-white">⌘K</kbd>
              </div>
              <div className="flex justify-between items-center">
                <span>Save Workflow</span>
                <kbd className="px-1.5 py-0.5 bg-white/10 rounded font-mono text-[10px] text-white">⌘S</kbd>
              </div>
              <div className="flex justify-between items-center">
                <span>Send Chat Prompt</span>
                <kbd className="px-1.5 py-0.5 bg-white/10 rounded font-mono text-[10px] text-white">Enter</kbd>
              </div>
              <div className="flex justify-between items-center">
                <span>Cancel Overlay</span>
                <kbd className="px-1.5 py-0.5 bg-white/10 rounded font-mono text-[10px] text-white">ESC</kbd>
              </div>
            </div>
          </GlassCard>

        </div>

      </div>

    </div>
  );
}
