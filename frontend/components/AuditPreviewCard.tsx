"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Database,
  ScanLine,
  ShieldCheck,
} from "lucide-react";

interface AuditPreviewCardProps {
  indexedCount?: number;
}

const PREVIEW_HIGHLIGHTS = [
  {
    code: "E500",
    name: "Sodium Carbonate",
    status: "HALAL" as const,
    note: "Mineral raising agent",
    icon: CheckCircle2,
    pillClasses:
      "bg-[#F0F5F2] border-[#CBE0D4] text-[#1E3A2F]",
    badgeClasses:
      "bg-[#059669]/10 text-[#059669] border-[#059669]/25",
    iconColor: "text-[#059669]",
  },
  {
    code: "E471",
    name: "Mono- & Diglycerides",
    status: "MUSHBOOH" as const,
    note: "Check plant vs animal source",
    icon: AlertTriangle,
    pillClasses:
      "bg-[#FCF7ED] border-[#F5DEB3] text-[#92400E]",
    badgeClasses:
      "bg-[#D97706]/10 text-[#B45309] border-[#D97706]/25",
    iconColor: "text-[#D97706]",
  },
  {
    code: "E441",
    name: "Porcine Gelatin",
    status: "HARAM" as const,
    note: "Non-Halal animal derivative",
    icon: XCircle,
    pillClasses:
      "bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]",
    badgeClasses:
      "bg-[#DC2626]/10 text-[#B91C1C] border-[#DC2626]/25",
    iconColor: "text-[#DC2626]",
  },
];

const listVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.15,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 320, damping: 26 },
  },
};

export function AuditPreviewCard({ indexedCount = 0 }: AuditPreviewCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="w-full rounded-2xl border border-[#EAE6DF] bg-white shadow-sm overflow-hidden"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#1E3A2F] text-[#FAF8F5]">
        <div className="flex items-center gap-2 min-w-0">
          <ScanLine className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <span className="text-xs font-semibold tracking-wide uppercase truncate">
            Live Label Audit Preview
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-[#D4AF37]/40 text-[10px] font-medium text-[#FAF8F5] shrink-0">
          <Database className="w-3 h-3 text-[#D4AF37]" />
          <span>
            {indexedCount > 0 ? `${indexedCount} E-Codes Indexed` : "E-Code Database Ready"}
          </span>
        </span>
      </div>

      {/* Simulated Label Scan Surface */}
      <div className="p-4 sm:p-5 space-y-4 bg-gradient-to-b from-[#FAF8F5] to-white">
        <div className="relative rounded-xl border border-[#EAE6DF] bg-white p-3.5 overflow-hidden shadow-2xs">
          {/* Subtle Vertical Scanning Line Sweep */}
          <motion.div
            aria-hidden="true"
            initial={{ y: "-12%" }}
            animate={{ y: ["0%", "260%", "0%"] }}
            transition={{
              duration: 5.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="pointer-events-none absolute left-0 right-0 top-0 h-10 bg-gradient-to-b from-transparent via-[#1E3A2F]/10 to-[#D4AF37]/25 border-b border-[#D4AF37]/70"
          />

          <div className="relative z-10 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#78716C]">
              <span>Sample Declaration</span>
              <span className="text-[#1E3A2F]">OCR + Fiqh Match</span>
            </div>
            <p className="text-xs leading-relaxed text-[#44403C] font-mono">
              Wheat Flour, Palm Oil, Raising Agent (
              <span className="px-1 rounded bg-[#F0F5F2] text-[#1E3A2F] font-semibold border border-[#CBE0D4]">
                E500
              </span>
              ), Emulsifier (
              <span className="px-1 rounded bg-[#FCF7ED] text-[#B45309] font-semibold border border-[#F5DEB3]">
                E471
              </span>
              ), Gelatine (
              <span className="px-1 rounded bg-[#FEF2F2] text-[#B91C1C] font-semibold border border-[#FECACA]">
                E441
              </span>
              ), Salt.
            </p>
          </div>
        </div>

        {/* Staggered Animated Ingredient Highlight Pills */}
        <motion.div
          variants={listVariants}
          initial="hidden"
          animate="visible"
          className="space-y-2"
        >
          {PREVIEW_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.code}
                variants={itemVariants}
                whileHover={{ x: 4, scale: 1.01 }}
                transition={{ type: "spring", stiffness: 380, damping: 24 }}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border ${item.pillClasses} shadow-2xs cursor-default`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${item.iconColor}`} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold">{item.code}</span>
                      <span className="text-xs font-semibold text-[#1C1917] truncate">
                        {item.name}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#57534E] truncate">{item.note}</p>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full border shrink-0 ${item.badgeClasses}`}
                >
                  {item.status}
                </span>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Subtle Footer Note */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EAE6DF]/80 text-[11px] text-[#78716C]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1E3A2F]" />
            <span>Multi-Madhhab checks (Standard, Hanafi, Shafi&apos;i)</span>
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#1E3A2F]">
            MS 1500 Notes
          </span>
        </div>
      </div>
    </motion.div>
  );
}
