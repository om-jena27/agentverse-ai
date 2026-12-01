"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Terminal, Shield, ArrowRight, Activity, Mail, Lock, User, RefreshCw } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";
import GlassInput from "@/components/ui/GlassInput";
import { useToast } from "@/components/shared/ToastProvider";
import { createClient } from "@/lib/supabase/client";

function AuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);

  // Sync mode with query parameters
  useEffect(() => {
    const qMode = searchParams.get("mode");
    if (qMode === "signup") {
      setMode("signup");
    } else if (qMode === "forgot") {
      setMode("forgot");
    } else {
      setMode("login");
    }

    const expired = searchParams.get("expired");
    if (expired === "true") {
      toast("Your session has expired. Please sign in again.", "warning");
    }

    const err = searchParams.get("error");
    if (err) {
      toast(decodeURIComponent(err), "error");
    }
  }, [searchParams, toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === "forgot") {
        // Mock password reset
        await new Promise((res) => setTimeout(res, 1000));
        toast("Password reset instructions delivered to inbox.", "success");
        setMode("login");
        return;
      }

      const action = mode === "login" ? "login" : "signup";
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          email,
          password,
          fullName: mode === "signup" ? fullName : undefined
        })
      });

      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(json.error?.message || "Authentication failed");
      }

      toast(mode === "login" ? "Welcome back operator!" : "Account created successfully!", "success");
      
      // Trigger a page reload to sync global navbar layout, then redirect
      window.location.href = "/dashboard";

    } catch (err: any) {
      toast(err.message || "An authentication error occurred", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: "google" | "github") => {
    toast(`Redirecting to ${provider} OAuth portal...`, "info");
    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: provider === "google" ? { prompt: "select_account" } : undefined
        }
      });
      if (error) throw error;
    } catch (err: any) {
      toast(err?.message || "OAuth redirect failed", "error");
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto py-12 flex flex-col gap-6 text-left">
      {/* Brand Header */}
      <div className="flex flex-col items-center text-center gap-2 mb-2">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary to-blue flex items-center justify-center shadow-lg shadow-primary/20">
          <Terminal className="w-6 h-6 text-white" />
        </div>
        <h2 className="font-display text-2xl font-bold text-white tracking-tight">
          {mode === "login" && "Operator Authentication"}
          {mode === "signup" && "Operator Enrollment"}
          {mode === "forgot" && "Reset Security Keys"}
        </h2>
        <p className="text-xs text-muted max-w-xs">
          {mode === "login" && "Access the AgentVerse autonomous pipeline environment"}
          {mode === "signup" && "Enlist as an operator and deploy custom AI executors"}
          {mode === "forgot" && "Verify details to regenerate active pass keys"}
        </p>
      </div>

      <GlassCard className="p-6 bg-glass border-glass" hoverEffect="none">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          
          {mode === "signup" && (
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-muted uppercase tracking-wider">Full Name</label>
              <div className="relative">
                <span className="absolute left-3 top-3.5 text-muted">
                  <User className="w-4 h-4" />
                </span>
                <GlassInput
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                  className="pl-9"
                />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-muted uppercase tracking-wider">Email Address</label>
            <div className="relative">
              <span className="absolute left-3 top-3.5 text-muted">
                <Mail className="w-4 h-4" />
              </span>
              <GlassInput
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operator@agentverse.ai"
                className="pl-9"
              />
            </div>
          </div>

          {mode !== "forgot" && (
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-bold text-muted uppercase tracking-wider">Pass Key / Password</label>
                {mode === "login" && (
                  <button 
                    type="button" 
                    onClick={() => setMode("forgot")}
                    className="text-[10px] text-primary hover:underline font-semibold"
                  >
                    Forgot?
                  </button>
                )}
              </div>
              <div className="relative">
                <span className="absolute left-3 top-3.5 text-muted">
                  <Lock className="w-4 h-4" />
                </span>
                <GlassInput
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pl-9"
                />
              </div>
            </div>
          )}

          <GlassButton
            type="submit"
            variant="primary"
            disabled={loading}
            className="w-full justify-center mt-2 group"
            glow
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>
                  {mode === "login" && "Initialize Session"}
                  {mode === "signup" && "Enroll Operator"}
                  {mode === "forgot" && "Send Security Link"}
                </span>
                <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-0.5 transition-transform" />
              </>
            )}
          </GlassButton>
        </form>

        {mode !== "forgot" && (
          <>
            <div className="relative my-6 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10" />
              </div>
              <span className="relative px-3 bg-slate-900/50 text-[10px] font-bold text-muted uppercase tracking-wider">
                Or connect via
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <GlassButton variant="outline" size="sm" onClick={() => handleOAuth("google")} className="w-full justify-center">
                Google
              </GlassButton>
              <GlassButton variant="outline" size="sm" onClick={() => handleOAuth("github")} className="w-full justify-center">
                GitHub
              </GlassButton>
            </div>
          </>
        )}

        <div className="mt-6 text-center text-xs">
          {mode === "login" ? (
            <p className="text-muted">
              New operator?{" "}
              <button onClick={() => setMode("signup")} className="text-primary hover:underline font-semibold">
                Enroll Now
              </button>
            </p>
          ) : (
            <p className="text-muted">
              Already enrolled?{" "}
              <button onClick={() => setMode("login")} className="text-primary hover:underline font-semibold">
                Sign In
              </button>
            </p>
          )}
        </div>
      </GlassCard>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={
      <div className="w-full flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 rounded-full border-2 border-white/10 border-t-primary animate-spin" />
      </div>
    }>
      <AuthContent />
    </Suspense>
  );
}
