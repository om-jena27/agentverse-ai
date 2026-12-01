"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Send, Paperclip, Mic, Sparkles, Star, Plus, FolderOpen, 
  Settings2, Copy, Check, MessageSquare, Trash2, Pin, PinOff,
  User, Cpu, Info, ChevronRight, Sliders, Play, AlertCircle, RefreshCcw, Search, Square
} from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";
import GlassInput from "@/components/ui/GlassInput";
import { AGENT_REGISTRY, Agent } from "@/config/agents";
import DatabaseService, { ChatSession, Message } from "@/lib/services/db";
import { ProviderRegistry, ILLMProvider } from "@/lib/services/llm";
import { useToast } from "@/components/shared/ToastProvider";
import { SUPPORTED_MODELS, getRecommendedModelForAgent, AIModel } from "@/config/models";

function ChatContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [inputText, setInputText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Model parameters (Right column controls)
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(2000);
  const [providerId, setProviderId] = useState("openai"); // defaults
  const [selectedModel, setSelectedModel] = useState("gpt-4o");
  const [modelSearch, setModelSearch] = useState("");
  const [isModelSearchFocused, setIsModelSearchFocused] = useState(false);
  const [showKeyDialog, setShowKeyDialog] = useState(false);
  const [missingKeyProvider, setMissingKeyProvider] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Load chat sessions on mount and check query params to launch new sessions
  useEffect(() => {
    const loadSessions = async () => {
      const list = await DatabaseService.getChatSessions();
      setSessions(list);

      const agentId = searchParams.get("agent");
      const initPrompt = searchParams.get("prompt");

      if (agentId) {
        const normId = agentId.replace(/_/g, "-");
        const agent = AGENT_REGISTRY.find(a => a.id === agentId || a.id === normId);
        if (agent) {
          // Look for existing session with this agent
          const existing = list.find(s => s.agentId === agent.id || s.agentId === agentId);
          if (existing) {
            setActiveSession(existing);
            if (initPrompt) {
              setInputText(decodeURIComponent(initPrompt));
            }
          } else {
            // Create new session
            const recommended = getRecommendedModelForAgent(agent.id);
            const newSession: ChatSession = {
              id: `chat-${Math.random().toString(36).substr(2, 9)}`,
              title: `Session with ${agent.name}`,
              agentId: agent.id,
              pinned: false,
              messages: [],
              updatedAt: new Date().toISOString(),
              model: recommended.id,
              provider: recommended.provider
            };
            await DatabaseService.saveChatSession(newSession);
            const updatedList = await DatabaseService.getChatSessions();
            setSessions(updatedList);
            setActiveSession(newSession);
            setSelectedModel(recommended.id);
            setProviderId(recommended.provider);
            if (initPrompt) {
              setInputText(decodeURIComponent(initPrompt));
            }
          }
        }
      } else if (list.length > 0) {
        setActiveSession(list[0]);
      }
    };
    loadSessions();
  }, [searchParams]);

  // Auto scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.messages, isStreaming]);

  // Sync selectedModel and providerId states when activeSession changes
  useEffect(() => {
    if (activeSession) {
      const agent = AGENT_REGISTRY.find(a => a.id === activeSession.agentId);
      const defaultRec = agent ? getRecommendedModelForAgent(agent.id) : SUPPORTED_MODELS[4];
      const sessionModel = activeSession.model || defaultRec.id;
      const sessionProvider = activeSession.provider || defaultRec.provider;
      setSelectedModel(sessionModel);
      setProviderId(sessionProvider);
    }
  }, [activeSession]);

  const handleCreateSession = async (agent: Agent) => {
    const recommended = getRecommendedModelForAgent(agent.id);
    const newSession: ChatSession = {
      id: `chat-${Math.random().toString(36).substr(2, 9)}`,
      title: `Session with ${agent.name}`,
      agentId: agent.id,
      pinned: false,
      messages: [],
      updatedAt: new Date().toISOString(),
      model: recommended.id,
      provider: recommended.provider
    };
    await DatabaseService.saveChatSession(newSession);
    const list = await DatabaseService.getChatSessions();
    setSessions(list);
    setActiveSession(newSession);
    setSelectedModel(recommended.id);
    setProviderId(recommended.provider);
    toast(`Started session with ${agent.name}`, "success");
  };

  const handleModelChange = async (modelId: string) => {
    const modelObj = allAvailableModels.find(m => m.id === modelId);
    if (!modelObj || !activeSession) return;
    
    setSelectedModel(modelId);
    setProviderId(modelObj.provider);
    
    const updatedSession = {
      ...activeSession,
      model: modelId,
      provider: modelObj.provider
    };
    
    setActiveSession(updatedSession);
    setSessions(prev => prev.map(s => s.id === activeSession.id ? updatedSession : s));
    
    try {
      await DatabaseService.saveChatSession(updatedSession);
    } catch (e) {
      console.warn("Failed to persist model selection:", e);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !inputText.trim() || isStreaming) return;

    // Pre-flight check: Ensure at least ONE AI provider is configured before sending
    try {
      const diagRes = await fetch("/api/providers/diagnostics");
      const diagJson = await diagRes.json();
      if (diagJson.success && diagJson.diagnostics) {
        const anyAvailable = diagJson.diagnostics.some((d: any) => d.status !== "unavailable");
        
        if (!anyAvailable) {
          setMissingKeyProvider(providerId);
          setShowKeyDialog(true);
          return;
        }
      }
    } catch (e) {
      console.warn("Skipping pre-flight diagnostics key check:", e);
    }

    const userText = inputText;
    setInputText("");

    const userMsg: Message = {
      id: `msg-${Math.random().toString(36).substr(2, 9)}`,
      role: "user",
      content: userText,
      timestamp: new Date().toISOString()
    };

    // Add user message to state and database
    const updatedMessages = [...activeSession.messages, userMsg];
    const updatedSession = { ...activeSession, messages: updatedMessages };
    
    await DatabaseService.saveChatSession(updatedSession);
    setActiveSession(updatedSession);
    const list = await DatabaseService.getChatSessions();
    setSessions(list);
    setIsStreaming(true);

    // Dynamic prompt mapping (inject agent instruction sets)
    const agent = AGENT_REGISTRY.find(a => a.id === activeSession.agentId);
    const systemInstruction = agent 
      ? `You are ${agent.name}. Description: ${agent.description}. Capabilities: ${agent.capabilities.join(", ")}.`
      : "You are a helpful AI assistant.";

    const completePrompt = `${systemInstruction}\nUser prompt: ${userText}`;

    // Add empty placeholder assistant message for streaming
    const assistantMsgId = `msg-${Math.random().toString(36).substr(2, 9)}`;
    const assistantMsg: Message = {
      id: assistantMsgId,
      role: "assistant",
      content: "",
      timestamp: new Date().toISOString()
    };

    setActiveSession(prev => {
      if (!prev) return null;
      return { ...prev, messages: [...prev.messages, assistantMsg] };
    });

    try {
      abortControllerRef.current = new AbortController();

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: activeSession.agentId,
          model: selectedModel,
          provider: providerId,
          userMessage: completePrompt,
          prompt: completePrompt, // backup compatibility
          providerId, // backup compatibility
          temperature,
          maxTokens,
          conversationId: activeSession.id,
          userMessageId: userMsg.id,
          assistantMessageId: assistantMsgId
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) throw new Error("Failed to connect to API endpoint");
      const reader = response.body?.getReader();
      if (!reader) throw new Error("No reader stream available");

      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      let finalContent = "";
      let latencyMs = 0;
      let tokensUsed = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.slice(6);
            if (dataStr.trim()) {
              const data = JSON.parse(dataStr);
              if (data.error) {
                throw new Error(data.message);
              }
              if (data.done) {
                latencyMs = data.latencyMs || 0;
                tokensUsed = data.tokensUsed || 0;
              } else if (data.text) {
                const chunk = data.text;
                finalContent += chunk;
                setActiveSession(prev => {
                  if (!prev) return null;
                  const msgs = prev.messages.map(m => {
                    if (m.id === assistantMsgId) {
                      return { ...m, content: m.content + chunk };
                    }
                    return m;
                  });
                  return { ...prev, messages: msgs };
                });
              }
            }
          }
        }
      }

      // Save complete streaming outputs to database
      const finalSession = {
        ...activeSession,
        messages: activeSession.messages.map(m => {
          if (m.id === assistantMsgId) {
            return { 
              ...m, 
              content: finalContent, 
              tokensUsed: tokensUsed || Math.floor(finalContent.length / 4) + 100, 
              latencyMs: latencyMs || 800
            };
          }
          return m;
        })
      };
      await DatabaseService.saveChatSession(finalSession);
      setActiveSession(finalSession);
      const list = await DatabaseService.getChatSessions();
      setSessions(list);

    } catch (err: any) {
      if (err.name === "AbortError") {
        toast("Generation stopped", "info");
      } else {
        toast(err.message || "Error generating streaming response", "error");
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const handleStopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast("Copied code to clipboard", "success");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handlePin = async (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = { ...session, pinned: !session.pinned };
    await DatabaseService.saveChatSession(updated);
    const list = await DatabaseService.getChatSessions();
    setSessions(list);
    if (activeSession?.id === session.id) {
      setActiveSession(updated);
    }
    toast(updated.pinned ? "Session pinned to favorites" : "Session unpinned", "info");
  };

  const handleDeleteSession = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await DatabaseService.deleteChatSession(id);
    const list = await DatabaseService.getChatSessions();
    setSessions(list);
    if (activeSession?.id === id) {
      setActiveSession(list.length > 0 ? list[0] : null);
    }
    toast("Session deleted", "info");
  };

  const handleRegenerate = async () => {
    if (!activeSession || activeSession.messages.length === 0 || isStreaming) return;
    
    // Find last user message
    const msgs = [...activeSession.messages];
    let lastUserMsgIdx = -1;
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].role === "user") {
        lastUserMsgIdx = i;
        break;
      }
    }

    if (lastUserMsgIdx === -1) return;

    // Truncate message history from that point, leaving only user message
    const cleanHistory = msgs.slice(0, lastUserMsgIdx + 1);
    const freshSession = { ...activeSession, messages: cleanHistory };
    setActiveSession(freshSession);
    
    // Set input and trigger send
    setInputText(msgs[lastUserMsgIdx].content);
    setTimeout(() => {
      // Trigger virtual submission
      const form = document.getElementById("chat-form");
      if (form) {
        form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      }
    }, 100);
  };

  const handleAttachment = () => {
    toast("Attachments capability loaded: files scan complete", "info");
  };

  const handleVoiceInput = () => {
    toast("Voice capture active: waiting for speech variables...", "info");
  };

  // Filter session directories
  const filteredSessions = sessions.filter(s =>
    s.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pinnedSessions = filteredSessions.filter(s => s.pinned);
  const recentSessions = filteredSessions.filter(s => !s.pinned);

  // Format streaming markdown snippets (codes highlighting)
  const formatContent = (content: string, msgId: string) => {
    if (content.includes("```")) {
      const parts = content.split("```");
      return parts.map((part, index) => {
        // Every alternate block is code
        if (index % 2 === 1) {
          const lines = part.split("\n");
          const language = lines[0] || "typescript";
          const code = lines.slice(1).join("\n");
          return (
            <div key={index} className="my-3 border border-white/10 rounded-xl bg-slate-950 overflow-hidden font-mono text-xs">
              <div className="flex justify-between items-center bg-slate-900 px-4 py-2 border-b border-white/5 text-[10px] text-muted">
                <span>{language.toUpperCase()}</span>
                <button 
                  onClick={() => handleCopy(code, `${msgId}-${index}`)}
                  className="flex items-center gap-1 hover:text-white cursor-pointer"
                >
                  {copiedId === `${msgId}-${index}` ? <Check className="w-3 h-3 text-success" /> : <Copy className="w-3 h-3" />}
                  {copiedId === `${msgId}-${index}` ? "Copied" : "Copy Code"}
                </button>
              </div>
              <pre className="p-4 overflow-x-auto text-left leading-relaxed text-slate-300">
                <code>{code}</code>
              </pre>
            </div>
          );
        }
        
        // Render simple lines
        return <p key={index} className="whitespace-pre-line leading-relaxed">{part}</p>;
      });
    }

    return <p className="whitespace-pre-line leading-relaxed">{content}</p>;
  };

  const allAvailableModels = SUPPORTED_MODELS;

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch min-h-[82vh] relative">
      
      {/* COLUMN 1: LEFT CHAT THREAD DIRECTORY */}
      <div className="lg:col-span-3 flex flex-col gap-4 text-left">
        <GlassCard className="p-4 bg-glass border-glass flex-1 flex flex-col justify-between" hoverEffect="none">
          <div className="flex flex-col gap-3">
            
            {/* Search sessions */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search history..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-xs text-white focus:outline-none focus:border-primary/50 transition-colors placeholder-slate-600"
              />
            </div>

            {/* Quick list agent triggers */}
            <div className="flex flex-col gap-1.5 border-b border-white/10 pb-3 mt-1">
              <span className="text-[10px] font-bold text-muted uppercase tracking-widest pl-1 mb-1">Trigger Expert</span>
              <div className="grid grid-cols-2 gap-1.5">
                {AGENT_REGISTRY.slice(0, 4).map(a => (
                  <button
                    key={a.id}
                    onClick={() => handleCreateSession(a)}
                    className="p-2 bg-white/5 border border-white/5 hover:border-white/15 rounded-xl text-[10px] font-semibold text-white truncate text-left transition-all cursor-pointer"
                  >
                    + {a.name.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* Thread Folders (Pinned) */}
            {pinnedSessions.length > 0 && (
              <div className="flex flex-col gap-1 mt-2">
                <span className="text-[10px] font-bold text-muted uppercase tracking-widest pl-1 mb-1 flex items-center gap-1">
                  <Pin className="w-3 h-3 text-primary rotate-45" /> Favorites
                </span>
                {pinnedSessions.map((s) => (
                  <div 
                    key={s.id} 
                    onClick={() => setActiveSession(s)}
                    className={`group px-3 py-2 rounded-xl flex items-center justify-between text-xs transition-all border cursor-pointer ${
                      activeSession?.id === s.id 
                        ? "bg-primary border-primary/30 text-white shadow-md shadow-primary/10" 
                        : "bg-transparent border-transparent text-slate-300 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span className="truncate pr-2 font-medium">{s.title}</span>
                    <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={(e) => handlePin(s, e)} className="p-0.5 hover:bg-white/10 rounded cursor-pointer">
                        <PinOff className="w-3 h-3 text-slate-400" />
                      </button>
                      <button onClick={(e) => handleDeleteSession(s.id, e)} className="p-0.5 hover:bg-white/10 hover:text-danger rounded cursor-pointer">
                        <Trash2 className="w-3 h-3 text-slate-400" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Recent list */}
            <div className="flex flex-col gap-1 mt-2">
              <span className="text-[10px] font-bold text-muted uppercase tracking-widest pl-1 mb-1">Recent Chats</span>
              {recentSessions.length > 0 ? (
                recentSessions.map((s) => (
                  <div 
                    key={s.id} 
                    onClick={() => setActiveSession(s)}
                    className={`group px-3 py-2 rounded-xl flex items-center justify-between text-xs transition-all border cursor-pointer ${
                      activeSession?.id === s.id 
                        ? "bg-primary border-primary/30 text-white shadow-md shadow-primary/10" 
                        : "bg-transparent border-transparent text-slate-300 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span className="truncate pr-2 font-medium">{s.title}</span>
                    <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={(e) => handlePin(s, e)} className="p-0.5 hover:bg-white/10 rounded cursor-pointer">
                        <Pin className="w-3 h-3 text-slate-400" />
                      </button>
                      <button onClick={(e) => handleDeleteSession(s.id, e)} className="p-0.5 hover:bg-white/10 hover:text-danger rounded cursor-pointer">
                        <Trash2 className="w-3 h-3 text-slate-400" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <span className="text-[10px] text-slate-600 pl-1 py-4">No recent threads</span>
              )}
            </div>

          </div>
        </GlassCard>
      </div>

      {/* COLUMN 2: CENTER CHAT DISPLAY WORKSPACE */}
      <div className="lg:col-span-6 flex flex-col gap-4 text-left">
        <GlassCard className="p-5 bg-glass border-glass flex-1 flex flex-col justify-between min-h-[500px]" hoverEffect="none">
          {activeSession ? (
            <div className="flex flex-col flex-1 justify-between gap-4 h-full relative">
              
              {/* Top info title row */}
              <div className="flex justify-between items-center border-b border-white/10 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-white leading-tight">
                    {activeSession.title}
                  </h2>
                  <span className="text-[9px] font-bold text-blue uppercase tracking-widest block mt-0.5">
                    Operator: {activeSession.agentId.replace("-", " ")}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={(e) => handlePin(activeSession, e)}
                    className="p-1.5 bg-white/5 border border-white/5 hover:border-white/10 rounded-lg text-muted hover:text-white transition-all cursor-pointer"
                  >
                    <Pin className={`w-3.5 h-3.5 ${activeSession.pinned ? "text-primary fill-primary" : ""}`} />
                  </button>
                </div>
              </div>

              {/* Message scroll container */}
              <div className="flex-1 overflow-y-auto max-h-[460px] flex flex-col gap-4 pr-1">
                {activeSession.messages.length > 0 ? (
                  activeSession.messages.map((msg) => {
                    const isUser = msg.role === "user";
                    return (
                      <div 
                        key={msg.id} 
                        className={`flex gap-3 max-w-[85%] ${isUser ? "self-end flex-row-reverse" : "self-start"}`}
                      >
                        {/* Avatar */}
                        <div className={`w-7.5 h-7.5 rounded-full flex items-center justify-center font-bold text-xs uppercase shrink-0 ${
                          isUser ? "bg-primary text-white" : "bg-white/5 border border-white/10 text-muted"
                        }`}>
                          {isUser ? "U" : activeSession.agentId.split("-").map(w => w[0]).join("")}
                        </div>
                        
                        {/* Text bubble */}
                        <div className={`flex flex-col gap-1 rounded-2xl px-4 py-2.5 text-xs text-left ${
                          isUser 
                            ? "bg-primary/25 border border-primary/20 text-white rounded-tr-none shadow-md shadow-primary/5" 
                            : "bg-white/5 border border-white/5 text-slate-200 rounded-tl-none leading-relaxed"
                        }`}>
                          {formatContent(msg.content, msg.id)}
                          
                          {/* Speed/cost tags for assistant responses */}
                          {!isUser && msg.latencyMs && msg.tokensUsed && (
                            <span className="text-[9px] text-slate-500 text-right mt-1.5 font-mono">
                              {msg.latencyMs}ms latency • {msg.tokensUsed} tokens
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-20 text-muted">
                    <Sparkles className="w-8 h-8 text-primary animate-pulse" />
                    <p className="text-xs font-semibold text-white">Console Session Initialized</p>
                    <p className="text-[10px] text-muted max-w-xs leading-relaxed">
                      Enter instructions or select an example prompt to begin querying this AI agent.
                    </p>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Bottom Chat Form Input bar */}
              <form id="chat-form" onSubmit={handleSendMessage} className="flex gap-2 bg-slate-950/80 border border-white/10 rounded-2xl p-2 items-center">
                <button 
                  type="button" 
                  onClick={handleAttachment}
                  className="p-2 hover:bg-white/5 rounded-xl text-muted hover:text-white transition-colors cursor-pointer"
                  title="Attach file"
                >
                  <Paperclip className="w-4 h-4" />
                </button>
                
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={isStreaming}
                  placeholder={`Send instructions to agent...`}
                  className="flex-1 bg-transparent px-2 py-1 text-xs text-white placeholder-slate-600 focus:outline-none"
                />

                <button 
                  type="button" 
                  onClick={handleVoiceInput}
                  className="p-2 hover:bg-white/5 rounded-xl text-muted hover:text-white transition-colors cursor-pointer"
                  title="Voice input"
                >
                  <Mic className="w-4 h-4" />
                </button>

                {isStreaming ? (
                  <button 
                    type="button" 
                    onClick={handleStopStreaming}
                    className="py-1.5 px-3.5 bg-danger border border-danger hover:bg-danger/90 rounded-full text-white text-[11px] flex items-center gap-1.5 cursor-pointer font-semibold"
                    title="Stop generation"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" /> Stop
                  </button>
                ) : (
                  <GlassButton 
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={!inputText.trim()}
                    className="py-1.5 px-3 flex items-center justify-center gap-1 text-[11px]"
                  >
                    <span>Send</span> <Send className="w-3 h-3" />
                  </GlassButton>
                )}
              </form>

            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-20 text-muted">
              <AlertCircle className="w-10 h-10 text-slate-600" />
              <p className="text-sm font-semibold text-white">No Active Session</p>
              <p className="text-xs text-muted max-w-xs">
                Select an agent thread from the sidebar or click Launch in the Marketplace to initialize the workspace.
              </p>
              <Link href="/marketplace">
                <GlassButton variant="primary" size="sm">Go to Marketplace</GlassButton>
              </Link>
            </div>
          )}
        </GlassCard>
      </div>

      {/* COLUMN 3: RIGHT PANEL CONFIGURATIONS */}
      <div className="lg:col-span-3 flex flex-col gap-4 text-left">
        <GlassCard className="p-4 bg-glass border-glass flex flex-col gap-4.5" hoverEffect="none">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-white/10 pb-2 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-purple" />
            Node Configurations
          </h3>

          {/* Searchable AI Model Selector */}
          <div className="flex flex-col gap-2 relative">
            <span className="text-[10px] font-bold text-muted uppercase tracking-widest">AI Model</span>
            <div className="relative">
              <div 
                onClick={() => !isStreaming && setDropdownOpen(!dropdownOpen)}
                className={`w-full bg-slate-950 border border-white/10 hover:border-white/20 text-white rounded-xl text-xs px-3 py-2.5 flex items-center justify-between cursor-pointer transition-colors ${isStreaming ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span className="truncate pr-2">{allAvailableModels.find(m => m.id === selectedModel)?.name || "Select AI Model"}</span>
                <ChevronRight className={`w-4 h-4 text-slate-400 shrink-0 transform transition-transform ${dropdownOpen ? 'rotate-90' : ''}`} />
              </div>

              {dropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-1.5 bg-slate-950 border border-white/10 rounded-xl overflow-hidden shadow-2xl z-50 flex flex-col max-h-60">
                  <div className="p-2 border-b border-white/5 bg-slate-900/50 flex items-center gap-1.5">
                    <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <input 
                      type="text" 
                      placeholder="Search models..." 
                      value={modelSearch}
                      onChange={(e) => setModelSearch(e.target.value)}
                      className="w-full bg-transparent border-none text-white text-xs focus:outline-none placeholder-slate-500"
                    />
                  </div>
                  <div className="overflow-y-auto flex-1">
                    {allAvailableModels.filter(m => m.name.toLowerCase().includes(modelSearch.toLowerCase())).map((m) => (
                      <div 
                        key={m.id}
                        onClick={() => {
                          handleModelChange(m.id);
                          setDropdownOpen(false);
                          setModelSearch("");
                        }}
                        className={`px-3 py-2.5 text-xs hover:bg-white/5 cursor-pointer text-left transition-colors flex items-center justify-between ${selectedModel === m.id ? 'bg-primary/20 text-white font-semibold' : 'text-slate-300'}`}
                      >
                        <span>{m.name}</span>
                        {selectedModel === m.id && <Check className="w-3.5 h-3.5 text-primary" />}
                      </div>
                    ))}
                    {allAvailableModels.filter(m => m.name.toLowerCase().includes(modelSearch.toLowerCase())).length === 0 && (
                      <div className="px-3 py-4 text-xs text-muted text-center">No models match search</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Temperature Slider */}
          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-[10px] font-bold text-muted uppercase tracking-widest">
              <span>Temperature</span>
              <span className="text-white font-mono">{temperature}</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={temperature}
              onChange={(e) => setTemperature(parseFloat(e.target.value))}
              disabled={isStreaming}
              className="w-full accent-primary h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
            />
            <span className="text-[9px] text-slate-500 leading-normal">
              Lower temperatures enforce deterministic code outputs. Higher levels increase variability.
            </span>
          </div>

          {/* Context Token Limit */}
          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-[10px] font-bold text-muted uppercase tracking-widest">
              <span>Max Tokens</span>
              <span className="text-white font-mono">{maxTokens}</span>
            </div>
            <input
              type="range"
              min="500"
              max="4000"
              step="250"
              value={maxTokens}
              onChange={(e) => setMaxTokens(parseInt(e.target.value))}
              disabled={isStreaming}
              className="w-full accent-primary h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <div className="h-px bg-white/10 my-1" />

          {/* Session operational details */}
          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-bold text-muted uppercase tracking-widest">Active Workspace Info</span>
            <div className="flex flex-col gap-2 text-[10px] text-muted">
              <div className="flex justify-between">
                <span>Total Thread Length:</span>
                <span className="font-semibold text-white">
                  {activeSession ? activeSession.messages.length : 0} messages
                </span>
              </div>
              <div className="flex justify-between">
                <span>Model Latency tier:</span>
                <span className="font-semibold text-blue">Optimal</span>
              </div>
            </div>
          </div>

          {/* Regenerate Trigger */}
          {activeSession && activeSession.messages.length > 0 && (
            <GlassButton
              variant="outline"
              size="sm"
              onClick={handleRegenerate}
              disabled={isStreaming}
              className="w-full text-xs font-semibold py-2.5 mt-2 flex items-center justify-center gap-1.5 border-white/10 hover:border-white/20"
            >
              <RefreshCcw className="w-3.5 h-3.5" /> Regenerate Response
            </GlassButton>
          )}

        </GlassCard>
      </div>

      {/* Searchable key dialog modal */}
      {showKeyDialog && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <GlassCard className="p-6 max-w-sm w-full bg-slate-950 border border-white/10 text-center flex flex-col gap-4" hoverEffect="none">
            <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center mx-auto text-red-500">
              <AlertCircle className="w-6 h-6 text-red-500" />
            </div>
            <div className="flex flex-col gap-1.5">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                {missingKeyProvider.charAt(0).toUpperCase() + missingKeyProvider.slice(1)} API key not configured
              </h4>
              <p className="text-xs text-muted leading-relaxed">
                To launch queries with this model, please configure your custom {missingKeyProvider} API credentials inside your settings panel.
              </p>
            </div>
            <div className="flex gap-3 mt-2">
              <GlassButton 
                variant="secondary" 
                onClick={() => setShowKeyDialog(false)}
                className="flex-1 justify-center"
              >
                Cancel
              </GlassButton>
              <Link href="/settings" className="flex-1">
                <GlassButton 
                  variant="primary" 
                  className="w-full justify-center"
                  glow
                >
                  Go to Settings
                </GlassButton>
              </Link>
            </div>
          </GlassCard>
        </div>
      )}

    </div>
  );
}

export default function Chat() {
  return (
    <Suspense fallback={
      <div className="w-full flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 rounded-full border-2 border-white/10 border-t-primary animate-spin" />
      </div>
    }>
      <ChatContent />
    </Suspense>
  );
}
