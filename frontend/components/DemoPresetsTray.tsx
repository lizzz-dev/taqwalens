"use client";

import React from "react";
import { FlaskConical } from "lucide-react";
import { soundManager } from "../lib/soundEffects";
import { MadhhabProfile } from "../lib/types";

export interface DemoPreset {
  id: string;
  name: string;
  brand: string;
  category: string;
  verdictType: "HALAL" | "MUSHBOOH" | "HARAM";
  verdictLabel: string;
  icon: string;
  ingredientsText: string;
  description: string;
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: "indomie",
    name: "Indomie Mi Goreng",
    brand: "Indofood",
    category: "Instant Noodles",
    verdictType: "HALAL",
    verdictLabel: "Halal Certified",
    icon: "🍜",
    ingredientsText:
      "Wheat Flour, Refined Palm Oil, Salt, Sodium Carbonate (E500), Potassium Carbonate (E501), Guar Gum (E412), Riboflavin (E101). Seasoning: Sugar, Salt, Monosodium Glutamate (E621), Disodium Inosinate (E631), Disodium Guanylate (E627), Garlic Powder, Onion Powder, Yeast Extract, Caramel IV (E150d), Chili Powder. Chili Sauce: Chili, Water, Sugar, Salt, Acetic Acid (E260). Sweet Soy Sauce: Sugar, Water, Soybeans, Wheat, Salt, Spices, Sesame Oil.",
    description: "JAKIM & MUI approved staple with plant-derived and synthetic approved E-numbers.",
  },
  {
    id: "lotus",
    name: "Lotus Biscoff Spread",
    brand: "Lotus Bakeries",
    category: "Sweet Spreads",
    verdictType: "HALAL",
    verdictLabel: "100% Vegan Halal",
    icon: "🍪",
    ingredientsText:
      "Original Caramelised Biscuits 58% (Wheat Flour, Sugar, Vegetable Oils (Palm, Rapeseed), Candy Sugar Syrup, Raising Agent (Sodium Hydrogen Carbonate), Soy Flour, Salt, Cinnamon), Rapeseed Oil, Sugar, Emulsifier (Soy Lecithin E322), Acid (Citric Acid).",
    description: "Certified vegan plant-based spread free of animal fat and dubious emulsifiers.",
  },
  {
    id: "macarons",
    name: "Red Velvet Macarons",
    brand: "Maison Pâtisserie",
    category: "French Bakery",
    verdictType: "MUSHBOOH",
    verdictLabel: "E120 (Hanafi Haram)",
    icon: "🧁",
    ingredientsText:
      "Almond Flour, Powdered Sugar, Egg Whites, Granulated Sugar, Cocoa Powder, Cream of Tartar, Vanilla Extract, Carmine Color (E120 / Cochineal Extract), Red 40, Buttercream Filling: Butter, Confectioners Sugar, Heavy Cream, Vanilla Bean, Soy Lecithin (E322).",
    description: "Contains E120 Carmine (crushed cochineal insect), prohibited in Hanafi fiqh.",
  },
  {
    id: "haribo",
    name: "Haribo Goldbears",
    brand: "Haribo (EU)",
    category: "Gummy Candy",
    verdictType: "HARAM",
    verdictLabel: "Porcine Gelatin E441",
    icon: "🐻",
    ingredientsText:
      "Glucose Syrup, Sugar, Gelatine (Porcine E441), Dextrose, Citric Acid, Fruit and Plant Concentrates: Safflower, Spirulina, Apple, Elderberry, Orange, Blackcurrant, Kiwi, Lemon, Aronia, Mango, Passion Fruit, Grape, Flavoring, Elderberry Extract, Glazing Agents: White and Yellow Beeswax (E901), Carnauba Wax (E903).",
    description: "Classic European confection containing porcine (pig) gelatin.",
  },
];

