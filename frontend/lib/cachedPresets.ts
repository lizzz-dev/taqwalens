import { AuditResponse, IngredientItem, MadhhabProfile, VerdictStatus } from "./types";

const DISCLAIMER =
  "TaqwaLens provides educational compliance analysis and is not a religious decree (fatwa). Verify with accredited scholars.";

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

function formatFlaggedLine(item: IngredientItem): string {
  const nameClean = item.name.trim();
  const rawClean = item.raw_text.trim();
  if (!rawClean || rawClean.toLowerCase() === nameClean.toLowerCase()) {
    return `- ${nameClean}`;
  }
  const nameBase = nameClean.replace(/\s*\([^)]*\)\s*/g, " ").trim().toLowerCase();
  const rawBase = rawClean.replace(/\s*\([^)]*\)\s*/g, " ").trim().toLowerCase();
  if (
    nameBase &&
    rawBase &&
    (nameBase === rawBase || rawBase.startsWith(nameBase) || nameBase.startsWith(rawBase))
  ) {
    return `- ${rawClean.replace(/\bColor\s+(?=\()/i, "")}`;
  }
  return `- ${nameClean} (${rawClean})`;
}

function buildInquiryDrafts(
  productName: string,
  brand: string,
  flaggedItems: IngredientItem[]
) {
  const list =
    flaggedItems.length > 0
      ? flaggedItems.map(formatFlaggedLine).join("\n")
      : "- Ambiguous emulsifiers or flavor carriers";

  const subject = `Dietary Compliance & Ingredient Source Inquiry: ${productName}`;
  const body = `Dear ${brand} Consumer Care Team,

I am writing to inquire about the ingredient sourcing for your product:
Product: ${productName}
Brand: ${brand}

Could you please confirm the origin of the following ingredient(s)?
${list}

1. Are these ingredients 100% plant, mineral, or microbial derived, or are animal by-products used?
2. Are alcohol-based solvents used in extraction or flavoring carriers?
3. Are shared production lines cleaned against non-Halal cross-contact?

Thank you for your transparency and assistance.

Warm regards,
A Concerned Consumer`;

  const flaggedCodes = flaggedItems
    .slice(0, 2)
    .map((item) => item.additive_detail?.code || item.name)
    .join(", ");

  const handle = `@${brand.replace(/\s+/g, "")}`;
  const tweet = `Hi ${handle}, could you confirm if ${flaggedCodes || "the listed additives"} in ${productName} are plant-based and suitable for a Halal diet? Thanks! #HalalCheck`;

  return {
    email: {
      subject,
      body,
      suggested_recipient: `care@${brand.toLowerCase().replace(/[^a-z0-9]/g, "")}.com`,
    },
    tweet: tweet.slice(0, 280),
  };
}

