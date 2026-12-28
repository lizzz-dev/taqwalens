"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { Navbar } from "../components/Navbar";
import { Scanner } from "../components/Scanner";

const ProductLens3D = dynamic(
  () => import("../components/3d/ProductLens3D").then((mod) => mod.ProductLens3D),
  { ssr: false }
);

const Compliance3DShowcase = dynamic(
  () => import("../components/3d/Compliance3DShowcase").then((mod) => mod.Compliance3DShowcase),
  { ssr: false }
);
import { VerdictCard } from "../components/VerdictCard";
import { IngredientGrid } from "../components/IngredientGrid";
import { InquiryDrawer } from "../components/InquiryDrawer";
import { Disclaimer } from "../components/Disclaimer";
import { HistoryDrawer } from "../components/HistoryDrawer";
import { PrintCertificateModal } from "../components/PrintCertificateModal";
import { QuickSearchModal } from "../components/QuickSearchModal";
import { DemoPresetsTray, DemoPreset } from "../components/DemoPresetsTray";
import { AskSheikhAI } from "../components/AskSheikhAI";
import { ProductComparisonModal } from "../components/ProductComparisonModal";
import { soundManager } from "../lib/soundEffects";
import { auditProductImage, auditProductBarcode, checkBackendHealth } from "../lib/api";
import { getCachedPresetAudit } from "../lib/cachedPresets";
import { AuditResponse, HistoryItem, MadhhabProfile } from "../lib/types";
import { AlertCircle, X, Sparkles, Award } from "lucide-react";

