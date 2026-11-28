// Catalog and starter wardrobe adapted from the Figma Make export's src/game.ts.
// Prices are scaled for the extension's star rewards.
export const mascotItems = [
  { id: 'pip', kind: 'mascot', name: 'Pip', price: 0, color: '#FFF0B3' },
  { id: 'sprout', kind: 'mascot', name: 'Sprout', price: 0, color: '#D0E9DA' },
  { id: 'mochi', kind: 'mascot', name: 'Mochi', price: 15, color: '#FAD3DC' },
  { id: 'sunny', kind: 'mascot', name: 'Sunny', price: 20, color: '#FFF0AD' },
];

export const accessoryItems = [
  { id: 'none', kind: 'accessory', name: 'Just me', price: 0, color: '#E8E4D8' },
  { id: 'cap', kind: 'accessory', name: 'Day-off cap', price: 6, color: '#CDD9F7' },
  { id: 'headphones', kind: 'accessory', name: 'Focus mode', price: 9, color: '#F9D5CD' },
  { id: 'crown', kind: 'accessory', name: 'Tiny royalty', price: 12, color: '#FFEAA3' },
];

export const catalog = Object.fromEntries([...mascotItems, ...accessoryItems].map((item) => [item.id, item]));
const starterItems = ['pip', 'sprout', 'none'];

export function readWardrobe(value) {
  const stored = Array.isArray(value?.owned) ? value.owned : [];
  const owned = [...new Set([...starterItems, ...stored.filter((id) => typeof id === 'string' && Object.hasOwn(catalog, id))])];
  const equipped = (kind, fallback) => {
    const id = value?.[kind];
    return owned.includes(id) && catalog[id].kind === kind ? id : fallback;
  };

  return { owned, mascot: equipped('mascot', 'pip'), accessory: equipped('accessory', 'none') };
}

export function selectItem(wardrobe, id, stars) {
  if (typeof id !== 'string' || !Object.hasOwn(catalog, id)) throw new Error('Invalid shop item.');
  const item = catalog[id];
  const owned = wardrobe.owned.includes(id);
  const cost = owned ? 0 : item.price;
  if (stars < cost) return null;
  return {
    cost,
    wardrobe: {
      ...wardrobe,
      [item.kind]: id,
      owned: owned ? wardrobe.owned : [...wardrobe.owned, id],
    },
  };
}
