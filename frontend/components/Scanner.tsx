"use client";

import React, { useRef, useState, useEffect } from "react";
import {
  Camera,
  Upload,
  RefreshCw,
  AlertCircle,
  Barcode,
  PackageCheck,
  RotateCcw,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { soundManager } from "../lib/soundEffects";

interface ScannerProps {
  onScan: (file: File | Blob) => void;
  onBarcodeScan?: (barcode: string) => void;
  isLoading: boolean;
  statusText?: string;
  externalPreviewUrl?: string | null;
  onClearPreview?: () => void;
}

export function Scanner({
  onScan,
  onBarcodeScan,
  isLoading,
  statusText,
  externalPreviewUrl,
  onClearPreview,
}: ScannerProps) {
  const [activeTab, setActiveTab] = useState<"upload" | "camera" | "barcode">("upload");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraRetryKey, setCameraRetryKey] = useState(0);
  const [isCameraStarting, setIsCameraStarting] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(externalPreviewUrl || null);
  const [cameraCaptureUrl, setCameraCaptureUrl] = useState<string | null>(null);
  const [showShutterFlash, setShowShutterFlash] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [barcodeError, setBarcodeError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraCaptureUrlRef = useRef<string | null>(null);
  const uploadPreviewUrlRef = useRef<string | null>(null);

  const revokeObjectUrlIfOwned = (url: string | null) => {
    if (url && url.startsWith("blob:")) {
      URL.revokeObjectURL(url);
    }
  };

  // Sync externalPreviewUrl if provided (e.g. demo preset selected)
  useEffect(() => {
    if (externalPreviewUrl !== undefined) {
      setPreviewUrl(externalPreviewUrl);
      if (externalPreviewUrl) {
        setCameraCaptureUrl((prev) => {
          revokeObjectUrlIfOwned(prev);
          return null;
        });
        setActiveTab("upload");
      }
    }
  }, [externalPreviewUrl]);

  // Keep refs in sync for clean unmount revocation
  useEffect(() => {
    cameraCaptureUrlRef.current = cameraCaptureUrl;
  }, [cameraCaptureUrl]);

  useEffect(() => {
    uploadPreviewUrlRef.current = previewUrl;
  }, [previewUrl]);

  useEffect(() => {
    return () => {
      revokeObjectUrlIfOwned(cameraCaptureUrlRef.current);
      revokeObjectUrlIfOwned(uploadPreviewUrlRef.current);
    };
  }, []);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  // Initialize or teardown camera stream reliably without bouncing away from the camera tab
  useEffect(() => {
    let cancelled = false;

    if (activeTab !== "camera" || cameraCaptureUrl) {
      stopCameraStream();
      setIsCameraStarting(false);
      return;
    }

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Live camera is unavailable in this browser or requires HTTPS / localhost. Use Photo Upload instead."
      );
      setIsCameraStarting(false);
      setIsCameraActive(false);
      return;
    }

    setCameraError(null);
    setIsCameraStarting(true);
    setIsCameraActive(false);

    navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          videoRef.current.play().catch(() => {});
        }
        setIsCameraActive(true);
        setIsCameraStarting(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn("Camera access denied or unavailable:", err);
        setCameraError(
          "Camera permission was blocked or no camera was found. Allow camera access and tap Retry, or switch to Photo Upload."
        );
        setIsCameraStarting(false);
        setIsCameraActive(false);
      });

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [activeTab, cameraRetryKey, cameraCaptureUrl]);

  const handleCaptureFrame = () => {
    if (!videoRef.current || !isCameraActive) return;
    soundManager.playShutter();

    // Subtle 150ms white shutter flash overlay for immediate tactile feedback
    setShowShutterFlash(true);
    setTimeout(() => setShowShutterFlash(false), 160);

    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Freeze preview synchronously via data URL / blob and stop the webcam immediately
    const instantPreviewUrl = canvas.toDataURL("image/jpeg", 0.92);
    setCameraCaptureUrl((prev) => {
      revokeObjectUrlIfOwned(prev);
      return instantPreviewUrl;
    });
    stopCameraStream();

    canvas.toBlob(
      (blob) => {
        if (blob) {
          onScan(blob);
        }
      },
      "image/jpeg",
      0.92
    );
  };

  const handleRetakePhoto = () => {
    soundManager.playClick();
    setCameraCaptureUrl((prev) => {
      revokeObjectUrlIfOwned(prev);
      return null;
    });
    setCameraError(null);
    setCameraRetryKey((k) => k + 1);
  };

  const handleTabSwitch = (tab: "upload" | "camera" | "barcode") => {
    if (tab !== "camera" && !isLoading) {
      setCameraCaptureUrl((prev) => {
        revokeObjectUrlIfOwned(prev);
        return null;
      });
    }
    setActiveTab(tab);
  };

  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Please upload a valid packaging image (JPEG, PNG, or WEBP).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert("File size exceeds 10MB. Please select a smaller photo.");
      return;
    }
    soundManager.playClick();
    const url = URL.createObjectURL(file);
    setPreviewUrl((prev) => {
      revokeObjectUrlIfOwned(prev);
      return url;
    });
    onScan(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleBarcodeSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    soundManager.playClick();
    setBarcodeError(null);
    const clean = barcodeInput.trim().replace(/[-\s]/g, "");
    if (!clean) {
      setBarcodeError("Please enter a numeric UPC or EAN barcode.");
      return;
    }
    if (!/^\d{6,14}$/.test(clean)) {
      setBarcodeError("Barcode must be 6 to 14 digits.");
      return;
    }
    if (onBarcodeScan) {
      onBarcodeScan(clean);
    }
  };

  const handleSelectSampleBarcode = (code: string) => {
    setBarcodeInput(code);
    setBarcodeError(null);
    if (onBarcodeScan) {
      onBarcodeScan(code);
    }
  };

  const renderCapturedInspectionBay = (
    imageSrc: string,
    mode: "upload" | "camera"
  ) => (
    <div className="relative w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-md min-h-[260px] sm:min-h-[300px] flex items-center justify-center group select-none">
      {/* Subtle ambient grid pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(#10b98115_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

      {/* Captured Packaging Image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageSrc}
        alt="Captured product label preview"
        className="w-full h-full max-h-[320px] object-contain p-3 select-none"
      />

      {/* Corner Reticle Brackets */}
      <div className="absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-emerald-400 pointer-events-none shadow-[0_0_10px_#10B981]" />
      <div className="absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-emerald-400 pointer-events-none shadow-[0_0_10px_#10B981]" />
      <div className="absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-emerald-400 pointer-events-none shadow-[0_0_10px_#10B981]" />
      <div className="absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-emerald-400 pointer-events-none shadow-[0_0_10px_#10B981]" />

      {/* Brief White Shutter Flash Overlay on Capture */}
      <AnimatePresence>
        {mode === "camera" && showShutterFlash && (
          <motion.div
            key="shutter-flash"
            initial={{ opacity: 0.9 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="absolute inset-0 bg-white z-30 pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* Active Scanning Overlay (only when loading) */}
      {isLoading && (
        <>
          <motion.div
            className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_16px_#10B981,0_0_32px_#10B981] z-20 pointer-events-none"
            initial={{ top: "4%" }}
            animate={{ top: ["4%", "94%", "4%"] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          >
            <div className="absolute inset-x-12 -top-3 h-7 bg-emerald-400/25 blur-md pointer-events-none" />
          </motion.div>

          <div className="absolute inset-0 bg-emerald-500/[0.04] pointer-events-none" />

          <div className="absolute bottom-3 inset-x-3.5 z-20 flex items-center gap-2.5 bg-slate-950/90 backdrop-blur-md border border-emerald-500/40 px-3.5 py-2.5 rounded-xl text-white shadow-xl">
            <RefreshCw className="w-4 h-4 text-emerald-400 animate-spin shrink-0" />
            <span className="text-xs text-slate-100 font-medium truncate">
              {statusText || "Scanning label..."}
            </span>
          </div>
        </>
      )}

      {/* Idle Controls (when !isLoading) */}
      {!isLoading && (
        <div className="absolute bottom-3 inset-x-3.5 flex items-center justify-between gap-2 z-20">
          {mode === "camera" ? (
            <button
              type="button"
              onClick={handleRetakePhoto}
              className="px-3.5 py-2 rounded-lg bg-[#1E3A2F] border border-[#D4AF37]/40 text-white text-xs font-semibold hover:bg-[#2D5A46] transition-all shadow-sm flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retake Photo</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-black/80 backdrop-blur-sm border border-white/20 text-white text-xs font-medium hover:bg-black/95 transition-all shadow-sm flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Change Image</span>
            </button>
          )}

          {onClearPreview && (
            <button
              type="button"
              onClick={() => {
                if (mode === "camera") {
                  handleRetakePhoto();
                } else {
                  setPreviewUrl((prev) => {
                    revokeObjectUrlIfOwned(prev);
                    return null;
                  });
                }
                onClearPreview();
              }}
              className="px-3 py-1.5 rounded-lg bg-black/80 backdrop-blur-sm border border-white/20 text-slate-300 text-xs font-medium hover:text-white hover:bg-black/95 transition-all shadow-sm"
            >
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="w-full rounded-2xl bg-white border border-[#EAE6DF] p-4 sm:p-7 space-y-5 shadow-sm hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="border-b border-[#F0EBE1] pb-3">
        <h2 className="font-serif font-bold text-xl text-[#1C1917] tracking-tight">
          Scan a Label
        </h2>
        <p className="text-xs text-[#78716C] mt-0.5">
          {activeTab === "upload"
            ? "Upload a photo of the ingredient list."
            : activeTab === "camera"
            ? "Point your camera at the ingredient list."
            : "Look up a product by barcode."}
        </p>
      </div>

      {/* Prominent Full-Width Segmented Tab Switcher (No Horizontal Scrollbar, 100% Visible) */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#FAF8F5] border border-[#EAE6DF] shadow-2xs">
        <button
          type="button"
          onClick={() => handleTabSwitch("upload")}
          className={`w-full py-2 px-2 sm:px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 text-xs font-semibold min-h-[42px] ${
            activeTab === "upload"
              ? "bg-[#1E3A2F] text-white shadow-xs"
              : "text-[#57534E] hover:text-[#1C1917] hover:bg-white"
          }`}
        >
          <Upload className="w-4 h-4 shrink-0" />
          <span className="truncate">Photo Upload</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch("camera")}
          className={`w-full py-2 px-2 sm:px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 text-xs font-semibold min-h-[42px] ${
            activeTab === "camera"
              ? "bg-[#1E3A2F] text-white shadow-xs"
              : "text-[#57534E] hover:text-[#1C1917] hover:bg-white"
          }`}
        >
          <Camera className="w-4 h-4 shrink-0" />
          <span className="truncate">Live Camera</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch("barcode")}
          className={`w-full py-2 px-2 sm:px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 text-xs font-semibold min-h-[42px] ${
            activeTab === "barcode"
              ? "bg-[#1E3A2F] text-white shadow-xs"
              : "text-[#57534E] hover:text-[#1C1917] hover:bg-white"
          }`}
        >
          <Barcode className="w-4 h-4 shrink-0" />
          <span className="truncate">Barcode / UPC</span>
        </button>
      </div>

      {cameraError && activeTab === "camera" && !cameraCaptureUrl && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#FCF7ED] border border-[#F5DEB3] text-[#B45309] text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 text-[#C28E38]" />
          <span>{cameraError}</span>
        </div>
      )}

      {/* Main Interactive Scanning Area */}
      <div className="relative">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              handleFileSelect(e.target.files[0]);
            }
          }}
        />

        {activeTab === "upload" ? (
          previewUrl ? (
            renderCapturedInspectionBay(previewUrl, "upload")
          ) : (
            /* Warm Dashed Dropzone */
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative w-full rounded-xl border-2 border-dashed transition-all cursor-pointer p-6 sm:p-10 flex flex-col items-center justify-center text-center ${
                isDragOver
                  ? "border-[#1E3A2F] bg-[#F0F5F2]"
                  : "border-[#D6D0C4] bg-[#FAF8F5]/80 hover:bg-[#FAF8F5] hover:border-[#1E3A2F]/50"
              }`}
            >
              <div className="space-y-3.5 max-w-sm">
                <div className="w-12 h-12 sm:w-13 sm:h-13 mx-auto rounded-full bg-white border border-[#EAE6DF] flex items-center justify-center text-[#1E3A2F] shadow-xs">
                  <PackageCheck className="w-6 h-6 text-[#2D5A46]" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#1C1917]">
                    Drag &amp; drop your packaging photo here, or snap a picture
                  </p>
                  <p className="text-xs text-[#78716C] mt-1 leading-normal">
                    Supports packaging labels, ingredient lists, and nutrition boxes (JPEG, PNG, WEBP)
                  </p>
                </div>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1E3A2F] text-white text-xs font-medium hover:bg-[#2D5A46] transition-colors shadow-xs min-h-[44px]"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Select Image File
                </button>
              </div>
            </div>
          )
        ) : activeTab === "camera" ? (
          cameraCaptureUrl ? (
            renderCapturedInspectionBay(cameraCaptureUrl, "camera")
          ) : (
            /* Live Camera Viewfinder with Permission / Retry UI */
            <div className="relative w-full rounded-xl overflow-hidden bg-[#1C1917] aspect-video flex items-center justify-center border border-[#EAE6DF]">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${isCameraActive ? "opacity-100" : "opacity-0"}`}
              />

              {/* Brief White Shutter Flash Overlay */}
              <AnimatePresence>
                {showShutterFlash && (
                  <motion.div
                    key="viewfinder-flash"
                    initial={{ opacity: 0.9 }}
                    animate={{ opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                    className="absolute inset-0 bg-white z-30 pointer-events-none"
                  />
                )}
              </AnimatePresence>

              {isCameraActive ? (
                <>
                  <div className="absolute inset-6 sm:inset-8 border border-white/40 rounded-lg pointer-events-none flex items-center justify-center">
                    <span className="text-white/80 text-[11px] sm:text-xs font-medium bg-black/50 px-3 py-1 rounded-full backdrop-blur-sm">
                      Align ingredient list inside frame
                    </span>
                  </div>

                  <div className="absolute bottom-4 sm:bottom-5 inset-x-0 flex justify-center">
                    <button
                      type="button"
                      onClick={handleCaptureFrame}
                      className="w-14 h-14 rounded-full bg-white border-4 border-white/50 flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all text-[#1E3A2F]"
                      title="Capture photo"
                    >
                      <Camera className="w-6 h-6 text-[#1E3A2F]" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center bg-[#FAF8F5] text-[#1C1917]">
                  <div className="w-11 h-11 rounded-full bg-white border border-[#EAE6DF] flex items-center justify-center text-[#1E3A2F]">
                    {isCameraStarting ? (
                      <RefreshCw className="w-5 h-5 animate-spin" />
                    ) : (
                      <Camera className="w-5 h-5" />
                    )}
                  </div>
                  <div className="space-y-1 max-w-xs">
                    <p className="text-sm font-semibold">
                      {isCameraStarting ? "Starting camera..." : "Camera access needed"}
                    </p>
                    <p className="text-xs text-[#78716C] leading-relaxed">
                      {isCameraStarting
                        ? "Please allow camera permission in your browser prompt."
                        : cameraError || "Unable to start live camera preview."}
                    </p>
                  </div>
                  {!isCameraStarting && (
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setCameraRetryKey((k) => k + 1)}
                        className="px-4 py-2 rounded-full bg-[#1E3A2F] text-white text-xs font-semibold hover:bg-[#2D5A46] transition-colors"
                      >
                        Try Again
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTabSwitch("upload")}
                        className="px-4 py-2 rounded-full bg-white border border-[#EAE6DF] text-[#1C1917] text-xs font-medium hover:bg-[#F5F2EB] transition-colors"
                      >
                        Use Photo Upload
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        ) : (
          /* Barcode Input Viewport */
          <div className="space-y-4">
            <form onSubmit={handleBarcodeSubmit} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={barcodeInput}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                    placeholder="Enter 6 to 14 digit barcode (e.g. 5410126006957)"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#D6D0C4] bg-[#FAF8F5] text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1E3A2F] focus:ring-2 focus:ring-[#1E3A2F]/10 min-h-[44px]"
                  />
                  {barcodeInput && (
                    <button
                      type="button"
                      onClick={() => setBarcodeInput("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#78716C] hover:text-[#1C1917]"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading || !barcodeInput.trim()}
                  className="px-5 py-2.5 rounded-xl bg-[#1E3A2F] text-white text-xs font-semibold hover:bg-[#2D5A46] transition-all flex items-center justify-center gap-1.5 shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] active:scale-95"
                >
                  <Barcode className="w-4 h-4" />
                  <span>Audit Barcode</span>
                </button>
              </div>

              {barcodeError && (
                <p className="text-xs text-[#991B1B] font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{barcodeError}</span>
                </p>
              )}

              {/* Instant Test Barcodes */}
              <div className="pt-2 border-t border-[#F0EBE1] space-y-2">
                <span className="text-[11px] text-[#78716C] font-medium block">
                  Quick-test global grocery barcodes:
                </span>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleSelectSampleBarcode("5410126006957")}
                    className="px-3 py-1.5 rounded-lg border border-[#EAE6DF] bg-[#FAF8F5] text-[#1C1917] hover:bg-[#F5F2EB] hover:border-[#1E3A2F]/40 transition-all font-mono text-[11px] flex items-center gap-1"
                  >
                    <span>Lotus Biscoff</span>
                    <span className="text-[#78716C]">(5410126006957)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectSampleBarcode("8000500179864")}
                    className="px-3 py-1.5 rounded-lg border border-[#EAE6DF] bg-[#FAF8F5] text-[#1C1917] hover:bg-[#F5F2EB] hover:border-[#1E3A2F]/40 transition-all font-mono text-[11px] flex items-center gap-1"
                  >
                    <span>Nutella Hazelnut</span>
                    <span className="text-[#78716C]">(8000500179864)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectSampleBarcode("7622210449283")}
                    className="px-3 py-1.5 rounded-lg border border-[#EAE6DF] bg-[#FAF8F5] text-[#1C1917] hover:bg-[#F5F2EB] hover:border-[#1E3A2F]/40 transition-all font-mono text-[11px] flex items-center gap-1"
                  >
                    <span>Oreo Cookies</span>
                    <span className="text-[#78716C]">(7622210449283)</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Fallback Loading Overlay (only when no preview image is active in current view) */}
        <AnimatePresence>
          {isLoading &&
            !(activeTab === "upload" && previewUrl) &&
            !(activeTab === "camera" && cameraCaptureUrl) && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 rounded-xl bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center gap-4 z-20 border border-[#EAE6DF]"
              >
                <div className="relative w-16 h-16 flex items-center justify-center">
                  <RefreshCw className="w-8 h-8 text-[#1E3A2F] animate-spin" />
                  <span className="absolute w-12 h-12 rounded-full bg-[#1E3A2F]/10 animate-ping" />
                </div>
                <div className="text-center space-y-1 px-4">
                  <h4 className="text-sm font-serif font-bold text-[#1C1917]">
                    Scanning label...
                  </h4>
                  <p className="text-xs text-[#78716C]">
                    {statusText || "Checking ingredients..."}
                  </p>
                </div>
              </motion.div>
            )}
        </AnimatePresence>
      </div>
    </div>
  );
}
