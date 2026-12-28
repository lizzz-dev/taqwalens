"use client";

import React, { useState, useRef, useEffect } from "react";
import { Send, Bot, Sparkles, BookOpen, Scale, Loader2, CheckCircle2, X } from "lucide-react";
import { soundManager } from "../lib/soundEffects";
import { MadhhabProfile } from "../lib/types";
import { getApiBaseUrl } from "../lib/api";

interface Message {
  id: string;
  sender: "user" | "scholar";
  text: string;
  modelUsed?: string;
  citations?: string[];
  timestamp: string;
}

interface AskSheikhAIProps {
  productName: string;
  verdict: string;
  additives?: Array<{ code?: string; name?: string; halal_status?: string }>;
  madhhab?: MadhhabProfile;
  onClose?: () => void;
}

function formatMadhhabLabel(madhhab: MadhhabProfile): string {
  switch (madhhab) {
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

function buildSuggestedPrompts(
  productName: string,
  additives: Array<{ code?: string; name?: string; halal_status?: string }>,
  madhhab: MadhhabProfile
): string[] {
  const madhhabLabel = formatMadhhabLabel(madhhab);
  const uniqueAdditives: Array<{ label: string; status: string }> = [];

  for (const item of additives) {
    const label = (item.code || item.name || "").trim();
    if (!label) continue;
    if (uniqueAdditives.some((a) => a.label.toLowerCase() === label.toLowerCase())) continue;
    uniqueAdditives.push({
      label,
      status: (item.halal_status || "flagged").toUpperCase(),
    });
  }

  if (uniqueAdditives.length === 0) {
    if (productName === "General Inquiry") {
      return [
        "Is E471 Halal or Mushbooh?",
        "What is the Hanafi ruling on Carmine E120?",
        "Is all Gelatin E441 Haram?",
        "What are Halal alternatives to animal rennet?",
      ];
    }
    return [
      `Why is ${productName} considered permissible?`,
      `What is the ${madhhabLabel} ruling on ${productName}?`,
      `What should I check on the label before buying?`,
    ];
  }

  const first = uniqueAdditives[0];
  const firstReason =
    first.status === "HARAM"
      ? `Why is ${first.label} Haram here?`
      : `Why is ${first.label} doubtful here?`;

  const prompts = [firstReason];
  if (uniqueAdditives.length > 1) {
    prompts.push(`Can you explain ${uniqueAdditives[1].label} on this label?`);
  }
  prompts.push(`What is the ${madhhabLabel} ruling on ${productName}?`);
  prompts.push(`What are Halal alternatives to ${productName}?`);

  return prompts.slice(0, 4);
}

/** Safely renders inline **bold** and *italic* markdown tokens without leaving raw asterisks. */
function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function AskSheikhAI({
  productName,
  verdict,
  additives = [],
  madhhab = "standard",
  onClose,
}: AskSheikhAIProps) {
  const madhhabLabel = formatMadhhabLabel(madhhab);
  const isGeneral = productName === "General Inquiry";
  const suggestedPrompts = buildSuggestedPrompts(productName, additives, madhhab);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "initial-msg",
      sender: "scholar",
      text: isGeneral
        ? `Ask any question about E-codes (like E471, E120, or E441 Gelatin), ${madhhabLabel} rulings, or Halal ingredient alternatives.`
        : `Ask any question about **${productName}** (${verdict}), its additives, or ${madhhabLabel} rulings.`,
      modelUsed: "Quick Fiqh Q&A",
      citations: ["JAKIM MS 1500 notes"],
      timestamp: "Just now",
    },
  ]);

  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async (queryText?: string) => {
    const textToSend = (queryText || input).trim();
    if (!textToSend || isLoading) return;

    soundManager.playClick();

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const apiUrl = getApiBaseUrl();
      const res = await fetch(`${apiUrl}/api/ask-fiqh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: textToSend,
          product_name: productName,
          verdict: verdict,
          additives: additives,
          madhhab: madhhab,
        }),
      });

      if (!res.ok) {
        throw new Error("Unable to contact Fiqh Scholar service.");
      }

      const data = await res.json();
      soundManager.playWhoosh();

      const scholarMsg: Message = {
        id: `scholar-${Date.now()}`,
        sender: "scholar",
        text: data.answer || "No response received.",
        modelUsed: data.model_used,
        citations: data.scholar_citations,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, scholarMsg]);
    } catch {
      const errorMsg: Message = {
        id: `error-${Date.now()}`,
        sender: "scholar",
        text: isGeneral
          ? `Unable to reach the Q&A server right now. For doubtful E-codes like E471, E120, or uncertified gelatin (E441), check the manufacturer source or avoid doubtful items (*Wara'*).`
          : `Unable to reach the Q&A server right now. For **${productName}**, check the ingredient notes above and avoid doubtful items (*Wara'*) until the source is confirmed.`,
        modelUsed: "Offline Notes",
        citations: ["MS 1500 reference notes"],
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={
        onClose
          ? "w-full h-full bg-white flex flex-col overflow-hidden"
          : "w-full bg-white border border-[#EAE6DF] rounded-3xl overflow-hidden shadow-sm flex flex-col"
      }
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-[#1E3A2F] via-[#2A4D3E] to-[#1E3A2F] px-5 py-4 text-white flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37] shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-serif font-bold text-base sm:text-lg tracking-wide text-white">
                Ask Sheikh AI
              </h4>
              <span className="text-[10px] font-mono uppercase bg-[#D4AF37]/20 text-[#F5E084] border border-[#D4AF37]/40 px-2 py-0.5 rounded-full font-bold">
                Quick Fiqh Q&amp;A
              </span>
            </div>
            <p className="text-xs text-[#FAF8F5]/80 truncate">
              {isGeneral
                ? "Ask about E-codes, Gelatin, Madhhabs, or Halal alternatives."
                : `Ask about ${productName} ingredients or rulings.`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 text-xs bg-white/10 px-3 py-1.5 rounded-full border border-white/15">
            <Scale className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{madhhabLabel}</span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              aria-label="Close Fiqh AI assistant"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Suggested Quick Prompt Pills */}
      <div className="px-4 py-3 bg-[#FAF8F5] border-b border-[#EAE6DF] flex flex-wrap items-center gap-2 text-xs shrink-0">
        <span className="text-[10px] font-bold text-[#78716C] uppercase tracking-wider flex items-center gap-1 mr-0.5">
          <Sparkles className="w-3 h-3 text-[#D4AF37]" /> Suggested:
        </span>
        {suggestedPrompts.map((prompt, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleSend(prompt)}
            disabled={isLoading}
            className="px-2.5 py-1 rounded-full bg-white border border-[#EAE6DF] hover:border-[#1E3A2F]/50 text-[#1C1917] text-[11px] font-medium transition-colors active:scale-95 disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Messages Container */}
      <div
        className={`p-4 sm:p-5 space-y-4 overflow-y-auto bg-gradient-to-b from-[#FAF8F5]/40 to-white ${
          onClose ? "flex-1 min-h-0" : "max-h-[380px]"
        }`}
      >
        {messages.map((m) => {
          const isUser = m.sender === "user";
          return (
            <div
              key={m.id}
              className={`flex gap-3 text-xs leading-relaxed ${
                isUser ? "justify-end" : "justify-start"
              }`}
            >
              {!isUser && (
                <div className="w-8 h-8 rounded-full bg-[#1E3A2F] text-[#D4AF37] border border-[#D4AF37]/40 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] sm:max-w-[78%] rounded-2xl p-3.5 sm:p-4 shadow-2xs ${
                  isUser
                    ? "bg-[#1E3A2F] text-white rounded-br-xs"
                    : "bg-white border border-[#EAE6DF] text-[#1C1917] rounded-bl-xs"
                }`}
              >
                <div className="whitespace-pre-line space-y-1">
                  {m.text.split("\n").map((line, idx) =>
                    line.trim() ? (
                      <p key={idx} className="leading-relaxed">
                        {renderInlineMarkdown(line)}
                      </p>
                    ) : (
                      <div key={idx} className="h-1.5" />
                    )
                  )}
                </div>

                {/* Citations & Metadata footer for scholar */}
                {!isUser && (m.modelUsed || (m.citations && m.citations.length > 0)) && (
                  <div className="mt-2.5 pt-2 border-t border-[#EAE6DF]/60 flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#78716C]">
                    <span className="font-mono text-[9px] text-[#1E3A2F] font-semibold">
                      {m.modelUsed || "Verified Fiqh Engine"}
                    </span>
                    {m.citations && (
                      <div className="flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-[#059669]" />
                        <span>{m.citations[0]}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex gap-3 items-center text-xs text-[#78716C] animate-pulse">
            <div className="w-8 h-8 rounded-full bg-[#1E3A2F] text-[#D4AF37] flex items-center justify-center shrink-0">
              <Loader2 className="w-4 h-4 animate-spin" />
            </div>
            <div className="bg-white border border-[#EAE6DF] rounded-2xl px-4 py-2.5 shadow-2xs">
              <span className="italic">Checking notes...</span>
            </div>
          </div>
        )}

        <div ref={scrollRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 bg-white border-t border-[#EAE6DF] flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            isGeneral
              ? "Ask about E471, E120, Gelatin, or Hanafi rulings..."
              : `Ask Sheikh AI about ${productName} (e.g. "Can I eat this in Hanafi?", "Halal alternatives?")...`
          }
          className="flex-1 px-4 py-2.5 rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] text-xs text-[#1C1917] focus:bg-white focus:border-[#1E3A2F] focus:outline-none transition-colors"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="p-2.5 rounded-xl bg-[#1E3A2F] text-white hover:bg-[#152a22] disabled:opacity-40 disabled:hover:bg-[#1E3A2F] transition-all active:scale-95 flex items-center justify-center"
          title="Send question to Sheikh AI"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
