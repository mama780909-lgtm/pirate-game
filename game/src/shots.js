// Deterministic scenes for the maker's screenshots (?shot=start|play|battle|
// port&seed=1). Each scene arranges the live game state — the same ships,
// panels and arc the player sees — and then hands control back to main.js,
// which renders it like any other frame. Nothing here is drawn by hand.

import { fireBroadside } from './combat.js';

export function setupShotScene(state, kind, rng) {
  const { ship, fleet, battle, ledger, world } = state;
  if (kind === 'start') {
    state.phase = 'title';
    ship.x = 900; ship.y = 800; ship.heading = -0.6; ship.sail = 3;
    return;
  }
  state.phase = 'sailing';
  if (kind === 'play') {
    ship.x = 1500; ship.y = 900; ship.heading = 0.5; ship.sail = 3; ship.speed = 95;
    ledger.cargo = { rum: 6, silk: 3 };
    const frigate = spawnShotFrigate(state, ship.x + 460, ship.y + 300, 2.4);
    state.aim = { x: frigate.x, y: frigate.y };
    state.messages.push({ text: 'Enemy sail on the horizon — a King’s frigate!', age: 0 });
  }
  if (kind === 'battle') {
    ship.x = 1500; ship.y = 950; ship.heading = 0.25; ship.sail = 2; ship.speed = 70;
    ship.reload = 1.8;
    ledger.cargo = { rum: 6, silk: 3 };
    ledger.gold = 340;
    const enemy = spawnShotFrigate(state, ship.x + 210, ship.y - 120, 2.9);
    enemy.hull = 34;
    state.aim = { x: enemy.x, y: enemy.y };
    fireBroadside(battle, ship, enemy.x, enemy.y, ledger.cannons, rng);
    for (const ball of battle.balls) ball.t = 0.35 + rng() * 0.3;
    battle.splashes.push({ x: enemy.x - 60, y: enemy.y + 40, age: 0.25 });
    state.messages.push({ text: 'Broadside away!', age: 0 });
  }
  if (kind === 'port') {
    const port = world.ports[0];
    ship.x = port.x - 40; ship.y = port.y + 215; ship.heading = 0.9; ship.sail = 0; ship.speed = 0;
    ledger.gold = 465;
    ledger.cargo = { rum: 8, spices: 4 };
    state.dockedPort = port;
    state.messages.push({ text: 'Docked at ' + port.name, age: 0 });
  }
}

function spawnShotFrigate(state, x, y, heading) {
  const frigate = {
    x, y, heading, speed: 55, hull: 60, hullMax: 60, radius: 26,
    reload: 3, state: 'chase', patrolHeading: heading, sinking: 0, name: 'HMS Vigilant',
  };
  state.fleet.ships.push(frigate);
  return frigate;
}