interface DemoPresetsTrayProps {
  onSelectPreset: (preset: DemoPreset) => void;
  selectedPresetId?: string | null;
  selectedMadhhab?: MadhhabProfile;
  isLoading?: boolean;
}

export function DemoPresetsTray({
  onSelectPreset,
  selectedPresetId,
  selectedMadhhab = "standard",
  isLoading,
}: DemoPresetsTrayProps) {
  const handleSelect = (p: DemoPreset) => {
    soundManager.playClick();
    onSelectPreset(p);
  };

  return (
    <div className="w-full bg-[#FAF8F5] border border-[#EAE6DF] rounded-2xl p-3.5 sm:p-4 shadow-2xs overflow-hidden">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#1E3A2F] border border-[#D4AF37]/40 text-[#D4AF37] flex items-center justify-center shrink-0">
            <FlaskConical className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-bold text-[#1C1917] flex flex-wrap items-center gap-1.5">
              <span>Instant Test Lab Presets</span>
              <span className="text-[10px] font-medium text-[#1E3A2F] bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 rounded-full">
                1-Click Demo
              </span>
              <span className="text-[10px] font-medium text-[#92400E] bg-[#FCF7ED] border border-[#D4AF37]/40 px-1.5 py-0.5 rounded-full">
                Offline Safe
              </span>
            </h4>
            <p className="text-[11px] text-[#78716C] hidden sm:block mt-0.5">
              Select a sample product to audit without physical packaging.
            </p>
          </div>
        </div>
      </div>

      {/* Balanced 2x2 Preset Cards Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        {DEMO_PRESETS.map((preset) => {
          const isSelected = selectedPresetId === preset.id;
          const effectiveVerdict =
            preset.id === "macarons" && selectedMadhhab === "hanafi"
              ? "HARAM"
              : preset.verdictType;
          const effectiveLabel =
            preset.id === "macarons" && selectedMadhhab === "hanafi"
              ? "E120 Carmine (Haram)"
              : preset.verdictLabel;

          const badgeColor =
            effectiveVerdict === "HALAL"
              ? "bg-[#059669]/10 text-[#059669] border-[#059669]/30"
              : effectiveVerdict === "HARAM"
              ? "bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/30"
              : "bg-[#D97706]/10 text-[#B45309] border-[#D97706]/30";

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelect(preset)}
              disabled={isLoading && isSelected}
              className={`h-full p-2.5 sm:p-3 rounded-xl border text-left transition-colors relative flex flex-col justify-between group overflow-hidden active:scale-[0.99] ${
                isSelected
                  ? "bg-white border-[#1E3A2F] shadow-sm ring-1 ring-[#1E3A2F]/50"
                  : "bg-white border-[#EAE6DF] hover:border-[#1E3A2F]/40 hover:bg-[#FAF8F5]"
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className="text-lg leading-none" aria-hidden="true">
                    {preset.icon}
                  </span>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border tracking-tight shrink-0 ${badgeColor}`}
                  >
                    {effectiveVerdict}
                  </span>
                </div>
                <div className="font-semibold text-xs text-[#1C1917] truncate leading-tight">
                  {preset.name}
                </div>
                <div className="text-[10px] text-[#78716C] truncate mt-0.5">{preset.brand}</div>
              </div>

              <div className="mt-2.5 pt-1.5 border-t border-[#EAE6DF]/60 flex items-center justify-between gap-1 text-[10px] text-[#1E3A2F] font-medium">
                <span className="truncate text-[#78716C] text-[9px] min-w-0">
                  {effectiveLabel}
                </span>
                {isSelected && isLoading ? (
                  <span className="flex items-center gap-1 text-[10px] text-[#1E3A2F] font-bold shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1E3A2F] animate-ping" />
                    Scanning
                  </span>
                ) : (
                  <span className="group-hover:translate-x-0.5 transition-transform text-[#1E3A2F] font-bold shrink-0">
                    Audit →
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
