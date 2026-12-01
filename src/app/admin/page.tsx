"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  ShieldAlert, ShieldCheck, Activity, Users, Database, 
  Terminal, BarChart2, Radio, Server, ToggleLeft, ToggleRight, Check 
} from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";
import { useToast } from "@/components/shared/ToastProvider";
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis } from "recharts";

// Mock analytics data for admin panel
const latencyLogs = [
  { time: "11:00", ping: 12 },
  { time: "11:05", ping: 18 },
  { time: "11:10", ping: 14 },
  { time: "11:15", ping: 25 },
  { time: "11:20", ping: 15 },
  { time: "11:25", ping: 11 },
  { time: "11:30", ping: 14 }
];

export default function AdminPage() {
  const { toast } = useToast();
  
  const [telemetry, setTelemetry] = useState<string[]>([]);
  const [activeUsers, setActiveUsers] = useState(4250);
  const [totalRevenue, setTotalRevenue] = useState(148240);
  const [dbPing, setDbPing] = useState(14);
  const [dbStatus, setDbStatus] = useState<"connected" | "connecting" | "offline">("connected");
  const telemetryEndRef = useRef<HTMLDivElement>(null);

  // Feature Flags state
  const [flags, setFlags] = useState({
    streamingActive: true,
    workflowV2: false,
    customApiKeyOverride: true,
    maintenanceMode: false
  });

  const fetchStats = async () => {
    try {
      const res = await fetch("/api/admin");
      if (!res.ok) throw new Error();
      const json = await res.json();
      if (json.success) {
        setTelemetry(json.logs || []);
        setActiveUsers(json.stats?.activeUsers || 4250);
        setTotalRevenue(json.stats?.totalRevenue || 148240);
        setDbPing(json.stats?.dbPing || 14);
        setFlags(json.flags || {
          streamingActive: true,
          workflowV2: false,
          customApiKeyOverride: true,
          maintenanceMode: false
        });
      }
    } catch {}
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    telemetryEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [telemetry]);

  const toggleFlag = async (key: keyof typeof flags) => {
    const updatedFlags = { ...flags, [key]: !flags[key] };
    setFlags(updatedFlags);
    
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ flags: { [key]: !flags[key] } })
      });
      const json = await res.json();
      if (json.success) {
        toast(`Feature Flag [${key}] updated successfully`, "success");
      }
    } catch {
      toast("Failed to update feature flag on server", "error");
    }
  };

  const handleTestDatabaseConnection = async () => {
    setDbStatus("connecting");
    try {
      const res = await fetch("/api/admin");
      const json = await res.json();
      setDbPing(json.stats?.dbPing || 14);
      setDbStatus("connected");
      toast("Database connection pool verified successfully!", "success");
    } catch {
      setDbStatus("offline");
      toast("Database offline or placeholder credentials mismatch", "error");
    }
  };

  return (
    <div className="w-full flex flex-col gap-6 text-left pb-10">
      
      {/* Title */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Radio className="w-7 h-7 text-pink animate-pulse" />
            System Operations Center
          </h1>
          <p className="text-sm text-muted">Real-time server load statistics, client traffic logs, and core feature controls.</p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-success/15 border border-success/35 rounded-full text-xs font-semibold text-success">
          <ShieldCheck className="w-4 h-4" />
          Systems fully operational
        </div>
      </div>

      {/* Grid: 4 Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <GlassCard hoverEffect="none" className="p-4 flex flex-col gap-1.5">
          <span className="text-[10px] font-bold text-muted uppercase tracking-widest flex items-center gap-1.5">
            <BarChart2 className="w-4 h-4 text-blue" /> Monthly Revenue
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1">
            {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(totalRevenue)}
          </h2>
          <span className="text-[10px] text-success font-semibold leading-none">+18.2% vs previous period</span>
        </GlassCard>

        <GlassCard hoverEffect="none" className="p-4 flex flex-col gap-1.5">
          <span className="text-[10px] font-bold text-muted uppercase tracking-widest flex items-center gap-1.5">
            <Users className="w-4 h-4 text-purple" /> Active Operators
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1">{activeUsers.toLocaleString()}</h2>
          <span className="text-[10px] text-blue font-semibold leading-none">Live websockets active</span>
        </GlassCard>

        <GlassCard hoverEffect="none" className="p-4 flex flex-col gap-1.5">
          <span className="text-[10px] font-bold text-muted uppercase tracking-widest flex items-center gap-1.5">
            <Database className="w-4 h-4 text-pink" /> Database Ping
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1">{dbPing}ms</h2>
          <span className="text-[10px] text-success font-semibold leading-none">Optimal latency threshold</span>
        </GlassCard>

        <GlassCard hoverEffect="none" className="p-4 flex flex-col gap-1.5">
          <span className="text-[10px] font-bold text-muted uppercase tracking-widest flex items-center gap-1.5">
            <Server className="w-4 h-4 text-primary" /> API Request Rate
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1">1,420 / min</h2>
          <span className="text-[10px] text-slate-400 font-semibold leading-none">Avg load factor 12.4%</span>
        </GlassCard>
      </div>

      {/* Grid: Charts & Console Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Latency Telemetry Chart */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <GlassCard className="p-5 bg-glass border-glass flex flex-col justify-between text-left" hoverEffect="none">
            <span className="text-xs font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue" />
              Database Connection Latency (Pings in ms)
            </span>
            
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={latencyLogs}>
                  <XAxis dataKey="time" stroke="#AAB6D3" fontSize={11} tickLine={false} />
                  <Area type="monotone" dataKey="ping" stroke="#00D4FF" strokeWidth={2} fill="rgba(0, 212, 255, 0.1)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </div>

        {/* System Operations Controls */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <GlassCard className="p-4 bg-glass border-glass flex flex-col gap-4" hoverEffect="none">
            <span className="text-xs font-bold text-white uppercase tracking-wider border-b border-white/10 pb-2 flex items-center gap-2">
              <Server className="w-4 h-4 text-primary" />
              Feature Flags & Operations
            </span>

            {/* Feature Flags checkbox toggles */}
            <div className="flex flex-col gap-3.5">
              <div className="flex justify-between items-center text-xs">
                <div className="text-left">
                  <p className="font-semibold text-white">Streaming Model Output</p>
                  <p className="text-[10px] text-muted">Word by word text stream</p>
                </div>
                <button onClick={() => toggleFlag("streamingActive")} className="cursor-pointer">
                  {flags.streamingActive ? <ToggleRight className="w-6.5 h-6.5 text-primary" /> : <ToggleLeft className="w-6.5 h-6.5 text-muted" />}
                </button>
              </div>

              <div className="flex justify-between items-center text-xs">
                <div className="text-left">
                  <p className="font-semibold text-white">Visual Workflow V2 Beta</p>
                  <p className="text-[10px] text-muted">Node-based visually connected grid</p>
                </div>
                <button onClick={() => toggleFlag("workflowV2")} className="cursor-pointer">
                  {flags.workflowV2 ? <ToggleRight className="w-6.5 h-6.5 text-primary" /> : <ToggleLeft className="w-6.5 h-6.5 text-muted" />}
                </button>
              </div>

              <div className="flex justify-between items-center text-xs">
                <div className="text-left">
                  <p className="font-semibold text-white">API Key Overriding</p>
                  <p className="text-[10px] text-muted">Allow custom API key forms</p>
                </div>
                <button onClick={() => toggleFlag("customApiKeyOverride")} className="cursor-pointer">
                  {flags.customApiKeyOverride ? <ToggleRight className="w-6.5 h-6.5 text-primary" /> : <ToggleLeft className="w-6.5 h-6.5 text-muted" />}
                </button>
              </div>

              <div className="flex justify-between items-center text-xs">
                <div className="text-left">
                  <p className="font-semibold text-white">Maintenance Lock</p>
                  <p className="text-[10px] text-muted">Locks routing and databases</p>
                </div>
                <button onClick={() => toggleFlag("maintenanceMode")} className="cursor-pointer">
                  {flags.maintenanceMode ? <ToggleRight className="w-6.5 h-6.5 text-primary" /> : <ToggleLeft className="w-6.5 h-6.5 text-muted" />}
                </button>
              </div>
            </div>

            <div className="h-px bg-white/10 my-1" />

            {/* DB check operations button */}
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">Database Pool Check:</span>
              <span className={`font-mono font-bold uppercase ${dbStatus === "connected" ? "text-success" : dbStatus === "connecting" ? "text-warning" : "text-danger"}`}>
                {dbStatus}
              </span>
            </div>
            <GlassButton 
              variant="outline" 
              size="sm" 
              onClick={handleTestDatabaseConnection}
              disabled={dbStatus === "connecting"}
              className="w-full justify-center text-xs mt-1"
            >
              {dbStatus === "connecting" ? "Testing Pool..." : "Test Connection Uptime"}
            </GlassButton>
          </GlassCard>
        </div>

      </div>

      {/* Database system operations log */}
      <GlassCard className="p-5 bg-slate-950/80 border-glass text-left" hoverEffect="none">
        <span className="text-xs font-bold text-white uppercase tracking-wider mb-3.5 flex items-center gap-2">
          <Terminal className="w-4 h-4 text-pink" />
          Live system logs
        </span>
        <div className="h-56 overflow-y-auto font-mono text-xs text-slate-300 flex flex-col gap-2 select-text pr-1.5">
          {telemetry.map((log, idx) => (
            <div key={idx} className="flex gap-2 leading-relaxed">
              <span className="text-slate-600 font-semibold">[{new Date().toLocaleTimeString()}]</span>
              <span className="text-primary font-bold">[SYS_OPS]</span>
              <span className="text-slate-200">{log}</span>
            </div>
          ))}
          <div ref={telemetryEndRef} />
        </div>
      </GlassCard>

    </div>
  );
}