function buildAuditResponse(params: {
  productName: string;
  brand: string;
  certifications: string[];
  ingredients: IngredientItem[];
  madhhab: MadhhabProfile;
  dietaryTags: string[];
  allergens: string[];
  halalSummary: string;
}): AuditResponse {
  const flaggedItems = params.ingredients.filter(
    (i) => i.status === "HARAM" || i.status === "MUSHBOOH"
  );
  const haramItems = flaggedItems.filter((i) => i.status === "HARAM");
  const mushboohItems = flaggedItems.filter((i) => i.status === "MUSHBOOH");

  let overallVerdict: VerdictStatus = "HALAL";
  let verdictLabel = "Halal";
  let verdictColor = "#059669";
  let verdictSummary = params.halalSummary;

  if (haramItems.length > 0) {
    overallVerdict = "HARAM";
    verdictLabel = "Haram Detected";
    verdictColor = "#DC2626";
    verdictSummary = `Prohibited substance(s) detected: ${haramItems
      .map((i) => i.name)
      .join(", ")}. This product does not meet standard Halal dietary criteria under the ${formatMadhhabLabel(params.madhhab)} profile.`;
  } else if (mushboohItems.length > 0) {
    overallVerdict = "MUSHBOOH";
    verdictLabel = "Mushbooh (Verification Required)";
    verdictColor = "#D97706";
    verdictSummary = `Doubtful ingredient(s) identified: ${mushboohItems
      .map((i) => i.name)
      .join(", ")}. Packaging does not confirm plant or Halal-certified sourcing. Use the inquiry drawer below to check with ${params.brand}.`;
  }

  const inquiry = buildInquiryDrafts(params.productName, params.brand, flaggedItems);

  return {
    product_name: params.productName,
    brand: params.brand,
    overall_verdict: overallVerdict,
    verdict_label: verdictLabel,
    verdict_color: verdictColor,
    verdict_summary: verdictSummary,
    detected_certifications: params.certifications,
    ingredients: params.ingredients,
    flagged_items: flaggedItems,
    inquiry_email: inquiry.email.body,
    inquiry_tweet: inquiry.tweet,
    inquiry_details: inquiry,
    disclaimer: DISCLAIMER,
    metadata: {
      model_used: "Offline Demo Cache",
      processing_time_ms: 140,
      image_width: 820,
      image_height: 540,
      groq_fallback_triggered: false,
    },
    madhhab_profile: params.madhhab,
    dietary_tags: params.dietaryTags,
    allergens_detected: params.allergens,
  };
}

