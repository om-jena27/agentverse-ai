"use client";

import React from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  hoverEffect?: "lift" | "glow" | "scale" | "none";
  glowColor?: "primary" | "blue" | "purple" | "pink" | "success" | "danger";
  loading?: boolean;
  error?: string | null;
  disabled?: boolean;
}

export function GlassCard({
  children,
  className,
  hoverEffect = "lift",
  glowColor = "primary",
  loading = false,
  error = null,
  disabled = false,
  ...props
}: GlassCardProps) {
  const glowClasses = {
    primary: "hover:shadow-[0_0_20px_rgba(106,92,255,0.15)] hover:border-primary/30",
    blue: "hover:shadow-[0_0_20px_rgba(0,212,255,0.15)] hover:border-blue/30",
    purple: "hover:shadow-[0_0_20px_rgba(139,92,246,0.15)] hover:border-purple/30",
    pink: "hover:shadow-[0_0_20px_rgba(236,72,153,0.15)] hover:border-pink/30",
    success: "hover:shadow-[0_0_20px_rgba(34,197,94,0.15)] hover:border-success/30",
    danger: "hover:shadow-[0_0_20px_rgba(239,68,68,0.15)] hover:border-danger/30",
  };

  const getAnimationProps = () => {
    if (disabled || loading) return {};
    switch (hoverEffect) {
      case "lift":
        return { whileHover: { y: -6, scale: 1.01 }, whileTap: { y: -2, scale: 0.99 } };
      case "scale":
        return { whileHover: { scale: 1.02 }, whileTap: { scale: 0.98 } };
      case "glow":
        return { whileHover: { scale: 1.005 } };
      default:
        return {};
    }
  };

  return (
    <motion.div
      {...getAnimationProps()}
      className={twMerge(
        clsx(
          "relative overflow-hidden rounded-2xl bg-glass border border-glass backdrop-blur-md transition-all duration-300 p-5 shadow-lg",
          !disabled && !loading && glowClasses[glowColor],
          disabled && "opacity-50 cursor-not-allowed pointer-events-none",
          loading && "cursor-wait",
          error && "border-danger/30 bg-danger/5",
          className
        )
      )}
      {...(props as any)}
    >
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] z-10">
          <div className="w-8 h-8 rounded-full border-2 border-white/10 border-t-primary animate-spin" />
        </div>
      )}

      {error && (
        <div className="absolute bottom-2 right-4 text-xs text-danger font-mono bg-danger/10 px-2 py-0.5 rounded border border-danger/20">
          {error}
        </div>
      )}

      {children}
    </motion.div>
  );
}

export default GlassCard;
