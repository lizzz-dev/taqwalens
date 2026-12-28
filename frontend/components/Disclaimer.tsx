"use client";

import React from "react";
import { Info } from "lucide-react";

export function Disclaimer() {
  return (
    <footer className="w-full mt-10 pt-6 pb-10 border-t border-[#EAE6DF] text-[#78716C]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="rounded-2xl border border-[#EAE6DF] bg-white px-5 py-4 shadow-xs flex items-start gap-3">
          <Info className="w-4 h-4 text-[#1E3A2F] shrink-0 mt-0.5" />
          <p className="text-xs text-[#57534E] leading-relaxed">
            TaqwaLens is an educational ingredient checker and is{" "}
            <strong className="text-[#1C1917] font-semibold">not</strong> a formal fatwa or Halal certification.
            Always confirm with the manufacturer or a qualified scholar when an ingredient source is unclear.
          </p>
        </div>

        <p className="mt-4 text-center text-[11px] text-[#78716C]">
          © {new Date().getFullYear()} TaqwaLens
        </p>
      </div>
    </footer>
  );
}
