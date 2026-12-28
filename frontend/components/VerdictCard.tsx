"use client";

import React, { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  ShieldCheck,
  Sparkles,
  Clock,
  Award,
  Share2,
  Check,
  Scale,
  Database,
  FileText,
  Camera,
} from "lucide-react";
import { AuditResponse, VerdictStatus } from "../lib/types";
import { formatTime } from "../lib/utils";

interface VerdictCardProps {
  audit: AuditResponse;
  onOpenCertificate?: () => void;
  isOfflineCache?: boolean;
}

type ConfidenceLevel = "High" | "Medium" | "Low";

function formatMadhhabName(profile?: string): string {
  switch ((profile || "standard").toLowerCase()) {
    case "hanafi":
      return "Hanafi";
    case "shafii":
      return "Shafi'i";
    case "strict":
      return "Strict";
    default:
      return "Standard";
  }
}

function formatSummaryMadhhab(summary: string): string {
  return summary.replace(
    /\b(standard|hanafi|shafii|strict)\b(?=\s+(?:profile|school|fiqh|jurisprudence))/gi,
    (match) => formatMadhhabName(match)
  );
}

function computeEvidenceStats(audit: AuditResponse) {
  const totalIngredients = audit.ingredients.length;
  const unverifiedCount = audit.ingredients.filter((i) => i.status === "NEEDS_REVIEW").length;
  const verifiedCount = totalIngredients - unverifiedCount;
  const doubtfulCount = audit.ingredients.filter((i) => i.status === "MUSHBOOH").length;
  const unverifiedRatio = totalIngredients > 0 ? unverifiedCount / totalIngredients : 1;

  let confidenceLevel: ConfidenceLevel = "High";
  if (
    totalIngredients <= 2 ||
    unverifiedRatio > 0.5 ||
    audit.overall_verdict === "NEEDS_REVIEW"
  ) {
    confidenceLevel = "Low";
  } else if (unverifiedCount > 0 || doubtfulCount > 0) {
    confidenceLevel = "Medium";
  }

  return {
    totalIngredients,
    verifiedCount,
    unverifiedCount,
    doubtfulCount,
    confidenceLevel,
  };
}