function getIndomieAudit(madhhab: MadhhabProfile): AuditResponse {
  const isStrict = madhhab === "strict";
  const ingredients: IngredientItem[] = [
    {
      name: "Wheat Flour",
      raw_text: "Wheat Flour",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      reason: "Natural plant food staple.",
    },
    {
      name: "Refined Palm Oil",
      raw_text: "Refined Palm Oil",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      reason: "Plant-derived cooking oil.",
    },
    {
      name: "Sodium Carbonate",
      raw_text: "Sodium Carbonate (E500)",
      status: "HALAL",
      is_flagged: false,
      source: "mineral",
      additive_detail: {
        code: "E500",
        name: "Sodium Carbonate",
        category: "Raising Agent / Acidity Regulator",
        status: "HALAL",
        source: "mineral",
        description: "Mineral salt used for noodle texture and leavening.",
        fiqh_notes: "Mineral and synthetic origin. Permissible across all madhhabs.",
        reference_authority: "MS 1500 Reference Notes",
      },
      reason: "Mineral-based approved food additive.",
    },
    {
      name: "Potassium Carbonate",
      raw_text: "Potassium Carbonate (E501)",
      status: "HALAL",
      is_flagged: false,
      source: "mineral",
      additive_detail: {
        code: "E501",
        name: "Potassium Carbonate",
        category: "Acidity Regulator",
        status: "HALAL",
        source: "mineral",
        description: "Inorganic salt stabilizing noodle dough.",
        fiqh_notes: "Mineral origin. Permissible across standard consensus.",
        reference_authority: "MS 1500 Reference Notes",
      },
      reason: "Mineral salt with no animal derivatives.",
    },
    {
      name: "Guar Gum",
      raw_text: "Guar Gum (E412)",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      additive_detail: {
        code: "E412",
        name: "Guar Gum",
        category: "Thickener / Stabilizer",
        status: "HALAL",
        source: "plant",
        description: "Natural fiber extracted from guar beans.",
        fiqh_notes: "100% plant-derived stabilizer.",
        reference_authority: "MS 1500 Reference Notes",
      },
      reason: "Plant-derived thickener.",
    },
    {
      name: "Monosodium Glutamate",
      raw_text: "Monosodium Glutamate (E621)",
      status: "HALAL",
      is_flagged: false,
      source: "microbial",
      additive_detail: {
        code: "E621",
        name: "Monosodium Glutamate",
        category: "Flavor Enhancer",
        status: "HALAL",
        source: "microbial",
        description: "Produced via bacterial fermentation of molasses or starch.",
        fiqh_notes: "Permissible when certified Halal (fermentation media verified).",
        reference_authority: "JAKIM / MUI Certified Batch",
      },
      reason: "Fermentation-based flavor enhancer in certified product.",
    },
    {
      name: "Disodium Inosinate",
      raw_text: "Disodium Inosinate (E631)",
      status: isStrict ? "MUSHBOOH" : "HALAL",
      is_flagged: isStrict,
      source: "microbial",
      additive_detail: {
        code: "E631",
        name: "Disodium Inosinate",
        category: "Flavor Enhancer",
        status: isStrict ? "MUSHBOOH" : "HALAL",
        source: "microbial",
        description: "Savory flavor enhancer made via fermentation, fish, or meat extracts.",
        fiqh_notes: isStrict
          ? "Strict profile: Confirm bacterial fermentation source on export batches without Halal mark."
          : "Certified Halal on official Indofood export runs (plant/fermentation derived).",
        reference_authority: "MUI / JAKIM Reference",
      },
      reason: isStrict
        ? "Strict profile flags E631 to verify fermentation vs animal origin."
        : "Derived via certified microbial fermentation on Halal-marked Indomie.",
    },
    {
      name: "Disodium Guanylate",
      raw_text: "Disodium Guanylate (E627)",
      status: "HALAL",
      is_flagged: false,
      source: "microbial",
      additive_detail: {
        code: "E627",
        name: "Disodium Guanylate",
        category: "Flavor Enhancer",
        status: "HALAL",
        source: "microbial",
        description: "Flavor enhancer typically produced from yeast extract or fermentation.",
        fiqh_notes: "Often paired with E631. Verify source if product lacks Halal certification.",
        reference_authority: "MUI / JAKIM Reference",
      },
      reason: "Yeast/fermentation-based flavor enhancer in certified export version.",
    },
    {
      name: "Caramel IV",
      raw_text: "Caramel IV (E150d)",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      additive_detail: {
        code: "E150d",
        name: "Sulfite Ammonia Caramel",
        category: "Color",
        status: "HALAL",
        source: "plant",
        description: "Dark brown food coloring produced from heated carbohydrates.",
        fiqh_notes: "Generally Halal; alcohol is not used in standard production.",
        reference_authority: "MS 1500 Reference Notes",
      },
      reason: "Carbohydrate-derived coloring.",
    },
    {
      name: "Sesame Oil",
      raw_text: "Sesame Oil",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      reason: "Pure plant oil.",
    },
  ];

  return buildAuditResponse({
    productName: "Indomie Mi Goreng",
    brand: "Indofood",
    certifications: ["JAKIM", "MUI"],
    ingredients,
    madhhab,
    dietaryTags: ["Vegetarian"],
    allergens: ["Wheat (Gluten)", "Soy"],
    halalSummary:
      "All matched ingredients are permissible on certified Indomie Mi Goreng batches. Accredited certification marks noted: JAKIM, MUI.",
  });
}

