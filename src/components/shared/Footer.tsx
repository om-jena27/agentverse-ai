"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Terminal, Globe, Code, Users, ArrowRight } from "lucide-react";
import { useToast } from "@/components/shared/ToastProvider";

export default function Footer() {
  const [email, setEmail] = useState("");
  const { toast } = useToast();

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    toast("Subscribed successfully! Welcome to the loop.", "success");
    setEmail("");
  };

  return (
    <footer className="w-full mt-24 border-t border-glass bg-glass/20 backdrop-blur-md rounded-3xl p-8 md:p-12 overflow-hidden relative">
      <div className="absolute top-0 left-1/4 w-80 h-80 rounded-full opacity-5 pointer-events-none blur-3xl bg-primary" />
      
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 md:gap-12 relative z-10">
        
        {/* Brand section */}
        <div className="flex flex-col gap-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary to-blue flex items-center justify-center shadow-lg">
              <Terminal className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-lg text-white">
              AgentVerse<span className="text-blue">.AI</span>
            </span>
          </Link>
          <p className="text-sm text-muted">
            The futuristic AI Operating System where specialized experts collaborate to automate complex workflows.
          </p>
          <div className="flex items-center gap-3 mt-2">
            <a href="#" className="p-2 bg-white/5 border border-white/5 hover:border-white/10 hover:text-white rounded-full text-muted transition-all" title="Global Community"><Globe className="w-4 h-4" /></a>
            <a href="#" className="p-2 bg-white/5 border border-white/5 hover:border-white/10 hover:text-white rounded-full text-muted transition-all" title="Source Code Repository"><Code className="w-4 h-4" /></a>
            <a href="#" className="p-2 bg-white/5 border border-white/5 hover:border-white/10 hover:text-white rounded-full text-muted transition-all" title="Professional Network"><Users className="w-4 h-4" /></a>
          </div>
        </div>

        {/* Links Column 1: Resources */}
        <div className="flex flex-col gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-white">Resources</span>
          <div className="flex flex-col gap-2 text-sm text-muted">
            <Link href="/docs" className="hover:text-white transition-colors">Documentation</Link>
            <Link href="/marketplace" className="hover:text-white transition-colors">Agent Registry</Link>
            <Link href="/workflows" className="hover:text-white transition-colors">Workflow Schema</Link>
            <Link href="/admin" className="hover:text-white transition-colors">System Operations</Link>
          </div>
        </div>

        {/* Links Column 2: Company */}
        <div className="flex flex-col gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-white">Company</span>
          <div className="flex flex-col gap-2 text-sm text-muted">
            <Link href="#" className="hover:text-white transition-colors">About Us</Link>
            <Link href="#" className="hover:text-white transition-colors">Changelog</Link>
            <Link href="#" className="hover:text-white transition-colors">Status Dashboard</Link>
          </div>
        </div>

        {/* Newsletter subscription */}
        <div className="flex flex-col gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-white">Stay Updated</span>
          <p className="text-sm text-muted">Subscribe to receive system notes, releases, and guides.</p>
          <form onSubmit={handleSubscribe} className="flex gap-2 mt-1">
            <input
              type="email"
              placeholder="operator@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-full text-xs text-white focus:outline-none focus:border-primary/50 transition-colors"
            />
            <button 
              type="submit"
              className="p-2 bg-primary hover:bg-primary/90 text-white rounded-full transition-colors flex items-center justify-center"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
        
      </div>

      {/* Copy block */}
      <div className="mt-12 pt-6 border-t border-white/5 flex flex-col md:flex-row justify-between text-xs text-muted gap-4">
        <span>© 2026 AgentVerse AI Corp. All operations active.</span>
        <div className="flex gap-6">
          <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
          <a href="#" className="hover:text-white transition-colors">Privacy Protocol</a>
          <a href="#" className="hover:text-white transition-colors">Security Audit</a>
        </div>
      </div>
    </footer>
  );
}
