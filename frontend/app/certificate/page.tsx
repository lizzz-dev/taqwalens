"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Printer,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Sparkles,
  Download,
  ArrowLeft,
  X,
  FileSearch,
} from "lucide-react";
import { AuditResponse, VerdictStatus } from "../../lib/types";

function formatMadhhab(profile?: string): string {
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
    (match) => formatMadhhab(match)
  );
}

export default function CertificatePage() {
  const sealCanvasRef = useRef<HTMLCanvasElement>(null);
  const [audit, setAudit] = useState<AuditResponse | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load active audit from localStorage (never substitute fake mock product data)
  useEffect(() => {
    const loadStoredDossier = () => {
      try {
        const stored = localStorage.getItem("taqwalens_current_dossier");
        if (stored) {
          const parsed = JSON.parse(stored) as AuditResponse;
          if (parsed && parsed.product_name && Array.isArray(parsed.ingredients)) {
            setAudit(parsed);
            return;
          }
        }
        setAudit(null);
      } catch (err) {
        console.warn("Could not read report from localStorage:", err);
        setAudit(null);
      } finally {
        setIsLoaded(true);
      }
    };

    loadStoredDossier();
    window.addEventListener("storage", loadStoredDossier);
    window.addEventListener("focus", loadStoredDossier);
    return () => {
      window.removeEventListener("storage", loadStoredDossier);
      window.removeEventListener("focus", loadStoredDossier);
    };
  }, []);

  // Subtle animated gold/emerald seal on screen
  useEffect(() => {
    if (!audit) return;
    const canvas = sealCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let angle = 0;

    const render = () => {
      angle += 0.012;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const radius = 62;

      ctx.clearRect(0, 0, w, h);

      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius + 10);
      grad.addColorStop(0, "#FCF9EE");
      grad.addColorStop(0.7, "#EFE8D0");
      grad.addColorStop(1, "#D4AF37");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#B38B26";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "#8A691E";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const sheenGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
      sheenGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
      sheenGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.42)");
      sheenGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
      ctx.restore();

      // Drawn geometric emblem (no tofu-prone Unicode characters)
      ctx.fillStyle = "#1E3A2F";
      ctx.beginPath();
      ctx.arc(cx - 2, cy, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#EFE8D0";
      ctx.beginPath();
      ctx.arc(cx + 5, cy - 3, 16, 0, Math.PI * 2);
      ctx.fill();

      // Four-point gold diamond drawn cleanly with canvas paths
      ctx.fillStyle = "#1E3A2F";
      ctx.save();
      ctx.translate(cx + 12, cy - 2);
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(2, -2);
      ctx.lineTo(6, 0);
      ctx.lineTo(2, 2);
      ctx.lineTo(0, 6);
      ctx.lineTo(-2, 2);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-2, -2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-angle * 0.35);
      ctx.font = "bold 8.5px sans-serif";
      ctx.fillStyle = "#1E3A2F";
      ctx.textAlign = "center";
      const sealText = " TAQWALENS PRODUCT REPORT • INGREDIENT CHECK •";
      for (let i = 0; i < sealText.length; i++) {
        const charAngle = (i * Math.PI * 2) / sealText.length;
        ctx.save();
        ctx.rotate(charAngle);
        ctx.fillText(sealText[i], 0, -radius + 16);
        ctx.restore();
      }
      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [audit]);

  const handlePrint = () => {
    document.body.classList.add("printing-certificate");
    setTimeout(() => {
      window.print();
    }, 80);
  };

  const handleReturnToStudio = () => {
    if (window.opener) {
      window.close();
    } else {
      window.location.href = "/";
    }
  };

  const handleDownloadHtml = () => {
    if (!audit) return;
    const contentEl = document.getElementById("printable-certificate-body");
    if (!contentEl) return;

    const certHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>TaqwaLens Product Report - ${audit.product_name}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Georgia, serif; background: #ffffff; color: #1C1917; padding: 30px; max-width: 820px; margin: 0 auto; line-height: 1.5; }
    .certificate-frame { border: 4px double #1E3A2F; padding: 32px; border-radius: 12px; background: #FCFBF8; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 12px; }
    th, td { border: 1px solid #EAE6DF; padding: 10px 12px; text-align: left; }
    th { background: #FAF8F5; color: #78716C; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="certificate-frame">
    ${contentEl.innerHTML}
  </div>
</body>
</html>`;

    const blob = new Blob([certHtml], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `TaqwaLens_Report_${audit.product_name.replace(/[^a-zA-Z0-9]/g, "_")}.html`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getVerdictStamp = (status: VerdictStatus) => {
    switch (status) {
      case "HALAL":
        return {
          text: "HALAL",
          color: "text-[#059669]",
          border: "border-[#059669]",
          bg: "bg-[#ECFDF5]",
          icon: CheckCircle2,
        };
      case "HARAM":
        return {
          text: "HARAM",
          color: "text-[#DC2626]",
          border: "border-[#DC2626]",
          bg: "bg-[#FEF2F2]",
          icon: XCircle,
        };
      case "MUSHBOOH":
        return {
          text: "MUSHBOOH",
          color: "text-[#D97706]",
          border: "border-[#D97706]",
          bg: "bg-[#FFFBEB]",
          icon: AlertTriangle,
        };
      default:
        return {
          text: "NEEDS REVIEW",
          color: "text-[#64748B]",
          border: "border-[#64748B]",
          bg: "bg-[#F8FAFC]",
          icon: HelpCircle,
        };
    }
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] text-[#78716C] flex items-center justify-center p-6 text-sm">
        Loading report...
      </div>
    );
  }

  if (!audit) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] text-[#1C1917] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-white border border-[#EAE6DF] p-8 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#F0F5F2] border border-[#CBE0D4] text-[#1E3A2F] flex items-center justify-center mx-auto">
            <FileSearch className="w-6 h-6" />
          </div>
          <h1 className="font-serif font-bold text-xl text-[#1C1917]">
            No audit selected yet
          </h1>
          <p className="text-sm text-[#57534E]">
            Scan a product first, then click Print Report to view it here.
          </p>
          <button
            type="button"
            onClick={handleReturnToStudio}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1E3A2F] text-white text-xs font-semibold hover:bg-[#2D5A46] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Scanner</span>
          </button>
        </div>
      </div>
    );
  }

  const stamp = getVerdictStamp(audit.overall_verdict);
  const StampIcon = stamp.icon;
  const reportId = `TL-${Math.abs((audit.product_name.length * 37 + 1099) % 90000 + 10000)}-${new Date().getFullYear()}`;
  const currentDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C1917] flex flex-col items-center py-6 sm:py-10 px-3 sm:px-6 print:p-0 print:bg-white">
      {/* Top Action Bar (Screen only) */}
      <header className="sticky top-0 z-40 w-full max-w-4xl bg-white/95 backdrop-blur-md border border-[#EAE6DF] rounded-2xl px-4 sm:px-6 py-3.5 mb-6 shadow-sm flex items-center justify-between print:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleReturnToStudio}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF8F5] border border-[#EAE6DF] text-xs font-semibold text-[#1C1917] hover:bg-[#F5F2EB] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <span className="text-xs font-medium text-[#78716C] hidden sm:inline">
            Product Report
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#EAE6DF] text-xs font-medium text-[#1C1917] hover:bg-[#FAF8F5] shadow-2xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#1E3A2F]" />
            <span>Save HTML</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1E3A2F] text-white text-xs font-bold hover:bg-[#2D5A46] transition-colors shadow-sm active:scale-95"
          >
            <Printer className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Print Report</span>
          </button>

          <button
            type="button"
            onClick={handleReturnToStudio}
            className="p-2 rounded-full text-[#78716C] hover:text-[#1C1917] hover:bg-[#FAF8F5] transition-colors"
            title="Close report"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Printable Report Container */}
      <main
        id="printable-certificate-body"
        className="w-full max-w-4xl rounded-2xl bg-[#FCFBF8] border-8 border-double border-[#EAE6DF] p-6 sm:p-10 space-y-7 shadow-xl print:shadow-none print:border-4 print:p-6 print:m-0 print:max-w-none"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pb-6 border-b-2 border-[#1E3A2F]/20 text-center sm:text-left">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#1C1917] tracking-tight">
              Product Report
            </h1>
            <p className="text-xs text-[#78716C] max-w-md">
              Ingredient breakdown and Halal status notes from TaqwaLens.
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-1 text-[11px] text-[#78716C] font-mono">
              <span>Ref: {reportId}</span>
              <span>•</span>
              <span>{currentDate}</span>
            </div>
          </div>

          <div className="relative shrink-0 flex flex-col items-center">
            <canvas
              ref={sealCanvasRef}
              width={150}
              height={150}
              className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-md print:hidden"
            />
            <div className="hidden print:flex w-24 h-24 rounded-full border-4 border-[#B38B26] bg-[#FCF9EE] items-center justify-center text-center p-2">
              <div className="w-20 h-20 rounded-full border-2 border-[#8A691E] flex flex-col items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#1E3A2F]" fill="currentColor">
                  <path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z" />
                </svg>
                <span className="text-[8px] font-bold tracking-widest uppercase text-[#1E3A2F]">
                  TAQWALENS
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Product Summary Banner */}
        <div className="p-4 sm:p-5 rounded-xl bg-white border border-[#EAE6DF] shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] text-[#78716C] uppercase font-semibold tracking-wider">
              Product
            </span>
            <h2 className="text-lg sm:text-xl font-serif font-bold text-[#1C1917]">
              {audit.product_name}
            </h2>
            {audit.brand && (
              <p className="text-xs text-[#57534E]">Brand: {audit.brand}</p>
            )}
            <p className="text-[11px] text-[#78716C]">
              Profile:{" "}
              <strong className="text-[#1E3A2F]">
                {formatMadhhab(audit.madhhab_profile)}
              </strong>
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 font-serif font-bold text-sm tracking-wide shrink-0 ${stamp.bg} ${stamp.border} ${stamp.color}`}
          >
            <StampIcon className="w-5 h-5" />
            <span>{stamp.text}</span>
          </div>
        </div>

        {/* Summary */}
        <div className="space-y-2">
          <h3 className="text-xs uppercase tracking-wider text-[#78716C] font-semibold">
            Ingredient Summary
          </h3>
          <p className="text-xs sm:text-sm text-[#44403C] leading-relaxed bg-white p-4 rounded-xl border border-[#EAE6DF]">
            {formatSummaryMadhhab(audit.verdict_summary)}
          </p>
        </div>

        {/* Dietary Tags & Allergens */}
        {((audit.dietary_tags && audit.dietary_tags.length > 0) ||
          (audit.allergens_detected && audit.allergens_detected.length > 0)) && (
          <div className="p-4 rounded-xl bg-white border border-[#EAE6DF] space-y-2">
            <h4 className="text-[11px] uppercase tracking-wider text-[#78716C] font-semibold">
              Dietary Tags &amp; Allergens
            </h4>
            <div className="flex flex-wrap gap-2 text-xs">
              {audit.dietary_tags?.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] font-medium"
                >
                  <Sparkles className="w-3 h-3 text-[#059669]" />
                  <span>{tag}</span>
                </span>
              ))}
              {audit.allergens_detected?.map((allergen) => (
                <span
                  key={allergen}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] font-medium"
                >
                  <AlertTriangle className="w-3 h-3 text-[#D97706]" />
                  <span>Allergen: {allergen}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Ingredients Table */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs uppercase tracking-wider text-[#78716C] font-semibold">
              Verified Ingredients
            </h3>
            <span className="text-[11px] text-[#78716C] font-mono">
              {audit.ingredients.length} items
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#EAE6DF] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F5] text-[#78716C] font-medium border-b border-[#EAE6DF]">
                <tr>
                  <th className="py-2.5 px-3.5">Ingredient</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Origin</th>
                  <th className="py-2.5 px-3.5">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EBE1]">
                {audit.ingredients.map((item, idx) => (
                  <tr key={idx} className="hover:bg-[#FAF8F5]/60 transition-colors">
                    <td className="py-2.5 px-3.5 font-medium text-[#1C1917]">
                      {item.name}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          item.status === "HALAL"
                            ? "bg-[#ECFDF5] text-[#065F46]"
                            : item.status === "HARAM"
                            ? "bg-[#FEF2F2] text-[#991B1B]"
                            : item.status === "NEEDS_REVIEW"
                            ? "bg-[#F5F5F4] text-[#57534E]"
                            : "bg-[#FFFBEB] text-[#92400E]"
                        }`}
                      >
                        {item.status === "NEEDS_REVIEW" ? "REVIEW" : item.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 capitalize text-[#78716C]">
                      {item.source || item.additive_detail?.source || "Unknown"}
                    </td>
                    <td className="py-2.5 px-3.5 text-[#44403C] text-[11px] leading-relaxed">
                      {item.reason ||
                        item.additive_detail?.fiqh_notes ||
                        "Unverified / Not in E-code database"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Educational Notice */}
        <div className="pt-4 border-t border-[#EAE6DF] text-[11px] text-[#78716C] leading-relaxed">
          <p className="bg-[#FAF8F5] p-3 rounded-lg border border-[#EAE6DF]">
            <strong className="text-[#1C1917]">Note:</strong> {audit.disclaimer}
          </p>
        </div>
      </main>

      <footer className="mt-6 text-center text-xs text-[#78716C] print:hidden">
        TaqwaLens
      </footer>
    </div>
  );
}
