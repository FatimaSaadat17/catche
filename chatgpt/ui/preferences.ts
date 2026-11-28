import { accessoryItems, initialWardrobe, mascotItems, type Wardrobe } from "./game";

type OpenAIWidget = { widgetState?: { wardrobe?: unknown }; setWidgetState?: (state: { wardrobe: Wardrobe }) => void };

const storageKey = "catche.native.wardrobe";
const openAI = () => (window as Window & { openai?: OpenAIWidget }).openai;

export function readSavedWardrobe(): Wardrobe {
  let stored = openAI()?.widgetState?.wardrobe;
  if (!stored) {
    try {
      stored = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    } catch {
      return initialWardrobe;
    }
  }
  if (!stored || typeof stored !== "object") return initialWardrobe;
  const candidate = stored as Partial<Wardrobe>;
  const ownedMascots = mascotItems.flatMap((item) => item.kind === "mascot" &&
    (initialWardrobe.ownedMascots.includes(item.id) ||
     (Array.isArray(candidate.ownedMascots) && candidate.ownedMascots.includes(item.id))) ? [item.id] : []);
  const ownedAccessories = accessoryItems.flatMap((item) => item.kind === "accessory" &&
    (initialWardrobe.ownedAccessories.includes(item.id) ||
     (Array.isArray(candidate.ownedAccessories) && candidate.ownedAccessories.includes(item.id))) ? [item.id] : []);
  return {
    coins: Number.isSafeInteger(candidate.coins) && candidate.coins! >= 0 ? candidate.coins! : 0,
    mascot: candidate.mascot && ownedMascots.includes(candidate.mascot) ? candidate.mascot : initialWardrobe.mascot,
    accessory: candidate.accessory && ownedAccessories.includes(candidate.accessory) ? candidate.accessory : initialWardrobe.accessory,
    ownedMascots,
    ownedAccessories,
  };
}

export function saveWardrobe(wardrobe: Wardrobe) {
  try { localStorage.setItem(storageKey, JSON.stringify(wardrobe)); } catch { /* The host may restrict storage. */ }
  openAI()?.setWidgetState?.({ wardrobe });
}
