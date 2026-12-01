"use client";

import React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface GlassInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const GlassInput = React.forwardRef<HTMLInputElement, GlassInputProps>(
  ({ className, type = "text", label, error, ...props }, ref) => {
    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label className="text-xs font-semibold uppercase tracking-wider text-muted ml-1">
            {label}
          </label>
        )}
        <input
          type={type}
          ref={ref}
          className={twMerge(
            clsx(
              "w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white backdrop-blur-md transition-all duration-300 placeholder-slate-500",
              "focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 focus:bg-white/8",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              error && "border-danger/40 focus:border-danger/60 focus:ring-danger/40",
              className
            )
          )}
          {...props}
        />
        {error && (
          <span className="text-xs text-danger ml-1 font-medium">{error}</span>
        )}
      </div>
    );
  }
);

GlassInput.displayName = "GlassInput";
export default GlassInput;
