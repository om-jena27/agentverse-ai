"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Terminal, Search, Bell, Settings, User, 
  Layers, CreditCard, HelpCircle, ShieldCheck, LogOut, ArrowRight,
  Palette, Check
} from "lucide-react";
import PaymentService, { SubscriptionInfo } from "@/lib/services/payments";
import { useToast } from "@/components/shared/ToastProvider";
import GlassButton from "@/components/ui/GlassButton";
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

export default function GlassNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const { theme, setTheme } = useAppTheme();
  
  const [scrolled, setScrolled] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [subInfo, setSubInfo] = useState<SubscriptionInfo | null>(null);

  // Authentication states
  const [activeUser, setActiveUser] = useState<any>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // Dropdown states
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const checkAuth = async () => {
    try {
      const res = await fetch("/api/auth");
      const json = await res.json();
      if (json.success && json.user) {
        setActiveUser(json.user);
      } else {
        setActiveUser(null);
        // Session expiry check: if visiting a protected page, redirect to auth
        const protectedRoutes = ["/dashboard", "/workflows", "/profile", "/settings", "/admin"];
        const isProtected = protectedRoutes.some(route => pathname.startsWith(route));
        if (isProtected) {
          router.push("/auth?expired=true");
        }
      }
    } catch {
      setActiveUser(null);
    } finally {
      setLoadingUser(false);
    }
  };

  // Sync scroll & load user auth details
  useEffect(() => {
    checkAuth();
    PaymentService.getSubscriptionInfo().then(setSubInfo);
    
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/marketplace", label: "Marketplace" },
    { href: "/chat", label: "Chat" },
    { href: "/workflows", label: "Workflows" },
    { href: "/dashboard", label: "Dashboard" },
    { href: "/docs", label: "Docs" },
  ];

  const [activeNotifications, setActiveNotifications] = useState([
    { id: 1, title: "Workflow executed", body: "Viral Content Pipeline finished step 3", time: "2m ago" },
    { id: 2, title: "System check passed", body: "API key registry updated successfully", time: "1h ago" },
    { id: 3, title: "New Agent available", body: "React Expert upgraded to Claude 3.5 Sonnet", time: "1d ago" },
  ]);
  const [unreadCount, setUnreadCount] = useState(3);

  const dropdownItems = [
    { label: "View Profile", href: "/profile", icon: User },
    { label: "Dashboard", href: "/dashboard", icon: Layers },
    { label: "Settings", href: "/settings", icon: Settings },
    ...(activeUser?.role === "admin" ? [
      { label: "Admin Console", href: "/admin", icon: ShieldCheck }
    ] : []),
    { label: "Help", href: "/docs", icon: HelpCircle },
  ];

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    window.addEventListener("mousedown", handleClickOutside);
    return () => window.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Keyboard controls for dropdown accessibility
  useEffect(() => {
    if (!dropdownOpen) {
      setFocusedIndex(-1);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const itemsCount = dropdownItems.length + 1; // Options + Logout button
      
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setFocusedIndex(prev => (prev + 1) % itemsCount);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setFocusedIndex(prev => (prev - 1 + itemsCount) % itemsCount);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (focusedIndex >= 0 && focusedIndex < dropdownItems.length) {
          router.push(dropdownItems[focusedIndex].href);
          setDropdownOpen(false);
        } else if (focusedIndex === dropdownItems.length) {
          handleLogout();
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        setDropdownOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dropdownOpen, focusedIndex]);

  const handleLogout = async () => {
    setDropdownOpen(false);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" })
      });
      const json = await res.json();
      if (json.success) {
        toast("Successfully signed out.", "success");
        
        // Clear cached state
        localStorage.removeItem("av_chats");
        localStorage.removeItem("av_workflows");
        localStorage.removeItem("av_settings");
        localStorage.removeItem("av_favorite_agents");

        // Force layout reload to update active session states
        window.location.href = "/auth";
      }
    } catch {
      toast("Sign out failed", "error");
    }
  };

  const triggerCommandPalette = () => {
    const event = new KeyboardEvent("keydown", {
      key: "k",
      metaKey: true,
      ctrlKey: true,
      bubbles: true,
    });
    window.dispatchEvent(event);
  };

  return (
    <header className="fixed top-5 left-0 right-0 z-50 px-4 md:px-8">
      <nav className={`mx-auto max-w-7xl rounded-full border border-glass bg-glass/60 backdrop-blur-xl transition-all duration-300 px-6 py-2.5 flex items-center justify-between ${scrolled ? "shadow-2xl shadow-black/40 border-white/15 bg-slate-950/80" : ""}`}>
        
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2 group cursor-pointer">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary to-blue flex items-center justify-center shadow-lg shadow-primary/20 transition-transform group-hover:scale-105">
            <Terminal className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-300">
            AgentVerse<span className="text-blue">.AI</span>
          </span>
        </Link>

        {/* Navigation Items (Desktop) */}
        <div className="hidden lg:flex items-center gap-1.5">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} className="relative px-3.5 py-1.5 text-sm font-medium transition-colors text-muted hover:text-white cursor-pointer">
              {pathname === link.href && (
                <motion.div
                  layoutId="activeNavbarIndicator"
                  className="absolute inset-0 bg-white/5 rounded-full border border-white/10"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              {link.label}
            </Link>
          ))}
        </div>

        {/* Interactive Workspace Operations */}
        <div className="flex items-center gap-3">
          
          {/* Universal Search Input */}
          <button 
            onClick={triggerCommandPalette}
            className="flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/5 hover:border-white/10 rounded-full text-muted hover:text-white text-xs transition-all cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Search Agents...</span>
            <kbd className="hidden sm:inline px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono font-semibold">⌘K</kbd>
          </button>

          {/* Theme Quick Switcher Icon Dropdown */}
          <div className="relative">
            <button 
              onClick={() => setShowThemeMenu(!showThemeMenu)}
              className="p-2 bg-white/5 border border-white/5 hover:border-white/10 rounded-full text-muted hover:text-white transition-all relative cursor-pointer"
              title="Quick Theme Selector"
            >
              <Palette className="w-4 h-4" />
              {/* Colored active dot indicator */}
              <span 
                className="absolute bottom-0 right-0 w-2 h-2 rounded-full border border-slate-950 shadow-sm"
                style={{ backgroundColor: THEMES_LIST.find(t => t.id === theme)?.color || "#4F7CFF" }}
              />
            </button>

            <AnimatePresence>
              {showThemeMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowThemeMenu(false)} />
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-2.5 w-56 bg-slate-950/95 backdrop-blur-md border border-white/10 rounded-2xl p-2.5 shadow-2xl z-50 text-left flex flex-col gap-1"
                  >
                    <span className="text-[9px] font-bold text-muted uppercase tracking-widest px-2.5 py-1 mb-1 block border-b border-white/5">
                      Quick Themes
                    </span>
                    {THEMES_LIST.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          setTheme(t.id);
                          setShowThemeMenu(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors hover:bg-white/5 cursor-pointer text-left ${theme === t.id ? 'bg-white/5 text-white font-semibold' : 'text-slate-300'}`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full border border-white/20" style={{ backgroundColor: t.color }} />
                          <span>{t.name.split(" ")[0]}</span>
                        </div>
                        {theme === t.id && <Check className="w-3.5 h-3.5 text-primary animate-pulse" />}
                      </button>
                    ))}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* Notifications Bell */}
          <div className="relative">
            <button 
              onClick={() => {
                setShowNotifications(!showNotifications);
                setUnreadCount(0);
              }}
              className="p-2 bg-white/5 border border-white/5 hover:border-white/10 rounded-full text-muted hover:text-white transition-all relative cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-1 rounded-full bg-pink animate-pulse text-[8px] font-bold text-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {showNotifications && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowNotifications(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: 15, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 15, scale: 0.95 }}
                    className="absolute right-0 mt-3 w-80 rounded-2xl border border-glass bg-slate-950/95 p-4 backdrop-blur-xl shadow-2xl z-20"
                  >
                    <div className="flex justify-between items-center pb-2 border-b border-white/10 mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted">Notifications</span>
                      <span 
                        onClick={() => {
                          setActiveNotifications([]);
                          setUnreadCount(0);
                        }}
                        className="text-[10px] text-primary hover:underline cursor-pointer"
                      >
                        Clear all
                      </span>
                    </div>
                    <div className="flex flex-col gap-2">
                      {activeNotifications.length > 0 ? (
                        activeNotifications.map((n) => (
                          <div key={n.id} className="p-2 hover:bg-white/5 rounded-xl transition-colors text-left">
                            <div className="flex justify-between items-start gap-1">
                              <span className="text-sm font-semibold text-white">{n.title}</span>
                              <span className="text-[10px] text-muted whitespace-nowrap">{n.time}</span>
                            </div>
                            <p className="text-xs text-muted mt-0.5">{n.body}</p>
                          </div>
                        ))
                      ) : (
                        <div className="text-xs text-muted text-center py-6">
                          No notifications available.
                        </div>
                      )}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* Settings Shortcut */}
          <Link 
            href="/settings" 
            className="p-2 bg-white/5 border border-white/5 hover:border-white/10 rounded-full text-muted hover:text-white transition-all cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </Link>

          {/* Dynamic Profile Account Section */}
          {!loadingUser && (
            activeUser ? (
              <div className="relative" ref={dropdownRef}>
                {/* Trigger Button */}
                <button 
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  aria-haspopup="menu"
                  aria-expanded={dropdownOpen}
                  className="flex items-center gap-2 p-1 bg-white/5 hover:bg-white/10 border border-white/5 rounded-full pl-1 pr-3.5 transition-all group cursor-pointer"
                >
                  {activeUser.avatarUrl ? (
                    <img 
                      src={activeUser.avatarUrl} 
                      alt={activeUser.fullName}
                      className="w-7 h-7 rounded-full object-cover border border-white/10"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-purple to-pink flex items-center justify-center font-bold text-xs text-white uppercase">
                      {activeUser.fullName?.slice(0, 2) || "OP"}
                    </div>
                  )}
                  <div className="hidden md:flex flex-col items-start text-left">
                    <span className="text-xs font-semibold text-white leading-none">{activeUser.fullName}</span>
                    {subInfo && (
                      <span className="text-[9px] font-bold text-blue leading-none mt-0.5 uppercase tracking-widest">
                        {subInfo.planName.split(" ")[0]}
                      </span>
                    )}
                  </div>
                </button>

                {/* Dropdown Menu Panel */}
                <AnimatePresence>
                  {dropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 10 }}
                      transition={{ duration: 0.15 }}
                      role="menu"
                      className="absolute right-0 mt-3 w-56 rounded-2xl border border-glass bg-slate-900/95 p-2 backdrop-blur-xl shadow-2xl z-30"
                    >
                      <div className="flex flex-col gap-0.5">
                        {dropdownItems.map((item, idx) => {
                          const Icon = item.icon;
                          const isFocused = idx === focusedIndex;
                          return (
                            <button
                              key={item.label}
                              role="menuitem"
                              tabIndex={0}
                              onClick={() => {
                                setDropdownOpen(false);
                                router.push(item.href);
                              }}
                              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                                isFocused 
                                  ? "bg-primary border border-white/10 text-white shadow-glow-primary" 
                                  : "text-slate-300 hover:text-white hover:bg-white/5"
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                              <span className="font-semibold">{item.label}</span>
                            </button>
                          );
                        })}

                        <div className="h-px bg-white/10 my-1.5" />

                        {/* Logout Button */}
                        <button
                          role="menuitem"
                          onClick={handleLogout}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                            focusedIndex === dropdownItems.length 
                              ? "bg-danger text-white shadow-glow-danger border border-white/10" 
                              : "text-danger hover:bg-danger/10"
                          }`}
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span className="font-semibold">Log Out</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              /* Sign In / Sign Up actions if unauthenticated */
              <div className="flex items-center gap-1.5">
                <Link href="/auth?mode=login">
                  <GlassButton variant="ghost" size="sm" className="text-slate-300 hover:text-white text-xs py-1 px-3">
                    Sign In
                  </GlassButton>
                </Link>
                <Link href="/auth?mode=signup">
                  <GlassButton variant="primary" size="sm" className="text-xs py-1.5 px-3.5 flex items-center gap-1" glow>
                    <span>Get Started</span>
                    <ArrowRight className="w-3 h-3" />
                  </GlassButton>
                </Link>
              </div>
            )
          )}

        </div>
      </nav>
    </header>
  );
}