function getHariboAudit(madhhab: MadhhabProfile): AuditResponse {
  const ingredients: IngredientItem[] = [
    {
      name: "Glucose Syrup",
      raw_text: "Glucose Syrup",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      reason: "Plant-derived carbohydrate syrup.",
    },
    {
      name: "Sugar",
      raw_text: "Sugar",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      reason: "Universal plant-based staple.",
    },
    {
      name: "Porcine Gelatin",
      raw_text: "Gelatine (Porcine E441)",
      status: "HARAM",
      is_flagged: true,
      source: "animal",
      additive_detail: {
        code: "E441",
        name: "Gelatin (Porcine)",
        category: "Gelling Agent",
        status: "HARAM",
        source: "animal",
        description: "Protein extracted from pig collagen (skin and bones).",
        fiqh_notes:
          "Unanimously prohibited (Haram) across all Islamic schools of jurisprudence when derived from swine.",
        reference_authority: "MS 1500 Reference Notes",
      },
      reason: "Explicitly declared porcine (pig) gelatin.",
    },
    {
      name: "Dextrose",
      raw_text: "Dextrose",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      reason: "Simple sugar derived from corn or wheat.",
    },
    {
      name: "Citric Acid",
      raw_text: "Citric Acid",
      status: "HALAL",
      is_flagged: false,
      source: "microbial",
      additive_detail: {
        code: "E330",
        name: "Citric Acid",
        category: "Acidity Regulator",
        status: "HALAL",
        source: "microbial",
        description: "Organic acid used for tartness.",
        fiqh_notes: "Widely permissible across all madhhabs.",
        reference_authority: "MS 1500 Reference Notes",
      },
      reason: "Permissible food acid.",
    },
    {
      name: "White and Yellow Beeswax",
      raw_text: "Glazing Agents: White and Yellow Beeswax (E901)",
      status: "HALAL",
      is_flagged: false,
      source: "animal",
      additive_detail: {
        code: "E901",
        name: "Beeswax",
        category: "Glazing Agent",
        status: "HALAL",
        source: "animal",
        description: "Natural wax produced by honeybees for surface shine.",
        fiqh_notes: "Generally permissible as a bee secretion (majority scholarly view).",
        reference_authority: "MS 1500 Reference Notes",
      },
      reason: "Natural honeybee wax glaze (note: beeswax is Halal, not the issue here).",
    },
    {
      name: "Carnauba Wax",
      raw_text: "Carnauba Wax (E903)",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      additive_detail: {
        code: "E903",
        name: "Carnauba Wax",
        category: "Glazing Agent",
        status: "HALAL",
        source: "plant",
        description: "Plant wax harvested from Brazilian palm leaves.",
        fiqh_notes: "100% plant-derived glazing agent.",
        reference_authority: "MS 1500 Reference Notes",
      },
      reason: "Plant-derived glazing agent.",
    },
  ];

  return buildAuditResponse({
    productName: "Haribo Goldbears (EU)",
    brand: "Haribo",
    certifications: [],
    ingredients,
    madhhab,
    dietaryTags: ["Gluten-Free Formula"],
    allergens: [],
    halalSummary: "",
  });
}

function getMacaronsAudit(madhhab: MadhhabProfile): AuditResponse {
  const isHanafi = madhhab === "hanafi";
  const carmineStatus: VerdictStatus = isHanafi ? "HARAM" : "MUSHBOOH";
  const carmineNotes = isHanafi
    ? "Hanafi Jurisprudence: Strictly prohibited (Haram) because land insects other than locusts are impermissible to consume."
    : "Majority note: Derived from crushed cochineal insects. Prohibited in Hanafi fiqh and strongly avoided by many Halal authorities (JAKIM, MUI). Verify plant-based alternatives.";

  const ingredients: IngredientItem[] = [
    {
      name: "Almond Flour",
      raw_text: "Almond Flour",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      reason: "Natural ground tree nut.",
    },
    {
      name: "Powdered Sugar",
      raw_text: "Powdered Sugar",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      reason: "Plant-based sweetener.",
    },
    {
      name: "Egg Whites",
      raw_text: "Egg Whites",
      status: "HALAL",
      is_flagged: false,
      source: "animal",
      reason: "Permissible natural egg ingredient.",
    },
    {
      name: "Cocoa Powder",
      raw_text: "Cocoa Powder",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      reason: "Natural plant ingredient.",
    },
    {
      name: "Carmine (Cochineal Extract)",
      raw_text: "Carmine Color (E120 / Cochineal Extract)",
      status: carmineStatus,
      is_flagged: true,
      source: "animal",
      additive_detail: {
        code: "E120",
        name: "Carmine / Cochineal",
        category: "Color",
        status: carmineStatus,
        source: "animal",
        description: "Deep red pigment extracted from dried female cochineal scale insects.",
        fiqh_notes: carmineNotes,
        reference_authority: "JAKIM / Hanafi Fiqh Notes",
      },
      reason: carmineNotes,
    },
    {
      name: "Vanilla Extract",
      raw_text: "Vanilla Extract",
      status: "MUSHBOOH",
      is_flagged: true,
      source: "unknown",
      reason: "Standard vanilla extract frequently uses ethanol as a carrier solvent. Verify alcohol-free vanilla flavoring.",
    },
    {
      name: "Soy Lecithin",
      raw_text: "Soy Lecithin (E322)",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      additive_detail: {
        code: "E322",
        name: "Soy Lecithin",
        category: "Emulsifier",
        status: "HALAL",
        source: "plant",
        description: "Emulsifier extracted from soybeans (explicitly declared plant source).",
        fiqh_notes: "Permissible when sourced from soy or sunflower rather than egg yolk mixed with non-Halal carriers.",
        reference_authority: "MS 1500 Reference Notes",
      },
      reason: "Plant-derived emulsifier declared as soy.",
    },
  ];

  return buildAuditResponse({
    productName: "Red Velvet Macarons",
    brand: "Maison Pâtisserie",
    certifications: [],
    ingredients,
    madhhab,
    dietaryTags: ["Gluten-Free Formula"],
    allergens: ["Tree Nuts / Peanuts", "Dairy / Milk", "Egg", "Soy"],
    halalSummary: "",
  });
}

