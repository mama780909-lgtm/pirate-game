// The player's brig: heading, sail plan and speed come from the helm keys and
// the wind. More cargo in the hold and fewer hands on deck both slow her.

import { angleDelta, pointOfSail } from './wind.js';

export const SAIL_NAMES = ['Bare poles', 'Half sail', 'Full sail', 'All canvas'];

export function createPlayerShip() {
  return {
    x: 900, y: 800,
    heading: -0.6,
    speed: 0,
    sail: 2, // 0..3, index into SAIL_NAMES
    hull: 100,
    hullMax: 100,
    radius: 26,
    reload: 0, // seconds until the broadside is ready
    agroundTimer: 0,
  };
}

// crewHands: 4..16 crew; cargoUnits vs holdSize weigh her down.
export function updatePlayerShip(ship, input, wind, world, crewHands, cargoUnits, holdSize, dt) {
  const turnRate = 0.9 * (0.55 + 0.45 * Math.min(1, ship.speed / 60 + 0.35));
  if (input.left) ship.heading -= turnRate * dt;
  if (input.right) ship.heading += turnRate * dt;
  if (input.sailUpPressed) ship.sail = Math.min(3, ship.sail + 1);
  if (input.sailDownPressed) ship.sail = Math.max(0, ship.sail - 1);

  const sail = pointOfSail(ship.heading, wind.direction);
  const sailPower = [0, 0.45, 0.78, 1.05][ship.sail];
  const crewFactor = 0.72 + Math.min(0.38, crewHands * 0.024);
  const loadFactor = 1 - 0.22 * (cargoUnits / holdSize);
  const target = 118 * sailPower * sail.factor * wind.speed * crewFactor * loadFactor;
  ship.speed += (target - ship.speed) * Math.min(1, dt * 0.7);

  ship.x += Math.cos(ship.heading) * ship.speed * dt;
  ship.y += Math.sin(ship.heading) * ship.speed * dt;
  ship.x = Math.max(30, Math.min(world.width - 30, ship.x));
  ship.y = Math.max(30, Math.min(world.height - 30, ship.y));

  if (ship.reload > 0) ship.reload -= dt;
  if (ship.agroundTimer > 0) ship.agroundTimer -= dt;
  return sail;
}

// Scraping a shore or reef costs hull and speed; called by main with the
// world's shore distance for the ship's position.
export function scrapeGround(ship, shore, dt) {
  if (shore < 6 && ship.speed > 12) {
    ship.hull -= 14 * dt;
    ship.speed *= 1 - 1.6 * dt;
    ship.agroundTimer = 0.25;
    return true;
  }
  return false;
}

export function headingName(heading) {
  const names = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const idx = Math.round(((heading + Math.PI / 2) / (Math.PI * 2)) * 8) % 8;
  return names[(idx + 8) % 8];
}

export { angleDelta };
