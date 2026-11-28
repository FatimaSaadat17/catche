export type Result = "teamwork" | "solo";
export type MascotId = "sprout" | "mochi" | "sunny" | "pip";
export type AccessoryId = "none" | "cap" | "headphones" | "crown";
export type PieceId = "welcome" | "metrics" | "orders" | "roast";

export const palette = {
  paper: "#F6F4EC",
  ink: "#191919",
  indigo: "#191919",
  butter: "#FFE066",
  blush: "#FF8ED4",
  mint: "#5EC269",
  sky: "#9DBBFF",
  coral: "#FF6F61",
  moss: "#5EC269",
};

export const designIngredients = [
  {
    label: "LAYOUT",
    color: palette.butter,
    step: "Shaping the layout",
    log: "Composing the big picture",
  },
  {
    label: "PALETTE",
    color: palette.blush,
    step: "Mixing the palette",
    log: "Adding a joyful color rhythm",
  },
  {
    label: "TYPE",
    color: palette.sky,
    step: "Setting the type",
    log: "Tuning hierarchy and voice",
  },
  {
    label: "POLISH",
    color: palette.coral,
    step: "Adding the polish",
    log: "Finishing the tiny details",
  },
];

type ItemDetails = {
  name: string;
  description: string;
  price: number;
  color: string;
};

export type ShopItem =
  | (ItemDetails & { kind: "mascot"; id: MascotId })
  | (ItemDetails & { kind: "accessory"; id: AccessoryId });

export const mascotItems: ShopItem[] = [
  {
    kind: "mascot",
    id: "sprout",
    name: "Sprout",
    description: "Small blob. Big ideas.",
    price: 0,
    color: palette.mint,
  },
  {
    kind: "mascot",
    id: "mochi",
    name: "Mochi",
    description: "Hop to the good part.",
    price: 60,
    color: palette.blush,
  },
  {
    kind: "mascot",
    id: "sunny",
    name: "Sunny",
    description: "A bright little overachiever.",
    price: 80,
    color: palette.butter,
  },
  {
    kind: "mascot",
    id: "pip",
    name: "Pip",
    description: "A little blob. A big imagination.",
    price: 0,
    color: "#FFF0B3",
  },
];

export const accessoryItems: ShopItem[] = [
  {
    kind: "accessory",
    id: "none",
    name: "Just me",
    description: "Keep things au naturel.",
    price: 0,
    color: "#E8E4D8",
  },
  {
    kind: "accessory",
    id: "cap",
    name: "Day-off cap",
    description: "Off duty. Still delivering.",
    price: 25,
    color: palette.sky,
  },
  {
    kind: "accessory",
    id: "headphones",
    name: "Focus mode",
    description: "Good beats. Great builds.",
    price: 35,
    color: palette.coral,
  },
  {
    kind: "accessory",
    id: "crown",
    name: "Tiny royalty",
    description: "A very well-earned crown.",
    price: 50,
    color: palette.butter,
  },
];

export const websitePieces: { id: PieceId; label: string; description: string; color: string }[] = [
  {
    id: "welcome",
    label: "A warm welcome",
    description: "Brand, greeting & date filters",
    color: palette.blush,
  },
  {
    id: "metrics",
    label: "The big numbers",
    description: "Three freshly brewed stats",
    color: palette.butter,
  },
  {
    id: "orders",
    label: "Orders are brewing",
    description: "A chart with a little personality",
    color: palette.sky,
  },
  {
    id: "roast",
    label: "The roast spotlight",
    description: "Give the best seller its moment",
    color: palette.coral,
  },
];

export const CHOICE_REWARD = 10;
export const DELIVERY_REWARD = 20;
export const AUTO_PLACE_MS = 5000;

export type DashboardBlock = { id: PieceId; span: 1 | 2 };
export const defaultLayout: DashboardBlock[] = [
  { id: "welcome", span: 2 },
  { id: "metrics", span: 2 },
  { id: "orders", span: 1 },
  { id: "roast", span: 1 },
];

export function swapLayoutBlocks(layout: DashboardBlock[], source: PieceId, target: PieceId) {
  const from = layout.findIndex((block) => block.id === source);
  const to = layout.findIndex((block) => block.id === target);
  if (from < 0 || to < 0 || from === to) return layout;
  const next = [...layout];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

export function resizeLayoutBlock(layout: DashboardBlock[], id: PieceId, span: 1 | 2) {
  // The welcome and three-stat group need a full row to remain readable.
  if (id === "welcome" || id === "metrics") return layout;
  if (!layout.some((block) => block.id === id && block.span !== span)) return layout;
  return layout.map((block) => (block.id === id ? { ...block, span } : block));
}

export type Wardrobe = {
  coins: number;
  mascot: MascotId;
  accessory: AccessoryId;
  ownedMascots: MascotId[];
  ownedAccessories: AccessoryId[];
};

export const initialWardrobe: Wardrobe = {
  coins: 0,
  mascot: "pip",
  accessory: "none",
  ownedMascots: ["sprout", "pip"],
  ownedAccessories: ["none"],
};

export function ownsItem(wardrobe: Wardrobe, item: ShopItem) {
  return item.kind === "mascot"
    ? wardrobe.ownedMascots.includes(item.id)
    : wardrobe.ownedAccessories.includes(item.id);
}

export function wardrobeReducer(
  wardrobe: Wardrobe,
  action: { type: "earn"; amount: number } | { type: "select"; item: ShopItem },
): Wardrobe {
  if (action.type === "earn") {
    if (!Number.isSafeInteger(action.amount) || action.amount <= 0) return wardrobe;
    return { ...wardrobe, coins: wardrobe.coins + action.amount };
  }

  const item = action.item;
  const owned = ownsItem(wardrobe, item);
  if (!owned && wardrobe.coins < item.price) return wardrobe;
  const coins = wardrobe.coins - (owned ? 0 : item.price);

  return item.kind === "mascot"
    ? {
        ...wardrobe,
        coins,
        mascot: item.id,
        ownedMascots: owned ? wardrobe.ownedMascots : [...wardrobe.ownedMascots, item.id],
      }
    : {
        ...wardrobe,
        coins,
        accessory: item.id,
        ownedAccessories: owned
          ? wardrobe.ownedAccessories
          : [...wardrobe.ownedAccessories, item.id],
      };
}

export type AssemblyState = {
  index: number;
  phase: "idle" | "carrying" | "celebrating";
  result: Result | null;
  results: Result[];
};

export const initialAssembly: AssemblyState = {
  index: 0,
  phase: "idle",
  result: null,
  results: [],
};

export function assemblyReducer(
  state: AssemblyState,
  action: { type: "deliver"; result: Result } | { type: "arrive" } | { type: "next" },
): AssemblyState {
  if (action.type === "deliver" && state.phase === "idle") {
    return { ...state, phase: "carrying", result: action.result };
  }
  if (action.type === "arrive" && state.phase === "carrying" && state.result) {
    return { ...state, phase: "celebrating", results: [...state.results, state.result] };
  }
  if (
    action.type === "next" &&
    state.phase === "celebrating" &&
    state.index < websitePieces.length - 1
  ) {
    return { ...state, index: state.index + 1, phase: "idle", result: null };
  }
  return state;
}
