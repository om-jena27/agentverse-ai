"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Play, Square, Save, Copy, Share2, Plus, Trash2, ArrowUp, ArrowDown,
  ChevronRight, ChevronDown, RefreshCw, Terminal, CheckCircle2, AlertTriangle, 
  HelpCircle, Edit3, Settings2, FileText, Database, Layers, Sparkles,
  Download, Upload, Clock, Activity, Zap, Sliders, Code2, Eye, ShieldAlert,
  Search, X, Check, FileCode
} from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";
import GlassInput from "@/components/ui/GlassInput";
import { AGENT_REGISTRY, Agent } from "@/config/agents";
import { SUPPORTED_MODELS } from "@/config/models";
import { WORKFLOW_TEMPLATES } from "@/config/templates";
import DatabaseService, { Workflow, WorkflowStep, ExecutionRun, formatWorkflowDate } from "@/lib/services/db";
import { ProviderRegistry } from "@/lib/services/llm";
import { useToast } from "@/components/shared/ToastProvider";

function WorkflowsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState("");
  const [tempDesc, setTempDesc] = useState("");
  
  // Execution states
  const [isRunning, setIsRunning] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);
  const [executionHistory, setExecutionHistory] = useState<ExecutionRun[]>([]);
  const [activeTab, setActiveTab] = useState<"builder" | "logs" | "history" | "templates">("builder");

  // Node editing & configuration modal state
  const [configuredStepId, setConfiguredStepId] = useState<string | null>(null);
  const [stepViewOutputId, setStepViewOutputId] = useState<string | null>(null);
  
  const consoleEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load workflows on mount and check share link import
  useEffect(() => {
    const loadWorkflows = async () => {
      const list = await DatabaseService.getWorkflows();
      setWorkflows(list);

      // Check share-link import
      const importData = searchParams.get("import");
      if (importData) {
        try {
          const decoded = atob(importData);
          const parsed = JSON.parse(decoded) as Workflow;
          parsed.id = `workflow-${Math.random().toString(36).substring(2, 11)}`;
          parsed.name = `${parsed.name} (Imported)`;
          parsed.createdAt = new Date().toISOString();
          parsed.updatedAt = new Date().toISOString();
          
          await DatabaseService.saveWorkflow(parsed);
          toast("Workflow imported successfully!", "success");
          router.replace("/workflows");
          
          const updatedList = await DatabaseService.getWorkflows();
          setWorkflows(updatedList);
          setSelectedWorkflow(parsed);
        } catch (err) {
          toast("Failed to parse import link data", "error");
        }
      } else if (list.length > 0) {
        setSelectedWorkflow(list[0]);
      }
    };
    loadWorkflows();
  }, [searchParams, router, toast]);

  // Sync temp name & desc
  useEffect(() => {
    if (selectedWorkflow) {
      setTempName(selectedWorkflow.name);
      setTempDesc(selectedWorkflow.description || "");
    }
  }, [selectedWorkflow]);

  // Auto-scroll terminal logs
  useEffect(() => {
    if (activeTab === "logs") {
      consoleEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [consoleLogs, activeTab]);

  const addLog = (msg: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setConsoleLogs((prev) => [...prev, `[${timestamp}] ${msg}`]);
  };

  const handleSelectWorkflow = (w: Workflow) => {
    if (isRunning) {
      toast("Please wait for the current run to finish", "warning");
      return;
    }
    setSelectedWorkflow(w);
  };

  const handleCreateWorkflow = async () => {
    const newFlow: Workflow = {
      id: `workflow-${Math.random().toString(36).substring(2, 11)}`,
      name: "New Custom Automation",
      description: "Visual multi-agent sequential execution pipeline",
      steps: [
        {
          id: `step-${Math.random().toString(36).substring(2, 11)}`,
          agentId: "prompt-engineer",
          name: "Initial Input Processor",
          provider: "openai",
          model: "gpt-4o-mini",
          temperature: 0.7,
          maxTokens: 2000,
          input: "Enter pipeline seed topic or data here...",
          status: "idle"
        }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const saved = await DatabaseService.saveWorkflow(newFlow);
    const updatedList = await DatabaseService.getWorkflows();
    setWorkflows(updatedList);
    setSelectedWorkflow(saved);
    toast("Created new automation pipeline", "success");
  };

  const handleLoadTemplate = async (template: Workflow) => {
    const cloned: Workflow = {
      ...template,
      id: `workflow-${Math.random().toString(36).substring(2, 11)}`,
      name: template.name.replace(/^[^\w\s]+/, '').trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      steps: template.steps.map(s => ({
        ...s,
        id: `step-${Math.random().toString(36).substring(2, 11)}`,
        status: "idle" as const,
        output: undefined
      }))
    };

    const saved = await DatabaseService.saveWorkflow(cloned);
    const updatedList = await DatabaseService.getWorkflows();
    setWorkflows(updatedList);
    setSelectedWorkflow(saved);
    setActiveTab("builder");
    toast(`Loaded template: ${template.name}`, "success");
  };

  const handleSaveWorkflow = async () => {
    if (!selectedWorkflow) return;
    const updated = {
      ...selectedWorkflow,
      name: tempName,
      description: tempDesc,
      updatedAt: new Date().toISOString()
    };
    await DatabaseService.saveWorkflow(updated);
    const updatedList = await DatabaseService.getWorkflows();
    setWorkflows(updatedList);
    setSelectedWorkflow(updated);
    setIsEditingName(false);
    toast("Workflow changes saved successfully", "success");
  };

  const handleDuplicate = async () => {
    if (!selectedWorkflow) return;
    const duped = await DatabaseService.duplicateWorkflow(selectedWorkflow.id);
    if (duped) {
      const updatedList = await DatabaseService.getWorkflows();
      setWorkflows(updatedList);
      setSelectedWorkflow(duped);
      toast("Pipeline duplicated", "success");
    }
  };

  const handleDelete = async () => {
    if (!selectedWorkflow) return;
    await DatabaseService.deleteWorkflow(selectedWorkflow.id);
    const remaining = await DatabaseService.getWorkflows();
    setWorkflows(remaining);
    setSelectedWorkflow(remaining.length > 0 ? remaining[0] : null);
    toast("Pipeline deleted", "info");
  };

  const handleShare = () => {
    if (!selectedWorkflow) return;
    const encoded = btoa(JSON.stringify(selectedWorkflow));
    const shareUrl = `${window.location.origin}/workflows?import=${encoded}`;
    navigator.clipboard.writeText(shareUrl);
    toast("Shareable link copied to clipboard!", "success");
  };

  const handleExportJSON = () => {
    if (!selectedWorkflow) return;
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(selectedWorkflow, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${selectedWorkflow.name.toLowerCase().replace(/\s+/g, "_")}_workflow.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    toast("Exported workflow JSON file", "success");
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = async (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string) as Workflow;
          parsed.id = `workflow-${Math.random().toString(36).substring(2, 11)}`;
          parsed.name = `${parsed.name || "Imported Workflow"} (Imported)`;
          parsed.createdAt = new Date().toISOString();
          parsed.updatedAt = new Date().toISOString();
          
          await DatabaseService.saveWorkflow(parsed);
          const updatedList = await DatabaseService.getWorkflows();
          setWorkflows(updatedList);
          setSelectedWorkflow(parsed);
          toast("Workflow imported from JSON file!", "success");
        } catch (err) {
          toast("Invalid JSON workflow file format", "error");
        }
      };
    }
  };

  // Node editing actions
  const updateStep = (stepId: string, updates: Partial<WorkflowStep>) => {
    if (!selectedWorkflow) return;
    const steps = selectedWorkflow.steps.map(step => {
      if (step.id === stepId) {
        return { ...step, ...updates };
      }
      return step;
    });
    setSelectedWorkflow({ ...selectedWorkflow, steps });
  };

  const addStep = () => {
    if (!selectedWorkflow) return;
    const newStep: WorkflowStep = {
      id: `step-${Math.random().toString(36).substring(2, 11)}`,
      agentId: "blog-writer",
      name: "Blog Content Writer",
      provider: "openai",
      model: "gpt-4o-mini",
      temperature: 0.7,
      maxTokens: 2000,
      input: "",
      status: "idle"
    };
    setSelectedWorkflow({ ...selectedWorkflow, steps: [...selectedWorkflow.steps, newStep] });
    toast("Added new node step to pipeline", "info");
  };

  const deleteStep = (stepId: string) => {
    if (!selectedWorkflow) return;
    if (selectedWorkflow.steps.length <= 1) {
      toast("Pipeline must retain at least 1 step node", "warning");
      return;
    }
    const steps = selectedWorkflow.steps.filter(s => s.id !== stepId);
    setSelectedWorkflow({ ...selectedWorkflow, steps });
    toast("Step node deleted", "info");
  };

  const duplicateStep = (index: number) => {
    if (!selectedWorkflow) return;
    const target = selectedWorkflow.steps[index];
    const copy: WorkflowStep = {
      ...target,
      id: `step-${Math.random().toString(36).substring(2, 11)}`,
      name: `${target.name} (Copy)`,
      status: "idle",
      output: undefined
    };
    const steps = [...selectedWorkflow.steps];
    steps.splice(index + 1, 0, copy);
    setSelectedWorkflow({ ...selectedWorkflow, steps });
    toast("Step node duplicated", "success");
  };

  const moveStep = (index: number, direction: "up" | "down") => {
    if (!selectedWorkflow) return;
    const steps = [...selectedWorkflow.steps];
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= steps.length) return;

    const temp = steps[index];
    steps[index] = steps[targetIdx];
    steps[targetIdx] = temp;
    setSelectedWorkflow({ ...selectedWorkflow, steps });
  };

  // Run Pipeline Execution
  const runPipeline = async () => {
    if (!selectedWorkflow || isRunning) return;
    setIsRunning(true);
    setActiveTab("builder");
    setConsoleLogs([]);

    const startTimestamp = new Date().toISOString();
    const runId = `run-${Math.random().toString(36).substring(2, 11)}`;
    addLog(`🚀 Pipeline Run Started [ID: ${runId}]`);
    addLog(`Target Workflow: "${selectedWorkflow.name}" (${selectedWorkflow.steps.length} sequential nodes)`);

    // Reset step states to idle/running
    const initializedSteps = selectedWorkflow.steps.map((s, idx) => ({ 
      ...s, 
      status: idx === 0 ? ("running" as const) : ("idle" as const), 
      output: undefined 
    }));

    setSelectedWorkflow({ ...selectedWorkflow, steps: initializedSteps });

    try {
      const res = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "run",
          workflow: selectedWorkflow
        })
      });

      const json = await res.json();
      if (!json.success) {
        throw new Error(json.error?.message || "Execution returned error");
      }

      if (json.logs && Array.isArray(json.logs)) {
        json.logs.forEach((logLine: string) => addLog(logLine));
      }

      if (json.workflow) {
        setSelectedWorkflow(json.workflow);
        await DatabaseService.saveWorkflow(json.workflow);

        // Record execution run history
        const outputsMap: Record<string, string> = {};
        json.workflow.steps.forEach((st: WorkflowStep) => {
          if (st.output) outputsMap[st.name] = st.output;
        });

        const newRun: ExecutionRun = {
          id: runId,
          workflowId: json.workflow.id,
          workflowName: json.workflow.name,
          startTime: startTimestamp,
          endTime: new Date().toISOString(),
          status: "completed",
          logs: json.logs || [],
          outputs: outputsMap
        };

        setExecutionHistory(prev => [newRun, ...prev]);
      }

      toast("Pipeline executed all nodes successfully!", "success");

    } catch (err: any) {
      addLog(`❌ [ERROR] Pipeline Run Failed: ${err?.message || "Execution error"}`);
      toast(err?.message || "Pipeline execution failed", "error");

      setSelectedWorkflow(prev => {
        if (!prev) return null;
        return {
          ...prev,
          steps: prev.steps.map(s => s.status === "running" ? { ...s, status: "failed" } : s)
        };
      });
    } finally {
      setIsRunning(false);
      setActiveStepIdx(null);
    }
  };

  // Filtered workflows list
  const filteredWorkflows = workflows.filter(w => 
    w.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (w.description && w.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Compute progress percentage
  const completedCount = selectedWorkflow?.steps.filter(s => s.status === "completed").length || 0;
  const totalStepsCount = selectedWorkflow?.steps.length || 1;
  const progressPercent = Math.round((completedCount / totalStepsCount) * 100);

  const activeConfiguredStep = selectedWorkflow?.steps.find(s => s.id === configuredStepId);
  const activeOutputStep = selectedWorkflow?.steps.find(s => s.id === stepViewOutputId);

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative min-h-[85vh]">
      
      {/* 1. LEFT SIDEBAR: WORKFLOW MANAGEMENT */}
      <div className="lg:col-span-3 flex flex-col gap-4">
        <GlassCard className="p-4 bg-glass border-glass text-left" hoverEffect="none">
          <div className="flex justify-between items-center pb-2 border-b border-white/10 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-blue animate-pulse" />
              Saved Pipelines
            </span>
            <button 
              onClick={handleCreateWorkflow}
              className="p-1 rounded bg-blue/10 hover:bg-blue/20 text-blue transition-colors flex items-center gap-1 text-xs font-semibold px-2"
              title="Create New Pipeline"
            >
              <Plus className="w-3.5 h-3.5" />
              New
            </button>
          </div>

          {/* Search Filter */}
          <div className="relative mb-3">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-white/40" />
            <input
              type="text"
              placeholder="Search pipelines..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-black/20 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue/50"
            />
          </div>

          {/* Workflow List */}
          <div className="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">
            {filteredWorkflows.map((w) => {
              const isSelected = selectedWorkflow?.id === w.id;
              return (
                <div
                  key={w.id}
                  onClick={() => handleSelectWorkflow(w)}
                  className={`p-3 rounded-xl cursor-pointer border transition-all duration-200 text-left ${
                    isSelected 
                      ? "bg-blue/15 border-blue/40 shadow-glow-sm" 
                      : "bg-black/20 border-white/5 hover:border-white/20 hover:bg-white/5"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <h4 className="text-sm font-semibold text-white line-clamp-1">{w.name}</h4>
                    <span className="text-[10px] bg-white/10 text-white/70 px-1.5 py-0.5 rounded font-mono">
                      {w.steps.length} nodes
                    </span>
                  </div>
                  <p className="text-xs text-white/50 line-clamp-1 mt-1">{w.description || "Visual multi-agent pipeline"}</p>
                  <div className="flex items-center gap-1 text-[10px] text-white/40 mt-2 font-mono">
                    <Clock className="w-3 h-3" />
                    <span>{formatWorkflowDate(w.createdAt || w.created_at)}</span>
                  </div>
                </div>
              );
            })}
            {filteredWorkflows.length === 0 && (
              <div className="text-center py-6 text-xs text-white/40">
                No automation pipelines found.
              </div>
            )}
          </div>

          {/* Templates & Import Actions */}
          <div className="mt-4 pt-3 border-t border-white/10 flex flex-col gap-2">
            <button
              onClick={() => setActiveTab("templates")}
              className="w-full py-2 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-white/80 flex items-center justify-center gap-2 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Explore Templates
            </button>
            <div className="flex gap-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 py-1.5 px-2 rounded-lg bg-black/30 hover:bg-white/5 border border-white/10 text-[11px] text-white/70 flex items-center justify-center gap-1.5"
              >
                <Upload className="w-3 h-3" />
                Import JSON
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImportJSON} 
                accept=".json" 
                className="hidden" 
              />
              <button
                onClick={handleExportJSON}
                disabled={!selectedWorkflow}
                className="flex-1 py-1.5 px-2 rounded-lg bg-black/30 hover:bg-white/5 border border-white/10 text-[11px] text-white/70 flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                <Download className="w-3 h-3" />
                Export JSON
              </button>
            </div>
          </div>
        </GlassCard>

        {/* Live Execution Progress Widget */}
        {isRunning && (
          <GlassCard className="p-4 bg-blue/10 border-blue/30 text-left animate-pulse">
            <div className="flex justify-between items-center text-xs font-bold text-blue mb-1.5">
              <span className="flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 animate-spin" />
                Executing Pipeline...
              </span>
              <span>{progressPercent}%</span>
            </div>
            <div className="w-full bg-black/40 h-2 rounded-full overflow-hidden border border-blue/30">
              <div 
                className="bg-gradient-to-r from-blue to-cyan-400 h-full transition-all duration-300 shadow-glow"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-white/60 mt-2">
              Step {completedCount + 1} of {totalStepsCount} running
            </p>
          </GlassCard>
        )}
      </div>

      {/* 2. MAIN WORKFLOW CANVAS & MONITOR */}
      <div className="lg:col-span-9 flex flex-col gap-6">
        
        {/* PIPELINE HEADER CONTROLS */}
        {selectedWorkflow ? (
          <GlassCard className="p-5 bg-glass border-glass text-left" hoverEffect="none">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-white/10">
              <div className="flex-1">
                {isEditingName ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={tempName}
                      onChange={(e) => setTempName(e.target.value)}
                      className="bg-black/40 border border-blue/50 text-white font-bold text-lg px-3 py-1 rounded-lg focus:outline-none"
                    />
                    <button onClick={handleSaveWorkflow} className="p-1 text-emerald-400 hover:text-emerald-300">
                      <Check className="w-5 h-5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 group">
                    <h2 className="text-xl font-bold text-white tracking-tight">{selectedWorkflow.name}</h2>
                    <button onClick={() => setIsEditingName(true)} className="opacity-0 group-hover:opacity-100 transition-opacity text-white/40 hover:text-white">
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>
                )}
                
                <input
                  type="text"
                  placeholder="Add pipeline description..."
                  value={tempDesc}
                  onChange={(e) => setTempDesc(e.target.value)}
                  onBlur={handleSaveWorkflow}
                  className="bg-transparent text-xs text-white/50 w-full mt-1 border-none focus:outline-none focus:text-white/80"
                />

                <div className="flex items-center gap-4 mt-2 text-[11px] text-white/40 font-mono">
                  <span>Created: <strong className="text-white/70">{formatWorkflowDate(selectedWorkflow.createdAt || selectedWorkflow.created_at)}</strong></span>
                  <span>•</span>
                  <span>Steps: <strong className="text-blue">{selectedWorkflow.steps.length} Nodes</strong></span>
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={runPipeline}
                  disabled={isRunning}
                  className={`px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 shadow-lg transition-all ${
                    isRunning 
                      ? "bg-white/10 text-white/40 cursor-not-allowed"
                      : "bg-gradient-to-r from-blue to-cyan-500 hover:from-blue/90 hover:to-cyan-400 text-white shadow-blue/20 hover:scale-105"
                  }`}
                >
                  {isRunning ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Running...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-white" />
                      Run Pipeline
                    </>
                  )}
                </button>

                <GlassButton onClick={handleSaveWorkflow} size="sm">
                  <Save className="w-4 h-4 mr-1" /> Save
                </GlassButton>
                <GlassButton onClick={handleDuplicate} size="sm">
                  <Copy className="w-4 h-4 mr-1" /> Duplicate
                </GlassButton>
                <GlassButton onClick={handleShare} size="sm">
                  <Share2 className="w-4 h-4 mr-1" /> Share
                </GlassButton>
                <button onClick={handleDelete} className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* TAB NAVIGATION */}
            <div className="flex gap-4 mt-4 text-xs font-semibold">
              <button
                onClick={() => setActiveTab("builder")}
                className={`pb-2 border-b-2 transition-colors flex items-center gap-1.5 ${
                  activeTab === "builder" ? "border-blue text-blue" : "border-transparent text-white/50 hover:text-white"
                }`}
              >
                <Sliders className="w-3.5 h-3.5" /> Pipeline Canvas ({selectedWorkflow.steps.length})
              </button>
              <button
                onClick={() => setActiveTab("logs")}
                className={`pb-2 border-b-2 transition-colors flex items-center gap-1.5 ${
                  activeTab === "logs" ? "border-blue text-blue" : "border-transparent text-white/50 hover:text-white"
                }`}
              >
                <Terminal className="w-3.5 h-3.5" /> Live Terminal Logs ({consoleLogs.length})
              </button>
              <button
                onClick={() => setActiveTab("history")}
                className={`pb-2 border-b-2 transition-colors flex items-center gap-1.5 ${
                  activeTab === "history" ? "border-blue text-blue" : "border-transparent text-white/50 hover:text-white"
                }`}
              >
                <Clock className="w-3.5 h-3.5" /> Execution History ({executionHistory.length})
              </button>
            </div>
          </GlassCard>
        ) : (
          <GlassCard className="p-12 text-center">
            <Layers className="w-12 h-12 text-white/20 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-white">No Pipeline Selected</h3>
            <p className="text-xs text-white/50 mt-1 max-w-md mx-auto">Select a saved workflow from the left sidebar or create a new automation pipeline to begin.</p>
            <button
              onClick={handleCreateWorkflow}
              className="mt-6 px-6 py-2.5 rounded-xl bg-blue hover:bg-blue/90 text-white text-xs font-bold shadow-lg"
            >
              Create New Pipeline
            </button>
          </GlassCard>
        )}

        {/* 3. TAB CONTENT */}

        {/* TAB A: PIPELINE BUILDER CANVAS */}
        {selectedWorkflow && activeTab === "builder" && (
          <div className="flex flex-col gap-4">
            
            {/* SEQUENTIAL STEPS LIST */}
            <div className="flex flex-col gap-3 relative">
              {selectedWorkflow.steps.map((step, idx) => {
                const agent = AGENT_REGISTRY.find(a => a.id === step.agentId);
                const isRunningStep = step.status === "running";
                const isCompletedStep = step.status === "completed";
                const isFailedStep = step.status === "failed";

                return (
                  <React.Fragment key={step.id}>
                    {/* Visual Connection Line */}
                    {idx > 0 && (
                      <div className="flex justify-center -my-2 relative z-10">
                        <div className={`w-0.5 h-6 transition-all ${
                          isRunningStep ? "bg-gradient-to-b from-blue to-cyan-400 animate-pulse w-1" : "bg-white/20"
                        }`} />
                      </div>
                    )}

                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.05 }}
                    >
                      <GlassCard
                        hoverEffect="none"
                        className={`p-5 text-left border transition-all duration-300 relative ${
                          isRunningStep
                            ? "bg-blue/10 border-blue/60 shadow-glow"
                            : isCompletedStep
                            ? "bg-emerald-500/5 border-emerald-500/30"
                            : isFailedStep
                            ? "bg-rose-500/10 border-rose-500/40"
                            : "bg-black/30 border-white/10 hover:border-white/20"
                        }`}
                      >
                        {/* NODE HEADER */}
                        <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/10">
                          <div className="flex items-center gap-3">
                            <span className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center text-xs font-bold text-white font-mono">
                              {idx + 1}
                            </span>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="text-sm font-bold text-white">{step.name}</h3>
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue/20 text-blue font-semibold">
                                  {agent?.name || step.agentId}
                                </span>
                              </div>
                              <p className="text-[11px] text-white/40 font-mono mt-0.5">
                                Provider: <span className="text-white/70 uppercase">{step.provider || agent?.modelProvider || "openai"}</span> | Model: <span className="text-white/70">{step.model || "gpt-4o-mini"}</span>
                              </p>
                            </div>
                          </div>

                          {/* NODE STATUS & ACTIONS */}
                          <div className="flex items-center gap-2">
                            {/* Status Badge */}
                            {isRunningStep && (
                              <span className="px-2.5 py-1 rounded-full bg-blue/20 text-blue text-xs font-bold flex items-center gap-1.5 animate-pulse">
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Running
                              </span>
                            )}
                            {isCompletedStep && (
                              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Done
                              </span>
                            )}
                            {isFailedStep && (
                              <span className="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-400 text-xs font-bold flex items-center gap-1.5">
                                <AlertTriangle className="w-3.5 h-3.5" /> Failed
                              </span>
                            )}

                            {/* Node Controls */}
                            <button
                              onClick={() => setConfiguredStepId(step.id)}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                              title="Configure Node Settings"
                            >
                              <Settings2 className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => moveStep(idx, "up")}
                              disabled={idx === 0}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 disabled:opacity-30 transition-colors"
                              title="Move Up"
                            >
                              <ArrowUp className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => moveStep(idx, "down")}
                              disabled={idx === selectedWorkflow.steps.length - 1}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 disabled:opacity-30 transition-colors"
                              title="Move Down"
                            >
                              <ArrowDown className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => duplicateStep(idx)}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                              title="Duplicate Step"
                            >
                              <Copy className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => deleteStep(step.id)}
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors"
                              title="Delete Step"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* NODE CONTENT & INPUT/OUTPUT VIEWER */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                          {/* INPUT SECTION */}
                          <div>
                            <label className="text-[11px] font-bold text-white/50 uppercase tracking-wider block mb-1">
                              {idx === 0 ? "Initial Prompt / Input Data" : `Input (Passed from Step ${idx})`}
                            </label>
                            {idx === 0 ? (
                              <textarea
                                value={step.input}
                                onChange={(e) => updateStep(step.id, { input: e.target.value })}
                                placeholder="Enter input seed topic or prompt text..."
                                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue/50 h-24 resize-none"
                              />
                            ) : (
                              <div className="w-full bg-black/20 border border-white/5 rounded-xl p-3 text-xs text-white/60 h-24 overflow-y-auto font-mono">
                                {selectedWorkflow.steps[idx - 1]?.output ? (
                                  <span className="text-white/80">{selectedWorkflow.steps[idx - 1].output?.slice(0, 200)}...</span>
                                ) : (
                                  <span className="italic text-white/30">Will receive output automatically from Step {idx}</span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* OUTPUT SECTION */}
                          <div>
                            <div className="flex justify-between items-center mb-1">
                              <label className="text-[11px] font-bold text-white/50 uppercase tracking-wider">
                                Generated Output
                              </label>
                              {step.output && (
                                <button
                                  onClick={() => setStepViewOutputId(step.id)}
                                  className="text-[10px] text-blue hover:underline flex items-center gap-1 font-semibold"
                                >
                                  <Eye className="w-3 h-3" /> View Full Output
                                </button>
                              )}
                            </div>

                            <div className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white/90 h-24 overflow-y-auto font-mono">
                              {step.output ? (
                                <span>{step.output}</span>
                              ) : isRunningStep ? (
                                <span className="text-blue italic flex items-center gap-2">
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Processing AI output...
                                </span>
                              ) : (
                                <span className="text-white/30 italic">No output generated yet</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* METRICS FOOTER */}
                        {isCompletedStep && step.executionTimeMs && (
                          <div className="mt-3 pt-2 border-t border-white/5 flex items-center gap-4 text-[10px] text-white/40 font-mono">
                            <span>Duration: <strong className="text-emerald-400">{(step.executionTimeMs / 1000).toFixed(2)}s</strong></span>
                            <span>•</span>
                            <span>Tokens Used: <strong className="text-white/70">{step.tokensUsed || "N/A"}</strong></span>
                            <span>•</span>
                            <span>Provider: <strong className="text-white/70">{step.providerUsed || "OpenAI"}</strong></span>
                          </div>
                        )}
                      </GlassCard>
                    </motion.div>
                  </React.Fragment>
                );
              })}
            </div>

            {/* ADD STEP BUTTON */}
            <button
              onClick={addStep}
              className="w-full py-4 rounded-xl border-2 border-dashed border-white/15 hover:border-blue/50 bg-white/5 hover:bg-blue/5 text-white/70 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-all"
            >
              <Plus className="w-4 h-4" /> Add Processing Node
            </button>
          </div>
        )}

        {/* TAB B: LIVE TERMINAL LOGS */}
        {selectedWorkflow && activeTab === "logs" && (
          <GlassCard className="p-4 bg-black/60 border-white/10 font-mono text-xs text-left" hoverEffect="none">
            <div className="flex justify-between items-center pb-2 border-b border-white/10 mb-3">
              <span className="text-white/60 font-bold flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" /> Live Execution Stream
              </span>
              <button 
                onClick={() => setConsoleLogs([])}
                className="text-[11px] text-white/40 hover:text-white px-2 py-1 bg-white/5 rounded"
              >
                Clear Terminal
              </button>
            </div>
            
            <div className="min-h-[300px] max-h-[500px] overflow-y-auto flex flex-col gap-1.5 pr-2">
              {consoleLogs.map((log, i) => (
                <div 
                  key={i} 
                  className={`py-0.5 border-b border-white/5 ${
                    log.includes("[ERROR]") ? "text-rose-400 font-bold" : log.includes("completed") ? "text-emerald-400" : "text-cyan-300/90"
                  }`}
                >
                  {log}
                </div>
              ))}
              {consoleLogs.length === 0 && (
                <div className="text-white/30 italic text-center py-12">
                  Console logs are clear. Run the pipeline to stream execution output.
                </div>
              )}
              <div ref={consoleEndRef} />
            </div>
          </GlassCard>
        )}

        {/* TAB C: EXECUTION HISTORY */}
        {selectedWorkflow && activeTab === "history" && (
          <GlassCard className="p-4 bg-glass border-glass text-left" hoverEffect="none">
            <h3 className="text-sm font-bold text-white mb-3">Pipeline Execution Runs</h3>
            <div className="flex flex-col gap-2">
              {executionHistory.map((run) => (
                <div key={run.id} className="p-3 bg-black/30 border border-white/10 rounded-xl">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-white font-mono">{run.id}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      run.status === "completed" ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"
                    }`}>
                      {run.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="text-[11px] text-white/50 mt-1 flex gap-4 font-mono">
                    <span>Started: {formatWorkflowDate(run.startTime)}</span>
                    <span>Finished: {formatWorkflowDate(run.endTime)}</span>
                  </div>
                </div>
              ))}
              {executionHistory.length === 0 && (
                <div className="text-center py-10 text-xs text-white/40">
                  No previous run logs recorded for this session.
                </div>
              )}
            </div>
          </GlassCard>
        )}

        {/* TAB D: TEMPLATES GALLERY */}
        {activeTab === "templates" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {WORKFLOW_TEMPLATES.map((tmpl) => (
              <GlassCard key={tmpl.id} className="p-5 text-left flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">{tmpl.name}</h3>
                  <p className="text-xs text-white/60 mt-1">{tmpl.description}</p>
                  <div className="mt-3 flex gap-2">
                    <span className="text-[10px] bg-blue/20 text-blue font-mono px-2 py-0.5 rounded">
                      {tmpl.steps.length} Steps
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => handleLoadTemplate(tmpl)}
                  className="mt-5 w-full py-2 rounded-xl bg-blue/20 hover:bg-blue/30 text-blue font-bold text-xs transition-colors"
                >
                  Use Template
                </button>
              </GlassCard>
            ))}
          </div>
        )}

      </div>

      {/* 4. STEP CONFIGURATION MODAL / DRAWER */}
      <AnimatePresence>
        {configuredStepId && activeConfiguredStep && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-black/90 border border-white/20 rounded-2xl p-6 max-w-lg w-full text-left max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <div className="flex justify-between items-center pb-3 border-b border-white/10 mb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Settings2 className="w-5 h-5 text-blue" />
                  Configure Step Node
                </h3>
                <button 
                  onClick={() => setConfiguredStepId(null)}
                  className="p-1 rounded bg-white/10 hover:bg-white/20 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col gap-4">
                {/* Node Name */}
                <div>
                  <label className="text-xs font-bold text-white/70 mb-1 block">Node Name</label>
                  <input
                    type="text"
                    value={activeConfiguredStep.name}
                    onChange={(e) => updateStep(activeConfiguredStep.id, { name: e.target.value })}
                    className="w-full bg-black/40 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue"
                  />
                </div>

                {/* Agent Selector */}
                <div>
                  <label className="text-xs font-bold text-white/70 mb-1 block">Assigned AI Agent</label>
                  <select
                    value={activeConfiguredStep.agentId}
                    onChange={(e) => {
                      const selAgent = AGENT_REGISTRY.find(a => a.id === e.target.value);
                      updateStep(activeConfiguredStep.id, {
                        agentId: e.target.value,
                        name: selAgent ? selAgent.name : activeConfiguredStep.name
                      });
                    }}
                    className="w-full bg-black/40 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue"
                  >
                    {AGENT_REGISTRY.map((agent) => (
                      <option key={agent.id} value={agent.id} className="bg-slate-900 text-white">
                        {agent.name} ({agent.category})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Provider Selector */}
                <div>
                  <label className="text-xs font-bold text-white/70 mb-1 block">AI Provider</label>
                  <select
                    value={activeConfiguredStep.provider || "openai"}
                    onChange={(e) => updateStep(activeConfiguredStep.id, { provider: e.target.value })}
                    className="w-full bg-black/40 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue"
                  >
                    <option value="openai" className="bg-slate-900 text-white">OpenAI</option>
                  </select>
                </div>

                {/* Model Selector */}
                <div>
                  <label className="text-xs font-bold text-white/70 mb-1 block">Model Selection</label>
                  <select
                    value={activeConfiguredStep.model || "gpt-4o-mini"}
                    onChange={(e) => updateStep(activeConfiguredStep.id, { model: e.target.value })}
                    className="w-full bg-black/40 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue"
                  >
                    {SUPPORTED_MODELS.map((m) => (
                      <option key={m.id} value={m.id} className="bg-slate-900 text-white">
                        {m.name} ({m.provider})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Temperature Slider */}
                <div>
                  <div className="flex justify-between text-xs font-bold text-white/70 mb-1">
                    <span>Temperature</span>
                    <span>{activeConfiguredStep.temperature ?? 0.7}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={activeConfiguredStep.temperature ?? 0.7}
                    onChange={(e) => updateStep(activeConfiguredStep.id, { temperature: parseFloat(e.target.value) })}
                    className="w-full accent-blue"
                  />
                </div>

                {/* Custom System Prompt */}
                <div>
                  <label className="text-xs font-bold text-white/70 mb-1 block">System Prompt Override</label>
                  <textarea
                    rows={4}
                    value={activeConfiguredStep.systemPrompt || activeConfiguredStep.promptOverride || ""}
                    onChange={(e) => updateStep(activeConfiguredStep.id, { systemPrompt: e.target.value })}
                    placeholder="Enter system prompt guidelines for this specific node..."
                    className="w-full bg-black/40 border border-white/15 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-blue resize-none"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setConfiguredStepId(null)}
                  className="px-5 py-2 bg-blue hover:bg-blue/90 text-white text-xs font-bold rounded-xl"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 5. FULL OUTPUT MODAL */}
      <AnimatePresence>
        {stepViewOutputId && activeOutputStep && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-black/90 border border-white/20 rounded-2xl p-6 max-w-2xl w-full text-left max-h-[85vh] flex flex-col shadow-2xl"
            >
              <div className="flex justify-between items-center pb-3 border-b border-white/10 mb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <FileCode className="w-5 h-5 text-emerald-400" />
                  Output: {activeOutputStep.name}
                </h3>
                <button 
                  onClick={() => setStepViewOutputId(null)}
                  className="p-1 rounded bg-white/10 hover:bg-white/20 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto bg-black/50 border border-white/10 rounded-xl p-4 font-mono text-xs text-white/90 whitespace-pre-wrap">
                {activeOutputStep.output}
              </div>

              <div className="mt-4 flex justify-between items-center">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(activeOutputStep.output || "");
                    toast("Copied output to clipboard!", "success");
                  }}
                  className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy Text
                </button>
                <button
                  onClick={() => setStepViewOutputId(null)}
                  className="px-5 py-2 bg-blue text-white text-xs font-bold rounded-xl"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

export default function WorkflowsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-white/50">Loading Workflow Builder...</div>}>
      <WorkflowsContent />
    </Suspense>
  );
}