function getDoritosAudit(madhhab: MadhhabProfile): AuditResponse {
  const isHanafi = madhhab === "hanafi";
  const rennetStatus: VerdictStatus = isHanafi ? "MUSHBOOH" : "MUSHBOOH";
  const rennetNote = isHanafi
    ? "Hanafi Jurisprudence: Non-porcine animal rennet can be permitted classically, but label does not rule out porcine enzymes. Confirm calf vs microbial source."
    : madhhab === "shafii"
    ? "Shafi'i Jurisprudence: Requires verified Dhabihah Islamic slaughter proof for animal rennet."
    : "Animal rennet source is unspecified (microbial vs calf vs porcine). Verify Halal certification.";

  const ingredients: IngredientItem[] = [
    {
      name: "Corn",
      raw_text: "Corn",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      reason: "Natural grain staple.",
    },
    {
      name: "Vegetable Oil",
      raw_text: "Vegetable Oil (Corn, Canola, and/or Sunflower Oil)",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      reason: "Plant-derived oils.",
    },
    {
      name: "Animal Rennet",
      raw_text: "Romano Cheese (Part-Skim Cow's Milk, Cheese Cultures, Salt, Animal Rennet)",
      status: rennetStatus,
      is_flagged: true,
      source: "animal",
      additive_detail: {
        code: "RENNET",
        name: "Animal Rennet",
        category: "Enzyme / Coagulant",
        status: rennetStatus,
        source: "animal",
        description: "Enzyme used to coagulate milk during cheese production.",
        fiqh_notes: rennetNote,
        reference_authority: "Multi-Madhhab Fiqh Notes",
      },
      reason: rennetNote,
    },
    {
      name: "Cheddar Cheese Enzymes",
      raw_text: "Cheddar Cheese (Milk, Cheese Cultures, Salt, Enzymes)",
      status: "MUSHBOOH",
      is_flagged: true,
      source: "unknown",
      reason: "Label states generic 'Enzymes' without declaring microbial vs animal source.",
    },
    {
      name: "Disodium Inosinate",
      raw_text: "Disodium Inosinate",
      status: "MUSHBOOH",
      is_flagged: true,
      source: "unknown",
      additive_detail: {
        code: "E631",
        name: "Disodium Inosinate",
        category: "Flavor Enhancer",
        status: "MUSHBOOH",
        source: "unknown",
        description: "Flavor enhancer that may come from bacterial fermentation, fish, or meat.",
        fiqh_notes: "Source is not declared on this US-style label. Inquire with manufacturer.",
        reference_authority: "MS 1500 Reference Notes",
      },
      reason: "Origin not specified on label (fermentation vs animal).",
    },
    {
      name: "Disodium Guanylate",
      raw_text: "Disodium Guanylate",
      status: "MUSHBOOH",
      is_flagged: true,
      source: "unknown",
      additive_detail: {
        code: "E627",
        name: "Disodium Guanylate",
        category: "Flavor Enhancer",
        status: "MUSHBOOH",
        source: "unknown",
        description: "Savory flavor enhancer often paired with E631.",
        fiqh_notes: "Verify yeast/plant fermentation source if no Halal mark is present.",
        reference_authority: "MS 1500 Reference Notes",
      },
      reason: "Origin not specified on label.",
    },
    {
      name: "Whey",
      raw_text: "Whey",
      status: "MUSHBOOH",
      is_flagged: true,
      source: "animal",
      reason: "By-product of cheese making; its status follows the rennet used in cheese production.",
    },
  ];

  return buildAuditResponse({
    productName: "Doritos Nacho Cheese",
    brand: "Frito-Lay",
    certifications: [],
    ingredients,
    madhhab,
    dietaryTags: ["Gluten-Free Formula"],
    allergens: ["Dairy / Milk"],
    halalSummary: "",
  });
}

