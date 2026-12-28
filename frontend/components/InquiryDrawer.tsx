"use client";

import React, { useEffect, useState } from "react";
import { Mail, Send, Copy, Check, ExternalLink, HelpCircle } from "lucide-react";
import { AuditResponse } from "../lib/types";

/** Splits a line like "- Name (Raw Text)" even when nested parentheses exist, and collapses duplicates cleanly. */
function splitTrailingParen(text: string): [string, string] | null {
  const trimmed = text.trimEnd();
  if (!trimmed.endsWith(")")) return null;
  let depth = 0;
  for (let i = trimmed.length - 1; i >= 0; i--) {
    const ch = trimmed[i];
    if (ch === ")") depth++;
    else if (ch === "(") {
      depth--;
      if (depth === 0) {
        const left = trimmed.slice(0, i).trim();
        const inner = trimmed.slice(i + 1, -1).trim();
        return left ? [left, inner] : null;
      }
    }
  }
  return null;
}

/** Deduplicates redundant bullet labels such as "Vanilla Extract (Vanilla Extract)" or Carmine duplicates. */
function sanitizeEmailDraft(raw: string): string {
  return raw
    .split("\n")
    .map((line) => {
      const prefixMatch = line.match(/^([-•*]\s*)(.+)$/);
      if (!prefixMatch) return line;
      const [, prefix, rest] = prefixMatch;
      const split = splitTrailingParen(rest);
      if (!split) return line;

      const [namePart, parenPart] = split;
      const normName = namePart.toLowerCase();
      const normParen = parenPart.toLowerCase();

      if (!normParen || normName === normParen || normName.includes(normParen)) {
        return `${prefix}${namePart}`;
      }
      if (normParen.includes(normName)) {
        return `${prefix}${parenPart}`;
      }

      const baseName = namePart.replace(/\s*\([^)]*\)\s*/g, " ").trim().toLowerCase();
      const baseParen = parenPart.replace(/\s*\([^)]*\)\s*/g, " ").trim().toLowerCase();
      if (
        baseName &&
        baseParen &&
        (baseName === baseParen ||
          baseParen.startsWith(baseName) ||
          baseName.startsWith(baseParen))
      ) {
        const cleaned = parenPart.replace(/\bColor\s+(?=\()/i, "").trim();
        return `${prefix}${cleaned}`;
      }

      return line;
    })
    .join("\n");
}

interface InquiryDrawerProps {
  audit: AuditResponse;
}

export function InquiryDrawer({ audit }: InquiryDrawerProps) {
  const [activeTab, setActiveTab] = useState<"email" | "tweet">("email");
  const [copied, setCopied] = useState<boolean>(false);
  const cleanedDefaultEmail = sanitizeEmailDraft(audit.inquiry_email);
  const [emailDraft, setEmailDraft] = useState<string>(cleanedDefaultEmail);

  useEffect(() => {
    setEmailDraft(sanitizeEmailDraft(audit.inquiry_email));
  }, [audit.inquiry_email]);

  const isMushbooh = audit.overall_verdict === "MUSHBOOH";
  const tweetText = audit.inquiry_tweet;

  const handleCopy = (text: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleOpenMailClient = () => {
    const subject = encodeURIComponent(
      audit.inquiry_details?.email.subject || `Ingredient Sourcing Inquiry: ${audit.product_name}`
    );
    const body = encodeURIComponent(emailDraft);
    const recipient = audit.inquiry_details?.email.suggested_recipient || "";
    window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
  };

  const handleOpenTwitterIntent = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="w-full rounded-2xl border border-[#F5DEB3] bg-[#FCF7ED]/50 p-6 sm:p-7 space-y-6 shadow-sm relative overflow-hidden">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F5DEB3]/70 pb-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-white border border-[#F5DEB3] text-[#B45309] flex items-center justify-center shadow-2xs">
            <HelpCircle className="w-5 h-5 text-[#C28E38]" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-base text-[#1C1917] flex items-center gap-2">
              <span>Brand Sourcing Inquiry</span>
              {isMushbooh && (
                <span className="text-[11px] font-sans font-medium px-2.5 py-0.5 rounded-full bg-white border border-[#F5DEB3] text-[#B45309]">
                  Verification Recommended
                </span>
              )}
            </h3>
            <p className="text-xs text-[#78716C] mt-0.5">
              Copy this message to ask the brand about ingredient sourcing.
            </p>
          </div>
        </div>

        {/* Tab switchers */}
        <div className="inline-flex rounded-full bg-white border border-[#EAE6DF] p-1 text-xs font-medium self-start sm:self-auto shadow-2xs">
          <button
            onClick={() => setActiveTab("email")}
            className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
              activeTab === "email"
                ? "bg-[#1E3A2F] text-white shadow-xs font-semibold"
                : "text-[#78716C] hover:text-[#1C1917]"
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            Formal Email
          </button>
          <button
            onClick={() => setActiveTab("tweet")}
            className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
              activeTab === "tweet"
                ? "bg-[#1E3A2F] text-white shadow-xs font-semibold"
                : "text-[#78716C] hover:text-[#1C1917]"
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            X / Twitter
          </button>
        </div>
      </div>

      {/* Tab 1: Formal Email Content */}
      {activeTab === "email" && (
        <div className="space-y-4">
          <textarea
            value={emailDraft}
            onChange={(e) => setEmailDraft(e.target.value)}
            aria-label="Formal brand sourcing inquiry email draft"
            className="w-full min-h-[220px] rounded-xl border border-[#EAE6DF] bg-white px-4 py-4 sm:px-5 sm:py-5 text-xs sm:text-[13px] text-[#44403C] leading-relaxed font-sans shadow-none resize-y focus:outline-none focus:border-[#1E3A2F]/50"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-[#78716C]">
              Pre-filled with polite consumer sourcing inquiry & dietary points
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopy(emailDraft)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#EAE6DF] bg-white text-xs font-medium text-[#1C1917] hover:bg-[#FAF8F5] transition-all shadow-2xs active:scale-95"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#78716C]" />
                    <span>Copy Text</span>
                  </>
                )}
              </button>

              <button
                onClick={handleOpenMailClient}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1E3A2F] text-xs font-medium text-white hover:bg-[#2D5A46] transition-all shadow-xs active:scale-95"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Open Email App</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: X / Twitter Post Content */}
      {activeTab === "tweet" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#EAE6DF] bg-white p-4 text-xs text-[#44403C] leading-relaxed font-sans shadow-2xs">
            {tweetText}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-[#78716C]">
              Concise public tweet under 280 characters with consumer tags
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopy(tweetText)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#EAE6DF] bg-white text-xs font-medium text-[#1C1917] hover:bg-[#FAF8F5] transition-all shadow-2xs active:scale-95"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#78716C]" />
                    <span>Copy Post</span>
                  </>
                )}
              </button>

              <button
                onClick={handleOpenTwitterIntent}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1E3A2F] text-xs font-medium text-white hover:bg-[#2D5A46] transition-all shadow-xs active:scale-95"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Publish to X</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
