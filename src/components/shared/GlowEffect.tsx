"use client";

import React, { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

export default function GlowEffect() {
  const [mounted, setMounted] = useState(false);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 25, stiffness: 150 };
  const glowX = useSpring(mouseX, springConfig);
  const glowY = useSpring(mouseY, springConfig);

  useEffect(() => {
    setMounted(true);
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX - 150);
      mouseY.set(e.clientY - 150);
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, [mouseX, mouseY]);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-bg-dark">
      {/* Radial Auroras */}
      <div 
        className="absolute -top-[20%] -left-[10%] w-[60vw] h-[60vw] rounded-full opacity-20 bg-radial-aurora animate-float"
        style={{
          background: "radial-gradient(circle, #6A5CFF 0%, transparent 70%)"
        }}
      />
      <div 
        className="absolute -bottom-[20%] -right-[10%] w-[50vw] h-[50vw] rounded-full opacity-20 bg-radial-aurora animate-float-reverse"
        style={{
          background: "radial-gradient(circle, #00D4FF 0%, transparent 70%)"
        }}
      />
      <div 
        className="absolute top-[30%] right-[10%] w-[40vw] h-[40vw] rounded-full opacity-10 bg-radial-aurora animate-float-slow"
        style={{
          background: "radial-gradient(circle, #8B5CF6 0%, transparent 70%)"
        }}
      />

      {/* Mouse Glow Pointer */}
      <motion.div
        className="absolute w-[300px] h-[300px] rounded-full opacity-15 pointer-events-none blur-[60px]"
        style={{
          x: glowX,
          y: glowY,
          background: "radial-gradient(circle, rgba(106, 92, 255, 0.6) 0%, rgba(0, 214, 255, 0.3) 50%, transparent 100%)",
        }}
      />

      {/* Noise Grain structure */}
      <div className="noise-overlay" />
    </div>
  );
}
