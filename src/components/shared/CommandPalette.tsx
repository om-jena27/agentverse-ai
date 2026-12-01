"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Terminal, Navigation, Layers, Compass, HelpCircle, Code, ShieldCheck } from "lucide-react";
import { AGENT_REGISTRY, Agent } from "@/config/agents";

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  interface CommandItem {
    name: string;
    path: string;
    icon: React.ComponentType<any>;
    agent?: Agent;
  }

  // Command Palette items
  const staticCommands: CommandItem[] = [
    { name: "Go to Home Page", path: "/", icon: Compass },
    { name: "Browse AI Agent Marketplace", path: "/marketplace", icon: Compass },
    { name: "Open AI Chat Playground", path: "/chat", icon: Terminal },
    { name: "Create Agent Workflows", path: "/workflows", icon: Layers },
    { name: "View Analytics Dashboard", path: "/dashboard", icon: Layers },
    { name: "Open System Admin Console", path: "/admin", icon: ShieldCheck },
    { name: "Manage System Settings", path: "/settings", icon: Code },
    { name: "View Developer Documentation", path: "/docs", icon: HelpCircle },
  ];

  // Map agents to items
  const agentCommands: CommandItem[] = AGENT_REGISTRY.map(agent => ({
    name: `Launch Agent: ${agent.name}`,
    path: `/chat?agent=${agent.id}`,
    icon: Terminal,
    agent: agent
  }));

  const allItems: CommandItem[] = [...staticCommands, ...agentCommands];

  // Filter based on search query
  const filteredItems = allItems.filter(item =>
    item.name.toLowerCase().includes(search.toLowerCase()) ||
    (item.agent?.description?.toLowerCase()?.includes(search.toLowerCase())) ||
    (item.agent?.category?.toLowerCase()?.includes(search.toLowerCase()))
  ).slice(0, 8); // Max 8 items to avoid vertical overflow

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Toggle Ctrl+K or Cmd+K
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen(prev => !prev);
      }
      
      if (!isOpen) return;

      // Handle closing
      if (e.key === "Escape") {
        setIsOpen(false);
      }

      // Handle keyboard navigation
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % filteredItems.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + filteredItems.length) % filteredItems.length);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (filteredItems[selectedIndex]) {
          handleSelect(filteredItems[selectedIndex].path);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, selectedIndex, filteredItems]);

  useEffect(() => {
    if (isOpen) {
      setSearch("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleSelect = (path: string) => {
    setIsOpen(false);
    router.push(path);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4">
          {/* Blur background */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-md"
          />

          {/* Dialog Panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ type: "spring", duration: 0.3 }}
            className="w-full max-w-xl rounded-2xl border border-glass bg-slate-900/90 text-white backdrop-blur-xl shadow-2xl overflow-hidden relative z-10"
          >
            {/* Input search */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
              <Search className="w-5 h-5 text-muted animate-pulse" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Type a command, navigate pages, or search AI agents..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSelectedIndex(0);
                }}
                className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
              />
              <button 
                onClick={() => setIsOpen(false)}
                className="px-2 py-0.5 rounded bg-white/10 text-[10px] text-muted font-mono"
              >
                ESC
              </button>
            </div>

            {/* Results Grid */}
            <div className="p-2 max-h-[360px] overflow-y-auto">
              {filteredItems.length > 0 ? (
                <div className="flex flex-col gap-0.5">
                  {filteredItems.map((item, idx) => {
                    const Icon = item.icon;
                    const isSelected = idx === selectedIndex;
                    return (
                      <button
                        key={item.path + idx}
                        onClick={() => handleSelect(item.path)}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={`w-full flex items-center justify-between px-3 py-3 rounded-xl text-left text-sm transition-all duration-150 cursor-pointer ${
                          isSelected 
                            ? "bg-primary border border-white/10 shadow-[0_0_15px_rgba(106,92,255,0.25)] text-white" 
                            : "bg-transparent border border-transparent text-slate-300 hover:text-white"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-1.5 rounded-lg ${isSelected ? "bg-white/15 text-white" : "bg-white/5 text-muted"}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="font-semibold">{item.name}</p>
                            {item.agent && (
                              <p className={`text-xs mt-0.5 ${isSelected ? "text-slate-200" : "text-muted"}`}>
                                {item.agent.category} • {item.agent.description.slice(0, 60)}...
                              </p>
                            )}
                          </div>
                        </div>
                        {isSelected && (
                          <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full">
                            Run
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 text-center text-muted text-sm">
                  No matching commands or agents found.
                </div>
              )}
            </div>

            {/* Footer hints */}
            <div className="px-4 py-2.5 bg-slate-950/40 border-t border-white/5 flex justify-between text-[10px] text-muted">
              <span className="flex items-center gap-1.5">
                <span>↑↓</span> to navigate
              </span>
              <span className="flex items-center gap-1.5">
                <span>↵</span> to select
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
