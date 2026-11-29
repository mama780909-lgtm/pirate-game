// King's frigates on patrol: they spawn beyond the horizon, close on the
// player when she is sighted, and try to hold a firing position abeam of
// her. A frigate that loses the scent goes back to its patrol leg.

import { angleDelta, pointOfSail } from './wind.js';

export function createEnemyFleet() {
  return { ships: [], spawnTimer: 4 };
}

export function spawnFrigate(fleet, rng, player, world) {
  const side = Math.floor(rng() * 4);
  const margin = 260;
  let x, y;
  if (side === 0) { x = player.x - margin - rng() * 300; y = player.y + (rng() - 0.5) * 900; }
  else if (side === 1) { x = player.x + margin + rng() * 300; y = player.y + (rng() - 0.5) * 900; }
  else if (side === 2) { y = player.y - margin - rng() * 300; x = player.x + (rng() - 0.5) * 900; }
  else { y = player.y + margin + rng() * 300; x = player.x + (rng() - 0.5) * 900; }
  x = Math.max(60, Math.min(world.width - 60, x));
  y = Math.max(60, Math.min(world.height - 60, y));
  fleet.ships.push({
    x, y,
    heading: rng() * Math.PI * 2,
    speed: 0,
    hull: 60,
    hullMax: 60,
    radius: 26,
    reload: 2 + rng() * 2,
    state: 'patrol',
    patrolHeading: rng() * Math.PI * 2,
    sinking: 0,
    name: 'HMS ' + ['Resolute', 'Vigilant', 'Dauntless', 'Swiftsure', 'Intrepid'][Math.floor(rng() * 5)],
  });
}

export function updateEnemies(fleet, rng, player, wind, world, dt, onFire) {
  fleet.spawnTimer -= dt;
  const alive = fleet.ships.filter((s) => s.sinking <= 0).length;
  if (fleet.spawnTimer <= 0 && alive < 3) {
    fleet.spawnTimer = 16 + rng() * 10;
    spawnFrigate(fleet, rng, player, world);
  }
  for (const ship of fleet.ships) {
    if (ship.sinking > 0) { ship.sinking += dt; continue; }
    const dist = Math.hypot(player.x - ship.x, player.y - ship.y);
    if (dist < 620) ship.state = 'chase';
    else if (dist > 900) ship.state = 'patrol';

    let wanted;
    if (ship.state === 'chase') {
      // Aim for a point abeam of the player so her broadside bears.
      const beam = player.heading + Math.PI / 2;
      const tx = player.x + Math.cos(beam) * 190;
      const ty = player.y + Math.sin(beam) * 190;
      wanted = Math.atan2(ty - ship.y, tx - ship.x);
      if (dist < 300) {
        ship.reload -= dt;
        if (ship.reload <= 0) {
          ship.reload = 4.5 + rng() * 1.5;
          onFire(ship, player);
        }
      }
    } else {
      if (rng() < dt * 0.05) ship.patrolHeading += (rng() - 0.5) * 1.2;
      wanted = ship.patrolHeading;
    }
    ship.heading += Math.max(-1.1 * dt, Math.min(1.1 * dt, angleDelta(ship.heading, wanted)));
    const sail = pointOfSail(ship.heading, wind.direction);
    const target = (ship.state === 'chase' ? 96 : 62) * (0.35 + 0.65 * sail.factor) * wind.speed;
    ship.speed += (target - ship.speed) * Math.min(1, dt * 0.6);
    ship.x += Math.cos(ship.heading) * ship.speed * dt;
    ship.y += Math.sin(ship.heading) * ship.speed * dt;
    ship.x = Math.max(30, Math.min(world.width - 30, ship.x));
    ship.y = Math.max(30, Math.min(world.height - 30, ship.y));
  }
  fleet.ships = fleet.ships.filter((s) => s.sinking < 1.6);
}
