"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { IngredientItem, VerdictStatus } from "../lib/types";
import { findEcodeExplainer } from "../lib/ecodeExplainer";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Layers,
  Languages,
  Eye,
} from "lucide-react";

interface IngredientGridProps {
  ingredients: IngredientItem[];
}

export function IngredientGrid({ ingredients }: IngredientGridProps) {
  const [selectedItem, setSelectedItem] = useState<IngredientItem | null>(null);
  const [explainerLang, setExplainerLang] = useState<"en" | "ur">("en");

  const totalCount = ingredients.length;
  const halalCount = ingredients.filter((i) => i.status === "HALAL").length;
  const mushboohCount = ingredients.filter((i) => i.status === "MUSHBOOH").length;
  const haramCount = ingredients.filter((i) => i.status === "HARAM").length;
  const needsReviewCount = ingredients.filter((i) => i.status === "NEEDS_REVIEW").length;

  const getStatusStyles = (status: VerdictStatus) => {
    switch (status) {
      case "HALAL":
        return {
          chip: "bg-white border-[#EAE6DF] text-[#1C1917] hover:border-[#1E3A2F]/40 hover:bg-[#FAF8F5]",
          badge: "bg-[#F0F5F2] text-[#1E3A2F] border-[#CBE0D4]",
          explainPill: "text-[#1E3A2F] bg-[#F0F5F2] border-[#CBE0D4]",
          guideBox: "bg-[#F0F5F2]/80 border-[#CBE0D4]",
          guideHeading: "text-[#1E3A2F]",
          guideDivider: "border-[#CBE0D4]/80",
          guideTrack: "bg-white border-[#CBE0D4]",
          guideActive: "bg-[#1E3A2F] text-white",
          ringSelected: "ring-2 ring-[#1E3A2F]/35",
          icon: CheckCircle2,
          iconColor: "text-[#2D5A46]",
        };
      case "HARAM":
        return {
          chip: "bg-[#FEF2F2]/60 border-[#FECACA] text-[#991B1B] hover:border-[#B91C1C]",
          badge: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
          explainPill: "text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]",
          guideBox: "bg-[#FEF2F2]/85 border-[#FECACA]",
          guideHeading: "text-[#991B1B]",
          guideDivider: "border-[#FECACA]",
          guideTrack: "bg-white border-[#FECACA]",
          guideActive: "bg-[#B91C1C] text-white",
          ringSelected: "ring-2 ring-[#B91C1C]/30",
          icon: XCircle,
          iconColor: "text-[#B91C1C]",
        };
      case "MUSHBOOH":
        return {
          chip: "bg-[#FCF7ED]/60 border-[#F5DEB3] text-[#92400E] hover:border-[#C28E38]",
          badge: "bg-[#FCF7ED] text-[#B45309] border-[#F5DEB3]",
          explainPill: "text-[#B45309] bg-[#FCF7ED] border-[#F5DEB3]",
          guideBox: "bg-[#FCF7ED]/90 border-[#F5DEB3]",
          guideHeading: "text-[#92400E]",
          guideDivider: "border-[#F5DEB3]",
          guideTrack: "bg-white border-[#F5DEB3]",
          guideActive: "bg-[#B45309] text-white",
          ringSelected: "ring-2 ring-[#B45309]/30",
          icon: AlertTriangle,
          iconColor: "text-[#C28E38]",
        };
      default:
        return {
          chip: "bg-white border-[#EAE6DF] text-[#44403C] hover:border-[#A8A29E]",
          badge: "bg-[#FAF8F5] text-[#78716C] border-[#EAE6DF]",
          explainPill: "text-[#57534E] bg-[#FAF8F5] border-[#EAE6DF]",
          guideBox: "bg-[#FAF8F5] border-[#EAE6DF]",
          guideHeading: "text-[#44403C]",
          guideDivider: "border-[#EAE6DF]",
          guideTrack: "bg-white border-[#EAE6DF]",
          guideActive: "bg-[#44403C] text-white",
          ringSelected: "ring-2 ring-[#78716C]/30",
          icon: Info,
          iconColor: "text-[#78716C]",
        };
    }
  };

  const selectedExplainer = selectedItem ? findEcodeExplainer(selectedItem) : null;
  const selectedStyles = selectedItem ? getStatusStyles(selectedItem.status) : null;

  return (
    <div className="w-full space-y-5">
      {/* Metric Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-serif font-bold text-base text-[#1C1917] tracking-tight flex items-center gap-2">
          <span>Detected Ingredients</span>
          <span className="text-xs font-sans font-medium px-2.5 py-0.5 rounded-full bg-white border border-[#EAE6DF] text-[#78716C] shadow-2xs">
            {totalCount} Total
          </span>
        </h3>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0F5F2] border border-[#CBE0D4] text-[#1E3A2F] font-medium shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
            {halalCount} Permissible
          </span>
          {mushboohCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FCF7ED] border border-[#F5DEB3] text-[#B45309] font-medium shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
              {mushboohCount} Inquire
            </span>
          )}
          {haramCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] font-medium shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
              {haramCount} Prohibited
            </span>
          )}
          {needsReviewCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF8F5] border border-[#EAE6DF] text-[#57534E] font-medium shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#A8A29E]" />
              {needsReviewCount} Unverified
            </span>
          )}
        </div>
      </div>

      {/* Ingredient Chip Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-stretch">
        {ingredients.map((item, idx) => {
          const styles = getStatusStyles(item.status);
          const isSelected = selectedItem === item;
          const hasExplainer = Boolean(findEcodeExplainer(item));

          return (
            <button
              key={`${item.name}-${idx}`}
              type="button"
              onClick={() => setSelectedItem(isSelected ? null : item)}
              className={`w-full h-full min-h-[70px] text-left p-3.5 rounded-xl border transition-all duration-200 flex items-center justify-between gap-3 shadow-2xs ${styles.chip} ${
                isSelected ? styles.ringSelected : ""
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <styles.icon className={`w-4 h-4 shrink-0 ${styles.iconColor}`} />
                <div className="min-w-0 flex flex-col gap-0.5">
                  <div className="text-sm font-medium truncate text-[#1C1917]">{item.name}</div>
                  <div className="flex flex-wrap items-center gap-1.5 min-h-[18px]">
                    {item.additive_detail?.code && (
                      <span className="text-[11px] text-[#78716C]">
                        Code: {item.additive_detail.code}
                      </span>
                    )}
                    {hasExplainer && (
                      <span
                        className={`text-[10px] font-medium border px-1.5 py-0.2 rounded ${styles.explainPill}`}
                      >
                        Tap to explain
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="shrink-0 flex items-center gap-1.5">
                <span
                  className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border ${styles.badge}`}
                >
                  {item.status === "NEEDS_REVIEW" ? "REVIEW" : item.status}
                </span>
                {isSelected ? (
                  <ChevronUp className="w-3.5 h-3.5 text-[#78716C]" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-[#A8A29E]" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Item Expanded Detail Inspector with Framer Motion AnimatePresence */}
      <AnimatePresence initial={false} mode="wait">
        {selectedItem && selectedStyles && (
          <motion.div
            key={`${selectedItem.name}-${selectedItem.raw_text}`}
            initial={{ opacity: 0, height: 0, y: -6 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -6 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="p-6 rounded-2xl border border-[#EAE6DF] bg-white space-y-4 shadow-sm">
              <div className="flex items-start justify-between gap-4 border-b border-[#F0EBE1] pb-3.5">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C] font-medium">
                    <span>Ingredient Compliance Profile</span>
                    {selectedItem.additive_detail?.code && (
                      <span>• E-Number: {selectedItem.additive_detail.code}</span>
                    )}
                  </div>
                  <h4 className="text-xl font-serif font-bold text-[#1C1917]">
                    {selectedItem.name}
                  </h4>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF8F5] border border-[#EAE6DF] text-xs text-[#44403C] mt-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#78716C]">
                      Label quote:
                    </span>
                    <span className="font-mono font-medium text-[#1C1917]">
                      &ldquo;{selectedItem.raw_text}&rdquo;
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="text-xs font-medium text-[#78716C] hover:text-[#1C1917] px-3 py-1.5 rounded-full bg-[#FAF8F5] border border-[#EAE6DF] shrink-0"
                >
                  Close
                </button>
              </div>

              {/* Status-Matched Plain-English / Roman Urdu Explainer */}
              {selectedExplainer && (
                <div className={`p-4 rounded-xl border space-y-3 ${selectedStyles.guideBox}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className={`flex items-center gap-2 text-xs font-semibold ${selectedStyles.guideHeading}`}>
                      <Languages className="w-4 h-4 shrink-0" />
                      <span>
                        {explainerLang === "en" ? "Quick Guide" : "Aasan Samajh"}: {selectedExplainer.label}
                      </span>
                    </div>

                    {/* English / Roman Urdu Toggle Pill (no inner double border) */}
                    <div className={`inline-flex items-center p-0.5 rounded-full border ${selectedStyles.guideTrack}`}>
                      <button
                        type="button"
                        onClick={() => setExplainerLang("en")}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold border-0 outline-none shadow-none transition-colors ${
                          explainerLang === "en"
                            ? selectedStyles.guideActive
                            : "bg-transparent text-[#57534E] hover:text-[#1C1917]"
                        }`}
                      >
                        English
                      </button>
                      <button
                        type="button"
                        onClick={() => setExplainerLang("ur")}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold border-0 outline-none shadow-none transition-colors ${
                          explainerLang === "ur"
                            ? selectedStyles.guideActive
                            : "bg-transparent text-[#57534E] hover:text-[#1C1917]"
                        }`}
                      >
                        Roman Urdu
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs sm:text-sm text-[#1C1917] leading-relaxed">
                    {(explainerLang === "en"
                      ? selectedExplainer.english
                      : selectedExplainer.romanUrdu
                    ).map((line, idx) => (
                      <p key={idx}>{line}</p>
                    ))}
                  </div>

                  <div className={`flex items-start gap-2 pt-2 border-t text-xs ${selectedStyles.guideDivider} ${selectedStyles.guideHeading}`}>
                    <Eye className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span>
                      <span className="font-semibold">
                        {explainerLang === "en"
                          ? "What to check on the label: "
                          : "Label par kya check karein: "}
                      </span>
                      {selectedExplainer.checkLabel}
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#EAE6DF] space-y-1">
                  <span className="text-[#78716C] font-semibold uppercase tracking-wider flex items-center gap-1.5 text-[11px]">
                    <Layers className="w-3.5 h-3.5 text-[#2D5A46]" />
                    Source Origin
                  </span>
                  <p className="font-medium text-[#1C1917] capitalize text-sm">
                    {selectedItem.source || selectedItem.additive_detail?.source || "Unstated / Ambiguous"}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#EAE6DF] space-y-1 md:col-span-2">
                  <span className="text-[#78716C] font-semibold uppercase tracking-wider flex items-center gap-1.5 text-[11px]">
                    <BookOpen className="w-3.5 h-3.5 text-[#2D5A46]" />
                    Dietary Standards &amp; Juristic Rationale
                  </span>
                  <p className="text-[#44403C] leading-relaxed text-sm">
                    {selectedItem.reason ||
                      selectedItem.additive_detail?.description ||
                      "Unverified ingredient. Check manufacturer documentation if source is unclear."}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