export function VerdictCard({
  audit,
  onOpenCertificate,
  isOfflineCache = false,
}: VerdictCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  // Subtle interactive 3D card tilt
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseXSpring = useSpring(x, { stiffness: 200, damping: 20 });
  const mouseYSpring = useSpring(y, { stiffness: 200, damping: 20 });

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["3deg", "-3deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-3deg", "3deg"]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  const handleCopySummary = () => {
    const text = `TaqwaLens Compliance Audit\nProduct: ${audit.product_name} (${audit.brand || "Unspecified"})\nVerdict: ${audit.overall_verdict}\nJuristic Profile: ${audit.madhhab_profile || "Standard Consensus"}\nFindings: ${audit.verdict_summary}\nChecked via TaqwaLens Ingredient Auditor`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getVerdictConfig = (status: VerdictStatus) => {
    switch (status) {
      case "HALAL":
        return {
          label: "Halal Verified",
          icon: CheckCircle2,
          textColor: "text-[#1E3A2F]",
          badgeBg: "bg-[#F0F5F2]",
          badgeBorder: "border-[#CBE0D4]",
          cardBorder: "border-[#CBE0D4]",
        };
      case "HARAM":
        return {
          label: "Prohibited (Haram)",
          icon: XCircle,
          textColor: "text-[#B91C1C]",
          badgeBg: "bg-[#FEF2F2]",
          badgeBorder: "border-[#FECACA]",
          cardBorder: "border-[#FECACA]",
        };
      case "MUSHBOOH":
        return {
          label: "Verification Required (Mushbooh)",
          icon: AlertTriangle,
          textColor: "text-[#B45309]",
          badgeBg: "bg-[#FCF7ED]",
          badgeBorder: "border-[#F5DEB3]",
          cardBorder: "border-[#F5DEB3]",
        };
      default:
        return {
          label: "Requires Review",
          icon: HelpCircle,
          textColor: "text-[#78716C]",
          badgeBg: "bg-[#FAF8F5]",
          badgeBorder: "border-[#EAE6DF]",
          cardBorder: "border-[#EAE6DF]",
        };
    }
  };

  const config = getVerdictConfig(audit.overall_verdict);
  const StatusIcon = config.icon;
  const stats = computeEvidenceStats(audit);
  const showOfflineBadge = isOfflineCache || audit.metadata?.model_used === "Offline Demo Cache";

  const flaggedEvidenceItems = audit.flagged_items.filter(
    (item) => item.status === "HARAM" || item.status === "MUSHBOOH"
  );

  const confidenceStyles: Record<ConfidenceLevel, string> = {
    High: "bg-[#F0F5F2] border-[#CBE0D4] text-[#1E3A2F]",
    Medium: "bg-[#FCF7ED] border-[#F5DEB3] text-[#92400E]",
    Low: "bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]",
  };

  return (
    <div style={{ perspective: "1000px" }} className="w-full">
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        className={`relative w-full rounded-2xl bg-white border ${config.cardBorder} p-5 sm:p-8 transition-shadow duration-300 shadow-sm hover:shadow-md`}
      >
        <div className="relative z-10 flex flex-col gap-6">
          {/* Header Row: Product Name & Verdict Badge */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F0EBE1] pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#78716C] uppercase tracking-wider mb-1.5">
                <span>{audit.brand || "Food Product Audit"}</span>
                {audit.detected_certifications.length > 0 && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 text-[#1E3A2F] font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#2D5A46]" />
                      {audit.detected_certifications.join(", ")}
                    </span>
                  </>
                )}
                {audit.madhhab_profile && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 text-[#44403C] normal-case font-medium">
                      <Scale className="w-3 h-3 text-[#1E3A2F]" />
                      {formatMadhhabName(audit.madhhab_profile)} Profile
                    </span>
                  </>
                )}
                {showOfflineBadge && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FCF7ED] border border-[#D4AF37]/60 text-[#92400E] text-[10px] font-semibold normal-case tracking-normal">
                    <Database className="w-3 h-3 text-[#B45309]" />
                    <span>Sample Result</span>
                  </span>
                )}
              </div>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#1C1917] tracking-tight">
                {audit.product_name}
              </h2>
            </div>

            {/* Verdict Badge & Actions */}
            <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
              {/* Status Pill (icon + label only) */}
              <div
                className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full border ${config.badgeBorder} ${config.badgeBg} shadow-2xs`}
              >
                <StatusIcon className={`w-4 h-4 shrink-0 ${config.textColor}`} />
                <span className={`text-xs sm:text-sm font-semibold tracking-tight ${config.textColor}`}>
                  {config.label}
                </span>
              </div>

              {/* View Certificate Action */}
              {onOpenCertificate && (
                <button
                  onClick={onOpenCertificate}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 sm:py-2 rounded-full bg-[#1E3A2F] text-white text-xs font-medium hover:bg-[#2D5A46] transition-all shadow-2xs active:scale-95 min-h-[38px]"
                  title="View formal compliance certificate and export PDF"
                >
                  <Award className="w-3.5 h-3.5 text-[#CBE0D4]" />
                  <span>Certificate</span>
                </button>
              )}
            </div>
          </div>

          {/* Low Confidence Scan Warning Banner */}
          {stats.confidenceLevel === "Low" && (
            <div className="flex items-start gap-3 p-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]">
              <Camera className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-xs sm:text-sm font-bold text-[#991B1B]">
                  Low Confidence Scan
                </div>
                <p className="text-xs text-[#7F1D1D] leading-relaxed">
                  Only {stats.totalIngredients} ingredient(s) were extracted or over half could not be verified in the E-code database. Please retake a clearer, flatter, well-lit photo of the full ingredient panel instead of relying on this partial read.
                </p>
              </div>
            </div>
          )}

          {/* Genuine Evidence Stats Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] px-4 py-3 flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#78716C]">
                Extracted Items
              </span>
              <span className="text-sm font-bold font-mono text-[#1C1917]">
                {stats.totalIngredients}
              </span>
            </div>

            <div className="rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] px-4 py-3 flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#78716C]">
                Verified / Unverified
              </span>
              <span className="text-xs font-semibold font-mono text-[#1C1917]">
                <span className="text-[#1E3A2F]">{stats.verifiedCount} matched</span>
                <span className="text-[#A8A29E] mx-1.5">/</span>
                <span className={stats.unverifiedCount > 0 ? "text-[#B45309]" : "text-[#78716C]"}>
                  {stats.unverifiedCount} review
                </span>
              </span>
            </div>

            <div className="rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] px-4 py-3 flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#78716C]">
                Scan Confidence
              </span>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${confidenceStyles[stats.confidenceLevel]}`}
              >
                {stats.confidenceLevel}
              </span>
            </div>
          </div>

          {/* Summary */}
          <p className="text-sm sm:text-base text-[#44403C] leading-relaxed font-normal">
            {formatSummaryMadhhab(audit.verdict_summary)}
          </p>

          {/* Extracted Label Evidence Strip (Verbatim snippets for flagged Haram / Mushbooh items) */}
          {flaggedEvidenceItems.length > 0 && (
            <div className="rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1C1917]">
                <FileText className="w-3.5 h-3.5 text-[#1E3A2F]" />
                <span>Extracted Label Evidence</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {flaggedEvidenceItems.map((item, idx) => {
                  const isHaram = item.status === "HARAM";
                  return (
                    <div
                      key={`${item.name}-${idx}`}
                      className={`inline-flex flex-wrap items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs ${
                        isHaram
                          ? "bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]"
                          : "bg-[#FCF7ED] border-[#F5DEB3] text-[#92400E]"
                      }`}
                    >
                      <span
                        className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                          isHaram
                            ? "bg-[#DC2626] text-white"
                            : "bg-[#D97706] text-white"
                        }`}
                      >
                        {item.status}
                      </span>
                      <span className="font-mono text-[11px] font-medium">
                        &ldquo;{item.raw_text}&rdquo;
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Dietary Tags & Allergens (if detected) */}
          {((audit.dietary_tags && audit.dietary_tags.length > 0) ||
            (audit.allergens_detected && audit.allergens_detected.length > 0)) && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {audit.dietary_tags?.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] text-xs font-medium shadow-2xs"
                >
                  <Sparkles className="w-3 h-3 text-[#15803D]" />
                  <span>{tag}</span>
                </span>
              ))}

              {audit.allergens_detected?.map((allergen) => (
                <span
                  key={allergen}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] text-xs font-medium shadow-2xs"
                >
                  <AlertTriangle className="w-3 h-3 text-[#D97706]" />
                  <span>Contains: {allergen}</span>
                </span>
              ))}
            </div>
          )}

          {/* Clean Customer-Centric Verification Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#F0EBE1] text-xs text-[#78716C]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#2D5A46]" />
                <span>Audited in {formatTime(audit.metadata.processing_time_ms)}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2D5A46]" />
                <span>Cross-checked with MS 1500 reference notes</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleCopySummary}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF8F5] border border-[#EAE6DF] hover:border-[#1E3A2F]/40 text-[#1C1917] hover:bg-[#F5F2EB] transition-all text-xs font-medium shadow-2xs active:scale-95"
                title="Copy audit findings summary to clipboard"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                    <span className="text-[#1E3A2F]">Copied to Clipboard!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5 text-[#78716C]" />
                    <span>Share Audit Summary</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