export default function Home() {
  const [auditResult, setAuditResult] = useState<AuditResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [statusText, setStatusText] = useState<string>("Analyzing image...");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isBackendHealthy, setIsBackendHealthy] = useState<boolean>(true);
  const [indexedCount, setIndexedCount] = useState<number>(0);

  // New Enterprise Features State
  const [selectedMadhhab, setSelectedMadhhab] = useState<MadhhabProfile>("standard");
  const [recentScans, setRecentScans] = useState<HistoryItem[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isCertificateOpen, setIsCertificateOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState<boolean>(false);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  const [scannerPreviewUrl, setScannerPreviewUrl] = useState<string | null>(null);
  const [isOfflineDemo, setIsOfflineDemo] = useState<boolean>(false);

  // Synchronize browser history (Back / Forward arrow support for studio modals)
  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      const hash = window.location.hash;
      const screen = e.state?.screen;

      if (hash === "#certificate" || screen === "certificate") {
        setIsCertificateOpen(true);
      } else if (hash === "#history" || screen === "history") {
        setIsHistoryOpen(true);
      } else if (hash === "#search" || screen === "search") {
        setIsSearchOpen(true);
      } else {
        setIsCertificateOpen(false);
        setIsHistoryOpen(false);
        setIsSearchOpen(false);
      }
    };

    // Strip legacy #gateway / #studio hashes cleanly without redirect loops
    if (window.location.hash === "#gateway" || window.location.hash === "#studio") {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Allow Escape key to close the Fiqh AI drawer
  useEffect(() => {
    if (!isAssistantOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsAssistantOpen(false);
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isAssistantOpen]);

  const handleOpenCertificateInNewTab = (audit?: AuditResponse | null) => {
    const targetAudit = audit || auditResult;
    if (!targetAudit) return;
    try {
      localStorage.setItem("taqwalens_current_dossier", JSON.stringify(targetAudit));
    } catch (err) {
      console.warn("Could not persist current dossier:", err);
    }
    window.open("/certificate", "_blank");
  };

  const handleResetToStart = () => {
    soundManager.playClick();
    setAuditResult(null);
    setScannerPreviewUrl(null);
    setSelectedPresetId(null);
    setIsOfflineDemo(false);
    setErrorMessage(null);
    setIsHistoryOpen(false);
    setIsCertificateOpen(false);
    setIsSearchOpen(false);
    setIsCompareOpen(false);
    setIsAssistantOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  };

  // Load scan history from localStorage on client mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem("taqwalens_recent_scans");
      if (stored) {
        setRecentScans(JSON.parse(stored));
      }
    } catch (err) {
      console.warn("Could not read recent scans from localStorage:", err);
    }
  }, []);

  // Check backend health on mount
  useEffect(() => {
    checkBackendHealth()
      .then((data) => {
        setIsBackendHealthy(data.status === "healthy");
        if (data.total_additives_indexed) {
          setIndexedCount(data.total_additives_indexed);
        }
      })
      .catch((err) => {
        console.warn("Backend health check failed:", err);
        setIsBackendHealthy(false);
      });
  }, []);

  // Helper to persist audits into browser history
  const persistAuditToHistory = (
    audit: AuditResponse,
    inputType: "image" | "barcode" | "preset",
    barcode?: string
  ) => {
    const newItem: HistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now(),
      audit,
      inputType,
      barcode,
    };

    setRecentScans((prev) => {
      // Deduplicate by product name
      const filtered = prev.filter((item) => item.audit.product_name !== audit.product_name);
      const updated = [newItem, ...filtered].slice(0, 25);
      try {
        localStorage.setItem("taqwalens_recent_scans", JSON.stringify(updated));
      } catch (err) {
        console.warn("Could not persist recent scans to localStorage:", err);
      }
      return updated;
    });
  };

  const handleClearHistory = () => {
    setRecentScans([]);
    try {
      localStorage.removeItem("taqwalens_recent_scans");
    } catch (err) {
      console.warn("Failed to clear localStorage history:", err);
    }
  };

  const handleDeleteHistoryItem = (id: string) => {
    setRecentScans((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      try {
        localStorage.setItem("taqwalens_recent_scans", JSON.stringify(updated));
      } catch (err) {
        console.warn("Failed to update localStorage history:", err);
      }
      return updated;
    });
  };

  // Re-evaluate active offline demo preset whenever madhhab profile changes
  useEffect(() => {
    if (isOfflineDemo && selectedPresetId) {
      const updated = getCachedPresetAudit(selectedPresetId, selectedMadhhab);
      if (updated) {
        setAuditResult(updated);
      }
    }
  }, [selectedMadhhab, isOfflineDemo, selectedPresetId]);

  const playVerdictTone = (verdict: AuditResponse["overall_verdict"]) => {
    if (verdict === "HALAL") {
      soundManager.playHalalChime();
    } else if (verdict === "MUSHBOOH") {
      soundManager.playMushboohTone();
    } else if (verdict === "HARAM") {
      soundManager.playHaramTone();
    }
  };

  const scrollToFindings = () => {
    setTimeout(() => {
      const findingsEl = document.getElementById("audit-findings");
      if (findingsEl) {
        findingsEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 150);
  };

  const handleScan = async (file: File | Blob) => {
    setIsLoading(true);
    setIsOfflineDemo(false);
    setErrorMessage(null);
    setStatusText("Preparing image...");

    const controller = new AbortController();
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 20000);

    const t1 = setTimeout(() => {
      setStatusText("Reading label...");
    }, 500);

    const t2 = setTimeout(() => {
      setStatusText("Checking ingredients...");
    }, 1200);

    try {
      const result = await auditProductImage(
        file,
        "package.jpg",
        selectedMadhhab,
        controller.signal
      );
      setAuditResult(result);
      persistAuditToHistory(result, "image");
      playVerdictTone(result.overall_verdict);
      scrollToFindings();
    } catch (err: unknown) {
      if (timedOut || (err instanceof DOMException && err.name === "AbortError")) {
        setErrorMessage("Scan took too long. Please try again or use a sample preset.");
      } else {
        const msg = err instanceof Error ? err.message : "An unexpected audit error occurred.";
        setErrorMessage(msg);
      }
    } finally {
      clearTimeout(timeoutId);
      clearTimeout(t1);
      clearTimeout(t2);
      setIsLoading(false);
    }
  };

  const handleBarcodeScan = async (barcode: string) => {
    setIsLoading(true);
    setIsOfflineDemo(false);
    setErrorMessage(null);
    setStatusText(`Querying global food registry for barcode ${barcode}...`);

    try {
      setTimeout(() => {
        setStatusText("Resolving ingredient declaration and additive codes...");
      }, 600);

      setTimeout(() => {
        setStatusText(`Executing Fiqh evaluation under ${selectedMadhhab} profile...`);
      }, 1200);

      const result = await auditProductBarcode(barcode, selectedMadhhab);
      setAuditResult(result);
      persistAuditToHistory(result, "barcode", barcode);
      playVerdictTone(result.overall_verdict);
      scrollToFindings();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Barcode audit failed.";
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectDemoPreset = async (preset: DemoPreset) => {
    setSelectedPresetId(preset.id);
    setIsLoading(true);
    setAuditResult(null);
    setErrorMessage(null);
    setStatusText(`Auditing sample ${preset.name}...`);

    const canvas = document.createElement("canvas");
    canvas.width = 820;
    canvas.height = 540;
    const ctx = canvas.getContext("2d");

    if (ctx) {
      // 1. Warm cream packaging card background
      ctx.fillStyle = "#FAF8F5";
      ctx.fillRect(0, 0, 820, 540);

      // 2. High-contrast perimeter packaging border
      const themeColor =
        preset.verdictType === "HALAL"
          ? "#1E3A2F"
          : preset.verdictType === "HARAM"
          ? "#881337"
          : "#B45309";

      ctx.strokeStyle = themeColor;
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 14, 792, 512);

      // 3. Branded Header Banner
      ctx.fillStyle = themeColor;
      ctx.fillRect(18, 18, 784, 85);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 26px serif";
      ctx.fillText(preset.name.toUpperCase(), 38, 58);

      ctx.fillStyle = "#EAE6DF";
      ctx.font = "13px sans-serif";
      ctx.fillText(`${preset.brand.toUpperCase()} • ${preset.category.toUpperCase()} • EXPORT PACKAGING`, 38, 85);

      // 4. Ingredients Panel Header
      ctx.fillStyle = "#1C1917";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText("INGREDIENTS DECLARATION / INGRÉDIENTS:", 38, 138);

      // 5. High-contrast ingredient declaration body
      ctx.font = "14px sans-serif";
      ctx.fillStyle = "#292524";

      const words = preset.ingredientsText.split(" ");
      let line = "";
      let y = 168;
      for (const word of words) {
        const testLine = line + word + " ";
        const metrics = ctx.measureText(testLine);
        if (metrics.width > 730) {
          ctx.fillText(line, 38, y);
          line = word + " ";
          y += 24;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, 38, y);

      // 6. Official Stamp or Warning Badge
      if (preset.verdictType === "HALAL") {
        ctx.fillStyle = "#059669";
        ctx.fillRect(38, 460, 360, 36);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 13px sans-serif";
        ctx.fillText("✓ JAKIM & MUI CERTIFIED HALAL • MS 1500:2019", 54, 483);
      } else if (preset.verdictType === "HARAM") {
        ctx.fillStyle = "#DC2626";
        ctx.fillRect(38, 460, 380, 36);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 13px sans-serif";
        ctx.fillText("✕ NON-HALAL • CONTAINS PORCINE GELATIN (E441)", 54, 483);
      } else {
        ctx.fillStyle = "#D97706";
        ctx.fillRect(38, 460, 360, 36);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 13px sans-serif";
        ctx.fillText("⚠ MUSHBOOH • UNVERIFIED ANIMAL / INSECT DERIVATIVES", 54, 483);
      }

      // 7. Simulated Optical Barcode lines
      ctx.fillStyle = "#1C1917";
      for (let i = 0; i < 35; i++) {
        const w = (i % 3 === 0) ? 3.5 : 2;
        ctx.fillRect(560 + i * 4, 445, w, 40);
      }
      ctx.font = "11px monospace";
      ctx.fillText("5 012345 678901", 570, 500);
    }

    const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
    setScannerPreviewUrl(dataUrl);

    canvas.toBlob(
      async (blob) => {
        const applyFallback = () => {
          const cached = getCachedPresetAudit(preset.id, selectedMadhhab);
          if (cached) {
            setIsOfflineDemo(true);
            setAuditResult(cached);
            persistAuditToHistory(cached, "preset");
            playVerdictTone(cached.overall_verdict);
            scrollToFindings();
            return true;
          }
          return false;
        };

        if (!blob) {
          if (!applyFallback()) {
            setErrorMessage("Could not prepare demo packaging image.");
          }
          setIsLoading(false);
          return;
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);

        try {
          setStatusText("Running live API audit (offline fallback ready)...");
          const result = await auditProductImage(
            blob,
            `${preset.id}_sample.jpg`,
            selectedMadhhab,
            controller.signal
          );
          setIsOfflineDemo(false);
          setAuditResult(result);
          persistAuditToHistory(result, "preset");
          playVerdictTone(result.overall_verdict);
          scrollToFindings();
        } catch (err) {
          console.warn(`Live preset audit failed for ${preset.id}, using offline cache:`, err);
          if (!applyFallback()) {
            const msg = err instanceof Error ? err.message : "Demo audit failed.";
            setErrorMessage(msg);
          }
        } finally {
          clearTimeout(timeoutId);
          setIsLoading(false);
        }
      },
      "image/jpeg",
      0.95
    );
  };

  return (
    <div className="min-h-screen bg-transparent text-[#1C1917] flex flex-col relative overflow-x-hidden">
      {/* Editorial Navbar with Madhhab Profile Selector & History Drawer Trigger */}
      <Navbar
        isBackendHealthy={isBackendHealthy}
        indexedCount={indexedCount}
        historyCount={recentScans.length}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenCompare={() => setIsCompareOpen(true)}
        onOpenAssistant={() => setIsAssistantOpen(true)}
        selectedMadhhab={selectedMadhhab}
        onChangeMadhhab={(m) => setSelectedMadhhab(m)}
        onResetToStart={handleResetToStart}
      />

      <main className="relative z-10 flex-1 w-full space-y-4 sm:space-y-6">
        {/* ------------------------------------------------------------- */}
        {/* BALANCED SIDE-BY-SIDE INTERACTIVE PRODUCT STUDIO              */}
        {/* ------------------------------------------------------------- */}
        <section className="pt-6 pb-8 px-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT COLUMN (Desktop col-span-7 / col-span-6):
              Primary Interactive Terminal: Badge, Headline, Scanner Bay, and Live Audit Results */}
          <div className="lg:col-span-7 flex flex-col items-start space-y-6 w-full">
            {/* Badge */}
            <div className="text-[11px] font-semibold tracking-wider uppercase text-[#1E3A2F] bg-[#EBF2EE] border border-[#1E3A2F]/20 px-3.5 py-1.5 rounded-full inline-flex items-center gap-2 shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
              <span>Halal E&#8209;Code Checker</span>
            </div>

            {/* Studio Header Typography */}
            <div>
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold text-[#1C1917] leading-[1.08] tracking-tight">
                Check any food label, <br />
                <span className="text-[#1E3A2F]">know what is inside.</span>
              </h1>
              <p className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-xl mt-3.5 mb-2">
                Upload a label photo or enter a barcode to check ingredients and{" "}
                <span className="whitespace-nowrap">E&#8209;codes.</span>
              </p>
            </div>

            {/* Primary Interactive Terminal: Package & Barcode Scanner */}
            <div className="w-full space-y-3">
              <Scanner
                onScan={(file) => {
                  setSelectedPresetId(null);
                  handleScan(file);
                }}
                onBarcodeScan={(code) => {
                  setSelectedPresetId(null);
                  handleBarcodeScan(code);
                }}
                isLoading={isLoading}
                statusText={statusText}
                externalPreviewUrl={scannerPreviewUrl}
                onClearPreview={() => {
                  setScannerPreviewUrl(null);
                  setSelectedPresetId(null);
                }}
              />

              {/* Inline Dismissible Error Banner directly beneath Scanner */}
              <AnimatePresence>
                {errorMessage && (
                  <motion.div
                    key="scanner-error-banner"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    role="alert"
                    className="p-3.5 sm:p-4 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] flex items-start justify-between gap-3 shadow-xs"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
                      <span className="font-medium text-xs sm:text-sm leading-relaxed">
                        {errorMessage}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setErrorMessage(null)}
                      aria-label="Dismiss error"
                      className="text-[#B91C1C] hover:text-[#7F1D1D] p-1 rounded-full hover:bg-white/60 transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* RIGHT COLUMN (Desktop col-span-5):
              TOP: Interactive 3D Packaging & Magnifying Lens Model
              BOTTOM: Instant Test Lab Presets (2x2 Balanced Grid with Offline Cache) */}
          <div className="lg:col-span-5 flex flex-col space-y-5 w-full lg:sticky lg:top-20">
            <div className="w-full">
              <ProductLens3D />
            </div>

            <div className="w-full">
              <DemoPresetsTray
                onSelectPreset={handleSelectDemoPreset}
                selectedPresetId={selectedPresetId}
                selectedMadhhab={selectedMadhhab}
                isLoading={isLoading}
              />
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------- */}
        {/* COMPREHENSIVE WIDE AUDIT DOSSIER (Full Width Across Page)     */}
        {/* ------------------------------------------------------------- */}
        <AnimatePresence mode="wait">
          {auditResult && (
            <motion.section
              key={`${auditResult.product_name}-${auditResult.madhhab_profile || selectedMadhhab}-${isOfflineDemo ? "offline" : "live"}`}
              id="audit-findings"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="w-full max-w-7xl mx-auto px-6 space-y-8 pt-8 pb-12 border-t border-[#EAE6DF]"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/70 backdrop-blur-sm border border-[#EAE6DF] p-5 sm:p-6 rounded-2xl shadow-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif font-bold text-2xl sm:text-3xl text-[#1C1917] tracking-tight">
                      Audit Results
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-[#78716C] mt-1">
                    Checked under{" "}
                    <span className="font-semibold text-[#1C1917]">
                      {(auditResult.madhhab_profile || selectedMadhhab) === "hanafi"
                        ? "Hanafi"
                        : (auditResult.madhhab_profile || selectedMadhhab) === "shafii"
                        ? "Shafi'i"
                        : (auditResult.madhhab_profile || selectedMadhhab) === "strict"
                        ? "Strict"
                        : "Standard"}
                    </span>{" "}
                    profile.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    onClick={() => handleOpenCertificateInNewTab(auditResult)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1E3A2F] text-white text-xs font-bold hover:bg-[#2D5A46] transition-all shadow-sm active:scale-95 min-h-[40px]"
                    title="Open printable product report in a new tab"
                  >
                    <Award className="w-4 h-4 text-[#D4AF37]" />
                    <span>Print Report</span>
                  </button>

                  <button
                    onClick={() => {
                      setAuditResult(null);
                      setScannerPreviewUrl(null);
                      setSelectedPresetId(null);
                      setIsOfflineDemo(false);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="text-xs font-medium text-[#78716C] hover:text-[#1C1917] px-4 py-2 rounded-full bg-white border border-[#EAE6DF] shadow-2xs hover:bg-[#FAF8F5] transition-colors min-h-[40px]"
                  >
                    Scan Another Item
                  </button>
                </div>
              </div>

              {/* Audit Verdict Card (Wide across page) */}
              <div className="w-full">
                <VerdictCard
                  audit={auditResult}
                  isOfflineCache={isOfflineDemo}
                />
              </div>

              {/* 1-Click Brand Inquiry Drawer (Mushbooh items) */}
              {(auditResult.overall_verdict === "MUSHBOOH" || auditResult.flagged_items.length > 0) && (
                <InquiryDrawer audit={auditResult} />
              )}

              {/* Ask Sheikh AI Interactive Juristic Assistant */}
              <AskSheikhAI
                productName={auditResult.product_name || "Food Item"}
                verdict={auditResult.overall_verdict}
                additives={auditResult.flagged_items.map((item) => ({
                  code: item.additive_detail?.code || item.name,
                  name: item.name,
                  halal_status: item.status,
                }))}
                madhhab={selectedMadhhab}
              />

              {/* Detailed Ingredient Breakdown Grid across full width */}
              <IngredientGrid ingredients={auditResult.ingredients} />
            </motion.section>
          )}
        </AnimatePresence>

        {/* Interactive 3D Halal Trust Seal Showcase */}
        <div className="max-w-7xl mx-auto px-6 pt-2 pb-4 w-full">
          <Compliance3DShowcase indexedCount={indexedCount} />
        </div>

        {/* Authoritative Educational Notice */}
        <div className="max-w-7xl mx-auto px-6 pt-2 pb-8">
          <Disclaimer />
        </div>
      </main>

      {/* Slide-over / Bottom-sheet Recent Scans History Drawer */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={recentScans}
        onSelectAudit={(audit) => {
          setIsOfflineDemo(audit.metadata?.model_used === "Offline Demo Cache");
          setAuditResult(audit);
          scrollToFindings();
        }}
        onClearHistory={handleClearHistory}
        onDeleteItem={handleDeleteHistoryItem}
      />

      {/* Exportable PDF / Print Compliance Certificate Modal */}
      {auditResult && (
        <PrintCertificateModal
          isOpen={isCertificateOpen}
          onClose={() => setIsCertificateOpen(false)}
          audit={auditResult}
        />
      )}

      {/* Instant E-Code & Additive Quick Search Encyclopedia Modal */}
      <QuickSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />

      {/* Side-by-Side Product Comparison Modal */}
      <ProductComparisonModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        currentAuditResult={auditResult}
      />

      {/* Slide-Over / Bottom-Sheet Fiqh AI Assistant Drawer */}
      <AnimatePresence>
        {isAssistantOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsAssistantOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-xs"
            />

            <div className="fixed inset-x-0 bottom-0 sm:inset-y-0 sm:right-0 sm:left-auto flex h-[86vh] sm:h-full w-full sm:max-w-lg pointer-events-none">
              <motion.div
                initial={{ y: 36, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 36, opacity: 0 }}
                transition={{ type: "spring", damping: 28, stiffness: 300 }}
                role="dialog"
                aria-modal="true"
                aria-label="Ask Fiqh AI Assistant"
                className="pointer-events-auto w-full h-full flex flex-col rounded-t-3xl sm:rounded-none sm:rounded-l-3xl bg-white border-t sm:border-t-0 sm:border-l border-[#EAE6DF] shadow-2xl overflow-hidden"
              >
                <div className="sm:hidden flex justify-center py-2 bg-[#1E3A2F]">
                  <span className="w-10 h-1 rounded-full bg-white/30" />
                </div>
                <AskSheikhAI
                  key={`${auditResult?.product_name || "General Inquiry"}-${auditResult?.overall_verdict || "HALAL"}-${selectedMadhhab}`}
                  productName={auditResult?.product_name || "General Inquiry"}
                  verdict={auditResult?.overall_verdict || "HALAL"}
                  additives={
                    auditResult
                      ? auditResult.flagged_items.map((item) => ({
                          code: item.additive_detail?.code || item.name,
                          name: item.name,
                          halal_status: item.status,
                        }))
                      : []
                  }
                  madhhab={selectedMadhhab}
                  onClose={() => setIsAssistantOpen(false)}
                />
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
