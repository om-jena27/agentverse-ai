"use client";

import React from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "success";
  size?: "sm" | "md" | "lg" | "icon";
  loading?: boolean;
  glow?: boolean;
}

export function GlassButton({
  children,
  className,
  variant = "primary",
  size = "md",
  loading = false,
  glow = false,
  disabled = false,
  ...props
}: GlassButtonProps) {
  const baseStyle = "inline-flex items-center justify-center font-medium rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer border";

  const sizeStyles = {
    sm: "px-4 py-1.5 text-xs",
    md: "px-6 py-2.5 text-sm",
    lg: "px-8 py-3.5 text-base",
    icon: "p-2.5 rounded-full aspect-square",
  };

  const variantStyles = {
    primary: "bg-primary border-primary hover:bg-primary/90 text-white shadow-lg hover:shadow-primary/20",
    secondary: "bg-white/10 border-white/10 hover:bg-white/15 text-white hover:border-white/20",
    outline: "bg-transparent border-white/20 hover:bg-white/5 text-white hover:border-white/40",
    ghost: "bg-transparent border-transparent hover:bg-white/5 text-slate-300 hover:text-white",
    danger: "bg-danger border-danger hover:bg-danger/90 text-white shadow-lg hover:shadow-danger/20",
    success: "bg-success border-success hover:bg-success/90 text-white shadow-lg hover:shadow-success/20",
  };

  const glowStyles = glow ? "shadow-[0_0_15px_rgba(106,92,255,0.3)] hover:shadow-[0_0_25px_rgba(106,92,255,0.5)]" : "";

  return (
    <motion.button
      whileHover={!disabled && !loading ? { scale: 1.03 } : {}}
      whileTap={!disabled && !loading ? { scale: 0.97 } : {}}
      className={twMerge(
        clsx(
          baseStyle,
          sizeStyles[size],
          variantStyles[variant],
          glowStyles,
          className
        )
      )}
      disabled={disabled || loading}
      {...(props as any)}
    >
      {loading ? (
        <>
          <svg
            className="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          Loading...
        </>
      ) : (
        children
      )}
    </motion.button>
  );
}

export default GlassButton;
