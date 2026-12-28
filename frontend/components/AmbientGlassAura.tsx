"use client";

import React from "react";

export function AmbientGlassAura() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none select-none z-0 overflow-hidden bg-[#FAF8F5]"
    >
      {/* 1. Static wide diffused ambient green glow across the hero */}
      <div className="absolute top-0 left-0 right-0 h-[680px] sm:h-[780px] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-100/50 via-[#FAF8F5]/80 to-[#FAF8F5] pointer-events-none" />

      {/* 2. Static soft feathered emerald aura */}
      <div className="absolute -top-[12%] left-1/2 -translate-x-1/2 w-[1100px] sm:w-[1400px] h-[520px] rounded-full bg-gradient-to-b from-emerald-100/40 via-emerald-50/20 to-transparent blur-3xl pointer-events-none" />

      {/* 3. Subtle warm golden accent shimmer */}
      <div className="absolute top-[5%] right-[15%] w-[450px] h-[350px] rounded-full bg-[#D4AF37]/5 blur-3xl pointer-events-none" />
    </div>
  );
}
