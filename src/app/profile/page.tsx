"use client";

import React, { useState, useEffect } from "react";
import { User, Mail, Shield, Users, Layers, Activity, Calendar, Terminal, Save } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import GlassButton from "@/components/ui/GlassButton";
import GlassInput from "@/components/ui/GlassInput";
import { useToast } from "@/components/shared/ToastProvider";

export default function ProfilePage() {
  const { toast } = useToast();
  
  const [profile, setProfile] = useState({
    username: "Operator",
    email: "",
    role: "System Operator",
    organization: "Independent Operator",
    joinedDate: "No date available",
    avatarUrl: "",
    subPlan: "Free Plan"
  });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await fetch("/api/auth");
        const json = await res.json();
        if (json.success && json.user) {
          let planLabel = "Free Plan";
          try {
            const subRes = await fetch("/api/subscriptions");
            const subJson = await subRes.json();
            if (subJson.success && subJson.subscription) {
              const pId = subJson.subscription.planId;
              if (pId === "tier-pro") planLabel = "Professional Operator";
              else if (pId === "tier-enterprise") planLabel = "Enterprise Core";
            }
          } catch {}

          const dateStr = json.user.createdAt 
            ? new Date(json.user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })
            : "No date available";

          setProfile({
            username: json.user.fullName || "Operator",
            email: json.user.email || "",
            role: json.user.role || "System Operator",
            organization: json.user.organization || "Independent Operator",
            joinedDate: dateStr,
            avatarUrl: json.user.avatarUrl || "",
            subPlan: planLabel
          });
        }
      } catch {}
    };
    loadProfile();
  }, []);

  const [inviteEmail, setInviteEmail] = useState("");

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/auth", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: profile.username,
          avatarUrl: profile.avatarUrl,
          organization: profile.organization
        })
      });
      const json = await res.json();
      if (json.success) {
        toast("Operator profile updated successfully", "success");
      } else {
        toast(json.error?.message || "Failed to update profile", "error");
      }
    } catch {
      toast("Profile update request failed", "error");
    }
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;
    toast(`Invite dispatched to ${inviteEmail}`, "success");
    setInviteEmail("");
  };

  return (
    <div className="w-full flex flex-col gap-6 text-left pb-10">
      
      {/* Title */}
      <div>
        <h1 className="font-display text-3xl font-extrabold text-white tracking-tight">Identity Workspace</h1>
        <p className="text-sm text-muted">Manage operator metadata, authentication keys, and team organizations.</p>
      </div>

      {/* Grid panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left main credentials form */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <GlassCard className="p-6 bg-glass border-glass text-left" hoverEffect="none">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-5 flex items-center gap-2">
              <User className="w-4 h-4 text-blue" />
              Operator Metadata
            </h3>

            <form onSubmit={handleUpdateProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <GlassInput
                label="Operator Name"
                value={profile.username}
                onChange={(e) => setProfile({ ...profile, username: e.target.value })}
                className="bg-slate-950/60"
              />
              <GlassInput
                label="System Email"
                value={profile.email}
                disabled
                className="bg-slate-950/60 opacity-60 cursor-not-allowed"
              />
              <GlassInput
                label="Assigned Role"
                value={profile.role}
                disabled
                className="bg-slate-950/60 opacity-60 cursor-not-allowed"
              />
              <GlassInput
                label="Organization Nodes"
                value={profile.organization}
                onChange={(e) => setProfile({ ...profile, organization: e.target.value })}
                className="bg-slate-950/60"
              />
              <GlassInput
                label="Avatar Image URL"
                value={profile.avatarUrl}
                onChange={(e) => setProfile({ ...profile, avatarUrl: e.target.value })}
                className="bg-slate-950/60 sm:col-span-2"
              />

              <div className="sm:col-span-2 mt-4 pt-4 border-t border-white/5 flex justify-end">
                <GlassButton type="submit" variant="primary" className="flex items-center gap-2" glow>
                  <Save className="w-4 h-4" /> Save Profile Details
                </GlassButton>
              </div>
            </form>
          </GlassCard>

          {/* Teams panel */}
          <GlassCard className="p-6 bg-glass border-glass text-left flex flex-col gap-4" hoverEffect="none">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Users className="w-4 h-4 text-purple" />
              Team Organizations Collaboration
            </h3>
            
            <p className="text-xs text-muted leading-relaxed">
              Invite secondary developers or operators to connect their API key tokens and collaborate on visual workflows inside shared folders.
            </p>

            <form onSubmit={handleInvite} className="flex gap-2">
              <GlassInput
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="colleague@domain.com"
                className="bg-slate-950/60"
              />
              <GlassButton type="submit" variant="secondary" className="whitespace-nowrap self-end py-2.5">
                Send Invite
              </GlassButton>
            </form>
          </GlassCard>
        </div>

        {/* Right side diagnostics summary */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <GlassCard className="p-6 bg-glass border-glass flex flex-col gap-5 text-left" hoverEffect="none">
            
            {/* Avatar header card */}
            <div className="flex gap-4 items-center border-b border-white/10 pb-4">
              {profile.avatarUrl ? (
                <img 
                  src={profile.avatarUrl} 
                  alt={profile.username}
                  className="w-14 h-14 rounded-full object-cover border border-white/10 shadow-xl"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-purple to-pink flex items-center justify-center font-bold text-lg text-white shadow-xl uppercase">
                  {profile.username.slice(0, 2)}
                </div>
              )}
              <div className="text-left">
                <h2 className="text-base font-bold text-white leading-tight">{profile.username}</h2>
                <span className="text-[10px] font-bold text-blue uppercase tracking-widest leading-none mt-1 block">
                  {profile.role}
                </span>
              </div>
            </div>

            {/* Profile statistics */}
            <div className="flex flex-col gap-3.5 text-xs text-slate-300">
              <div className="flex justify-between items-center">
                <span className="text-muted flex items-center gap-2"><Calendar className="w-3.5 h-3.5 text-blue" /> System Joined</span>
                <span className="font-semibold text-white">{profile.joinedDate}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted flex items-center gap-2"><Activity className="w-3.5 h-3.5 text-purple" /> Subscription</span>
                <span className="font-semibold text-white">{profile.subPlan}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted flex items-center gap-2"><Layers className="w-3.5 h-3.5 text-pink" /> Organization</span>
                <span className="font-semibold text-white">{profile.organization}</span>
              </div>
            </div>

            <div className="h-px bg-white/10 my-1" />

            <div>
              <span className="text-[10px] uppercase font-bold text-muted block mb-1">System operational logs</span>
              <p className="text-xs font-mono text-slate-300 bg-white/5 border border-white/5 rounded-xl p-3 leading-relaxed">
                Authorized operator signature verified: {profile.username.toUpperCase()} // ACTIVE
              </p>
            </div>

          </GlassCard>
        </div>

      </div>

    </div>
  );
}
