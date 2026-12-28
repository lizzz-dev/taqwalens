import { IngredientItem } from "./types";

export interface EcodeExplainerEntry {
  key: string;
  label: string;
  english: [string, string];
  romanUrdu: [string, string];
  checkLabel: string;
}

export const ECODE_EXPLAINERS: Record<string, EcodeExplainerEntry> = {
  E471: {
    key: "E471",
    label: "Mono- and Diglycerides of Fatty Acids",
    english: [
      "A common emulsifier that blends oil and water in bread, biscuits, and ice cream.",
      "It can be made from plant oils or animal fats, so the source matters.",
    ],
    romanUrdu: [
      "Yeh aik aam emulsifier hai jo bread, biscuit aur ice cream mein oil aur pani milata hai.",
      "Yeh plant oil ya janwar ki charbi dono se ban sakta hai, is liye source dekhna zaroori hai.",
    ],
    checkLabel: "Look for 'plant-based', 'vegetable origin', 'Suitable for Vegetarians', or a Halal mark.",
  },
  E120: {
    key: "E120",
    label: "Carmine / Cochineal Extract",
    english: [
      "A bright red food coloring made from crushed cochineal scale insects.",
      "Strictly Haram in Hanafi fiqh and rejected by many Halal certifying bodies.",
    ],
    romanUrdu: [
      "Yeh gehra lal rang hai jo chhotay keeray (cochineal insects) ko pees kar banaya jata hai.",
      "Hanafi fiqh mein yeh sakhti se Haram hai aur zyada tar Halal idaray is se manaa karte hain.",
    ],
    checkLabel: "Watch out for 'Carmine', 'Cochineal', 'Natural Red 4', or 'E120' in pink/red sweets.",
  },
  E441: {
    key: "E441",
    label: "Gelatin (E441)",
    english: [
      "A gelling protein used in gummies, marshmallows, yogurt, and capsules.",
      "Most European and US gelatin is from pork (Haram) unless clearly marked otherwise.",
    ],
    romanUrdu: [
      "Yeh gummy candies, marshmallows aur capsules ko jamane wali protein hai.",
      "Zyada tar imported gelatin suwar (pig) se banti hai jo Haram hai jab tak Halal na likha ho.",
    ],
    checkLabel: "Check if the pack explicitly states 'Halal beef gelatin', 'fish gelatin', or 'pectin/agar'.",
  },
  RENNET: {
    key: "RENNET",
    label: "Rennet / Cheese Enzymes",
    english: [
      "An enzyme used to thicken milk into cheese and dairy snacks.",
      "Animal rennet raises Halal concerns depending on slaughter method and animal source.",
    ],
    romanUrdu: [
      "Yeh aik enzyme hai jo doodh ko jama kar cheese banane mein istemal hota hai.",
      "Janwar se liya gaya rennet zibah aur janwar ki qism ki wajah se mushbooh ya ghair-tasdeeqshuda hota hai.",
    ],
    checkLabel: "Look for 'microbial rennet', 'vegetarian rennet', 'vegetable enzymes', or Halal certification.",
  },
  E631: {
    key: "E631",
    label: "Disodium Inosinate",
    english: [
      "A savory flavor booster used in instant noodles, crisps, and seasoning packets.",
      "It can come from bacterial fermentation, fish, or meat extracts (sometimes pork).",
    ],
    romanUrdu: [
      "Yeh instant noodles aur chips mein zaiqa barhane wala flavor enhancer hai.",
      "Yeh fermentation, machli, ya gosht (kabhi suwar) ke extract se ban sakta hai.",
    ],
    checkLabel: "Confirm a Halal logo on the pack or look for 'suitable for vegans/vegetarians'.",
  },
  E627: {
    key: "E627",
    label: "Disodium Guanylate",
    english: [
      "A savory flavor enhancer often paired with E631 and MSG in salty snacks.",
      "Usually made from yeast or fermentation, though animal origin should still be ruled out.",
    ],
    romanUrdu: [
      "Yeh zaiqa barhane wala additive hai jo aksar E631 aur MSG ke sath chips ya noodles mein hota hai.",
      "Aam taur par yeast ya fermentation se banta hai, magar baghair Halal mark ke tasdeeq behtar hai.",
    ],
    checkLabel: "Check for a vegetarian/vegan icon or Halal mark whenever E627 appears with E631.",
  },
  E322: {
    key: "E322",
    label: "Lecithin (E322)",
    english: [
      "An emulsifier used in chocolate, spreads, and baked goods for smooth texture.",
      "Soy or sunflower lecithin is Halal; rare animal-derived lecithin needs checking.",
    ],
    romanUrdu: [
      "Yeh chocolate aur biscuits ko smooth banane wala emulsifier hai.",
      "Agar soy ya sunflower se ho to Halal hai; sirf naam na likha ho to check karna chahiye.",
    ],
    checkLabel: "Verify the label says 'Soy Lecithin' or 'Sunflower Lecithin' instead of just 'Lecithin'.",
  },
  E901: {
    key: "E901",
    label: "Beeswax (E901)",
    english: [
      "A natural wax from honeybees used to give candies and fruit a shiny coating.",
      "Widely considered Halal by most scholars, though vegans avoid it.",
    ],
    romanUrdu: [
      "Yeh shehad ki makhi se milne wala mom hai jo candies aur phalon par chamak ke liye lagta hai.",
      "Zyada tar ulama ke nazdeek yeh Halal hai, sirf vegans is se parhaiz karte hain.",
    ],
    checkLabel: "Beeswax itself is generally fine; check surrounding ingredients like gelatin or shellac (E904).",
  },
  E903: {
    key: "E903",
    label: "Carnauba Wax (E903)",
    english: [
      "A plant wax harvested from Brazilian palm tree leaves for shiny coatings.",
      "100% plant-derived and Halal across all schools of thought.",
    ],
    romanUrdu: [
      "Yeh palm ke darakht ke patton se nikla hua qudrati plant mom hai.",
      "Yeh 100% plant-based hai aur tamam masalik mein Halal hai.",
    ],
    checkLabel: "Safe as a glazing agent; just double-check if shellac (E904) or gelatin is also listed.",
  },
  E476: {
    key: "E476",
    label: "Polyglycerol Polyricinoleate (PGPR)",
    english: [
      "An emulsifier made from castor oil and glycerol that helps melted chocolate flow.",
      "Castor oil is plant-based, but glycerol can rarely come from animal fat.",
    ],
    romanUrdu: [
      "Yeh chocolate ko patla aur smooth rakhne wala emulsifier hai jo castor oil aur glycerol se banta hai.",
      "Castor oil plant se hota hai, magar glycerol ke source ki tasdeeq zaroori hai.",
    ],
    checkLabel: "Look for a vegetarian symbol, Halal certification, or 'vegetable-based E476'.",
  },
  E472: {
    key: "E472",
    label: "Esters of Mono- and Diglycerides (E472a to E472f)",
    english: [
      "A family of emulsifiers used in breads, cakes, coffee creamers, and margarines.",
      "Like E471, the fatty acids can come from either vegetable oils or animal fats.",
    ],
    romanUrdu: [
      "Yeh emulsifiers ka group hai jo cakes, breads aur coffee creamers mein use hota hai.",
      "E471 ki tarah is mein istemal hone wala fat plant ya janwar dono se ho sakta hai.",
    ],
    checkLabel: "Check for 'vegetable origin', 'Suitable for Vegetarians', or contact the brand.",
  },
  E150d: {
    key: "E150d",
    label: "Sulfite Ammonia Caramel (E150d)",
    english: [
      "A dark brown coloring used in colas, sauces, and instant noodle soy seasoning.",
      "Produced by heating sugars with food-grade sulfites and ammonia compounds.",
    ],
    romanUrdu: [
      "Yeh gehra brown rang hai jo cola drinks, soy sauce aur seasonings mein istemal hota hai.",
      "Yeh cheeni ko sulfites aur ammonia ke sath garam kar ke banaya jata hai.",
    ],
    checkLabel: "Generally Halal on its own; note that it is a common synthetic food color.",
  },
};

