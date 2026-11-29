// The charted sea: a 3400 x 2600 world of named islands, six trading ports,
// reefs that bite, and floating salvage. Everything is placed from the seed
// so a given seed always charts the same waters.

import { makeRng, randRange } from './random.js';

export const WORLD_WIDTH = 3400;
export const WORLD_HEIGHT = 2600;

export const GOODS = [
  { id: 'rum', name: 'Rum', base: 18 },
  { id: 'sugar', name: 'Sugar', base: 14 },
  { id: 'silk', name: 'Silk', base: 34 },
  { id: 'spices', name: 'Spices', base: 27 },
  { id: 'coffee', name: 'Coffee', base: 21 },
];

const ISLAND_SPOTS = [
  { x: 420, y: 380, name: 'Skull Cay' },
  { x: 1150, y: 300, name: 'Gullrock' },
  { x: 2050, y: 420, name: 'Isla Verde' },
  { x: 2950, y: 360, name: 'Cape Mercy' },
  { x: 700, y: 1150, name: 'Tortuga Flats' },
  { x: 1700, y: 1050, name: 'Widow Reef Isle' },
  { x: 2650, y: 1180, name: 'Porto Santo Isle' },
  { x: 450, y: 1950, name: 'Barnacle Bay Isle' },
  { x: 1400, y: 1900, name: 'Deadman Shoal' },
  { x: 2350, y: 1980, name: 'Isla del Fuego' },
  { x: 3050, y: 1850, name: 'Last Lantern' },
  { x: 1750, y: 2350, name: 'South Ember' },
];

const PORT_SPOTS = [
  { x: 520, y: 520, name: 'Port Royal Anne' },
  { x: 1980, y: 560, name: 'Freeport' },
  { x: 2920, y: 1330, name: 'San Brava' },
  { x: 820, y: 1330, name: 'Tortuga Town' },
  { x: 1520, y: 2050, name: 'New Providence' },
  { x: 2980, y: 2000, name: 'Lantern Quay' },
];

export function buildWorld(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const islands = ISLAND_SPOTS.map((spot) => {
    const bumps = [];
    const count = 7;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      bumps.push({
        dx: Math.cos(a) * randRange(rng, 18, 52),
        dy: Math.sin(a) * randRange(rng, 14, 40),
        r: randRange(rng, 34, 66),
      });
    }
    return { ...spot, bumps, radius: 105 };
  });

  // Each port exports one good cheaply and craves another at a high price;
  // the rest trade near base. Prices are per unit of cargo.
  const ports = PORT_SPOTS.map((spot, i) => {
    const exportGood = GOODS[i % GOODS.length].id;
    const importGood = GOODS[(i + 2) % GOODS.length].id;
    const prices = {};
    for (const good of GOODS) {
      if (good.id === exportGood) prices[good.id] = Math.round(good.base * 0.55);
      else if (good.id === importGood) prices[good.id] = Math.round(good.base * 1.8);
      else prices[good.id] = Math.round(good.base * randRange(rng, 0.85, 1.15));
    }
    return { ...spot, exportGood, importGood, prices, dockRadius: 120 };
  });

  const reefs = [];
  for (let i = 0; i < 26; i++) {
    reefs.push({ x: randRange(rng, 150, WORLD_WIDTH - 150), y: randRange(rng, 150, WORLD_HEIGHT - 150), r: randRange(rng, 16, 34) });
  }

  const salvage = [];
  for (let i = 0; i < 14; i++) {
    salvage.push({
      x: randRange(rng, 120, WORLD_WIDTH - 120),
      y: randRange(rng, 120, WORLD_HEIGHT - 120),
      kind: i % 3 === 0 ? 'chest' : 'barrel',
      taken: false,
    });
  }

  return { islands, ports, reefs, salvage };
}

// Distance from a point to the nearest island shore (negative = aground).
export function shoreDistance(world, x, y) {
  let best = Infinity;
  for (const island of world.islands) {
    for (const bump of island.bumps) {
      const d = Math.hypot(x - (island.x + bump.dx), y - (island.y + bump.dy)) - bump.r;
      if (d < best) best = d;
    }
  }
  return best;
}

export function nearestPort(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const port of world.ports) {
    const d = Math.hypot(x - port.x, y - port.y);
    if (d < bestD) { bestD = d; best = port; }
  }
  return bestD <= (best ? best.dockRadius : 0) ? best : null;
}
