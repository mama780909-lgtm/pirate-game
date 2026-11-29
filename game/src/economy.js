// The ship's ledger: gold, cargo, crew and guns. Ports buy and sell at their
// own prices; crew make the ship faster and the guns quicker but eat gold in
// wages when you hire them; every cannon added is weight and firepower.

import { GOODS } from './world.js';

export const HOLD_SIZE = 24;
export const CREW_MAX = 16;
export const CANNON_MAX = 8;
export const FORTUNE_GOAL = 1200;

export function createLedger() {
  return {
    gold: 120,
    goldEarned: 0,
    cargo: {}, // good id -> units
    crew: 8,
    cannons: 4,
    shipsSunk: 0,
  };
}

export function cargoUnits(ledger) {
  return Object.values(ledger.cargo).reduce((a, b) => a + b, 0);
}

export function cargoManifest(ledger) {
  return GOODS.filter((g) => (ledger.cargo[g.id] || 0) > 0)
    .map((g) => ({ good: g, units: ledger.cargo[g.id] }));
}

export function buyGood(ledger, port, goodId, units) {
  const price = port.prices[goodId];
  const space = HOLD_SIZE - cargoUnits(ledger);
  const n = Math.max(0, Math.min(units, space, Math.floor(ledger.gold / price)));
  if (n <= 0) return 0;
  ledger.gold -= n * price;
  ledger.cargo[goodId] = (ledger.cargo[goodId] || 0) + n;
  return n;
}

export function sellGood(ledger, port, goodId, units) {
  const held = ledger.cargo[goodId] || 0;
  const n = Math.max(0, Math.min(units, held));
  if (n <= 0) return 0;
  const gain = n * port.prices[goodId];
  ledger.gold += gain;
  ledger.goldEarned += gain;
  ledger.cargo[goodId] = held - n;
  return n;
}

export function hireCrew(ledger) {
  const cost = 25;
  if (ledger.crew >= CREW_MAX || ledger.gold < cost) return false;
  ledger.gold -= cost;
  ledger.crew += 1;
  return true;
}

export function buyCannon(ledger) {
  const cost = 90;
  if (ledger.cannons >= CANNON_MAX || ledger.gold < cost) return false;
  ledger.gold -= cost;
  ledger.cannons += 1;
  return true;
}

export function repairHull(ledger, ship) {
  const missing = Math.ceil(ship.hullMax - ship.hull);
  if (missing <= 0) return 0;
  const cost = Math.min(ledger.gold, missing); // 1 gold per point of hull
  if (cost <= 0) return 0;
  ledger.gold -= cost;
  ship.hull += cost;
  return cost;
}

export function scoreOf(ledger) {
  return ledger.goldEarned + ledger.shipsSunk * 75;
}