export function findEcodeExplainer(item: IngredientItem): EcodeExplainerEntry | null {
  const rawCode = (item.additive_detail?.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const combinedText = `${item.name} ${item.raw_text}`.toLowerCase();

  // Direct code matching first (handles E472a -> E472 and E150D -> E150d)
  if (rawCode.startsWith("E472")) return ECODE_EXPLAINERS.E472;
  if (rawCode === "E150D") return ECODE_EXPLAINERS.E150d;
  if (rawCode in ECODE_EXPLAINERS) return ECODE_EXPLAINERS[rawCode];

  // Fallback keyword / text matching for raw OCR declarations
  if (/\be471\b|mono[-\s]?and\s+diglyceride/i.test(combinedText)) return ECODE_EXPLAINERS.E471;
  if (/\be120\b|carmine|cochineal/i.test(combinedText)) return ECODE_EXPLAINERS.E120;
  if (/\be441\b|gelatine?/i.test(combinedText)) return ECODE_EXPLAINERS.E441;
  if (/rennet|cheese\s+enzyme/i.test(combinedText)) return ECODE_EXPLAINERS.RENNET;
  if (/\be631\b|inosinate/i.test(combinedText)) return ECODE_EXPLAINERS.E631;
  if (/\be627\b|guanylate/i.test(combinedText)) return ECODE_EXPLAINERS.E627;
  if (/\be322\b|lecithin/i.test(combinedText)) return ECODE_EXPLAINERS.E322;
  if (/\be901\b|beeswax/i.test(combinedText)) return ECODE_EXPLAINERS.E901;
  if (/\be903\b|carnauba/i.test(combinedText)) return ECODE_EXPLAINERS.E903;
  if (/\be476\b|pgpr|polyricinoleate/i.test(combinedText)) return ECODE_EXPLAINERS.E476;
  if (/\be472[a-f]?\b/i.test(combinedText)) return ECODE_EXPLAINERS.E472;
  if (/\be150d\b|caramel\s+iv|sulfite\s+ammonia\s+caramel/i.test(combinedText)) return ECODE_EXPLAINERS.E150d;

  return null;
}