function getLotusAudit(madhhab: MadhhabProfile): AuditResponse {
  const ingredients: IngredientItem[] = [
    {
      name: "Wheat Flour",
      raw_text: "Wheat Flour",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      reason: "Natural grain staple.",
    },
    {
      name: "Sugar",
      raw_text: "Sugar",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      reason: "Universal plant-based sweetener.",
    },
    {
      name: "Vegetable Oils",
      raw_text: "Vegetable Oils (Palm, Rapeseed)",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      reason: "100% plant-derived oils.",
    },
    {
      name: "Sodium Hydrogen Carbonate",
      raw_text: "Raising Agent (Sodium Hydrogen Carbonate)",
      status: "HALAL",
      is_flagged: false,
      source: "mineral",
      additive_detail: {
        code: "E500",
        name: "Sodium Hydrogen Carbonate",
        category: "Raising Agent",
        status: "HALAL",
        source: "mineral",
        description: "Baking soda used as a leavening agent.",
        fiqh_notes: "Mineral origin, universally Halal.",
        reference_authority: "MS 1500 Reference Notes",
      },
      reason: "Mineral-based baking soda.",
    },
    {
      name: "Soy Lecithin",
      raw_text: "Emulsifier (Soy Lecithin E322)",
      status: "HALAL",
      is_flagged: false,
      source: "plant",
      additive_detail: {
        code: "E322",
        name: "Soy Lecithin",
        category: "Emulsifier",
        status: "HALAL",
        source: "plant",
        description: "Plant-based emulsifier derived from soybeans.",
        fiqh_notes: "Permissible when sourced from soy.",
        reference_authority: "MS 1500 Reference Notes",
      },
      reason: "Declared plant-derived soy emulsifier.",
    },
    {
      name: "Citric Acid",
      raw_text: "Acid (Citric Acid)",
      status: "HALAL",
      is_flagged: false,
      source: "microbial",
      reason: "Standard plant/fermentation food acid.",
    },
  ];

  return buildAuditResponse({
    productName: "Lotus Biscoff Spread",
    brand: "Lotus Bakeries",
    certifications: ["Vegan Formula"],
    ingredients,
    madhhab,
    dietaryTags: ["Vegan Suitable"],
    allergens: ["Wheat (Gluten)", "Soy"],
    halalSummary:
      "All matched ingredients are plant or mineral derived with no animal fats or dubious emulsifiers identified.",
  });
}

export function getCachedPresetAudit(
  presetId: string,
  madhhab: MadhhabProfile = "standard"
): AuditResponse | null {
  switch (presetId) {
    case "indomie":
      return getIndomieAudit(madhhab);
    case "haribo":
      return getHariboAudit(madhhab);
    case "macarons":
      return getMacaronsAudit(madhhab);
    case "doritos":
      return getDoritosAudit(madhhab);
    case "lotus":
      return getLotusAudit(madhhab);
    default:
      return null;
  }
}
